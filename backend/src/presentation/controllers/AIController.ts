import { Response, Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/AuthMiddleware';
import { AIIntakeService } from '../../application/ai/AIIntakeService';
import { ImageAnalysisService } from '../../application/ai/ImageAnalysisService';
import { DispatchService } from '../../application/dispatch/DispatchService';
import { SLAService } from '../../application/sla/SLAService';
import { RepeatFailureDetection } from '../../application/dispatch/RepeatFailureDetection';

export const aiRouter = Router();
const prisma = new PrismaClient();

const aiIntakeService = new AIIntakeService(prisma);
const imageAnalysisService = new ImageAnalysisService(prisma);
const dispatchService = new DispatchService(prisma);
const slaService = new SLAService(prisma);
const repeatFailureDetection = new RepeatFailureDetection(prisma);

// 1. AI Service Intake Simulator
aiRouter.post('/ai/intake', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, channel } = req.body;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(400).json({ error: 'Tenant context (Company ID) is required.' });
    }

    if (!message) {
      return res.status(400).json({ error: 'Raw message/intake text is required.' });
    }

    // Run AI analysis
    const extractionResult = await aiIntakeService.analyzeIntake(message, channel || 'WEB');

    // Create Base BusinessObject for ServiceRequest
    const srNode = await prisma.businessObject.create({
      data: {
        ownerCompanyId: companyId,
        objectType: 'ServiceRequest',
        status: extractionResult.clarificationRequired ? 'CLARIFICATION_REQUIRED' : 'OPEN',
        tags: `intake,${extractionResult.category.toLowerCase()}`,
        metadata: JSON.stringify({
          sentiment: extractionResult.sentiment,
          confidence: extractionResult.confidenceScore,
          unitNumber: extractionResult.unitNumber,
          propertyName: extractionResult.propertyName,
          assetMentioned: extractionResult.assetMentioned,
          clarificationQuestion: extractionResult.clarificationQuestion
        })
      }
    });

    // Create Service Request extension
    const serviceRequest = await prisma.serviceRequest.create({
      data: {
        id: srNode.id,
        intakeChannel: channel || 'WEB',
        description: message,
        extractedIntent: JSON.stringify(extractionResult),
        priority: extractionResult.priority,
        reporterInfo: JSON.stringify({ name: extractionResult.customerName || 'Anonymous', contact: 'WhatsApp/Portal' }),
        aiConfidence: extractionResult.confidenceScore,
        status: srNode.status
      }
    });

    // Write Timeline log
    await prisma.eventStore.create({
      data: {
        businessObjectId: srNode.id,
        actorId: req.user?.id,
        companyId,
        actionType: 'AI_ANALYSIS',
        payload: JSON.stringify({
          extraction: extractionResult,
          status: srNode.status
        })
      }
    });

    res.status(201).json({
      serviceRequestId: srNode.id,
      status: srNode.status,
      extraction: extractionResult
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Photo Defect Analyzer
aiRouter.post('/ai/analyze-image', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { filename, serviceRequestId } = req.body;
    const companyId = req.user?.companyId;

    if (!filename) {
      return res.status(400).json({ error: 'Image filename reference is required.' });
    }

    const analysis = await imageAnalysisService.analyzeImage(filename);

    if (serviceRequestId) {
      const sr = await prisma.businessObject.findUnique({ where: { id: serviceRequestId } });
      if (sr && companyId) {
        // Log visions analysis timeline event to service request
        await prisma.eventStore.create({
          data: {
            businessObjectId: serviceRequestId,
            actorId: req.user?.id,
            companyId,
            actionType: 'IMAGE_ANALYSIS',
            payload: JSON.stringify({ filename, analysis })
          }
        });

        // If priority is high, update SR tags
        if (analysis.severity === 'HIGH') {
          await prisma.businessObject.update({
            where: { id: serviceRequestId },
            data: { tags: sr.tags + ',vision-critical' }
          });
        }
      }
    }

    res.json(analysis);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Convert to Work Order & Auto-Dispatch Engine
aiRouter.post('/work-orders/dispatch', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { serviceRequestId } = req.body;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(400).json({ error: 'Tenant context (Company ID) is required.' });
    }

    const sr = await prisma.serviceRequest.findUnique({
      where: { id: serviceRequestId },
      include: { businessObj: true }
    });

    if (!sr) {
      return res.status(404).json({ error: 'Service Request not found.' });
    }

    const extraction = JSON.parse(sr.extractedIntent);

    // Run Auto-Dispatch routing logic
    const bestTeam = await dispatchService.findBestTeam(
      extraction.category,
      extraction.priority,
      [extraction.category, 'AC Repair']
    );

    // Compute SLA Durations from default metadata configs
    const workflowDef = await prisma.workflowDefinition.findFirst({
      where: { objectType: 'WorkOrder' }
    });

    const slaDueAt = await slaService.computeSLADueDate(
      workflowDef?.id || '',
      extraction.priority
    );

    // Repeat failure detection checker (within past 30 days)
    const rfdResult = await repeatFailureDetection.detect(
      extraction.assetMentioned,
      extraction.unitNumber,
      extraction.category,
      30
    );

    // Create base WorkOrder Node
    const woNode = await prisma.businessObject.create({
      data: {
        ownerCompanyId: companyId,
        objectType: 'WorkOrder',
        status: bestTeam ? 'ASSIGNED' : 'DRAFT',
        tags: `workorder,${extraction.category.toLowerCase()}`,
        metadata: JSON.stringify({
          unitNumber: extraction.unitNumber,
          propertyName: extraction.propertyName,
          assetMentioned: extraction.assetMentioned,
          slaDueAt: slaDueAt.toISOString(),
          assignedTeamName: bestTeam ? bestTeam.teamName : 'None'
        })
      }
    });

    const workOrder = await prisma.workOrder.create({
      data: {
        id: woNode.id,
        serviceRequestId,
        assignedTeamId: bestTeam ? bestTeam.teamId : null,
        slaDueAt,
        isRepeatFailure: rfdResult.isRepeatFailure,
        rootCauseRecommendation: rfdResult.recommendation,
        previousWoId: rfdResult.previousWorkOrderId
      }
    });

    // Write dispatch auditable event
    await prisma.eventStore.create({
      data: {
        businessObjectId: woNode.id,
        actorId: req.user?.id,
        companyId,
        actionType: 'DISPATCH',
        payload: JSON.stringify({
          workOrderId: woNode.id,
          teamId: bestTeam?.teamId,
          teamName: bestTeam?.teamName,
          slaDueAt,
          isRepeatFailure: rfdResult.isRepeatFailure,
          recommendation: rfdResult.recommendation
        })
      }
    });

    res.status(201).json({
      workOrderId: woNode.id,
      status: woNode.status,
      assignedTeam: bestTeam,
      slaDueAt,
      repeatFailure: rfdResult
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. State Transitions Evaluator (Workflow Transitions)
aiRouter.post('/work-orders/:id/transition', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { nextState } = req.body;
    const companyId = req.user?.companyId;

    const wo = await prisma.workOrder.findUnique({
      where: { id },
      include: { businessObj: true }
    });

    if (!wo) {
      return res.status(404).json({ error: 'Work Order not found.' });
    }

    const currentStatus = wo.businessObj.status;

    // Check Closed Lock
    if (currentStatus === 'CLOSED') {
      return res.status(400).json({ error: 'Compliance Violation: Closed work orders cannot be modified or reopened. Please create a new Work Order linked to this historical node.' });
    }

    // Verify state transition rules
    const wf = await prisma.workflowDefinition.findFirst({
      where: { objectType: 'WorkOrder' }
    });

    if (!wf) {
      return res.status(500).json({ error: 'System error: Work Order lifecycle workflow is not configured.' });
    }

    const workflowStates = JSON.parse(wf.states);
    const stateConfig = workflowStates.find((s: any) => s.name.toLowerCase() === currentStatus.toLowerCase());

    if (!stateConfig || !stateConfig.transitions.some((t: string) => t.toLowerCase() === nextState.toLowerCase())) {
      return res.status(400).json({ error: `Invalid transition: Current status "${currentStatus}" cannot transit to "${nextState}".` });
    }

    // Update state
    const updatedNode = await prisma.businessObject.update({
      where: { id },
      data: {
        status: nextState.toUpperCase(),
        modifiedAt: new Date(),
        modifiedBy: req.user?.id
      }
    });

    // Save auditable event
    await prisma.eventStore.create({
      data: {
        businessObjectId: id,
        actorId: req.user?.id,
        companyId: companyId!,
        actionType: 'TRANSITION',
        payload: JSON.stringify({
          from: currentStatus,
          to: nextState
        })
      }
    });

    res.json({ id, status: updatedNode.status });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. System timeline events endpoint
aiRouter.get('/timeline/:id', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user?.companyId;

    const events = await prisma.eventStore.findMany({
      where: {
        businessObjectId: id,
        companyId
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    res.json(events.map(ev => ({
      ...ev,
      payload: JSON.parse(ev.payload)
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Trigger SLA evaluation manually for the simulator
aiRouter.post('/work-orders/:id/check-sla', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const escalation = await slaService.evaluateEscalation(id);

    if (escalation && escalation.isTriggered) {
      // Write audit event for SLA escalation
      await prisma.eventStore.create({
        data: {
          businessObjectId: id,
          companyId: req.user?.companyId!,
          actionType: 'ESCALATION',
          payload: JSON.stringify({ escalation })
        }
      });
    }

    res.json({ escalation: escalation || { isTriggered: false } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

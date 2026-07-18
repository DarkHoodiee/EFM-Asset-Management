import { PrismaClient } from '@prisma/client';

export interface EscalationAction {
  escalationLevel: number;
  assignedRole: string;
  isTriggered: boolean;
  alertMessage: string;
}

export class SLAService {
  constructor(private readonly prisma: PrismaClient) {}

  /**
   * Computes due date target based on workflow metadata config.
   */
  public async computeSLADueDate(workflowDefId: string, priority: string): Promise<Date> {
    const wf = await this.prisma.workflowDefinition.findUnique({
      where: { id: workflowDefId }
    });

    let slaMinutes = 180; // Default: 3 hours
    if (wf) {
      const config = JSON.parse(wf.slaConfig);
      if (priority === 'URGENT') {
        slaMinutes = config.responseSlaMinutes || 15;
      } else if (priority === 'HIGH') {
        slaMinutes = config.attendanceSlaMinutes || 45;
      } else {
        slaMinutes = config.resolutionSlaMinutes || 180;
      }
    }

    const due = new Date();
    due.setMinutes(due.getMinutes() + slaMinutes);
    return due;
  }

  /**
   * Evaluates work order SLA status.
   * If past due date, auto-escalates to the next level of the escalation chain defined in the metadata configuration.
   */
  public async evaluateEscalation(workOrderId: string): Promise<EscalationAction | null> {
    const wo = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: { businessObj: true }
    });

    if (!wo) return null;

    const now = new Date();
    if (now > wo.slaDueAt && wo.businessObj.status !== 'CLOSED' && wo.businessObj.status !== 'APPROVED') {
      // Find active Work Order workflow
      const wf = await this.prisma.workflowDefinition.findFirst({
        where: { objectType: 'WorkOrder' }
      });

      if (wf) {
        const slaConfig = JSON.parse(wf.slaConfig);
        const escalationChain = slaConfig.escalationChain || [];
        const nextLevel = wo.escalationLevel + 1;

        // Find match in configured chain
        const chainMatch = escalationChain.find((c: any) => c.level === nextLevel);

        if (chainMatch) {
          // Increment escalation state in database (Immutable events will be written inside our Presentation controllers)
          await this.prisma.workOrder.update({
            where: { id: workOrderId },
            data: { escalationLevel: nextLevel }
          });

          return {
            escalationLevel: nextLevel,
            assignedRole: chainMatch.role,
            isTriggered: true,
            alertMessage: `SLA BREACH ALERT: Work Order ${workOrderId} has breached its operational SLA target. Autonomously escalated to Level ${nextLevel} (${chainMatch.role}).`
          };
        }
      }
    }

    return null;
  }
}

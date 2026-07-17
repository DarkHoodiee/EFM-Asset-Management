import { Response, Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/AuthMiddleware';
import { BusinessObject as DomainObject } from '../../domain/entities/BusinessObject';

export const objectRouter = Router();
const prisma = new PrismaClient();

// Create Custom Business Object
objectRouter.post('/objects', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { objectType, status, tags, metadata } = req.body;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(400).json({ error: 'Tenant context (Company ID) is required.' });
    }

    if (!objectType || !status) {
      return res.status(400).json({ error: 'ObjectType and Status are required.' });
    }

    // 1. Create base business object
    const newObj = await prisma.businessObject.create({
      data: {
        ownerCompanyId: companyId,
        objectType,
        status,
        tags: Array.isArray(tags) ? tags.join(',') : tags || '',
        metadata: JSON.stringify(metadata || {}),
        createdBy: req.user?.id,
        modifiedBy: req.user?.id
      }
    });

    // 2. Log immutable action in Event Store (Chronological Audit)
    await prisma.eventStore.create({
      data: {
        businessObjectId: newObj.id,
        actorId: req.user?.id,
        companyId,
        actionType: 'CREATE',
        payload: JSON.stringify({ state: newObj })
      }
    });

    res.status(201).json(newObj);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Temporal Query: Retrieve specific object, supports '?asOf=TIMESTAMP'
objectRouter.get('/objects/:id', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { asOf } = req.query;
    const companyId = req.user?.companyId;

    const obj = await prisma.businessObject.findUnique({
      where: { id }
    });

    if (!obj) {
      return res.status(404).json({ error: 'Business Object not found.' });
    }

    // Tenant Isolation Guard
    if (obj.ownerCompanyId !== companyId) {
      return res.status(403).json({ error: 'Unauthorized: Cross-tenant data boundary restriction.' });
    }

    // Reconstruct domain entity to run temporal evaluation
    const domainObj = new DomainObject(
      obj.id,
      obj.ownerCompanyId,
      obj.objectType,
      obj.status,
      obj.tags.split(','),
      JSON.parse(obj.metadata),
      obj.createdBy,
      obj.modifiedBy,
      obj.createdAt,
      obj.modifiedAt,
      obj.validFrom,
      obj.validTo
    );

    if (asOf) {
      const targetDate = new Date(asOf as string);
      if (isNaN(targetDate.getTime())) {
        return res.status(400).json({ error: 'Invalid asOf timestamp formatting.' });
      }

      if (!domainObj.isValidAsOf(targetDate)) {
        return res.status(410).json({
          error: 'Temporal verification failed: Object was not active/valid as of specified date.',
          validFrom: domainObj.validFrom,
          validTo: domainObj.validTo
        });
      }
    }

    res.json({
      ...obj,
      metadata: JSON.parse(obj.metadata),
      tags: obj.tags.split(',')
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update Business Object (Creates Next Temporal Version)
objectRouter.put('/objects/:id', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, tags, metadata } = req.body;
    const companyId = req.user?.companyId;

    const existing = await prisma.businessObject.findUnique({
      where: { id }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Business Object not found.' });
    }

    if (existing.ownerCompanyId !== companyId) {
      return res.status(403).json({ error: 'Unauthorized: Cross-tenant data boundary restriction.' });
    }

    // Temporal transition: close previous and start new
    const now = new Date();
    const updatedObj = await prisma.businessObject.update({
      where: { id },
      data: {
        status: status || existing.status,
        tags: Array.isArray(tags) ? tags.join(',') : tags || existing.tags,
        metadata: JSON.stringify({ ...JSON.parse(existing.metadata), ...(metadata || {}) }),
        modifiedBy: req.user?.id,
        modifiedAt: now,
        validFrom: now // Update validFrom to represent new active version
      }
    });

    // Write audit event
    await prisma.eventStore.create({
      data: {
        businessObjectId: id,
        actorId: req.user?.id,
        companyId: companyId!,
        actionType: 'UPDATE',
        payload: JSON.stringify({
          previous: existing,
          current: updatedObj
        })
      }
    });

    res.json(updatedObj);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Draw Knowledge Graph Edges between Business Objects
objectRouter.post('/graph/edges', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { relationshipTypeName, sourceId, targetId, metadata } = req.body;
    const companyId = req.user?.companyId;

    if (!companyId) {
      return res.status(400).json({ error: 'Tenant context (Company ID) is required.' });
    }

    const relType = await prisma.relationshipType.findFirst({
      where: {
        ownerCompanyId: companyId,
        name: relationshipTypeName
      }
    });

    if (!relType) {
      return res.status(404).json({ error: `Relationship type "${relationshipTypeName}" is not defined for this tenant.` });
    }

    const source = await prisma.businessObject.findUnique({ where: { id: sourceId } });
    const target = await prisma.businessObject.findUnique({ where: { id: targetId } });

    if (!source || !target) {
      return res.status(404).json({ error: 'Source or target Business Object does not exist.' });
    }

    // Establish edge in Graph Database Table
    const edge = await prisma.relationship.create({
      data: {
        relationshipTypeId: relType.id,
        sourceId,
        targetId,
        metadata: JSON.stringify(metadata || {})
      }
    });

    // Write audit log
    await prisma.eventStore.create({
      data: {
        businessObjectId: sourceId,
        actorId: req.user?.id,
        companyId,
        actionType: 'RELATE',
        payload: JSON.stringify({
          relationshipType: relationshipTypeName,
          targetId
        })
      }
    });

    res.status(201).json(edge);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch full Knowledge Graph
objectRouter.get('/graph/all', authenticateJWT, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const companyId = req.user?.companyId;
    const nodes = await prisma.businessObject.findMany({
      where: { ownerCompanyId: companyId }
    });

    const edges = await prisma.relationship.findMany({
      where: {
        sourceObject: { ownerCompanyId: companyId }
      },
      include: {
        relationshipType: true
      }
    });

    res.json({
      nodes: nodes.map(n => ({ ...n, metadata: JSON.parse(n.metadata) })),
      edges: edges.map(e => ({
        id: e.id,
        source: e.sourceId,
        target: e.targetId,
        type: e.relationshipType.name,
        metadata: e.metadata ? JSON.parse(e.metadata) : {}
      }))
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

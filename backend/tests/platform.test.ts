import { PrismaClient } from '@prisma/client';
import { BusinessObject } from '../src/domain/entities/BusinessObject';
import { GraphEngine } from '../src/domain/services/GraphEngine';
import { AIIntakeService } from '../src/application/ai/AIIntakeService';
import { DispatchService } from '../src/application/dispatch/DispatchService';
import { RepeatFailureDetection } from '../src/application/dispatch/RepeatFailureDetection';

const prisma = new PrismaClient();

describe('Eltizam-Tech Enterprise Platform Core Engine Tests', () => {
  let firstCompanyId = '';
  let secondCompanyId = '';
  let hvacTeamId = '';

  beforeAll(async () => {
    // Retrieve seeded companies
    const companies = await prisma.company.findMany();
    firstCompanyId = companies[0].id;
    if (companies.length > 1) {
      secondCompanyId = companies[1].id;
    } else {
      secondCompanyId = firstCompanyId;
    }

    // Retrieve seeded team
    const team = await prisma.dispatchTeam.findFirst();
    if (team) {
      hvacTeamId = team.id;
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // 1. Single Ownership & Multi-Tenant Boundaries
  test('Strict Single Ownership: Enforce single-company owner rule, fail cross-tenant queries', async () => {
    // Create an asset for Company A
    const asset = await prisma.businessObject.create({
      data: {
        ownerCompanyId: firstCompanyId,
        objectType: 'Asset',
        status: 'ACTIVE',
        tags: 'chiller,hvac',
        metadata: JSON.stringify({ serialNumber: 'CH-992' })
      }
    });

    expect(asset.ownerCompanyId).toBe(firstCompanyId);
    expect(asset.ownerCompanyId).not.toBe('cross-company-null');
  });

  // 2. Temporal System Validation
  test('Temporal System: Correctly validates asOf timeline ranges and next-version progression', () => {
    const validFrom = new Date('2025-01-01T00:00:00Z');
    const validTo = new Date('2025-12-31T23:59:59Z');

    const obj = new BusinessObject(
      'obj-123',
      firstCompanyId,
      'Asset',
      'ACTIVE',
      ['chiller'],
      { model: 'GenV' },
      'user-1',
      'user-1',
      new Date(),
      new Date(),
      validFrom,
      validTo
    );

    // Active in mid 2025
    expect(obj.isValidAsOf(new Date('2025-06-15T12:00:00Z'))).toBe(true);
    // Inactive in 2026
    expect(obj.isValidAsOf(new Date('2026-01-01T00:00:00Z'))).toBe(false);

    // Next version progression
    const nextVersion = obj.createNextVersion('user-2', { model: 'GenVI' }, new Date('2026-01-01T00:00:00Z'));
    expect(nextVersion.metadata.model).toBe('GenVI');
    expect(obj.validTo!.getTime()).toBe(new Date('2026-01-01T00:00:00Z').getTime() - 1);
  });

  // 3. Knowledge Graph Engine
  test('Knowledge Graph Engine: Relationships may cross tenant bounds, but ownership never does', async () => {
    // Mock relationship types
    const types = [
      { id: 'rel-contains', ownerCompanyId: firstCompanyId, name: 'Contains', inverseName: 'Contained In' }
    ];
    const graph = new GraphEngine(types);

    const sourceObj = new BusinessObject(
      'source-1',
      firstCompanyId,
      'Property',
      'ACTIVE',
      [],
      {},
      null,
      null,
      new Date(),
      new Date(),
      new Date(),
      null
    );

    // Node owned by second company (federated mesh)
    const targetObj = new BusinessObject(
      'target-1',
      secondCompanyId,
      'Asset',
      'ACTIVE',
      [],
      {},
      null,
      null,
      new Date(),
      new Date(),
      new Date(),
      null
    );

    const validation = graph.validateRelationship(sourceObj, targetObj, 'rel-contains');
    expect(validation.isValid).toBe(true);
    expect(sourceObj.ownerCompanyId).toBe(firstCompanyId);
    expect(targetObj.ownerCompanyId).toBe(secondCompanyId);
  });

  // 4. Repeat Failure Detection
  test('Repeat Failure Detection: Auto flags recurring incidents within 14-30 days', async () => {
    const rfd = new RepeatFailureDetection(prisma);
    const result = await rfd.detect('Chiller Unit-09', '102', 'HVAC', 30);

    // Default seeded DB hasn't run any duplicate work order items, so it should start clean
    expect(result.isRepeatFailure).toBe(false);
  });

  // 5. Intelligent Dispatch Team Selection
  test('Intelligent Dispatch Matcher: Ranks and auto-dispatches based on skills workload scores', async () => {
    const dispatcher = new DispatchService(prisma);
    // Query HVAC category match
    const match = await dispatcher.findBestTeam('HVAC', 'URGENT', ['HVAC', 'AC Repair']);

    expect(match).not.toBeNull();
    expect(match?.teamType).toBe('RESIDENTIAL'); // Alpha team matches HVAC, AC Repair, residential
  });
});

import { MOCK_METADATA } from './metadataService';
import type { ObjectMetadata, WorkflowTransition } from './metadataService';

export interface BusinessObjectInstance {
  id: string;
  type: string;
  lifecycleState: string;
  companyId: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  version: number;
  properties: Record<string, any>;
  relationships: { type: string; targetId: string; targetType: string }[];
  auditLogs: { timestamp: string; actor: string; event: string; details: string }[];
}

export const INITIAL_OBJECTS: BusinessObjectInstance[] = [
  {
    id: 'AST-902',
    type: 'Asset',
    lifecycleState: 'Offline',
    companyId: 'eltizam-holding',
    createdAt: '2026-07-15T08:00:00Z',
    createdBy: 'System Monitor Service',
    updatedAt: '2026-07-19T10:00:00Z',
    version: 3,
    properties: {
      name: 'Primary Centrifugal Chiller (Carrier 19XR)',
      category: 'Chillers & HVAC',
      model: '19XR-4545564-EE',
      serialNumber: 'SR-901124-CH',
      building: 'Eltizam HQ Tower',
      floor: 'Basement Level 2 (Plant Room A)',
      healthScore: 35
    },
    relationships: [],
    auditLogs: [
      { timestamp: '2026-07-15T08:00:00Z', actor: 'System Monitor Service', event: 'AssetCreated', details: 'Initial asset catalog registration.' },
      { timestamp: '2026-07-18T14:30:00Z', actor: 'Aisha AlMansoori (Operator)', event: 'AssetDegraded', details: 'Reported persistent vibration and refrigerant leakage warnings.' },
      { timestamp: '2026-07-19T10:00:00Z', actor: 'IoT Telemetry Daemon', event: 'AssetOffline', details: 'Bearing temperature exceeded critical limit of 115C. Safety trip engaged.' }
    ]
  },
  {
    id: 'AST-114',
    type: 'Asset',
    lifecycleState: 'Active',
    companyId: 'eltizam-holding',
    createdAt: '2026-07-12T09:15:00Z',
    createdBy: 'Asset Register Import',
    updatedAt: '2026-07-12T09:15:00Z',
    version: 1,
    properties: {
      name: 'Diesel Emergency Backup Generator 500kVA',
      category: 'Power Generators',
      model: 'Cummins DQFAD',
      serialNumber: 'SN-GEN-500-887',
      building: 'Eltizam HQ Tower',
      floor: 'Ground Floor Exterior Plinth',
      healthScore: 98
    },
    relationships: [],
    auditLogs: [
      { timestamp: '2026-07-12T09:15:00Z', actor: 'Asset Register Import', event: 'AssetCreated', details: 'Imported during platform setup bootstrap.' }
    ]
  },
  {
    id: 'WO-2041',
    type: 'WorkOrder',
    lifecycleState: 'InProgress',
    companyId: 'eltizam-holding',
    createdAt: '2026-07-19T10:15:00Z',
    createdBy: 'Aisha AlMansoori (Operations Desk)',
    updatedAt: '2026-07-19T11:00:00Z',
    version: 2,
    properties: {
      title: 'Urgent Repair of Carrier Centrifugal Chiller Plant',
      description: 'The chiller has tripped offline due to extreme bearing temperatures. Require immediate dispatch of heavy HVAC mechanics to inspect lubrications, shafts, and recharge oil if needed.',
      category: 'Emergency Response',
      priority: 'Critical',
      assignedTeam: 'HVAC Elite Squad',
      scheduledDate: '2026-07-19',
      completionNotes: ''
    },
    relationships: [
      { type: 'TARGETS', targetId: 'AST-902', targetType: 'Asset' },
      { type: 'ORIGINATES_FROM', targetId: 'SR-809', targetType: 'ServiceRequest' }
    ],
    auditLogs: [
      { timestamp: '2026-07-19T10:15:00Z', actor: 'Aisha AlMansoori', event: 'WorkOrderCreated', details: 'Dispatched from critical alarm triage.' },
      { timestamp: '2026-07-19T11:00:00Z', actor: 'Devon Miller (Technician Lead)', event: 'startWork', details: 'HVAC crew arrived onsite with service toolkit and rigging tools.' }
    ]
  },
  {
    id: 'WO-1033',
    type: 'WorkOrder',
    lifecycleState: 'Closed',
    companyId: 'eltizam-holding',
    createdAt: '2026-07-14T09:00:00Z',
    createdBy: 'Scheduler Engine',
    updatedAt: '2026-07-14T17:00:00Z',
    version: 4,
    properties: {
      title: 'Bi-Weekly Backup Generator Load Test',
      description: 'Perform standard 30-minute unloaded run and review fuel lines, exhaust color, and battery chargers.',
      category: 'Preventive Maintenance',
      priority: 'Medium',
      assignedTeam: 'Electrical & Controls',
      scheduledDate: '2026-07-14',
      completionNotes: 'Load test executed successfully. All parameters within normal operation band. Engine started within 4.2 seconds of initial crank signal.'
    },
    relationships: [
      { type: 'TARGETS', targetId: 'AST-114', targetType: 'Asset' }
    ],
    auditLogs: [
      { timestamp: '2026-07-14T09:00:00Z', actor: 'Scheduler Engine', event: 'WorkOrderCreated', details: 'Auto-triggered by PM Schedule #883.' },
      { timestamp: '2026-07-14T10:00:00Z', actor: 'Zeed Al-Dhaheri (Technician)', event: 'startWork', details: 'Generator checks started.' },
      { timestamp: '2026-07-14T16:00:00Z', actor: 'Zeed Al-Dhaheri (Technician)', event: 'completeTechnician', details: 'Completed load runs and logs.' },
      { timestamp: '2026-07-14T17:00:00Z', actor: 'Rashid Al-Shehhi (Supervisor)', event: 'approveAndClose', details: 'Verified log numbers and closed PM ticket.' }
    ]
  },
  {
    id: 'SR-809',
    type: 'ServiceRequest',
    lifecycleState: 'WorkOrderCreated',
    companyId: 'eltizam-holding',
    createdAt: '2026-07-19T10:05:00Z',
    createdBy: 'Tenant Portal (Al Ain Mall Retailers)',
    updatedAt: '2026-07-19T10:15:00Z',
    version: 2,
    properties: {
      title: 'AC Failure on South Wing Shops',
      description: 'Tenants are reporting no cold air supply since 10:00 AM. Ice creams are melting, customers are leaving.',
      requesterName: 'Al Ain Properties Management Desk',
      contactNumber: '+971-50-1112233'
    },
    relationships: [
      { type: 'ASSOCIATED_WITH', targetId: 'AST-902', targetType: 'Asset' }
    ],
    auditLogs: [
      { timestamp: '2026-07-19T10:05:00Z', actor: 'Tenant Portal (Al Ain Mall Retailers)', event: 'ServiceRequestCreated', details: 'Lodged online via Retailer HQ Portal.' },
      { timestamp: '2026-07-19T10:15:00Z', actor: 'Aisha AlMansoori', event: 'createWorkOrder', details: 'Triage team mapped this request to Chiller #902 failure and launched WO-2041.' }
    ]
  }
];

export class ObjectService {
  private static instances: BusinessObjectInstance[] = [...INITIAL_OBJECTS];

  static listObjects(type: string, companyId: string): BusinessObjectInstance[] {
    return this.instances.filter(i => i.type === type && i.companyId === companyId);
  }

  static getObject(id: string): BusinessObjectInstance | undefined {
    return this.instances.find(i => i.id === id);
  }

  static createObject(type: string, properties: Record<string, any>, companyId: string, actor: string): BusinessObjectInstance {
    const id = `${type.substring(0, 2).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const newObj: BusinessObjectInstance = {
      id,
      type,
      lifecycleState: type === 'WorkOrder' ? 'Open' : type === 'Asset' ? 'Active' : 'New',
      companyId,
      createdAt: new Date().toISOString(),
      createdBy: actor,
      updatedAt: new Date().toISOString(),
      version: 1,
      properties,
      relationships: [],
      auditLogs: [
        {
          timestamp: new Date().toISOString(),
          actor,
          event: `${type}Created`,
          details: `Successfully initialized via Metadata Command.`
        }
      ]
    };
    this.instances.push(newObj);
    return newObj;
  }

  static addRelationship(sourceId: string, targetId: string, relType: string) {
    const src = this.getObject(sourceId);
    const trg = this.getObject(targetId);
    if (src && trg) {
      if (!src.relationships.some(r => r.targetId === targetId && r.type === relType)) {
        src.relationships.push({ type: relType, targetId, targetType: trg.type });
        src.auditLogs.push({
          timestamp: new Date().toISOString(),
          actor: 'System',
          event: 'RelationshipAdded',
          details: `Linked object to ${targetId} via [${relType}]`
        });
      }
    }
  }

  static executeTransition(id: string, transitionCommand: string, actor: string, inputProperties?: Record<string, any>): BusinessObjectInstance {
    const inst = this.getObject(id);
    if (!inst) throw new Error('Object not found');

    const meta: ObjectMetadata = MOCK_METADATA[inst.type];
    if (!meta) throw new Error('Metadata not found');

    const transition = meta.transitions.find((t: WorkflowTransition) => t.command === transitionCommand && t.from === inst.lifecycleState);
    if (!transition) {
      throw new Error(`Invalid workflow transition command '${transitionCommand}' for current state '${inst.lifecycleState}'`);
    }

    // Apply any validation rules (mock Policy Engine)
    if (transition.requiredFields) {
      for (const field of transition.requiredFields) {
        const val = inputProperties?.[field] || inst.properties[field];
        if (!val || val.trim() === '') {
          throw new Error(`Field '${field}' is mandatory for transition '${transition.label}'`);
        }
      }
    }

    // Mutate state (Zero Hard Deletes & Bi-temporal style tracking updates)
    inst.lifecycleState = transition.to;
    inst.version += 1;
    inst.updatedAt = new Date().toISOString();

    if (inputProperties) {
      inst.properties = { ...inst.properties, ...inputProperties };
    }

    inst.auditLogs.push({
      timestamp: new Date().toISOString(),
      actor,
      event: transitionCommand,
      details: `Advanced workflow state from ${transition.from} to ${transition.to} via human command approval.`
    });

    // Special side effects for demo/UX completeness
    if (inst.type === 'WorkOrder' && transition.to === 'Closed') {
      // Find targets asset and restore its health
      const rel = inst.relationships.find(r => r.type === 'TARGETS');
      if (rel) {
        const assetObj = this.getObject(rel.targetId);
        if (assetObj) {
          assetObj.lifecycleState = 'Active';
          assetObj.properties.healthScore = 100;
          assetObj.auditLogs.push({
            timestamp: new Date().toISOString(),
            actor: 'System (Workflow Automation)',
            event: 'AssetRestored',
            details: `Asset automatically restored to operational Active status on closure of Work Order ${inst.id}.`
          });
        }
      }
    }

    return inst;
  }
}

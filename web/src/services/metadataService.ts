export interface MetadataField {
  name: string;
  label: string;
  type: 'string' | 'text' | 'select' | 'date' | 'number' | 'boolean';
  required?: boolean;
  options?: string[]; // for select fields
  placeholder?: string;
  primary?: boolean; // primary details vs secondary
}

export interface MetadataSection {
  id: string;
  title: string;
  fields: MetadataField[];
}

export interface WorkflowState {
  name: string;
  label: string;
  color: string; // e.g., bg-yellow-100 text-yellow-800
}

export interface WorkflowTransition {
  from: string;
  to: string;
  command: string;
  label: string;
  requiredFields?: string[]; // e.g. completionNotes required for 'Technician Completion'
  supervisorOnly?: boolean;
}

export interface MetadataCommand {
  name: string;
  label: string;
  description: string;
  isQuickAction?: boolean;
}

export interface MetadataRelationshipType {
  name: string; // e.g. TARGETS, LINKED_TO, ORIGINATES_FROM
  sourceType: string;
  targetType: string;
  label: string;
}

export interface ObjectMetadata {
  type: string;
  label: string;
  pluralLabel: string;
  icon: string; // lucide icon name
  sections: MetadataSection[];
  states: WorkflowState[];
  transitions: WorkflowTransition[];
  commands: MetadataCommand[];
  relationships: MetadataRelationshipType[];
}

export const MOCK_METADATA: Record<string, ObjectMetadata> = {
  WorkOrder: {
    type: 'WorkOrder',
    label: 'Work Order',
    pluralLabel: 'Work Orders',
    icon: 'Wrench',
    sections: [
      {
        id: 'primary',
        title: 'Primary Information',
        fields: [
          { name: 'title', label: 'Work Order Title', type: 'string', required: true, primary: true },
          { name: 'description', label: 'Detailed Description', type: 'text', primary: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Corrective Maintenance', 'Preventive Maintenance', 'Safety Inspection', 'Emergency Response'], required: true, primary: true },
          { name: 'priority', label: 'Priority Level', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'], required: true, primary: true },
        ]
      },
      {
        id: 'dispatch',
        title: 'Dispatch & Scheduling',
        fields: [
          { name: 'assignedTeam', label: 'Assigned Team', type: 'select', options: ['HVAC Elite Squad', 'Electrical & Controls', 'General Plumbing & Civils', 'Life Safety Systems'], required: true },
          { name: 'scheduledDate', label: 'Scheduled Date', type: 'date' },
        ]
      },
      {
        id: 'closure',
        title: 'Resolution Details',
        fields: [
          { name: 'completionNotes', label: 'Completion Notes', type: 'text', placeholder: 'Enter notes describing what actions were performed to resolve this Work Order.' }
        ]
      }
    ],
    states: [
      { name: 'Open', label: 'Open', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      { name: 'Assigned', label: 'Assigned', color: 'bg-purple-100 text-purple-800 border-purple-200' },
      { name: 'InProgress', label: 'In Progress', color: 'bg-amber-100 text-amber-800 border-amber-200' },
      { name: 'TechnicianCompletion', label: 'Technician Completion', color: 'bg-teal-100 text-teal-800 border-teal-200' },
      { name: 'SupervisorReview', label: 'Supervisor Review', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      { name: 'Closed', label: 'Closed', color: 'bg-gray-100 text-gray-800 border-gray-200' }
    ],
    transitions: [
      { from: 'Open', to: 'Assigned', command: 'dispatch', label: 'Assign & Schedule' },
      { from: 'Assigned', to: 'InProgress', command: 'startWork', label: 'Start Work' },
      { from: 'InProgress', to: 'TechnicianCompletion', command: 'completeTechnician', label: 'Mark Action Complete', requiredFields: ['completionNotes'] },
      { from: 'TechnicianCompletion', to: 'SupervisorReview', command: 'submitForReview', label: 'Submit for Supervisor Review' },
      { from: 'SupervisorReview', to: 'Closed', command: 'approveAndClose', label: 'Approve & Close Work Order', supervisorOnly: true },
      { from: 'SupervisorReview', to: 'InProgress', command: 'rejectReview', label: 'Reopen & Request Re-work' }
    ],
    commands: [
      { name: 'dispatch', label: 'Assign & Schedule', description: 'Assign work to a specialized maintenance crew and select a schedule date.', isQuickAction: true },
      { name: 'startWork', label: 'Start Work', description: 'Notify that technician is onsite and working on the asset.', isQuickAction: true },
      { name: 'completeTechnician', label: 'Submit Completion', description: 'Enter completion notes detailing findings and actions taken.', isQuickAction: true },
      { name: 'submitForReview', label: 'Request Review', description: 'Send work summary to operations supervisor for formal approval.' },
      { name: 'approveAndClose', label: 'Approve & Close', description: 'Close the Work Order and update asset condition status.', isQuickAction: true },
      { name: 'rejectReview', label: 'Reject / Request Re-work', description: 'Send Work Order back to Assigned/In Progress with revision remarks.' },
    ],
    relationships: [
      { name: 'TARGETS', sourceType: 'WorkOrder', targetType: 'Asset', label: 'Targets Asset' },
      { name: 'ORIGINATES_FROM', sourceType: 'WorkOrder', targetType: 'ServiceRequest', label: 'Originates From Service Request' },
      { name: 'LINKED_TO', sourceType: 'WorkOrder', targetType: 'WorkOrder', label: 'Linked Work Order' }
    ]
  },
  Asset: {
    type: 'Asset',
    label: 'Asset',
    pluralLabel: 'Assets',
    icon: 'Building2',
    sections: [
      {
        id: 'primary',
        title: 'Asset Details',
        fields: [
          { name: 'name', label: 'Asset Name', type: 'string', required: true, primary: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Chillers & HVAC', 'Power Generators', 'Elevators', 'Fire Suppression systems', 'Water Treatment'], required: true, primary: true },
          { name: 'model', label: 'Model Number', type: 'string' },
          { name: 'serialNumber', label: 'Serial Number', type: 'string' },
        ]
      },
      {
        id: 'location',
        title: 'Location & Operational Info',
        fields: [
          { name: 'building', label: 'Building / Facility', type: 'select', options: ['Eltizam HQ Tower', 'Al Ain Mall Phase 1', 'Marina Bay Residences', 'Executive Offices Hub'], required: true, primary: true },
          { name: 'floor', label: 'Floor/Location Specification', type: 'string' },
          { name: 'healthScore', label: 'Health Score (0-100)', type: 'number', primary: true }
        ]
      }
    ],
    states: [
      { name: 'Active', label: 'Operational / Active', color: 'bg-green-100 text-green-800 border-green-200' },
      { name: 'Degraded', label: 'Under Performing / Degraded', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
      { name: 'Offline', label: 'Critical / Offline', color: 'bg-red-100 text-red-800 border-red-200' }
    ],
    transitions: [
      { from: 'Active', to: 'Degraded', command: 'reportDegradation', label: 'Flag Degraded Performance' },
      { from: 'Active', to: 'Offline', command: 'reportFailure', label: 'Flag Critical Failure' },
      { from: 'Degraded', to: 'Active', command: 'restoreHealth', label: 'Mark Restored' },
      { from: 'Offline', to: 'Active', command: 'restoreHealth', label: 'Restore to Service' }
    ],
    commands: [
      { name: 'reportDegradation', label: 'Flag Degradation', description: 'De-escalate asset status to Degraded if operating sub-optimally.' },
      { name: 'reportFailure', label: 'Flag Critical Failure', description: 'De-escalate asset status to Offline immediately.', isQuickAction: true },
      { name: 'restoreHealth', label: 'Restore Health', description: 'Mark asset as fully active following corrective repairs.', isQuickAction: true }
    ],
    relationships: [
      { name: 'LOCATED_IN', sourceType: 'Asset', targetType: 'Building', label: 'Located In Building' }
    ]
  },
  ServiceRequest: {
    type: 'ServiceRequest',
    label: 'Service Request',
    pluralLabel: 'Service Requests',
    icon: 'MessageSquareCode',
    sections: [
      {
        id: 'primary',
        title: 'Request Information',
        fields: [
          { name: 'title', label: 'Request Summary', type: 'string', required: true, primary: true },
          { name: 'description', label: 'Description', type: 'text', primary: true },
          { name: 'requesterName', label: 'Requester Name', type: 'string', required: true, primary: true },
          { name: 'contactNumber', label: 'Contact Number', type: 'string' }
        ]
      }
    ],
    states: [
      { name: 'New', label: 'New / Received', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      { name: 'Investigating', label: 'Investigating', color: 'bg-amber-100 text-amber-800 border-amber-200' },
      { name: 'WorkOrderCreated', label: 'Work Order Created', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
      { name: 'Resolved', label: 'Resolved', color: 'bg-green-100 text-green-800 border-green-200' }
    ],
    transitions: [
      { from: 'New', to: 'Investigating', command: 'investigate', label: 'Begin Investigation' },
      { from: 'Investigating', to: 'WorkOrderCreated', command: 'createWorkOrder', label: 'Generate Work Order' },
      { from: 'WorkOrderCreated', to: 'Resolved', command: 'resolve', label: 'Close & Resolve Request' }
    ],
    commands: [
      { name: 'investigate', label: 'Begin Investigation', description: 'Triage the incoming complaint or service request.', isQuickAction: true },
      { name: 'createWorkOrder', label: 'Generate Work Order', description: 'Initiate a maintenance Work Order targeting this complaint.', isQuickAction: true },
      { name: 'resolve', label: 'Mark Resolved', description: 'Close this service ticket and notify the tenant/user.', isQuickAction: true }
    ],
    relationships: [
      { name: 'ASSOCIATED_WITH', sourceType: 'ServiceRequest', targetType: 'Asset', label: 'Associated With Asset' }
    ]
  }
};

export class MetadataService {
  static getMetadata(type: string): ObjectMetadata {
    const meta = MOCK_METADATA[type];
    if (!meta) {
      throw new Error(`Metadata not found for object type: ${type}`);
    }
    return meta;
  }

  static listAvailableTypes(): string[] {
    return Object.keys(MOCK_METADATA);
  }
}

export interface AttentionItem {
  id: string;
  type: 'Alert' | 'Task' | 'Approval' | 'Recommendation';
  title: string;
  description: string;
  urgency: 'Low' | 'Medium' | 'High' | 'Critical';
  targetObjectId?: string;
  targetObjectType?: string;
  createdAt: string;
}

export class NotificationService {
  private static items: AttentionItem[] = [
    {
      id: 'ATTN-001',
      type: 'Alert',
      title: 'Carrier Chiller Tripped Offline',
      description: 'Alarm code ALM-HVAC-901: Bearing temperature surpassed safety limits in plant room A.',
      urgency: 'Critical',
      targetObjectId: 'AST-902',
      targetObjectType: 'Asset',
      createdAt: '2026-07-19T10:00:00Z'
    },
    {
      id: 'ATTN-002',
      type: 'Task',
      title: 'Action Required: Assign urgent HVAC repair team',
      description: 'Critical Work Order WO-2041 requires confirmation of technician dispatch and scheduling target.',
      urgency: 'High',
      targetObjectId: 'WO-2041',
      targetObjectType: 'WorkOrder',
      createdAt: '2026-07-19T10:17:00Z'
    },
    {
      id: 'ATTN-003',
      type: 'Approval',
      title: 'Supervisor Approval Required',
      description: 'Rashid Al-Shehhi: Review load run metrics and complete closure confirmation for backup generator test.',
      urgency: 'Medium',
      targetObjectId: 'WO-1033',
      targetObjectType: 'WorkOrder',
      createdAt: '2026-07-14T16:30:00Z'
    }
  ];

  static listAttentionFeed(): AttentionItem[] {
    return this.items;
  }

  static dismissItem(id: string) {
    this.items = this.items.filter(item => item.id !== id);
  }
}

export interface AIRecommendation {
  id: string;
  commandName: string;
  suggestedValue: Record<string, any>;
  reasoning: string;
  confidence: number; // percentage (e.g. 92)
  tier: 'Tier 1 (Suggested)' | 'Tier 2 (Confirm before Actions)' | 'Tier 3 (Auto-Executed)';
}

export class AIService {
  static getRecommendations(objectId: string): AIRecommendation[] {
    if (objectId === 'AST-902') {
      return [
        {
          id: 'REC-101',
          commandName: 'restoreHealth',
          suggestedValue: {},
          reasoning: 'Operational telemetry suggests mechanical failure on Basement plant was resolved once heavy vibration was decoupled. Bearing health is now rated satisfactory. System advises triggering Restore Health to verify status.',
          confidence: 94,
          tier: 'Tier 1 (Suggested)'
        }
      ];
    }

    if (objectId.startsWith('WO-') || objectId === 'WO-2041') {
      return [
        {
          id: 'REC-202',
          commandName: 'completeTechnician',
          suggestedValue: {
            completionNotes: 'Completed standard diagnostic cycle on Centrifugal Chiller. Re-secured the compressor assembly base bolts, refilled refrigerant R-134a to baseline operating levels, and cold-cycled the unit for 20 minutes under load. Bearing temperatures returned to stabilized 68C range.'
          },
          reasoning: 'Synthesizing historical resolution texts for HVAC faults (Chillers Series Carrier 19XR) within Eltizam asset registry. High semantic similarity to vibration coupling fixes in 2025.',
          confidence: 88,
          tier: 'Tier 2 (Confirm before Actions)'
        }
      ];
    }

    return [
      {
        id: 'REC-999',
        commandName: 'generalExplain',
        suggestedValue: {},
        reasoning: 'Asset/Ticket has sparse log events. System recommends assigning team HVAC Elite Squad to audit baseline configuration and ensure the proper telemetry tag binding is completed.',
        confidence: 76,
        tier: 'Tier 1 (Suggested)'
      }
    ];
  }

  static getObjectSummary(objectId: string, objectType: string, properties: Record<string, any>): string {
    return `AI Summary for ${objectType} [${objectId}]: This ${objectType} is currently in operational tracking. The primary properties record it as "${properties.title || properties.name || 'Unnamed Object'}". Critical safety rules indicate that maintenance should be recorded via commands only. Standard procedure logs require supervisor verification for closure. No compliance risks detected.`;
  }
}

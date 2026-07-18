export interface WorkflowState {
  name: string;
  isInitial?: boolean;
  isFinal?: boolean;
  transitions: string[];
}

export interface TransitionRule {
  from: string;
  to: string;
  requiredRole?: string;
  autoTrigger?: boolean;
  requiresApproval?: boolean;
}

export interface WorkflowDefinition {
  id: string;
  ownerCompanyId: string;
  name: string;
  objectType: string;
  states: WorkflowState[];
  transitions: TransitionRule[];
  slaConfig: Record<string, any>;
}

export class WorkflowEngine {
  constructor(public readonly definition: WorkflowDefinition) {}

  /**
   * Evaluates if a state transition is valid for a given object, user role, and parameters.
   */
  public evaluateTransition(
    currentStatus: string,
    targetStatus: string,
    userRoles: string[],
    additionalConditions: { hasApproval?: boolean; fieldsPresent?: string[] } = {}
  ): { allowed: boolean; reason?: string } {
    // 1. Find the state config
    const stateConfig = this.definition.states.find(s => s.name.toLowerCase() === currentStatus.toLowerCase());
    if (!stateConfig) {
      return { allowed: false, reason: `Current state "${currentStatus}" is not defined in workflow.` };
    }

    // 2. Check if transition is defined from this state
    const targetStateExists = stateConfig.transitions.some(
      t => t.toLowerCase() === targetStatus.toLowerCase()
    );
    if (!targetStateExists) {
      return { allowed: false, reason: `Transition from "${currentStatus}" to "${targetStatus}" is not configured.` };
    }

    // 3. Find specific rule
    const rule = this.definition.transitions.find(
      r => r.from.toLowerCase() === currentStatus.toLowerCase() && r.to.toLowerCase() === targetStatus.toLowerCase()
    );

    if (rule) {
      // Role check
      if (rule.requiredRole && !userRoles.includes(rule.requiredRole)) {
        return {
          allowed: false,
          reason: `User lacks required role "${rule.requiredRole}" for this transition.`
        };
      }

      // Check if manual approval is required and verify if present
      if (rule.requiresApproval && !additionalConditions.hasApproval) {
        return {
          allowed: false,
          reason: `Transition from "${currentStatus}" to "${targetStatus}" requires explicit supervisor/manager approval.`
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Helper to retrieve all next valid states from a state.
   */
  public getNextStates(currentState: string): string[] {
    const stateConfig = this.definition.states.find(s => s.name.toLowerCase() === currentState.toLowerCase());
    return stateConfig ? stateConfig.transitions : [];
  }
}

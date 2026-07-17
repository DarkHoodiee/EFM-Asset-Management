import { BusinessObject } from '../entities/BusinessObject';

export interface RelationshipType {
  id: string;
  ownerCompanyId: string;
  name: string;
  inverseName: string | null;
}

export interface RelationshipEdge {
  id: string;
  relationshipTypeId: string;
  sourceId: string;
  targetId: string;
  validFrom: Date;
  validTo: Date | null;
  metadata: Record<string, any>;
}

export class GraphEngine {
  private relationshipTypes: Map<string, RelationshipType> = new Map();

  constructor(types: RelationshipType[]) {
    types.forEach(t => {
      this.relationshipTypes.set(t.id, t);
    });
  }

  /**
   * Evaluates if a relationship can be created.
   * Ensures that while relationships can cross company boundaries,
   * ownership (ownerCompanyId on the BusinessObject itself) remains strictly separate.
   */
  public validateRelationship(
    source: BusinessObject,
    target: BusinessObject,
    typeId: string,
    now: Date = new Date()
  ): { isValid: boolean; reason?: string } {
    const relType = this.relationshipTypes.get(typeId);
    if (!relType) {
      return { isValid: false, reason: 'Relationship type is not configured/defined in Eltizam Metadata.' };
    }

    // Verify temporal validity of both source and target nodes
    if (!source.isValidAsOf(now)) {
      return { isValid: false, reason: `Source object (${source.id}) is not active/valid as of ${now.toISOString()}` };
    }
    if (!target.isValidAsOf(now)) {
      return { isValid: false, reason: `Target object (${target.id}) is not active/valid as of ${now.toISOString()}` };
    }

    // Rule: Single ownership is strictly maintained inside BusinessObject itself.
    // Edge connections between crossing tenants are fully allowed, which forms our federated enterprise mesh.
    return { isValid: true };
  }

  /**
   * Finds path or connections in the graph between nodes.
   */
  public findBFSPath(
    startNodeId: string,
    targetNodeId: string,
    edges: RelationshipEdge[]
  ): string[] | null {
    const adjList: Map<string, string[]> = new Map();
    edges.forEach(edge => {
      if (edge.validTo && edge.validTo < new Date()) return; // Skip inactive relationships
      if (!adjList.has(edge.sourceId)) adjList.set(edge.sourceId, []);
      adjList.get(edge.sourceId)!.push(edge.targetId);
    });

    const queue: Array<[string, string[]]> = [[startNodeId, [startNodeId]]];
    const visited = new Set<string>();

    while (queue.length > 0) {
      const [current, path] = queue.shift()!;
      if (current === targetNodeId) {
        return path;
      }

      if (!visited.has(current)) {
        visited.add(current);
        const neighbors = adjList.get(current) || [];
        for (const neighbor of neighbors) {
          queue.push([neighbor, [...path, neighbor]]);
        }
      }
    }

    return null;
  }
}

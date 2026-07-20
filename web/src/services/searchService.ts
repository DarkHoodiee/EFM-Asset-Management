import { ObjectService } from './objectService';

export interface SearchResult {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  status: string;
  matchReason?: string;
}

export class SearchService {
  static search(query: string, companyId: string): SearchResult[] {
    if (!query || query.trim() === '') return [];

    const norm = query.toLowerCase().trim();

    // Fetch all instances matching criteria from object store
    const results: SearchResult[] = [];
    const allInstances = ObjectService.listObjects('WorkOrder', companyId)
      .concat(ObjectService.listObjects('Asset', companyId))
      .concat(ObjectService.listObjects('ServiceRequest', companyId));

    for (const inst of allInstances) {
      const idMatch = inst.id.toLowerCase().includes(norm);
      const title = inst.type === 'WorkOrder'
        ? inst.properties.title
        : inst.type === 'Asset'
        ? inst.properties.name
        : inst.properties.title;

      const desc = inst.properties.description || '';
      const category = inst.properties.category || '';

      const textMatch = title.toLowerCase().includes(norm) || desc.toLowerCase().includes(norm) || category.toLowerCase().includes(norm);

      if (idMatch || textMatch) {
        results.push({
          id: inst.id,
          type: inst.type,
          title: title,
          subtitle: `${inst.type} • ${category}`,
          status: inst.lifecycleState,
          matchReason: idMatch ? 'ID perfect match' : 'Text match in title/properties'
        });
      }
    }

    return results;
  }
}

import { Memory, MemoryFilter, MemoryQuery } from './types.js';
import { MemoryStore } from './MemoryStore.js';
import { SearchEngine } from '../search/SearchEngine.js';
import { SemanticSearchEngine } from '../search/SemanticSearchEngine.js';

export class MemoryManager {
  private store: MemoryStore;
  private searchEngine: SearchEngine;
  private semanticSearchEngine: SemanticSearchEngine;

  constructor(basePath: string) {
    this.store = new MemoryStore(basePath);
    this.searchEngine = new SearchEngine();
    this.semanticSearchEngine = new SemanticSearchEngine();
  }

  /**
   * Create a new memory
   */
  async create(memory: Omit<Memory, 'id' | 'created' | 'updated'>): Promise<Memory> {
    const id = this.generateId(memory.date);
    
    const newMemory: Memory = {
      ...memory,
      id,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    };
    
    await this.store.save(newMemory);
    return newMemory;
  }

  /**
   * Get a memory by ID
   */
  async get(id: string): Promise<Memory | null> {
    return await this.store.get(id);
  }

  /**
   * Get all memories with optional filtering
   */
  async getAll(filter?: MemoryFilter): Promise<Memory[]> {
    return await this.store.getAll(filter);
  }

  /**
   * Update a memory
   */
  async update(id: string, updates: Partial<Memory>): Promise<Memory | null> {
    const memory = await this.store.get(id);
    
    if (!memory) return null;
    
    const updatedMemory: Memory = {
      ...memory,
      ...updates,
      id: memory.id,
      updated: new Date().toISOString(),
    };
    
    await this.store.save(updatedMemory);
    return updatedMemory;
  }

  /**
   * Delete a memory
   */
  async delete(id: string): Promise<boolean> {
    return await this.store.delete(id);
  }

  /**
   * Search memories (keyword search)
   */
  async search(query: MemoryQuery): Promise<Memory[]> {
    const memories = await this.store.getAll(query.filters);
    return this.searchEngine.search(memories, query.query);
  }

  /**
   * Semantic search memories
   */
  async semanticSearch(query: string, limit?: number): Promise<Memory[]> {
    const memories = await this.store.getAll();
    const results = this.semanticSearchEngine.search(memories, query);
    return limit ? results.slice(0, limit) : results;
  }

  /**
   * Find related memories
   */
  async findRelated(id: string, limit?: number): Promise<Memory[]> {
    const memories = await this.store.getAll();
    const target = memories.find(m => m.id === id);
    if (!target) return [];
    return this.semanticSearchEngine.findRelated(memories, target, limit);
  }

  /**
   * Get search suggestions
   */
  async getSuggestions(partialQuery: string): Promise<string[]> {
    const memories = await this.store.getAll();
    return this.semanticSearchEngine.getSuggestions(memories, partialQuery);
  }

  /**
   * Get memories by date
   */
  async getByDate(date: string): Promise<Memory | null> {
    return await this.store.get(date);
  }

  /**
   * Get memories by tag
   */
  async getByTag(tag: string): Promise<Memory[]> {
    return await this.store.getAll({ tags: [tag] });
  }

  /**
   * Get memories by project
   */
  async getByProject(project: string): Promise<Memory[]> {
    return await this.store.getAll({ project });
  }

  /**
   * Get recent memories
   */
  async getRecent(limit: number = 10): Promise<Memory[]> {
    const memories = await this.store.getAll();
    return memories
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .slice(0, limit);
  }

  /**
   * Get statistics
   */
  async getStats(): Promise<{
    total: number;
    byMonth: Record<string, number>;
    byTag: Record<string, number>;
    byProject: Record<string, number>;
    aiTools: number;
    aiToolsList: string[];
    storageBytes: number;
    availableBytes: number;
  }> {
    const memories = await this.store.getAll();

    const byMonth: Record<string, number> = {};
    const byTag: Record<string, number> = {};
    const byProject: Record<string, number> = {};
    const aiToolsSet = new Set<string>();
    let storageBytes = 0;

    memories.forEach(memory => {
      // Count by month
      const month = memory.date.substring(0, 7);
      byMonth[month] = (byMonth[month] || 0) + 1;

      // Count by tags
      memory.tags.forEach(tag => {
        byTag[tag] = (byTag[tag] || 0) + 1;
        // Extract AI tools from source:xxx tags
        if (tag.startsWith('source:')) {
          aiToolsSet.add(tag.substring(7));
        }
      });

      // Count by project
      if (memory.project) {
        byProject[memory.project] = (byProject[memory.project] || 0) + 1;
      }
    });

    // Calculate storage size
    storageBytes = await this.store.getStorageSize();

    // Get available disk space
    const availableBytes = await this.store.getAvailableDiskSpace();

    return {
      total: memories.length,
      byMonth,
      byTag,
      byProject,
      aiTools: aiToolsSet.size,
      aiToolsList: Array.from(aiToolsSet),
      storageBytes,
      availableBytes,
    };
  }

  /**
   * Generate a unique ID for a memory
   */
  private generateId(date: string): string {
    return date;
  }
}

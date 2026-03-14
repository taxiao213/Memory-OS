import * as fs from 'fs/promises';
import * as path from 'path';
import { Memory, MemoryMetadata, MemoryFilter } from './types.js';
import { parseFrontmatter, stringifyFrontmatter } from '../utils/frontmatter.js';

export class MemoryStore {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  /**
   * Get the file path for a memory
   */
  private getMemoryFilePath(date: string, id: string): string {
    const [year, month] = date.split('-');
    return path.join(this.basePath, year, month, `${date}.md`);
  }

  /**
   * Parse a memory file
   */
  private async parseMemoryFile(filePath: string): Promise<Memory> {
    const content = await fs.readFile(filePath, 'utf-8');
    const { data, body } = parseFrontmatter(content);
    
    const relativePath = path.relative(this.basePath, filePath);
    const id = path.basename(filePath, '.md');
    
    return {
      id,
      date: data.date || id,
      title: this.extractTitle(body),
      content: body.trim(),
      tags: data.tags || [],
      ai_source: data.ai_source,
      project: data.project,
      priority: data.priority,
      created: data.created || new Date().toISOString(),
      updated: data.updated || new Date().toISOString(),
    };
  }

  /**
   * Extract title from markdown content
   */
  private extractTitle(content: string): string {
    const match = content.match(/^#\s+(.+)$/m);
    return match ? match[1].trim() : 'Untitled';
  }

  /**
   * Save a memory
   */
  async save(memory: Memory): Promise<void> {
    const filePath = this.getMemoryFilePath(memory.date, memory.id);
    const dir = path.dirname(filePath);
    
    await fs.mkdir(dir, { recursive: true });
    
    const metadata: MemoryMetadata = {
      date: memory.date,
      tags: memory.tags,
      ai_source: memory.ai_source,
      project: memory.project,
      priority: memory.priority,
    };
    
    const content = stringifyFrontmatter(metadata, `# ${memory.title}\n\n${memory.content}`);
    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Get a memory by ID
   */
  async get(id: string): Promise<Memory | null> {
    try {
      const files = await this.findMemoryFiles();
      const targetFile = files.find(file => path.basename(file, '.md') === id);
      
      if (!targetFile) return null;
      
      return await this.parseMemoryFile(targetFile);
    } catch (error) {
      console.error('Error getting memory:', error);
      return null;
    }
  }

  /**
   * Get all memories
   */
  async getAll(filter?: MemoryFilter): Promise<Memory[]> {
    try {
      const files = await this.findMemoryFiles();
      const memories = await Promise.all(
        files.map(file => this.parseMemoryFile(file))
      );
      
      return this.filterMemories(memories, filter);
    } catch (error) {
      console.error('Error getting memories:', error);
      return [];
    }
  }

  /**
   * Find memory files
   */
  private async findMemoryFiles(): Promise<string[]> {
    const files: string[] = [];
    
    async function walk(dir: string): Promise<void> {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
          await walk(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
          files.push(fullPath);
        }
      }
    }
    
    await walk(this.basePath);
    return files;
  }

  /**
   * Filter memories
   */
  private filterMemories(memories: Memory[], filter?: MemoryFilter): Memory[] {
    if (!filter) return memories;
    
    return memories.filter(memory => {
      if (filter.tags && filter.tags.length > 0) {
        const hasTag = filter.tags.some(tag => memory.tags.includes(tag));
        if (!hasTag) return false;
      }
      
      if (filter.dateFrom && memory.date < filter.dateFrom) {
        return false;
      }
      
      if (filter.dateTo && memory.date > filter.dateTo) {
        return false;
      }
      
      if (filter.project && memory.project !== filter.project) {
        return false;
      }
      
      if (filter.priority && memory.priority !== filter.priority) {
        return false;
      }
      
      return true;
    });
  }

  /**
   * Delete a memory
   */
  async delete(id: string): Promise<boolean> {
    try {
      const files = await this.findMemoryFiles();
      const targetFile = files.find(file => path.basename(file, '.md') === id);
      
      if (!targetFile) return false;
      
      await fs.unlink(targetFile);
      return true;
    } catch (error) {
      console.error('Error deleting memory:', error);
      return false;
    }
  }
}

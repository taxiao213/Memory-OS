import * as fs from 'fs/promises';
import * as path from 'path';
import { Memory, MemoryFilter } from './types.js';
import { parseFrontmatter, stringifyFrontmatter } from '../utils/frontmatter.js';

export class MemoryStore {
  private basePath: string;

  constructor(basePath: string) {
    this.basePath = basePath;
  }

  /**
   * Get the file path for a memory
   */
  private getMemoryFilePath(date: string): string {
    const [year, month] = date.split('-');
    return path.join(this.basePath, year, month, `${date}.md`);
  }

  /**
   * Parse a memory file
   */
  private async parseMemoryFile(filePath: string): Promise<Memory> {
    const content = await fs.readFile(filePath, 'utf-8');
    const { data, body } = parseFrontmatter(content);
    
    const id = path.basename(filePath, '.md');
    
    return {
      id,
      date: data.date || id,
      title: this.extractTitle(body),
      content: body.trim(),
      tags: data.tags || [],
      source: data.source,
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
    const filePath = this.getMemoryFilePath(memory.date);
    const dir = path.dirname(filePath);
    
    await fs.mkdir(dir, { recursive: true });
    
    const metadata: any = {
      date: memory.date,
      tags: memory.tags || [],
    };
    
    if (memory.source) metadata.source = memory.source;
    if (memory.project) metadata.project = memory.project;
    if (memory.priority) metadata.priority = memory.priority;
    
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
   * Only matches files in format: YYYY/MM/YYYY-MM-DD*.md
   */
  private async findMemoryFiles(): Promise<string[]> {
    const files: string[] = [];
    const datePattern = /^\d{4}-\d{2}-\d{2}/; // Matches YYYY-MM-DD

    async function walk(dir: string): Promise<void> {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);

          if (entry.isDirectory()) {
            // Only recurse into directories that look like years (4 digits) or months (2 digits)
            if (/^\d{4}$/.test(entry.name) || /^\d{2}$/.test(entry.name)) {
              await walk(fullPath);
            }
          } else if (entry.isFile() && entry.name.endsWith('.md')) {
            // Only include files that start with a date pattern
            if (datePattern.test(entry.name)) {
              files.push(fullPath);
            }
          }
        }
      } catch {
        // Directory doesn't exist or can't be read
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

  /**
   * Get total storage size in bytes
   */
  async getStorageSize(): Promise<number> {
    try {
      const files = await this.findMemoryFiles();
      let totalSize = 0;

      for (const file of files) {
        try {
          const stats = await fs.stat(file);
          totalSize += stats.size;
        } catch {
          // Skip files that can't be accessed
        }
      }

      return totalSize;
    } catch {
      return 0;
    }
  }

  /**
   * Get available disk space in bytes
   */
  async getAvailableDiskSpace(): Promise<number> {
    try {
      const { execSync } = await import('child_process');
      const platform = process.platform;

      if (platform === 'darwin' || platform === 'linux') {
        const output = execSync(`df -k "${this.basePath}" | tail -1`, { encoding: 'utf-8' });
        const parts = output.trim().split(/\s+/);
        // Available space is in the 4th column (in KB blocks)
        const availableKB = parseInt(parts[3], 10);
        return availableKB * 1024;
      } else if (platform === 'win32') {
        const output = execSync(`wmic logicaldisk where "DeviceID='${this.basePath.charAt(0)}:'" get FreeSpace`, { encoding: 'utf-8' });
        const lines = output.trim().split('\n');
        if (lines.length >= 2) {
          return parseInt(lines[1].trim(), 10);
        }
      }

      return 0;
    } catch {
      return 0;
    }
  }
}

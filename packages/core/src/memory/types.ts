/**
 * Memory types
 */

export interface Memory {
  id: string;
  date: string;
  title: string;
  content: string;
  tags: string[];
  ai_source?: string;
  project?: string;
  priority?: 'low' | 'medium' | 'high';
  created: string;
  updated: string;
}

export interface MemoryMetadata {
  date: string;
  tags: string[];
  ai_source?: string;
  project?: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface MemoryFilter {
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
  project?: string;
  priority?: 'low' | 'medium' | 'high';
}

export interface MemoryQuery {
  query: string;
  filters?: MemoryFilter;
}

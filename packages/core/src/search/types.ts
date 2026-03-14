/**
 * Search types
 */

export interface SearchResult {
  memory: Memory;
  score: number;
  highlights: string[];
}

export interface SearchQuery {
  query: string;
  filters?: SearchFilters;
  limit?: number;
  offset?: number;
}

export interface SearchFilters {
  tags?: string[];
  dateFrom?: string;
  dateTo?: string;
  projects?: string[];
}

export interface SearchSuggestion {
  type: 'tag' | 'project' | 'term';
  value: string;
  count: number;
}

import { Memory } from '../memory/types.js';

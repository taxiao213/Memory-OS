import { Memory } from '../memory/types.js';
import { extractText } from '../utils/markdown.js';

export class SearchEngine {
  /**
   * Search memories by query
   */
  search(memories: Memory[], query: string): Memory[] {
    if (!query.trim()) return memories;
    
    const queryLower = query.toLowerCase();
    const queryTerms = queryLower.split(/\s+/).filter(term => term.length > 0);
    
    return memories
      .map(memory => ({
        memory,
        score: this.calculateRelevance(memory, queryTerms),
      }))
      .filter(result => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(result => result.memory);
  }

  /**
   * Calculate relevance score
   */
  private calculateRelevance(memory: Memory, queryTerms: string[]): number {
    let score = 0;
    
    const titleLower = memory.title.toLowerCase();
    const contentLower = extractText(memory.content).toLowerCase();
    const tagsLower = memory.tags.map(tag => tag.toLowerCase());
    
    queryTerms.forEach(term => {
      // Title match (highest weight)
      if (titleLower.includes(term)) {
        score += 10;
      }
      
      // Tag match (high weight)
      if (tagsLower.some(tag => tag.includes(term))) {
        score += 5;
      }
      
      // Content match (lower weight)
      if (contentLower.includes(term)) {
        score += 1;
      }
      
      // Exact phrase match (bonus)
      if (titleLower === term) {
        score += 20;
      }
    });
    
    // Recent memories get a small boost
    const dateBoost = this.getDateBoost(memory.date);
    score += dateBoost;
    
    return score;
  }

  /**
   * Give a small boost to recent memories
   */
  private getDateBoost(date: string): number {
    const now = new Date();
    const memoryDate = new Date(date);
    const daysDiff = (now.getTime() - memoryDate.getTime()) / (1000 * 60 * 60 * 24);
    
    // Boost decreases with age
    if (daysDiff < 7) return 3;
    if (daysDiff < 30) return 2;
    if (daysDiff < 90) return 1;
    return 0;
  }

  /**
   * Highlight search terms in text
   */
  highlight(text: string, query: string): string {
    const terms = query.split(/\s+/).filter(term => term.length > 0);
    let highlighted = text;
    
    terms.forEach(term => {
      const regex = new RegExp(`(${this.escapeRegex(term)})`, 'gi');
      highlighted = highlighted.replace(regex, '<mark>$1</mark>');
    });
    
    return highlighted;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Get search suggestions
   */
  getSuggestions(memories: Memory[], partialQuery: string): string[] {
    if (partialQuery.length < 2) return [];
    
    const queryLower = partialQuery.toLowerCase();
    const suggestions = new Set<string>();
    
    memories.forEach(memory => {
      // Suggest from tags
      memory.tags.forEach(tag => {
        if (tag.toLowerCase().includes(queryLower)) {
          suggestions.add(tag);
        }
      });
      
      // Suggest from title
      const words = memory.title.split(/\s+/);
      words.forEach(word => {
        if (word.toLowerCase().includes(queryLower)) {
          suggestions.add(word);
        }
      });
    });
    
    return Array.from(suggestions).slice(0, 5);
  }
}

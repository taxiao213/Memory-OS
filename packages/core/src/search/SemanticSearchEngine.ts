import { Memory } from '../memory/types.js';
import { extractText } from '../utils/markdown.js';

/**
 * Simple word similarity calculator
 * Uses a combination of Levenshtein distance and word overlap
 */
function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();
  
  // Exact match
  if (s1 === s2) return 1.0;
  
  // One contains the other
  if (s1.includes(s2) || s2.includes(s1)) return 0.8;
  
  // Word overlap
  const words1 = s1.split(/\s+/);
  const words2 = s2.split(/\s+/);
  const commonWords = words1.filter(w => words2.includes(w));
  
  if (commonWords.length > 0) {
    return 0.5 + (0.3 * commonWords.length / Math.max(words1.length, words2.length));
  }
  
  // Levenshtein distance for short strings
  if (s1.length < 20 && s2.length < 20) {
    const distance = levenshteinDistance(s1, s2);
    const maxLen = Math.max(s1.length, s2.length);
    return maxLen > 0 ? 1 - distance / maxLen : 1.0;
  }
  
  return 0;
}

/**
 * Calculate Levenshtein distance between two strings
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

export class SemanticSearchEngine {
  /**
   * Perform semantic search on memories
   */
  search(memories: Memory[], query: string): Memory[] {
    if (!query.trim()) return memories;
    
    const queryLower = query.toLowerCase();
    const queryTerms = queryLower.split(/\s+/).filter(term => term.length > 0);
    
    return memories
      .map(memory => ({
        memory,
        score: this.calculateSemanticRelevance(memory, query, queryTerms),
      }))
      .filter(result => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(result => result.memory);
  }
  
  /**
   * Calculate semantic relevance score
   */
  private calculateSemanticRelevance(
    memory: Memory, 
    query: string, 
    queryTerms: string[]
  ): number {
    let score = 0;
    
    const titleLower = memory.title.toLowerCase();
    const contentLower = extractText(memory.content).toLowerCase();
    const tagsLower = memory.tags.map(tag => tag.toLowerCase());
    
    // 1. Exact keyword matches (traditional search)
    queryTerms.forEach(term => {
      // Title exact match (highest weight)
      if (titleLower.includes(term)) {
        score += 15;
      }
      
      // Tag exact match
      if (tagsLower.some(tag => tag.includes(term))) {
        score += 8;
      }
      
      // Content exact match
      if (contentLower.includes(term)) {
        score += 3;
      }
    });
    
    // 2. Semantic similarity (fuzzy matching)
    // Title semantic similarity
    const titleSimilarity = calculateSimilarity(memory.title, query);
    if (titleSimilarity > 0.5) {
      score += titleSimilarity * 20;
    }
    
    // Tag semantic similarity
    tagsLower.forEach(tag => {
      const tagSimilarity = calculateSimilarity(tag, query);
      if (tagSimilarity > 0.5) {
        score += tagSimilarity * 10;
      }
      
      // Check against individual query terms
      queryTerms.forEach(term => {
        const termTagSimilarity = calculateSimilarity(tag, term);
        if (termTagSimilarity > 0.6) {
          score += termTagSimilarity * 8;
        }
      });
    });
    
    // 3. Concept matching (check for related concepts in content)
    const concepts = this.extractConcepts(query);
    concepts.forEach(concept => {
      if (contentLower.includes(concept.toLowerCase())) {
        score += 5;
      }
    });
    
    // 4. Recency boost
    const dateBoost = this.getDateBoost(memory.date);
    score += dateBoost;
    
    // 5. Content length boost (longer, more detailed memories get slight boost)
    if (memory.content.length > 200) {
      score += 1;
    }
    
    return score;
  }
  
  /**
   * Extract key concepts from query
   */
  private extractConcepts(query: string): string[] {
    const stopwords = new Set([
      'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
      'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
      'would', 'could', 'should', 'may', 'might', 'must', 'shall',
      'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in',
      'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into',
      'through', 'during', 'before', 'after', 'above', 'below',
      'between', 'under', 'again', 'further', 'then', 'once',
      'and', 'but', 'or', 'nor', 'so', 'yet', 'both', 'either',
      'neither', 'not', 'only', 'own', 'same', 'than', 'too',
      'very', 'just', 'also', 'now', 'here', 'there', 'when',
      'where', 'why', 'how', 'all', 'each', 'every', 'both',
      'few', 'more', 'most', 'other', 'some', 'such', 'no',
      'any', 'this', 'that', 'these', 'those', 'what', 'which',
      'who', 'whom', 'whose', 'i', 'you', 'he', 'she', 'it',
      'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my',
      'your', 'his', 'its', 'our', 'their', 'mine', 'yours',
      'hers', 'ours', 'theirs', 'myself', 'yourself', 'himself',
      'herself', 'itself', 'ourselves', 'themselves'
    ]);
    
    const words = query.toLowerCase().split(/\W+/).filter(word => 
      word.length > 2 && !stopwords.has(word)
    );
    
    return words;
  }
  
  /**
   * Give a small boost to recent memories
   */
  private getDateBoost(date: string): number {
    const now = new Date();
    const memoryDate = new Date(date);
    const daysDiff = (now.getTime() - memoryDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysDiff < 1) return 5;      // Today
    if (daysDiff < 3) return 4;      // Last 3 days
    if (daysDiff < 7) return 3;      // This week
    if (daysDiff < 30) return 2;     // This month
    if (daysDiff < 90) return 1;     // Last 3 months
    return 0;
  }
  
  /**
   * Get search suggestions with semantic matching
   */
  getSuggestions(memories: Memory[], partialQuery: string): string[] {
    if (partialQuery.length < 2) return [];
    
    const queryLower = partialQuery.toLowerCase();
    const suggestions = new Set<string>();
    
    memories.forEach(memory => {
      // Suggest from tags with semantic matching
      memory.tags.forEach(tag => {
        const similarity = calculateSimilarity(tag.toLowerCase(), queryLower);
        if (similarity > 0.4 || tag.toLowerCase().includes(queryLower)) {
          suggestions.add(tag);
        }
      });
      
      // Suggest from title words
      const words = memory.title.split(/\s+/);
      words.forEach(word => {
        const similarity = calculateSimilarity(word.toLowerCase(), queryLower);
        if (similarity > 0.4 || word.toLowerCase().includes(queryLower)) {
          suggestions.add(word);
        }
      });
    });
    
    return Array.from(suggestions).slice(0, 10);
  }
  
  /**
   * Find related memories
   */
  findRelated(memories: Memory[], targetMemory: Memory, limit: number = 5): Memory[] {
    return memories
      .filter(m => m.id !== targetMemory.id)
      .map(memory => ({
        memory,
        score: this.calculateMemorySimilarity(memory, targetMemory),
      }))
      .filter(result => result.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(result => result.memory);
  }
  
  /**
   * Calculate similarity between two memories
   */
  private calculateMemorySimilarity(memory1: Memory, memory2: Memory): number {
    let score = 0;
    
    // Tag overlap
    const tags1 = memory1.tags.map(t => t.toLowerCase());
    const tags2 = memory2.tags.map(t => t.toLowerCase());
    const commonTags = tags1.filter(t => tags2.includes(t));
    if (commonTags.length > 0) {
      score += 0.3 * commonTags.length / Math.max(tags1.length, tags2.length);
    }
    
    // Title similarity
    const titleSimilarity = calculateSimilarity(memory1.title, memory2.title);
    score += titleSimilarity * 0.4;
    
    // Content similarity (sample first 500 chars)
    const content1 = extractText(memory1.content).substring(0, 500).toLowerCase();
    const content2 = extractText(memory2.content).substring(0, 500).toLowerCase();
    const contentSimilarity = calculateSimilarity(content1, content2);
    score += contentSimilarity * 0.3;
    
    return score;
  }
}

/**
 * Knowledge types
 */

export interface KnowledgeNode {
  id: string;
  title: string;
  file: string;
  type: 'concept' | 'tool' | 'person' | 'event' | 'topic';
  category?: string;
  tags: string[];
  created: string;
  updated: string;
}

export interface KnowledgeEdge {
  from: string;
  to: string;
  relation: string;
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  created: string;
  updated: string;
  related?: string[];
}

export interface KnowledgeFilter {
  category?: string;
  tags?: string[];
  type?: 'concept' | 'tool' | 'person' | 'event' | 'topic';
}

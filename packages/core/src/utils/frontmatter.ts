import matter from 'gray-matter';

/**
 * Parse frontmatter from markdown content
 */
export function parseFrontmatter<T = Record<string, any>>(content: string): { data: T; body: string } {
  const result = matter(content);
  return {
    data: result.data as T,
    body: result.content,
  };
}

/**
 * Add frontmatter to markdown content
 */
export function stringifyFrontmatter(data: Record<string, any>, content: string): string {
  return matter.stringify(content, data);
}

/**
 * Extract tags from markdown content
 */
export function extractTags(content: string): string[] {
  const tagMatch = content.match(/tags:\s*\[(.*?)\]/);
  if (!tagMatch) return [];
  
  return tagMatch[1]
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0);
}

/**
 * Extract title from markdown content
 */
export function extractTitle(content: string): string {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : 'Untitled';
}

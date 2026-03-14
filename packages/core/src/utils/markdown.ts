/**
 * Parse markdown to HTML (placeholder implementation)
 */
export function parseMarkdown(markdown: string): string {
  // Simple markdown parsing - in production, use a library like 'marked'
  return markdown
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*)\*/gim, '<em>$1</em>')
    .replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2">$1</a>')
    .replace(/`(.*?)`/gim, '<code>$1</code>')
    .replace(/\n/gim, '<br>');
}

/**
 * Extract plain text from markdown
 */
export function extractText(markdown: string): string {
  return markdown
    .replace(/^[#\-*]+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

/**
 * Get word count from markdown
 */
export function getWordCount(markdown: string): number {
  const text = extractText(markdown);
  return text.split(/\s+/).filter(word => word.length > 0).length;
}

/**
 * Get reading time in minutes
 */
export function getReadingTime(markdown: string): number {
  const wordsPerMinute = 200;
  const wordCount = getWordCount(markdown);
  return Math.ceil(wordCount / wordsPerMinute);
}

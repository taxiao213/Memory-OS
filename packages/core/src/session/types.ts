/**
 * Session types for unified session sync across AI agents
 */

/**
 * Supported AI agent types
 * Add new agents here as they are implemented
 */
export type AgentType =
  | 'claude-code'
  | 'gemini'
  | 'trae'
  | 'codex'
  | 'codebuddy'
  | 'cursor'
  | 'opencode';

/**
 * Unified session format
 * All agent-specific session formats are converted to this format
 */
export interface UnifiedSession {
  id: string;
  agent: AgentType;
  startTime: string;
  endTime?: string;
  project?: string;
  workspace?: string;
  title?: string;
  messages: UnifiedMessage[];
  metadata?: SessionMetadata;
}

/**
 * Unified message format
 */
export interface UnifiedMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp?: string;
}

/**
 * Session metadata
 */
export interface SessionMetadata {
  toolCalls?: ToolCall[];
  codeSnippets?: CodeSnippet[];
  files?: FileReference[];
  tokensUsed?: number;
}

/**
 * Tool call record
 */
export interface ToolCall {
  name: string;
  arguments?: Record<string, unknown>;
  result?: string;
  timestamp?: string;
}

/**
 * Code snippet extracted from session
 */
export interface CodeSnippet {
  language: string;
  code: string;
  filename?: string;
}

/**
 * File reference (read/write/edit operations)
 */
export interface FileReference {
  path: string;
  action: 'read' | 'write' | 'edit';
}

/**
 * Request to import a session
 */
export interface SessionImportRequest {
  agent: AgentType;
  transcriptPath: string;
  sessionId?: string;
  workspace?: string;
}

/**
 * Result of a session import operation
 */
export interface SessionImportResult {
  success: boolean;
  sessionId?: string;
  memoryId?: string;
  error?: string;
}

/**
 * Sync status for an agent
 */
export interface SessionSyncStatus {
  agent: AgentType;
  lastSync?: string;
  sessionCount: number;
  status: 'active' | 'inactive' | 'error';
  error?: string;
}

/**
 * Discovered session (not yet imported)
 */
export interface DiscoveredSession {
  id: string;
  agent: AgentType;
  path: string;
  timestamp: string;
  project?: string;
  workspace?: string;
  imported: boolean;
}

/**
 * Result of a batch import operation
 */
export interface ImportResult {
  total: number;
  imported: number;
  skipped: number;
  errors: string[];
  sessions: Array<{
    id: string;
    memoryId?: string;
    status: 'imported' | 'skipped' | 'error';
    error?: string;
  }>;
}

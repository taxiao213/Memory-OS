/**
 * Claude Code session parser
 *
 * Parses session JSONL files from Claude Code CLI
 */

import fs from 'fs';
import path from 'path';
import {
  UnifiedSession,
  UnifiedMessage,
  SessionMetadata,
  ToolCall,
  FileReference
} from '@memory-os/core';

export interface ClaudeCodeEntry {
  type: string;
  uuid?: string;
  timestamp?: string;
  parentUuid?: string;
  sessionId?: string;
  cwd?: string;
  message?: {
    role: string;
    content: string | ContentBlock[];
  };
}

export interface ContentBlock {
  type: 'thinking' | 'text' | 'tool_use' | 'tool_result';
  text?: string;
  thinking?: string;
  name?: string;
  input?: Record<string, unknown>;
  content?: string | ContentBlock[];
}

export class ClaudeCodeParser {
  parse(transcriptPath: string): UnifiedSession | null {
    if (!fs.existsSync(transcriptPath)) return null;

    const content = fs.readFileSync(transcriptPath, 'utf-8');
    const lines = content.trim().split('\n');

    const messages: UnifiedMessage[] = [];
    const toolCalls: ToolCall[] = [];
    const files: FileReference[] = [];

    let startTime: string | undefined;
    let endTime: string | undefined;
    let title: string | undefined;
    let sessionId: string | undefined;
    let cwd: string | undefined;

    for (const line of lines) {
      if (!line.trim()) continue;

      try {
        const entry: ClaudeCodeEntry = JSON.parse(line);

        if (entry.timestamp) {
          // Convert UTC timestamp to local time for accurate date
          const localDate = new Date(entry.timestamp);
          const year = localDate.getFullYear();
          const month = String(localDate.getMonth() + 1).padStart(2, '0');
          const day = String(localDate.getDate()).padStart(2, '0');
          const hours = String(localDate.getHours()).padStart(2, '0');
          const minutes = String(localDate.getMinutes()).padStart(2, '0');
          const seconds = String(localDate.getSeconds()).padStart(2, '0');
          const ms = String(localDate.getMilliseconds()).padStart(3, '0');
          const localISO = `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${ms}`;

          if (!startTime || localISO < startTime) startTime = localISO;
          if (!endTime || localISO > endTime) endTime = localISO;
        }

        if (!sessionId && entry.sessionId) sessionId = entry.sessionId;
        if (!cwd && entry.cwd) cwd = entry.cwd;

        switch (entry.type) {
          case 'user':
            this.parseUserEntry(entry, messages, title, (t) => { if (!title) title = t; });
            break;
          case 'assistant':
            this.parseAssistantEntry(entry, messages, toolCalls, files);
            break;
        }
      } catch { /* skip */ }
    }

    if (!sessionId) sessionId = path.basename(transcriptPath, '.jsonl');

    const filteredMessages = messages.filter(m => m.content.trim());
    if (filteredMessages.length === 0) return null;

    const metadata: SessionMetadata = {
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
      files: files.length > 0 ? files : undefined,
    };

    return {
      id: sessionId,
      agent: 'claude-code',
      startTime: startTime || new Date().toISOString(),
      endTime,
      project: cwd ? path.basename(cwd) : undefined,
      workspace: cwd,
      title: title || 'Claude Code Session',
      messages: filteredMessages,
      metadata,
    };
  }

  private parseUserEntry(entry: ClaudeCodeEntry, messages: UnifiedMessage[], currentTitle: string | undefined, setTitle: (t: string) => void): void {
    if (!entry.message) return;

    const content = entry.message.content;

    if (typeof content === 'string') {
      messages.push({ role: 'user', content, timestamp: entry.timestamp });
      if (!currentTitle && content.length > 0) setTitle(content.substring(0, 100));
    } else if (Array.isArray(content)) {
      const textParts: string[] = [];
      for (const block of content) {
        if (block.type === 'text' && block.text) textParts.push(block.text);
      }
      if (textParts.length > 0) {
        messages.push({ role: 'user', content: textParts.join('\n'), timestamp: entry.timestamp });
        if (!currentTitle) setTitle(textParts[0].substring(0, 100));
      }
    }
  }

  private parseAssistantEntry(entry: ClaudeCodeEntry, messages: UnifiedMessage[], toolCalls: ToolCall[], files: FileReference[]): void {
    if (!entry.message || !entry.message.content) return;

    const content = entry.message.content;
    if (!Array.isArray(content)) {
      messages.push({ role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content), timestamp: entry.timestamp });
      return;
    }

    const textParts: string[] = [];
    const thinkingParts: string[] = [];

    for (const block of content) {
      if (block.type === 'text' && block.text) textParts.push(block.text);
      else if (block.type === 'thinking' && block.thinking) thinkingParts.push(block.thinking);
      else if (block.type === 'tool_use' && block.name) {
        toolCalls.push({ name: block.name, arguments: block.input, timestamp: entry.timestamp });
        this.trackFileOperation(block.name, block.input, files);
      }
    }

    const messageContent: string[] = [];
    if (thinkingParts.length > 0) messageContent.push('<details>\n<summary>Thinking</summary>\n\n' + thinkingParts.join('\n\n') + '\n\n</details>');
    if (textParts.length > 0) messageContent.push(textParts.join('\n\n'));

    if (messageContent.length > 0) {
      messages.push({ role: 'assistant', content: messageContent.join('\n\n'), timestamp: entry.timestamp });
    }
  }

  private trackFileOperation(toolName: string, input: Record<string, unknown> | undefined, files: FileReference[]): void {
    if (!input) return;
    if (toolName === 'Read' && input.file_path) files.push({ path: input.file_path as string, action: 'read' });
    else if (toolName === 'Edit' && input.file_path) files.push({ path: input.file_path as string, action: 'edit' });
    else if (toolName === 'Write' && input.file_path) files.push({ path: input.file_path as string, action: 'write' });
  }

  static findAllSessions(basePath?: string): string[] {
    const claudeDir = basePath || path.join(process.env.HOME || '', '.claude', 'projects');
    if (!fs.existsSync(claudeDir)) return [];

    const sessions: string[] = [];
    const scanDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) scanDir(fullPath);
        else if (entry.name.endsWith('.jsonl') && entry.name !== 'transcript.jsonl') sessions.push(fullPath);
      }
    };
    scanDir(claudeDir);
    return sessions;
  }

  static getProjectName(sessionPath: string): string | undefined {
    const parts = sessionPath.split(path.sep);
    const projectsIndex = parts.lastIndexOf('projects');
    if (projectsIndex >= 0 && parts.length > projectsIndex + 1) {
      const projectHash = parts[projectsIndex + 1];
      try {
        const decoded = projectHash.replace(/^-/, '').replace(/-/g, '/');
        return decoded.split('/').pop() || projectHash;
      } catch { return projectHash; }
    }
    return undefined;
  }
}

export default ClaudeCodeParser;

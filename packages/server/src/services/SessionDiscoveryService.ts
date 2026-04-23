/**
 * Session Discovery Service
 */

import fs from 'fs';
import path from 'path';
import { MemoryManager, AgentType, UnifiedSession } from '@memory-os/core';
import { ClaudeCodeParser } from '../parsers/ClaudeCodeParser.js';

export interface DiscoveredSession {
  id: string;
  agent: AgentType;
  path: string;
  timestamp: string;
  project?: string;
  imported: boolean;
}

export interface ImportResult {
  total: number;
  imported: number;
  skipped: number;
  errors: string[];
}

export class SessionDiscoveryService {
  private memoryManager: MemoryManager;
  private importedSessionsPath: string;
  private deletedSessionsPath: string;
  private importedSessions: Set<string>;
  private deletedSessions: Set<string>;

  constructor(options: { memoryManager: MemoryManager; importedSessionsPath?: string }) {
    this.memoryManager = options.memoryManager;
    const baseDir = path.dirname(options.importedSessionsPath || path.join(process.cwd(), '.memoryos', 'imported-sessions.json'));
    this.importedSessionsPath = path.join(baseDir, 'imported-sessions.json');
    this.deletedSessionsPath = path.join(baseDir, 'deleted-sessions.json');
    this.importedSessions = new Set();
    this.deletedSessions = new Set();
    this.loadImportedSessions();
    this.loadDeletedSessions();
  }

  private loadImportedSessions(): void {
    try {
      if (fs.existsSync(this.importedSessionsPath)) {
        const data = fs.readFileSync(this.importedSessionsPath, 'utf-8');
        this.importedSessions = new Set(JSON.parse(data).sessions || []);
      }
    } catch (error) {
      console.error('[SessionDiscovery] Failed to load imported sessions:', error);
    }
  }

  private loadDeletedSessions(): void {
    try {
      if (fs.existsSync(this.deletedSessionsPath)) {
        const data = fs.readFileSync(this.deletedSessionsPath, 'utf-8');
        this.deletedSessions = new Set(JSON.parse(data).sessions || []);
      }
    } catch (error) {
      console.error('[SessionDiscovery] Failed to load deleted sessions:', error);
    }
  }

  private saveImportedSessions(): void {
    try {
      const dir = path.dirname(this.importedSessionsPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.importedSessionsPath, JSON.stringify({
        sessions: Array.from(this.importedSessions),
        lastUpdated: new Date().toISOString(),
      }, null, 2), 'utf-8');
    } catch (error) {
      console.error('[SessionDiscovery] Failed to save imported sessions:', error);
    }
  }

  private saveDeletedSessions(): void {
    try {
      const dir = path.dirname(this.deletedSessionsPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.deletedSessionsPath, JSON.stringify({
        sessions: Array.from(this.deletedSessions),
        lastUpdated: new Date().toISOString(),
      }, null, 2), 'utf-8');
    } catch (error) {
      console.error('[SessionDiscovery] Failed to save deleted sessions:', error);
    }
  }

  async discoverSessions(agent: AgentType): Promise<DiscoveredSession[]> {
    if (agent !== 'claude-code') return [];

    const basePath = path.join(process.env.HOME || '', '.claude', 'projects');
    if (!fs.existsSync(basePath)) return [];

    const sessions: DiscoveredSession[] = [];
    const scanDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) scanDir(fullPath);
        else if (entry.name.endsWith('.jsonl')) {
          const stats = fs.statSync(fullPath);
          const sessionId = path.basename(entry.name, '.jsonl');
          sessions.push({
            id: sessionId,
            agent: 'claude-code',
            path: fullPath,
            timestamp: stats.mtime.toISOString(),
            project: ClaudeCodeParser.getProjectName(fullPath),
            imported: this.importedSessions.has(`claude-code:${sessionId}`),
          });
        }
      }
    };
    scanDir(basePath);
    return sessions.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  async importAll(agent: AgentType): Promise<ImportResult> {
    const result: ImportResult = { total: 0, imported: 0, skipped: 0, errors: [] };
    const sessions = await this.discoverSessions(agent);
    result.total = sessions.length;

    for (const session of sessions) {
      // 跳过已删除的会话
      if (this.deletedSessions.has(`${agent}:${session.id}`)) {
        result.skipped++;
        continue;
      }

      if (session.imported) { result.skipped++; continue; }

      try {
        await this.importSession(session);
        this.importedSessions.add(`${agent}:${session.id}`);
        result.imported++;
      } catch (error) {
        result.errors.push(`${session.id}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    this.saveImportedSessions();
    return result;
  }

  async importSession(session: DiscoveredSession): Promise<string> {
    const parsedSession = new ClaudeCodeParser().parse(session.path);
    if (!parsedSession) throw new Error('Failed to parse session');

    const memoryContent = this.generateMemoryContent(parsedSession);
    const dateStr = parsedSession.startTime.split('T')[0];
    const sessionIdShort = parsedSession.id.substring(0, 8);
    const uniqueDate = `${dateStr}-${sessionIdShort}`;

    const memory = await this.memoryManager.create({
      date: uniqueDate,
      title: parsedSession.title || `${session.agent} Session`,
      content: memoryContent,
      tags: [`source:${session.agent}`, 'session', 'auto-import', `session:${parsedSession.id}`],
      project: session.project,
      priority: 'medium',
    });

    return memory.id;
  }

  // 标记会话为已删除
  markSessionAsDeleted(agent: AgentType, sessionId: string): void {
    const key = `${agent}:${sessionId}`;
    this.deletedSessions.add(key);
    // 从已导入列表中移除
    this.importedSessions.delete(key);
    this.saveDeletedSessions();
    this.saveImportedSessions();
  }

  // 从记忆的 tags 中提取 session ID
  extractSessionIdFromTags(tags: string[]): { agent: string; sessionId: string } | null {
    for (const tag of tags) {
      if (tag.startsWith('session:')) {
        const sessionId = tag.substring(8);
        // 查找 source 标签
        let agent = 'claude-code';
        for (const t of tags) {
          if (t.startsWith('source:')) {
            agent = t.substring(7);
            break;
          }
        }
        return { agent, sessionId };
      }
    }
    return null;
  }

  private generateMemoryContent(session: UnifiedSession): string {
    const parts: string[] = [];
    parts.push('## Session Info');
    parts.push(`- **Agent**: ${session.agent}`);
    parts.push(`- **Session ID**: ${session.id}`);
    parts.push(`- **Start Time**: ${session.startTime}`);
    if (session.endTime) parts.push(`- **End Time**: ${session.endTime}`);
    if (session.workspace) parts.push(`- **Workspace**: ${session.workspace}`);
    parts.push('');

    parts.push('## Conversation');
    parts.push('');
    for (const msg of session.messages) {
      const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : '';
      const label = msg.role === 'user' ? 'User' : 'Assistant';
      parts.push(`### ${label}${time ? ` (${time})` : ''}`);
      parts.push('');
      parts.push(msg.content);
      parts.push('');
    }

    if (session.metadata?.toolCalls?.length) {
      parts.push('## Tool Calls');
      const counts: Record<string, number> = {};
      for (const tc of session.metadata.toolCalls) counts[tc.name] = (counts[tc.name] || 0) + 1;
      for (const [name, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) parts.push(`- ${name}: ${count}`);
      parts.push('');
    }

    if (session.metadata?.files?.length) {
      parts.push('## Files Touched');
      const unique = [...new Set(session.metadata.files.map(f => f.path))];
      for (const file of unique.slice(0, 20)) parts.push(`- ${file}`);
      parts.push('');
    }

    return parts.join('\n');
  }

  getImportedCount(): number { return this.importedSessions.size; }

  // 清除所有导入记录
  clearImportedSessions(): void {
    this.importedSessions.clear();
    this.deletedSessions.clear();
    this.saveImportedSessions();
    this.saveDeletedSessions();
  }
}

export default SessionDiscoveryService;

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';
import { MemoryManager, AgentType } from '@memory-os/core';
import { SessionDiscoveryService } from './services/SessionDiscoveryService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '50mb' })); // 增加请求体大小限制

// Initialize memory manager with path to monorepo root
const monorepoRoot = path.resolve(__dirname, '..', '..', '..');
const memoryManager = new MemoryManager(monorepoRoot);

// Initialize session discovery service
const importedSessionsPath = path.join(monorepoRoot, '.memoryos', 'imported-sessions.json');
const sessionDiscoveryService = new SessionDiscoveryService({ memoryManager, importedSessionsPath });

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============== Memories API ==============

app.get('/api/memories', async (_req, res) => {
  try {
    const memories = await memoryManager.getAll();
    res.json(memories);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get memories' });
  }
});

app.get('/api/memories/:id', async (req, res) => {
  try {
    const memory = await memoryManager.get(req.params.id);
    if (!memory) {
      return res.status(404).json({ error: 'Memory not found' });
    }
    res.json(memory);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get memory' });
  }
});

app.post('/api/memories', async (req, res) => {
  try {
    const memory = await memoryManager.create(req.body);
    res.status(201).json(memory);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create memory' });
  }
});

app.put('/api/memories/:id', async (req, res) => {
  try {
    const memory = await memoryManager.update(req.params.id, req.body);
    if (!memory) {
      return res.status(404).json({ error: 'Memory not found' });
    }
    res.json(memory);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update memory' });
  }
});

app.delete('/api/memories/:id', async (req, res) => {
  try {
    const deleted = await memoryManager.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Memory not found' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete memory' });
  }
});

// Search endpoint
app.get('/api/search', async (req, res) => {
  try {
    const { q, tags } = req.query;
    const memories = await memoryManager.search({
      query: q as string,
      filters: tags ? { tags: (tags as string).split(',') } : undefined,
    });
    res.json(memories);
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// Stats endpoint
app.get('/api/stats', async (_req, res) => {
  try {
    const stats = await memoryManager.getStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// ============== Session Sync API ==============

// Discover sessions
app.get('/api/sessions/discover', async (req, res) => {
  try {
    const agent = (req.query.agent as AgentType) || 'claude-code';
    const sessions = await sessionDiscoveryService.discoverSessions(agent);
    res.json({
      agent,
      total: sessions.length,
      imported: sessions.filter(s => s.imported).length,
      sessions,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to discover sessions' });
  }
});

// Import all sessions
app.post('/api/sessions/import-all', async (req, res) => {
  try {
    const agent = (req.body.agent as AgentType) || 'claude-code';
    const result = await sessionDiscoveryService.importAll(agent);
    res.json({ agent, ...result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to import sessions' });
  }
});

// Manual sync (refresh button)
app.post('/api/sessions/sync', async (req, res) => {
  try {
    const agent = (req.body.agent as AgentType) || 'claude-code';
    const result = await sessionDiscoveryService.importAll(agent);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ error: 'Failed to sync sessions' });
  }
});

// Session status
app.get('/api/sessions/status', (_req, res) => {
  res.json([{
    agent: 'claude-code',
    sessionCount: sessionDiscoveryService.getImportedCount(),
    status: 'active',
  }]);
});

// Mark session as deleted (to prevent re-import on sync)
app.post('/api/sessions/mark-deleted', (req, res) => {
  try {
    const { agent, sessionId } = req.body;
    if (!agent || !sessionId) {
      return res.status(400).json({ error: 'Missing agent or sessionId' });
    }
    sessionDiscoveryService.markSessionAsDeleted(agent, sessionId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark session as deleted' });
  }
});

// Clear all data (memories and session records)
app.post('/api/data/clear', async (_req, res) => {
  try {
    // Delete all memory files
    const memories = await memoryManager.getAll();
    for (const memory of memories) {
      await memoryManager.delete(memory.id);
    }

    // Clear imported sessions record
    const importedPath = path.join(monorepoRoot, '.memoryos', 'imported-sessions.json');
    if (fs.existsSync(importedPath)) {
      fs.unlinkSync(importedPath);
    }

    // Clear deleted sessions record
    const deletedPath = path.join(monorepoRoot, '.memoryos', 'deleted-sessions.json');
    if (fs.existsSync(deletedPath)) {
      fs.unlinkSync(deletedPath);
    }

    // 清除内存中的导入记录
    sessionDiscoveryService.clearImportedSessions();

    res.json({ success: true, deletedCount: memories.length });
  } catch (error) {
    console.error('Failed to clear data:', error);
    res.status(500).json({ error: 'Failed to clear data' });
  }
});

// ============== Obsidian API ==============

// Test connection - check if folder exists
app.post('/api/obsidian/test', (req, res) => {
  try {
    const { path: obsidianPath } = req.body;
    if (!obsidianPath) {
      return res.status(400).json({ success: false, error: 'Path is required' });
    }

    // Resolve relative path
    const resolvedPath = path.isAbsolute(obsidianPath)
      ? obsidianPath
      : path.resolve(monorepoRoot, obsidianPath);

    if (fs.existsSync(resolvedPath)) {
      const stats = fs.statSync(resolvedPath);
      if (stats.isDirectory()) {
        // Check if it's an Obsidian vault (has .obsidian folder)
        const isObsidianVault = fs.existsSync(path.join(resolvedPath, '.obsidian'));
        res.json({ success: true, exists: true, isObsidianVault });
      } else {
        res.json({ success: false, error: 'Path is not a directory' });
      }
    } else {
      res.json({ success: false, error: 'Folder does not exist' });
    }
  } catch (error) {
    console.error('Failed to test connection:', error);
    res.status(500).json({ success: false, error: 'Failed to test connection' });
  }
});

// Sync memories to Obsidian (export)
app.post('/api/obsidian/sync', async (req, res) => {
  try {
    const { path: obsidianPath, memories } = req.body;
    if (!obsidianPath || !memories) {
      return res.status(400).json({ success: false, error: 'Path and memories are required' });
    }

    const resolvedPath = path.isAbsolute(obsidianPath)
      ? obsidianPath
      : path.resolve(monorepoRoot, obsidianPath);

    if (!fs.existsSync(resolvedPath)) {
      return res.json({ success: false, error: 'Folder does not exist' });
    }

    // Create MemoryOS subfolder
    const memoryOSPath = path.join(resolvedPath, 'MemoryOS');
    if (!fs.existsSync(memoryOSPath)) {
      fs.mkdirSync(memoryOSPath, { recursive: true });
    }

    // 扫描现有文件，构建内容哈希映射
    const existingHashSet = new Set<string>();
    const scanDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.name.startsWith('.')) continue;
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.name.endsWith('.md')) {
          try {
            const fileContent = fs.readFileSync(fullPath, 'utf-8');
            // 提取body内容（去除frontmatter）
            const frontmatterMatch = fileContent.match(/^---\n[\s\S]*?\n---\n([\s\S]*)$/);
            const bodyContent = frontmatterMatch ? frontmatterMatch[1].trim() : fileContent.trim();
            const hash = crypto.createHash('md5').update(bodyContent).digest('hex');
            existingHashSet.add(hash);
          } catch (e) {
            // ignore
          }
        }
      }
    };
    scanDir(memoryOSPath);

    let synced = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const memory of memories) {
      try {
        const memoryContent = memory.content || '';

        // 计算内容哈希（memory.content 已包含 # title\n\n 前缀）
        const contentHash = crypto.createHash('md5').update(memoryContent).digest('hex');

        // 检查是否已存在相同内容的文件
        if (existingHashSet.has(contentHash)) {
          skipped++;
          continue;
        }

        const dateStr = memory.date || new Date().toISOString().split('T')[0];
        const titleSlug = (memory.title || 'untitled')
          .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-')
          .substring(0, 30);
        const fileName = `${dateStr}-${titleSlug}.md`;
        const filePath = path.join(memoryOSPath, fileName);

        // Generate markdown content
        const content = `---
title: ${memory.title || 'Untitled'}
date: ${dateStr}
tags: ${memory.tags?.join(', ') || ''}
project: ${memory.project || ''}
hash: ${contentHash}
---

${memoryContent}
`;

        fs.writeFileSync(filePath, content, 'utf-8');

        // 将新哈希加入集合
        existingHashSet.add(contentHash);
        synced++;
      } catch (err) {
        errors.push(memory.id);
      }
    }

    res.json({ success: true, synced, skipped, total: memories.length, errors });
  } catch (error) {
    console.error('Failed to sync to Obsidian:', error);
    res.status(500).json({ success: false, error: 'Failed to sync to Obsidian' });
  }
});

// Import from Obsidian
app.post('/api/obsidian/import', async (req, res) => {
  try {
    const { path: obsidianPath } = req.body;
    if (!obsidianPath) {
      return res.status(400).json({ success: false, error: 'Path is required' });
    }

    const resolvedPath = path.isAbsolute(obsidianPath)
      ? obsidianPath
      : path.resolve(monorepoRoot, obsidianPath);

    if (!fs.existsSync(resolvedPath)) {
      return res.json({ success: false, error: 'Folder does not exist' });
    }

    // 获取现有记忆，构建内容哈希映射
    // 注意：m.content 已包含 # title\n\n 前缀（由 MemoryStore.save() 添加）
    const existingMemories = await memoryManager.getAll();
    const hashSet = new Set<string>();
    for (const m of existingMemories) {
      // 直接使用 m.content 计算哈希
      const hash = crypto.createHash('md5').update(m.content || '').digest('hex');
      hashSet.add(hash);
    }

    // 递归扫描所有 .md 文件
    const mdFiles: string[] = [];
    const scanDir = (dir: string) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        // 跳过 .obsidian 等隐藏目录
        if (entry.name.startsWith('.')) continue;
        if (entry.isDirectory()) {
          scanDir(fullPath);
        } else if (entry.name.endsWith('.md')) {
          mdFiles.push(fullPath);
        }
      }
    };
    scanDir(resolvedPath);

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const filePath of mdFiles) {
      try {
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const fileName = path.basename(filePath);

        // Parse frontmatter and extract body content
        const frontmatterMatch = fileContent.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
        let bodyContent: string;
        let title: string;
        let dateStr: string;
        let parsedTags: string[];
        let project: string | undefined;

        if (frontmatterMatch) {
          const frontmatter = frontmatterMatch[1];
          bodyContent = frontmatterMatch[2].trim();

          // Parse frontmatter fields
          const titleMatch = frontmatter.match(/title:\s*(.+)/);
          const dateMatch = frontmatter.match(/date:\s*(.+)/);
          const tagsMatch = frontmatter.match(/tags:\s*(.+)/);
          const projectMatch = frontmatter.match(/project:\s*(.+)/);

          title = titleMatch ? titleMatch[1].trim() : fileName.replace('.md', '');
          dateStr = dateMatch ? dateMatch[1].trim() : new Date().toISOString().split('T')[0];
          parsedTags = tagsMatch
            ? tagsMatch[1].split(',').map((t: string) => t.trim()).filter(Boolean)
            : ['Obsidian'];
          project = projectMatch ? projectMatch[1].trim() : undefined;
        } else {
          bodyContent = fileContent.trim();
          title = fileName.replace('.md', '');
          dateStr = new Date().toISOString().split('T')[0];
          parsedTags = ['Obsidian'];
        }

        // 计算内容哈希用于去重
        // bodyContent 可能已包含标题（从 Obsidian 导入），也可能没有标题
        // 统一处理：确保格式与 memory.content 一致
        let contentForHash: string;
        let pureContent: string; // 纯内容（不含标题）

        if (bodyContent.startsWith('# ')) {
          // 已包含标题，提取纯内容
          const titleMatch = bodyContent.match(/^#\s+.+\n\n([\s\S]*)$/);
          pureContent = titleMatch ? titleMatch[1] : bodyContent;
          contentForHash = bodyContent;
        } else {
          // 不包含标题
          pureContent = bodyContent;
          contentForHash = `# ${title}\n\n${bodyContent}`;
        }
        const contentHash = crypto.createHash('md5').update(contentForHash).digest('hex');

        // 检查是否已存在相同内容的记忆
        if (hashSet.has(contentHash)) {
          skipped++;
          continue;
        }

        // 创建新记忆
        const sessionIdShort = Date.now().toString(36).substring(0, 8);
        const uniqueDate = `${dateStr}-${sessionIdShort}`;

        await memoryManager.create({
          date: uniqueDate,
          title,
          content: pureContent, // 传入纯内容，MemoryStore.save() 会添加标题
          tags: [...parsedTags, `hash:${contentHash}`],
          project,
          priority: 'medium',
        });

        // 将新哈希加入集合，防止同一次导入重复
        hashSet.add(contentHash);
        imported++;
      } catch (err) {
        errors.push(path.basename(filePath));
      }
    }

    res.json({ success: true, imported, skipped, total: mdFiles.length, errors });
  } catch (error) {
    console.error('Failed to import from Obsidian:', error);
    res.status(500).json({ success: false, error: 'Failed to import from Obsidian' });
  }
});

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 MemoryOS Server running on port ${PORT}`);

  // Auto-import on first run
  if (sessionDiscoveryService.getImportedCount() === 0) {
    console.log('First run, importing historical sessions...');
    const result = await sessionDiscoveryService.importAll('claude-code');
    console.log(`Imported ${result.imported} sessions`);
  }
});

export default app;

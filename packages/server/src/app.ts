import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { MemoryManager } from '@memory-os/core';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(helmet());
app.use(compression());
app.use(express.json());

// Initialize memory manager
const memoryManager = new MemoryManager(process.cwd());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Memories routes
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

// Start server
app.listen(PORT, () => {
  console.log(`🚀 MemoryOS Server running on port ${PORT}`);
});

export default app;

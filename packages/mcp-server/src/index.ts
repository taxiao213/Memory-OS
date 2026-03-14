/**
 * MemoryOS MCP Server
 * 
 * Model Context Protocol server for integrating with AI tools
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { MemoryManager } from '@memory-os/core';

const memoryManager = new MemoryManager(process.cwd());

const server = new Server(
  {
    name: 'memory-os',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'create_memory',
        description: 'Create a new memory record',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: 'Memory content',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Tags for categorization',
            },
            project: {
              type: 'string',
              description: 'Project name',
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              description: 'Priority level',
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'search_memories',
        description: 'Search through memories',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: 'Filter by tags',
            },
          },
        },
      },
      {
        name: 'get_recent_memories',
        description: 'Get recent memories',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Number of memories to retrieve',
              default: 10,
            },
          },
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      case 'create_memory': {
        const contentStr = (args as any)?.content || '';
        const memory = await memoryManager.create({
          date: new Date().toISOString().split('T')[0],
          title: contentStr.substring(0, 100) || 'Untitled',
          content: contentStr,
          tags: (args as any)?.tags || [],
          project: (args as any)?.project,
          priority: (args as any)?.priority as 'low' | 'medium' | 'high',
        });
        
        return {
          content: [
            {
              type: 'text',
              text: `Memory created successfully: ${memory.id}`,
            },
          ],
        };
      }
      
      case 'search_memories': {
        const memories = await memoryManager.search({
          query: args?.query || '',
          filters: args?.tags ? { tags: args.tags } : undefined,
        });
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(memories, null, 2),
            },
          ],
        };
      }
      
      case 'get_recent_memories': {
        const limit = args?.limit || 10;
        const memories = await memoryManager.getRecent(limit);
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(memories, null, 2),
            },
          ],
        };
      }
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          isError: true,
        },
      ],
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MemoryOS MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

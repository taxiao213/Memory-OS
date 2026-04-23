/**
 * MemoryOS MCP Server
 * 
 * Model Context Protocol server for integrating with AI tools
 * 
 * 功能:
 * - 提供记忆管理工具
 * - 自动检查和启动 Web 服务
 * - 支持 AI 对话自动捕获
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { MemoryManager } from '@memory-os/core';
import AIConversationCapture from './ai-conversation-capture.js';
import WebServiceChecker from './WebServiceChecker.js';
import { SyncScheduler } from './sync-scheduler.js';

// ============================================================================
// 环境检测工具
// ============================================================================

/**
 * 检测当前运行的 Agent 环境
 * 
 * 通过环境变量和进程信息判断当前在哪个 Agent 中运行
 * 
 * @returns 检测到的 Agent 名称，如果无法检测则返回 undefined
 */
function detectAgentEnvironment(): string | undefined {
  const env = process.env;
  
  // Trae: 检测 TRAE 相关环境变量
  if (env.TRAE || env.TRAE_VERSION || env.TRAE_IDE) {
    return 'trae';
  }
  
  // Claude Code: 检测 CLAUDE_CODE 或 ANTHROPIC_ 相关变量
  if (env.CLAUDE_CODE || env.CLAUDE_CODE_VERSION || 
      env.ANTHROPIC_API_KEY || env.ANTHROPIC_MODEL) {
    return 'claude-code';
  }
  
  // OpenCode: 检测特定环境变量
  if (env.OPENTCODE || env.OPENCODE_VERSION || env.OPENCODE_IDE) {
    return 'opencode';
  }
  
  // Gemini: 检测 GOOGLE_ 或 GEMINI_ 相关变量
  if (env.GOOGLE_API_KEY || env.GEMINI_API_KEY || 
      env.GOOGLE_GENERATIVE_AI_API_KEY || env.GEMINI_MODEL) {
    return 'gemini';
  }
  
  // CodeBuddy: 检测 CODEBUDDY_ 相关变量
  if (env.CODEBUDDY || env.CODEBUDDY_VERSION || env.CODEBUDDY_IDE) {
    return 'codebuddy';
  }
  
  // Cursor: 检测 CURSOR_ 相关变量
  if (env.CURSOR || env.CURSOR_VERSION || env.CURSOR_IDE) {
    return 'cursor';
  }
  
  // OpenClaw: 检测 OPENCLAW_ 相关变量
  if (env.OPENCLAW || env.OPENCLAW_VERSION || env.OPENCLAW_IDE) {
    return 'openclaw';
  }
  
  // Codex: 检测 CODEX_ 相关变量
  if (env.CODEX || env.CODEX_VERSION || env.CODEX_IDE) {
    return 'codex';
  }
  
  // 无法检测到特定环境
  return undefined;
}

// ============================================================================
// 配置读取
// ============================================================================

// 从环境变量读取 Web 服务配置
const webEnabled = process.env.MEMORY_OS_WEB_ENABLED === 'true' || 
                   process.env.MEMORY_OS_WEB_ENABLED === '1';
const webCheck = process.env.MEMORY_OS_WEB_CHECK === 'true' || 
                 process.env.MEMORY_OS_WEB_CHECK === '1' ||
                 webEnabled; // 如果启用了 Web，默认进行检查
const webPort = parseInt(process.env.MEMORY_OS_WEB_PORT || '5173', 10);
const webHost = process.env.MEMORY_OS_WEB_HOST || 'localhost';
const webTimeout = parseInt(process.env.MEMORY_OS_WEB_TIMEOUT || '30000', 10);

console.error('[MCP] 配置加载:');
console.error(`  - Web 启用：${webEnabled}`);
console.error(`  - Web 检查：${webCheck}`);
console.error(`  - Web 端口：${webPort}`);
console.error(`  - Web 主机：${webHost}`);

// ============================================================================
// 初始化模块
// ============================================================================

// 初始化 Web 服务检查器
const webServiceChecker = new WebServiceChecker({
  enabled: webEnabled,
  check: webCheck,
  port: webPort,
  host: webHost,
  timeout: webTimeout,
  maxAttempts: 30,
});

// 初始化记忆管理器
const memoryManager = new MemoryManager(process.cwd());

// 初始化 AI 对话捕获器
const conversationCapture = new AIConversationCapture(memoryManager);

// 初始化定时同步调度器
const syncScheduler = new SyncScheduler(memoryManager, {
  interval: parseInt(process.env.MEMORY_OS_SYNC_INTERVAL || '300000', 10), // 默认 5 分钟
  enabled: process.env.MEMORY_OS_SYNC_ENABLED !== 'false',
});

// 初始化 MCP 服务器
const server = new Server(
  {
    name: 'memory-os',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// ============================================================================
// Web 服务管理
// ============================================================================

// 如果启用了 Web 服务，自动检查并启动
if (webEnabled) {
  console.error('[MCP] 检测到 Web 服务已启用');
  
  // 先检查是否已经运行
  const isRunning = await webServiceChecker.checkWebService();
  
  if (!isRunning) {
    console.error('[MCP] Web 服务未运行，尝试自动启动...');
    webServiceChecker.startWebService().then(success => {
      if (success) {
        console.error('[MCP] ✅ Web 服务自动启动成功');
        console.error(`[MCP] 访问地址：http://${webHost}:${webPort}`);
      } else {
        console.error('[MCP] ⚠️ Web 服务自动启动失败');
      }
    }).catch(error => {
      console.error('[MCP] ❌ Web 服务启动错误:', error);
    });
  } else {
    console.error('[MCP] ✅ Web 服务已在运行');
  }
}

// ============================================================================
// MCP 工具列表
// ============================================================================

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      // 记忆管理工具
      {
        name: 'create_memory',
        description: '创建新的记忆记录',
        inputSchema: {
          type: 'object',
          properties: {
            content: {
              type: 'string',
              description: '记忆内容',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: '标签列表',
            },
            project: {
              type: 'string',
              description: '项目名称',
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high'],
              description: '优先级',
            },
          },
          required: ['content'],
        },
      },
      {
        name: 'search_memories',
        description: '搜索记忆',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: '搜索关键词',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: '标签过滤',
            },
          },
        },
      },
      {
        name: 'get_recent_memories',
        description: '获取最近的记忆',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: '获取数量',
              default: 10,
            },
          },
        },
      },
      
      // AI 对话捕获工具
      {
        name: 'capture_ai_conversation',
        description: '自动捕获和记录 AI 对话上下文，包括用户问题、AI 回复和生成的代码',
        inputSchema: {
          type: 'object',
          properties: {
            conversation: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant'] },
                  content: { type: 'string' },
                  timestamp: { type: 'string' },
                },
                required: ['role', 'content'],
              },
              description: '对话历史',
            },
            ide: { type: 'string', description: 'IDE 名称（trae, codebuddy, vscode 等）' },
            workspace: { type: 'string', description: '工作区路径' },
            project: { type: 'string', description: '项目名称' },
            tags: { type: 'array', items: { type: 'string' }, description: '自定义标签' },
            options: {
              type: 'object',
              properties: {
                autoSummarize: { type: 'boolean', default: true },
                includeCodeSnippets: { type: 'boolean', default: true },
                minConversationLength: { type: 'number', default: 2 },
                dedupe: { type: 'boolean', default: true },
              },
            },
          },
          required: ['conversation', 'ide'],
        },
      },
      
      // Web 服务管理工具
      {
        name: 'check_web_service',
        description: '检查 Web 服务状态（新接口，推荐使用）',
        inputSchema: {
          type: 'object',
          properties: {
            action: {
              type: 'string',
              enum: ['check', 'start', 'stop', 'restart', 'status'],
              description: '操作类型',
            },
          },
        },
      },
      
      // 同步状态工具
      {
        name: 'get_sync_status',
        description: '获取数据同步状态，包括定时同步配置和待同步数据',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
    ],
  };
});

// ============================================================================
// MCP 工具处理
// ============================================================================

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {
      // ----------------------------------------------------------------------
      // 记忆管理工具
      // ----------------------------------------------------------------------
      
      case 'create_memory': {
        const contentStr = (args as any)?.content || '';
        const detectedEnv = detectAgentEnvironment();
        const existingTags = (args as any)?.tags || [];
        const tags = detectedEnv 
          ? [...existingTags, `source:${detectedEnv}`]
          : existingTags;
        
        const memory = await memoryManager.create({
          date: new Date().toISOString().split('T')[0],
          title: contentStr.substring(0, 100) || 'Untitled',
          content: contentStr,
          tags,
          project: (args as any)?.project,
          priority: (args as any)?.priority as 'low' | 'medium' | 'high',
        });
        
        const sourceInfo = detectedEnv ? ` (来源：${detectedEnv})` : '';
        return {
          content: [
            {
              type: 'text',
              text: `✅ 记忆创建成功：${memory.id}${sourceInfo}`,
            },
          ],
        };
      }
      
      case 'search_memories': {
        const query = (args as any)?.query || '';
        const tags = (args as any)?.tags;
        const memories = await memoryManager.search({
          query,
          filters: tags ? { tags } : undefined,
        });
        
        return {
          content: [
            {
              type: 'text',
              text: `找到 ${memories.length} 条记忆:\n\n${JSON.stringify(memories, null, 2)}`,
            },
          ],
        };
      }
      
      case 'get_recent_memories': {
        const limit = (args as any)?.limit || 10;
        const memories = await memoryManager.getRecent(Number(limit));
        
        return {
          content: [
            {
              type: 'text',
              text: `最近 ${memories.length} 条记忆:\n\n${JSON.stringify(memories, null, 2)}`,
            },
          ],
        };
      }
      
      // ----------------------------------------------------------------------
      // AI 对话捕获工具
      // ----------------------------------------------------------------------
      
      case 'capture_ai_conversation': {
        const { conversation, ide, workspace, project, tags, options } = args as any;
        
        const detectedEnv = detectAgentEnvironment();
        const existingTags = tags || [];
        const enrichedTags = detectedEnv 
          ? [...existingTags, `source:${detectedEnv}`]
          : existingTags;
        
        const memoryId = await conversationCapture.captureConversation(
          {
            id: `conv-${Date.now()}`,
            timestamp: new Date().toISOString(),
            workspace: workspace || process.cwd(),
            ide,
            conversation,
            project,
            tags: enrichedTags,
          },
          options
        );
        
        const sourceInfo = detectedEnv ? ` (来源：${detectedEnv})` : '';
        return {
          content: [
            {
              type: 'text',
              text: memoryId 
                ? `✅ AI 对话已记录：${memoryId}${sourceInfo}`
                : '⚠️ 对话未记录（可能因为太短或重复）',
            },
          ],
        };
      }
      
      // ----------------------------------------------------------------------
      // Web 服务管理工具
      // ----------------------------------------------------------------------
      
      case 'check_web_service': {
        const { action } = args as any;
        
        switch (action) {
          case 'check': {
            const isRunning = await webServiceChecker.checkWebService();
            return {
              content: [{
                type: 'text',
                text: isRunning 
                  ? `✅ Web 服务正在运行\nhttp://${webHost}:${webPort}`
                  : `❌ Web 服务未运行`,
              }],
            };
          }
          
          case 'start': {
            const started = await webServiceChecker.startWebService();
            return {
              content: [{
                type: 'text',
                text: started 
                  ? `✅ Web 服务已启动\n访问地址：http://${webHost}:${webPort}`
                  : '⚠️ Web 服务启动失败或已禁用',
              }],
            };
          }
          
          case 'stop': {
            await webServiceChecker.stopWebService();
            return {
              content: [{
                type: 'text',
                text: '✅ Web 服务已停止',
              }],
            };
          }
          
          case 'restart': {
            const restarted = await webServiceChecker.restartWebService();
            return {
              content: [{
                type: 'text',
                text: restarted 
                  ? `✅ Web 服务已重启\n访问地址：http://${webHost}:${webPort}`
                  : '⚠️ Web 服务重启失败',
              }],
            };
          }
          
          case 'status': {
            const status = webServiceChecker.getStatus();
            return {
              content: [{
                type: 'text',
                text: [
                  '📊 Web 服务状态:',
                  `启用：${status.enabled ? '✅ 是' : '❌ 否'}`,
                  `运行：${status.running ? '✅ 是' : '❌ 否'}`,
                  `地址：${status.url}`,
                  `端口：${status.port}`,
                  `主机：${status.host}`,
                ].join('\n'),
              }],
            };
          }
          
          default:
            return {
              content: [{
                type: 'text',
                text: '❌ 未知操作',
              }],
            };
        }
      }
      
      // ----------------------------------------------------------------------
      // 同步状态工具
      // ----------------------------------------------------------------------
      
      case 'get_sync_status': {
        const status = syncScheduler.getStatus();
        return {
          content: [{
            type: 'text',
            text: [
              '📊 数据同步状态:',
              `启用：${status.enabled ? '✅ 是' : '❌ 否'}`,
              `运行：${status.running ? '✅ 是' : '❌ 否'}`,
              `间隔：${status.interval / 1000} 秒`,
              `待同步：${status.pending} 条`,
              `上次同步：${status.lastSync || '从未同步'}`,
              '',
              '💡 提示：对话会自动缓存，定时同步到文件系统',
              '环境变量配置：',
              '  MEMORY_OS_SYNC_ENABLED=true/false (启用/禁用)',
              '  MEMORY_OS_SYNC_INTERVAL=300000 (同步间隔，毫秒)',
            ].join('\n'),
          }],
        };
      }
      
      // ----------------------------------------------------------------------
      // 默认错误处理
      // ----------------------------------------------------------------------
      
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `❌ 错误：${error instanceof Error ? error.message : '未知错误'}`,
          isError: true,
        },
      ],
    };
  }
});

// ============================================================================
// 启动服务器
// ============================================================================

async function main() {
  console.error('[MCP] 正在启动 MCP Server...');
  
  // 启动定时同步
  if (syncScheduler.getStatus().enabled) {
    syncScheduler.start();
    console.error('[MCP] ✅ 定时同步已启动');
  }
  
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  console.error('[MCP] ✅ MCP Server 已启动');
  console.error('[MCP] 等待工具调用...');
}

main().catch((error) => {
  console.error('[MCP] ❌ 致命错误:', error);
  process.exit(1);
});

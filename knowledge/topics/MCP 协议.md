---
title: MCP 协议
category: protocol
tags: [ai, protocol, integration]
created: 2026-03-14
updated: 2026-03-14
related: ["AI 工具集成", "MemoryOS 架构"]
---

# MCP 协议 (Model Context Protocol)

## 概述

MCP（Model Context Protocol）是一个用于 AI 模型与外部工具通信的开放协议。它提供了一种标准化的方式，让 AI 助手能够安全地与各种服务和工具交互。

## 核心概念

### 1. Server（服务器）
提供特定功能的独立服务，例如：
- 文件系统访问
- 数据库查询
- API 调用
- 记忆管理

### 2. Tools（工具）
服务器暴露的可调用功能，每个工具包含：
- 名称和描述
- 输入参数 schema
- 执行逻辑
- 返回结果

### 3. Resources（资源）
服务器提供的数据资源，例如：
- 文件内容
- 数据库记录
- 配置信息

## 使用示例

### 创建 MCP 服务器

```typescript
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

const server = new Server(
  { name: 'my-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);
```

### 定义工具

```typescript
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [{
      name: 'create_memory',
      description: 'Create a new memory',
      inputSchema: {
        type: 'object',
        properties: {
          content: { type: 'string' },
          tags: { type: 'array', items: { type: 'string' } }
        },
        required: ['content']
      }
    }]
  };
});
```

### 处理工具调用

```typescript
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  if (name === 'create_memory') {
    // 执行创建记忆的逻辑
    return {
      content: [{ type: 'text', text: 'Memory created!' }]
    };
  }
});
```

## 在 AI 工具中使用

### Claude Code 配置

在 Claude Code 的配置文件中添加：

```json
{
  "mcpServers": {
    "memory-os": {
      "command": "node",
      "args": ["/path/to/memory-os/packages/mcp-server/dist/index.js"]
    }
  }
}
```

### 使用示例

配置完成后，Claude Code 可以：
- 创建新的记忆记录
- 搜索现有记忆
- 获取最近的记忆
- 同步到 Obsidian

## 优势

1. **标准化** - 统一的接口和协议
2. **安全性** - 沙箱执行，权限控制
3. **可扩展** - 轻松添加新工具
4. **跨平台** - 支持各种 AI 工具

## 参考资料

- [MCP 官方文档](https://modelcontextprotocol.io)
- [MCP SDK](https://github.com/modelcontextprotocol/sdk)
- [MCP 服务器示例](https://github.com/modelcontextprotocol/servers)

## 相关记忆

- [[AI 工具集成]]
- [[MemoryOS 架构设计]]

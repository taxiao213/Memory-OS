# MemoryOS 🧠

一个通用的个人记忆管理系统，支持在多个 AI 工具间共享上下文，提供 Web 界面和 CLI 工具，支持与 Obsidian 双向同步。

## ✨ 特性

- 🔄 **AI 工具集成** - 支持 Gemini、Claude Code、Trae、CodeBuddy 等 AI 工具
- 🌐 **Web 界面** - 简洁现代的 UI，支持日历视图和知识图谱
- 💻 **CLI 工具** - 快速录入和查询记忆的命令行工具
- 🔌 **MCP 协议** - 使用 Model Context Protocol 与 AI 工具通信
- 📝 **Obsidian 同步** - 与 Obsidian 笔记双向同步
- 📊 **知识图谱** - 可视化的知识关联网络
- 🎨 **多主题** - 支持简洁现代风和科技感风格切换

## 🏗️ 架构

```
┌─────────────────────────────────────────┐
│           MemoryOS System               │
├─────────────────────────────────────────┤
│  ┌──────┐  ┌──────┐  ┌──────┐         │
│  │Gemini│  │Claude│  │ Trae │         │
│  └──┬───┘  └──┬───┘  └──┬───┘         │
│     └─────────┴─────────┘              │
│           │                            │
│     ┌─────▼─────┐                      │
│     │MCP Server │                      │
│     └─────┬─────┘                      │
│           │                            │
│  ┌────────┼────────┐                  │
│  │        │        │                  │
│  ▼        ▼        ▼                  │
│ Web     CLI     REST API              │
│  │        │        │                  │
│  └────────┴────────┘                  │
│           │                            │
│     ┌─────▼─────┐                      │
│     │   Core    │                      │
│     └─────┬─────┘                      │
│           │                            │
│  ┌────────┼────────┐                  │
│  ▼        ▼        ▼                  │
│ Memories Knowledge Config             │
└─────────────────────────────────────────┘
```

## 📦 项目结构

```
memory-os/
├── packages/
│   ├── core/          # 核心业务逻辑
│   │   ├── memory/    # 记忆管理
│   │   ├── knowledge/ # 知识管理
│   │   ├── sync/      # Obsidian 同步
│   │   └── search/    # 搜索引擎
│   ├── server/        # Express REST API
│   ├── web/           # React 前端
│   ├── cli/           # 命令行工具
│   └── mcp-server/    # MCP 协议服务器
├── memories/          # 记忆数据（按日期组织）
├── knowledge/         # 知识库（知识图谱）
└── config/            # 配置文件
```

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- Git

### 安装

```bash
# 克隆项目
git clone <your-repo-url>
cd memory-os

# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build
```

### 使用

#### Web 界面

```bash
cd packages/web
npm run dev
# 访问 http://localhost:5173
```

#### CLI 工具

```bash
# 安装 CLI
npm install -g @memory-os/cli

# 使用示例
memory-os add "今天学习了 MCP 协议" --tags ai,protocol
memory-os list
memory-os search "MCP"
memory-os sync
```

#### MCP 服务器

在您的 AI 工具配置中添加：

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

## 📖 使用指南

### 记忆格式

记忆文件使用 Markdown 格式，存储在 `memories/YYYY/MM/YYYY-MM-DD.md`：

```markdown
---
date: 2024-03-14
tags: [AI, MCP, 架构设计]
ai_source: claude-code
project: memory-os
priority: high
---

# 记忆标题

## 上下文
这里是记忆的内容...

## 决策
- 决策 1
- 决策 2

## 行动项
- [ ] 任务 1
- [ ] 任务 2
```

### 知识库格式

知识文件存储在 `knowledge/topics/topic-name.md`：

```markdown
---
title: 主题名称
category: category
tags: [tag1, tag2]
created: 2024-03-14
updated: 2024-03-14
---

# 主题名称

这里是知识内容...
```

## 🔧 配置

### 基本配置

编辑 `config/user.json`：

```json
{
  "name": "Your Name",
  "obsidianVault": "/path/to/your/obsidian/vault",
  "theme": "modern",
  "language": "zh-CN"
}
```

### Obsidian 同步

编辑 `config/obsidian.json`：

```json
{
  "enabled": true,
  "vaultPath": "/path/to/obsidian/vault",
  "memoriesFolder": "Memories",
  "knowledgeFolder": "Knowledge",
  "syncOnSave": false
}
```

## 📚 API 文档

### REST API

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/memories` | 获取记忆列表 |
| GET | `/api/memories/:id` | 获取单条记忆 |
| POST | `/api/memories` | 创建记忆 |
| PUT | `/api/memories/:id` | 更新记忆 |
| DELETE | `/api/memories/:id` | 删除记忆 |
| GET | `/api/knowledge` | 获取知识库列表 |
| GET | `/api/knowledge/graph` | 获取知识图谱 |
| GET | `/api/search?q=query` | 搜索记忆 |
| POST | `/api/sync/obsidian` | 触发 Obsidian 同步 |

### MCP Tools

| 工具 | 描述 |
|------|------|
| `create_memory` | 创建新的记忆记录 |
| `search_memories` | 搜索记忆 |
| `get_knowledge` | 获取知识库内容 |
| `sync_obsidian` | 同步到 Obsidian |

## 🧪 测试

```bash
# 运行所有测试
npm test

# 运行特定包的测试
cd packages/core
npm test

# 监听模式
npm run test:watch
```

## 📝 开发

### 添加新包

```bash
mkdir packages/my-package
cd packages/my-package
npm init
```

### 代码风格

```bash
# 格式化代码
npm run format

# 检查 lint
npm run lint
```

## 🤝 贡献

欢迎贡献！请查看 [CONTRIBUTING.md](CONTRIBUTING.md) 了解详情。

## 📄 许可证

MIT License

## 🔗 相关链接

- [Obsidian](https://obsidian.md)
- [MCP Protocol](https://modelcontextprotocol.io)
- [Turborepo](https://turbo.build/repo)

---

**Made with ❤️ for knowledge management**

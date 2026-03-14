# MemoryOS - 通用记忆管理系统 🧠

> 在多个 AI 工具间共享上下文，提供 Web 界面和 CLI 工具，支持与 Obsidian 双向同步

## ✨ 特性

- 🔄 **AI 工具集成** - 支持 Gemini、Claude Code、Trae、CodeBuddy 等
- 🌐 **Web 界面** - 简洁现代的 UI，支持日历视图和知识图谱
- 💻 **CLI 工具** - 快速录入和查询记忆的命令行工具
- 🔌 **MCP 协议** - 使用 Model Context Protocol 与 AI 工具通信
- 📝 **Obsidian 同步** - 与 Obsidian 笔记双向同步
- 📊 **知识图谱** - 可视化的知识关联网络
- 🎨 **多主题** - 支持简洁现代风和科技感风格切换

## 🚀 快速开始

### 1. 安装依赖

```bash
cd /Users/hanqq/Desktop/memory-test/memory-os
npm install
```

### 2. 使用 CLI 工具

```bash
# 进入 CLI 目录
cd packages/cli

# 链接到全局（可选）
npm link

# 查看帮助
memory-os --help

# 添加记忆
memory-os add "今天学习了 MCP 协议" --tags ai,protocol --project memory-os

# 列出记忆
memory-os list -n 10

# 搜索记忆
memory-os search "MCP"

# 同步到 Obsidian
memory-os sync --push
```

### 3. 启动后端服务

```bash
# 根目录运行
npm run dev
```

后端服务将在 `http://localhost:3000` 启动

### 4. 配置 MCP 服务器

在你的 AI 工具配置中添加：

```json
{
  "mcpServers": {
    "memory-os": {
      "command": "node",
      "args": ["/path/to/memory-os/packages/mcp-server/src/index.ts"]
    }
  }
}
```

## 📦 项目结构

```
memory-os/
├── packages/
│   ├── core/          # 核心业务逻辑 ✅
│   ├── server/        # Express REST API ✅
│   ├── web/           # React 前端 ⏳
│   ├── cli/           # CLI 工具 ✅
│   └── mcp-server/    # MCP 协议服务器 ✅
├── memories/          # 记忆数据（按日期组织）
├── knowledge/         # 知识库（知识图谱）
└── config/            # 配置文件
```

## 📖 使用指南

### CLI 命令

#### 添加记忆

```bash
memory-os add "记忆内容" \
  -d 2024-03-14 \
  -t tag1,tag2 \
  -p project-name \
  --priority high \
  --source claude-code
```

#### 列出记忆

```bash
memory-os list \
  -n 10 \
  --tags ai,protocol \
  --from 2024-01-01 \
  --to 2024-03-14
```

#### 搜索记忆

```bash
memory-os search "关键词" \
  --tags ai \
  --from 2024-01-01
```

#### 配置管理

```bash
# 查看所有配置
memory-os config

# 设置配置
memory-os config theme modern

# 获取配置
memory-os config theme
```

### REST API

#### 获取记忆列表

```bash
curl http://localhost:3000/api/memories
```

#### 创建记忆

```bash
curl -X POST http://localhost:3000/api/memories \
  -H "Content-Type: application/json" \
  -d '{
    "title": "记忆标题",
    "content": "记忆内容",
    "tags": ["tag1", "tag2"],
    "project": "project-name",
    "priority": "high"
  }'
```

#### 搜索记忆

```bash
curl "http://localhost:3000/api/search?q=MCP"
```

### 记忆文件格式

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

## 🔧 配置

### 用户配置 (`config/user.json`)

```json
{
  "name": "Your Name",
  "theme": "modern",
  "language": "zh-CN",
  "obsidianVault": "/path/to/obsidian",
  "autoSync": false
}
```

### Obsidian 同步配置 (`config/obsidian.json`)

```json
{
  "enabled": true,
  "vaultPath": "/path/to/obsidian/vault",
  "memoriesFolder": "Memories",
  "knowledgeFolder": "Knowledge",
  "syncOnSave": false,
  "conflictResolution": "newest-wins"
}
```

## 🎨 Web 界面

Web 界面提供两种风格：

### 简洁现代风
- 紫色主题
- 干净的白色背景
- 类似 Notion 的现代风格

### 科技感风格
- 深色主题
- 青色霓虹效果
- 赛博朋克风格

Web 界面原型文件：
- `demo-简洁现代风.html`
- `demo-科技感风格.html`

## 📊 完成进度

| 模块 | 状态 | 完成度 |
|------|------|--------|
| 核心模块 | ✅ | 80% |
| CLI 工具 | ✅ | 80% |
| 后端服务 | ✅ | 70% |
| MCP 服务器 | ✅ | 70% |
| Web 前端 | ⏳ | 10% |
| Obsidian 同步 | ⏳ | 0% |

**总体完成度：~55%**

## 🛠️ 开发

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建

```bash
npm run build
```

### 测试

```bash
npm test
```

### 代码格式化

```bash
npm run format
```

### 代码检查

```bash
npm run lint
```

## 📚 相关文档

- [实现总结](IMPLEMENTATION_SUMMARY.md)
- [项目进度](../../memory-test-progress.md)
- [设计文档](../../docs/plans/2026-03-14-memory-system-design.md)

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

## 📄 许可证

MIT License

---

**Made with ❤️ for knowledge management**

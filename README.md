# MemoryOS

<p align="center">
  <strong>AI 驱动的个人记忆管理系统</strong>
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> •
  <a href="#安装使用">安装使用</a> •
  <a href="#技术栈">技术栈</a> •
  <a href="#开发指南">开发指南</a> •
  <a href="#联系方式">联系方式</a>
</p>

---

## 简介

MemoryOS 是一个基于 MCP 协议的 AI 记忆管理系统，目前支持 **Claude Code**，后续计划支持 OpenCode、Codex、Gemini、TRAE、CodeBuddy 等更多 AI Agent 环境。自动捕获和整理对话记忆，提供可视化界面管理、知识库分析、Obsidian 同步等功能。

## 功能特性

### 📝 记忆管理
- 记忆创建、编辑、删除
- 来源标签追踪（自动标记 AI 工具来源）
- 优先级管理
- 项目分类

![](./screenshots/memory_03.png)

![](./screenshots/memory_04.png)

### 📅 日历视图
- 月视图、周视图、日视图
- 点击日期查看当天记忆
- 记忆数量统计

![](./screenshots/memory_02_02.png)

![](./screenshots/memory_02_01.png)

![memory_02](./screenshots/memory_02.png)

### 📊 仪表盘
- 总记忆数统计
- 本周新增记忆
- AI 工具来源分布
- 存储空间监控
- 可用磁盘空间

![](./screenshots/memory_01.png)

### 🔄 Obsidian 同步
- 导出记忆到 Obsidian
- 从 Obsidian 导入笔记
- 内容哈希去重

![](./screenshots/memory_05.png)

### 🔍 搜索功能
- 全文搜索
- 标签筛选
- 项目筛选

![](./screenshots/memory_06.png)

### 🌐 多语言支持
- 中文（简体）
- English

## 安装使用

### 环境要求

- Node.js >= 18
- npm 或 yarn

### 快速开始

```bash
# 克隆仓库
git clone https://github.com/taxiao213/Memory-OS.git
cd Memory-OS/memory-os

# 安装依赖
npm install

# 构建项目
npm run build

# 启动服务
npm run dev
```

访问 http://localhost:5173 即可使用。

### 管理命令

```bash
./manage-web.sh start     # 启动服务
./manage-web.sh stop      # 停止服务
./manage-web.sh restart   # 重启服务
./manage-web.sh status    # 查看状态
./manage-web.sh logs      # 查看日志
./manage-web.sh open      # 打开浏览器
```

## 技术栈

| 类别 | 技术 |
|------|------|
| **前端** | React 18, Vite, Tailwind CSS, Zustand |
| **后端** | Express.js, TypeScript |
| **核心库** | TypeScript, gray-matter, marked |
| **协议** | MCP (Model Context Protocol) |
| **存储** | Markdown 文件 (本地文件系统) |
| **构建** | npm workspaces, Turborepo |

## 项目结构

```
memory-os/
├── packages/
│   ├── core/           # 核心库 - 记忆存储、搜索、知识库
│   ├── server/         # Express REST API 服务
│   ├── mcp-server/     # MCP 协议服务器
│   └── web/            # React Web 应用
├── memories/           # 记忆文件存储目录
├── manage-web.sh       # 服务管理脚本
└── package.json        # Monorepo 配置
```

## 开发指南

### 构建

```bash
npm run build          # 构建所有包
npm run clean          # 清理构建产物
```

### 单包开发

```bash
cd packages/web
npm run dev            # 启动开发服务器

cd packages/server
npm run build          # 构建
npm run dev            # 监听模式
```

### 代码风格

- TypeScript 严格模式
- ESLint + Prettier
- 单引号、分号、2空格缩进
- 100 字符行宽

## 支持的 AI 工具

| 工具 | 状态 |
|------|------|
| Claude Code | ✅ 已支持 |
| OpenCode | 🚧 计划中 |
| Codex | 🚧 计划中 |
| Gemini | 🚧 计划中 |
| TRAE | 🚧 计划中 |
| CodeBuddy | 🚧 计划中 |

## 贡献

欢迎提交 Issue 和 Pull Request！

## 许可证

[MIT License](LICENSE)

## 联系方式

<p>
  <a href="https://github.com/taxiao213/Memory-OS" target="_blank">
    <img src="https://img.shields.io/badge/GitHub-Memory--OS-181717?style=flat&logo=github" alt="GitHub">
  </a>
</p>

- **GitHub**: [github.com/taxiao213/Memory-OS](https://github.com/taxiao213/Memory-OS)
- **微信公众号**: 他晓

<img src="./screenshots/qrcode_gzh.jpg" alt="qrcode_gzh" style="zoom:50%;" />

---

<p align="center">
  Made with ❤️ by MemoryOS Team
</p>

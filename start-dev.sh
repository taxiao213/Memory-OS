#!/bin/bash

echo "🚀 启动 MemoryOS 开发服务器..."
echo ""

# 检查 Node.js 版本
if ! command -v node &> /dev/null; then
    echo "❌ 错误：未找到 Node.js"
    exit 1
fi

echo "✅ Node.js 版本：$(node -v)"
echo "✅ npm 版本：$(npm -v)"
echo ""

# 启动后端服务
echo "📦 启动后端服务..."
cd packages/server
npm run dev &
BACKEND_PID=$!
cd ../..

sleep 2

# 启动 Web 前端
echo "🌐 启动 Web 前端..."
cd packages/web
npm run dev &
FRONTEND_PID=$!
cd ../..

echo ""
echo "✅ MemoryOS 开发服务器已启动！"
echo ""
echo "服务地址:"
echo "  🌐 Web 前端：http://localhost:5173"
echo "  ⚙️  REST API: http://localhost:3000"
echo ""
echo "其他服务:"
echo "  ⌨️  CLI 工具：cd packages/cli && npm link"
echo "  🔌 MCP 服务器：node packages/mcp-server/src/index.ts"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo ""

# 等待进程
wait

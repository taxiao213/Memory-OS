#!/bin/bash

echo "🔍 检查 MemoryOS 服务状态..."
echo ""

# 检查 Web 前端
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Web 前端：http://localhost:5173 - 运行中"
else
    echo "⏳ Web 前端：http://localhost:5173 - 启动中..."
fi

# 检查后端 API
if curl -s http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ 后端 API: http://localhost:3000 - 运行中"
    curl -s http://localhost:3000/health | jq .
else
    echo "⏳ 后端 API: http://localhost:3000 - 启动中..."
fi

echo ""
echo "提示：按 Ctrl+C 停止所有服务"

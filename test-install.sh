#!/bin/bash

# MemoryOS 本地测试安装脚本
# 用法：./test-install.sh [测试目录]

set -e

TEST_DIR=${1:-/tmp/test-memory-os}

echo "🧪 开始本地测试安装 MemoryOS..."
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 清理测试目录
if [ -d "$TEST_DIR" ]; then
    echo -e "${YELLOW}🗑️  清理旧测试目录...${NC}"
    rm -rf "$TEST_DIR"
fi

# 创建测试目录
echo -e "${YELLOW}📁 创建测试目录：$TEST_DIR${NC}"
mkdir -p "$TEST_DIR"
cd "$TEST_DIR"

# 初始化项目
echo -e "${YELLOW}📝 初始化项目...${NC}"
npm init -y

# 方式 1: 从本地 tarball 安装（如果已打包）
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "方式 1: 从本地 tarball 安装"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ -f "/Users/hanqq/Desktop/memory-test/memory-os/packages/core/memory-os-core-*.tgz" ]; then
    echo -e "${GREEN}✅ 找到本地 tarball 包${NC}"
    
    # 安装 core
    npm install /Users/hanqq/Desktop/memory-test/memory-os/packages/core/memory-os-core-*.tgz
    
    # 安装 mcp-server
    npm install -D /Users/hanqq/Desktop/memory-test/memory-os/packages/mcp-server/memory-os-mcp-server-*.tgz
    
    # 安装 web
    npm install -D /Users/hanqq/Desktop/memory-test/memory-os/packages/web/memory-os-web-*.tgz
    
    echo -e "${GREEN}✅ 本地 tarball 安装成功！${NC}"
else
    echo -e "${YELLOW}⚠️  未找到本地 tarball 包，请先运行 npm pack${NC}"
fi

# 方式 2: 从 NPM Registry 安装（如果已发布）
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "方式 2: 从 NPM Registry 安装（如果已发布）"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "如果包已发布到 NPM，可以使用："
echo ""
echo "  npm install @memory-os/core"
echo "  npm install -D @memory-os/mcp-server"
echo "  npm install -D @memory-os/web"
echo ""

# 验证安装
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "验证安装"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo -e "${YELLOW}📦 已安装的包：${NC}"
npm list --depth=0

echo ""
echo -e "${GREEN}✅ 测试安装完成！${NC}"
echo ""
echo "📁 测试目录：$TEST_DIR"
echo ""
echo "下一步："
echo "1. 创建 .vscode/settings.json 配置 MCP"
echo "2. 测试 MCP 工具调用"
echo "3. 验证功能是否正常"
echo ""

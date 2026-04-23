#!/bin/bash

# MemoryOS NPM 包发布脚本
# 用法：./publish.sh [patch|minor|major]

set -e

VERSION_TYPE=${1:-patch}

echo "🚀 开始发布 MemoryOS NPM 包..."
echo "📋 版本类型：$VERSION_TYPE"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查 NPM 登录状态
echo "🔐 检查 NPM 登录状态..."
if ! npm whoami &> /dev/null; then
    echo -e "${RED}❌ 未登录 NPM，请先登录：npm login${NC}"
    exit 1
fi
echo -e "${GREEN}✅ NPM 登录成功：$(npm whoami)${NC}"
echo ""

# 发布函数
publish_package() {
    local package_dir=$1
    local package_name=$2
    
    echo "📦 发布 $package_name"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    
    cd "$package_dir"
    
    # 更新版本号
    echo -e "${YELLOW}📝 更新版本号...${NC}"
    npm version $VERSION_TYPE --no-git-tag-version
    
    # 编译
    echo -e "${YELLOW}🔨 编译包...${NC}"
    npm run build
    
    # 验证编译结果
    if [ ! -d "dist" ]; then
        echo -e "${RED}❌ 编译失败：dist 目录不存在${NC}"
        exit 1
    fi
    
    # 测试打包
    echo -e "${YELLOW}📦 测试打包...${NC}"
    npm pack --dry-run
    
    # 发布
    echo -e "${YELLOW}🚀 发布到 NPM...${NC}"
    npm publish --access public
    
    # 验证发布
    echo -e "${YELLOW}✅ 验证发布...${NC}"
    npm view $package_name version
    
    cd ../..
    
    echo -e "${GREEN}✅ $package_name 发布成功！${NC}"
    echo ""
}

# 发布所有包
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

publish_package "packages/core" "@memory-os/core"
publish_package "packages/mcp-server" "@memory-os/mcp-server"
publish_package "packages/web" "@memory-os/web"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${GREEN}🎉 所有包发布成功！${NC}"
echo ""
echo "📦 已发布的包："
echo "   - @memory-os/core"
echo "   - @memory-os/mcp-server"
echo "   - @memory-os/web"
echo ""
echo "🌐 查看包信息："
echo "   https://www.npmjs.com/package/@memory-os/core"
echo "   https://www.npmjs.com/package/@memory-os/mcp-server"
echo "   https://www.npmjs.com/package/@memory-os/web"
echo ""
echo "📥 安装命令："
echo "   npm install @memory-os/core @memory-os/mcp-server @memory-os/web"
echo ""

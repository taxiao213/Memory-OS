#!/bin/bash

# MemoryOS 服务管理脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEB_DIR="$SCRIPT_DIR/packages/web"
SERVER_DIR="$SCRIPT_DIR/packages/server"
PID_FILE="$SCRIPT_DIR/.server.pid"
WEB_PORT=5173
API_PORT=3000

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

show_help() {
    echo -e "${GREEN}MemoryOS 服务管理${NC}"
    echo ""
    echo "用法: $0 <命令>"
    echo ""
    echo "命令:"
    echo "  start     启动所有服务"
    echo "  stop      停止所有服务"
    echo "  restart   重启所有服务"
    echo "  status    查看服务状态"
    echo "  logs      查看日志"
    echo "  open      在浏览器中打开"
    echo "  help      显示帮助信息"
    echo ""
    echo "服务端口:"
    echo "  后端 API: http://localhost:$API_PORT"
    echo "  前端 Web: http://localhost:$WEB_PORT"
    echo ""
}

check_server_status() {
    if lsof -i :$API_PORT > /dev/null 2>&1; then
        return 0
    fi
    return 1
}

check_web_status() {
    if lsof -i :$WEB_PORT > /dev/null 2>&1; then
        return 0
    fi
    return 1
}

start_server() {
    echo -e "${GREEN}🚀 启动 MemoryOS 服务...${NC}"

    # 启动后端 API 服务
    if check_server_status; then
        echo -e "${YELLOW}  ⚠️  后端 API 服务已在运行，端口 $API_PORT${NC}"
    else
        echo -e "  启动后端 API 服务..."
        cd "$SERVER_DIR"
        nohup node dist/app.js > "$SCRIPT_DIR/.api-server.log" 2>&1 &
        API_PID=$!
        echo $API_PID > "$PID_FILE.api"
        sleep 2

        if check_server_status; then
            echo -e "  ${GREEN}✅ 后端 API 服务启动成功，PID: $API_PID${NC}"
        else
            echo -e "  ${RED}❌ 后端 API 服务启动失败${NC}"
            echo "  查看日志: cat $SCRIPT_DIR/.api-server.log"
        fi
    fi

    # 启动前端 Web 服务
    if check_web_status; then
        echo -e "${YELLOW}  ⚠️  前端 Web 服务已在运行，端口 $WEB_PORT${NC}"
    else
        echo -e "  启动前端 Web 服务..."
        cd "$WEB_DIR"
        nohup npm run dev > "$SCRIPT_DIR/.web-server.log" 2>&1 &
        WEB_PID=$!
        echo $WEB_PID > "$PID_FILE.web"
        sleep 3

        if check_web_status; then
            echo -e "  ${GREEN}✅ 前端 Web 服务启动成功，PID: $WEB_PID${NC}"
        else
            echo -e "  ${RED}❌ 前端 Web 服务启动失败${NC}"
            echo "  查看日志: cat $SCRIPT_DIR/.web-server.log"
        fi
    fi

    echo ""
    echo -e "访问地址: ${GREEN}http://localhost:$WEB_PORT${NC}"
    echo ""
    echo "停止服务: $0 stop"
    echo "查看日志: $0 logs"
}

stop_server() {
    echo -e "${YELLOW}🛑 停止 MemoryOS 服务...${NC}"

    # 停止前端 Web 服务
    WEB_PID=$(lsof -t -i :$WEB_PORT 2>/dev/null)
    if [ -n "$WEB_PID" ]; then
        echo -e "  停止前端 Web 服务，PID: $WEB_PID..."
        kill $WEB_PID 2>/dev/null
        sleep 1
        if ps -p $WEB_PID > /dev/null 2>&1; then
            kill -9 $WEB_PID 2>/dev/null
        fi
        rm -f "$PID_FILE.web"
        echo -e "  ${GREEN}✅ 前端 Web 服务已停止${NC}"
    else
        echo -e "  ${YELLOW}⚠️  前端 Web 服务未运行${NC}"
    fi

    # 停止后端 API 服务
    API_PID=$(lsof -t -i :$API_PORT 2>/dev/null)
    if [ -n "$API_PID" ]; then
        echo -e "  停止后端 API 服务，PID: $API_PID..."
        kill $API_PID 2>/dev/null
        sleep 1
        if ps -p $API_PID > /dev/null 2>&1; then
            kill -9 $API_PID 2>/dev/null
        fi
        rm -f "$PID_FILE.api"
        echo -e "  ${GREEN}✅ 后端 API 服务已停止${NC}"
    else
        echo -e "  ${YELLOW}⚠️  后端 API 服务未运行${NC}"
    fi
}

restart_server() {
    stop_server
    sleep 1
    start_server
}

show_status() {
    echo -e "${GREEN}MemoryOS 服务状态${NC}"
    echo ""

    if check_server_status; then
        PID=$(lsof -t -i :$API_PORT 2>/dev/null)
        echo -e "  后端 API: ${GREEN}✅ 运行中${NC}，PID: $PID，端口: $API_PORT"
    else
        echo -e "  后端 API: ${RED}❌ 未运行${NC}"
    fi

    if check_web_status; then
        PID=$(lsof -t -i :$WEB_PORT 2>/dev/null)
        echo -e "  前端 Web: ${GREEN}✅ 运行中${NC}，PID: $PID，端口: $WEB_PORT"
    else
        echo -e "  前端 Web: ${RED}❌ 未运行${NC}"
    fi

    echo ""
    echo "访问地址: http://localhost:$WEB_PORT"
}

show_logs() {
    echo -e "${GREEN}最近日志:${NC}"
    echo ""

    echo -e "${YELLOW}=== 后端 API 日志 ===${NC}"
    if [ -f "$SCRIPT_DIR/.api-server.log" ]; then
        tail -20 "$SCRIPT_DIR/.api-server.log"
    else
        echo "暂无日志"
    fi

    echo ""
    echo -e "${YELLOW}=== 前端 Web 日志 ===${NC}"
    if [ -f "$SCRIPT_DIR/.web-server.log" ]; then
        tail -20 "$SCRIPT_DIR/.web-server.log"
    else
        echo "暂无日志"
    fi
}

open_browser() {
    if check_web_status; then
        echo -e "${GREEN}🌐 在浏览器中打开...${NC}"
        if [[ "$OSTYPE" == "darwin"* ]]; then
            open "http://localhost:$WEB_PORT"
        elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
            xdg-open "http://localhost:$WEB_PORT"
        else
            echo "请手动打开: http://localhost:$WEB_PORT"
        fi
    else
        echo -e "${RED}❌ 服务未运行，无法打开${NC}"
        echo "先启动服务: $0 start"
    fi
}

case "${1:-help}" in
    start)
        start_server
        ;;
    stop)
        stop_server
        ;;
    restart)
        restart_server
        ;;
    status)
        show_status
        ;;
    logs)
        show_logs
        ;;
    open)
        open_browser
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        echo -e "${RED}❌ 未知命令: $1${NC}"
        show_help
        exit 1
        ;;
esac

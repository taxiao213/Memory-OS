#!/usr/bin/env node

/**
 * MemoryOS Web 启动脚本
 * 
 * 用法:
 *   memory-os-web                    # 使用默认配置启动
 *   MEMORY_OS_WEB_PORT=3000 memory-os-web  # 自定义端口
 *   NODE_ENV=production memory-os-web      # 生产模式
 */

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 从环境变量读取配置
const env = process.env.NODE_ENV === 'production' ? 'preview' : 'dev';
const args = [env];

// 端口配置
if (process.env.MEMORY_OS_WEB_PORT) {
  args.push('--port', process.env.MEMORY_OS_WEB_PORT);
}

// 主机配置
if (process.env.MEMORY_OS_WEB_HOST) {
  args.push('--host', process.env.MEMORY_OS_WEB_HOST);
}

// 严格模式（生产环境）
if (process.env.MEMORY_OS_WEB_STRICT === 'true') {
  args.push('--strictPort');
}

console.log(`[MemoryOS Web] 启动模式：${env}`);
console.log(`[MemoryOS Web] 端口：${process.env.MEMORY_OS_WEB_PORT || '5173'}`);
console.log(`[MemoryOS Web] 主机：${process.env.MEMORY_OS_WEB_HOST || 'localhost'}`);

// 启动 Vite
const child = spawn('npx', args, {
  cwd: join(__dirname, '..'),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

child.on('error', (error) => {
  console.error('[MemoryOS Web] 启动失败:', error);
  process.exit(1);
});

child.on('close', (code) => {
  if (code !== 0) {
    console.error(`[MemoryOS Web] 进程退出，代码：${code}`);
    process.exit(code);
  }
});

// 处理退出信号
process.on('SIGINT', () => {
  console.log('\n[MemoryOS Web] 正在停止...');
  child.kill('SIGINT');
});

process.on('SIGTERM', () => {
  console.log('\n[MemoryOS Web] 正在停止...');
  child.kill('SIGTERM');
});

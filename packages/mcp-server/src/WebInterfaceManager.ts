/**
 * Web 界面管理器
 * 
 * 根据配置自动启动/停止 Web 界面服务
 */

import { spawn, ChildProcess } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';

export interface WebInterfaceConfig {
  enabled: boolean;
  port: number;
  host: string;
  autoOpen: boolean;
  production: boolean;
}

class WebInterfaceManager {
  private webProcess: ChildProcess | null = null;
  private config: WebInterfaceConfig;
  private ready: boolean = false;
  private baseUrl: string = '';

  constructor(config: Partial<WebInterfaceConfig> = {}) {
    this.config = {
      enabled: config.enabled ?? false,
      port: config.port ?? 5173,
      host: config.host ?? 'localhost',
      autoOpen: config.autoOpen ?? false,
      production: config.production ?? false,
    };

    this.baseUrl = `http://${this.config.host}:${this.config.port}`;
  }

  /**
   * 启动 Web 界面
   */
  async start(): Promise<boolean> {
    if (!this.config.enabled) {
      console.log('[WebInterface] Web 界面已禁用');
      return false;
    }

    try {
      console.log('[WebInterface] 启动 Web 界面...');
      console.log(`[WebInterface] 配置：端口=${this.config.port}, 主机=${this.config.host}`);

      // 检查 Web 包是否存在
      const webDir = this.findWebDir();
      if (!webDir) {
        console.error('[WebInterface] 错误：找不到 Web 包目录');
        return false;
      }

      // 启动命令
      const command = this.config.production ? 'preview' : 'dev';
      const argsList = [command];
      if (this.config.host !== 'localhost') {
        argsList.push('--host', this.config.host);
      }
      argsList.push('--port', this.config.port.toString());

      console.log(`[WebInterface] 执行：npm ${argsList.join(' ')}`);

      // 启动子进程
      this.webProcess = spawn('npm', argsList, {
        cwd: webDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: process.platform === 'win32',
      });

      // 监听输出
      if (this.webProcess.stdout) {
        this.webProcess.stdout.on('data', (data) => {
          const output = data.toString();
          console.log(`[WebInterface] ${output.trim()}`);

          // 检测启动完成
          if (output.includes('Local:') || output.includes('ready in')) {
            this.ready = true;
            this.onWebReady();
          }
        });
      }

      if (this.webProcess.stderr) {
        this.webProcess.stderr.on('data', (data) => {
          console.error(`[WebInterface] 错误：${data.toString().trim()}`);
        });
      }

      this.webProcess.on('close', (code) => {
        console.log(`[WebInterface] 进程退出，代码：${code}`);
        this.ready = false;
        this.webProcess = null;
      });

      // 等待启动
      await this.waitForReady();

      return true;
    } catch (error) {
      console.error('[WebInterface] 启动失败:', error);
      return false;
    }
  }

  /**
   * 停止 Web 界面
   */
  async stop(): Promise<void> {
    if (this.webProcess) {
      console.log('[WebInterface] 停止 Web 界面...');
      
      if (process.platform === 'win32') {
        // Windows
        spawn('taskkill', ['/pid', this.webProcess.pid!.toString(), '/f', '/t']);
      } else {
        // Unix/Linux/macOS
        this.webProcess.kill('SIGTERM');
      }

      this.webProcess = null;
      this.ready = false;
    }
  }

  /**
   * 重启 Web 界面
   */
  async restart(): Promise<boolean> {
    await this.stop();
    await new Promise(resolve => setTimeout(resolve, 1000));
    return await this.start();
  }

  /**
   * 获取 Web 界面状态
   */
  getStatus(): {
    running: boolean;
    url: string;
    ready: boolean;
  } {
    return {
      running: this.webProcess !== null,
      url: this.baseUrl,
      ready: this.ready,
    };
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<WebInterfaceConfig>): void {
    const oldEnabled = this.config.enabled;
    this.config = { ...this.config, ...config };
    
    // 如果 enabled 状态改变，需要重启
    if (oldEnabled !== this.config.enabled) {
      this.restart();
    }
  }

  /**
   * 获取当前配置
   */
  getConfig(): WebInterfaceConfig {
    return { ...this.config };
  }

  /**
   * 查找 Web 包目录
   */
  private findWebDir(): string | null {
    const possiblePaths = [
      join(__dirname, '../web'),
      join(__dirname, '../../web'),
      join(__dirname, '../../../packages/web'),
      join(process.cwd(), 'packages/web'),
    ];

    for (const path of possiblePaths) {
      if (existsSync(join(path, 'package.json'))) {
        return path;
      }
    }

    return null;
  }

  /**
   * 等待 Web 服务就绪
   */
  private async waitForReady(maxAttempts = 30): Promise<void> {
    for (let i = 0; i < maxAttempts; i++) {
      if (this.ready) {
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    throw new Error('Web 服务启动超时');
  }

  /**
   * Web 服务就绪时的回调
   */
  private onWebReady(): void {
    console.log('[WebInterface] ✅ Web 界面已就绪');
    console.log(`[WebInterface] 访问地址：${this.baseUrl}`);

    // 自动打开浏览器
    if (this.config.autoOpen) {
      this.openInBrowser();
    }
  }

  /**
   * 在浏览器中打开
   */
  private openInBrowser(): void {
    const { spawn } = require('child_process');
    
    let command: string;
    let args: string[];

    switch (process.platform) {
      case 'darwin': // macOS
        command = 'open';
        args = [this.baseUrl];
        break;
      case 'win32': // Windows
        command = 'start';
        args = [this.baseUrl];
        break;
      default: // Linux
        command = 'xdg-open';
        args = [this.baseUrl];
    }

    spawn(command, args, { detached: true, stdio: 'ignore' });
  }
}

export default WebInterfaceManager;

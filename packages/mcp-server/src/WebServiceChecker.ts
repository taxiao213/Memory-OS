/**
 * Web 服务检查器
 * 
 * 用于检查和启动 Web 服务，确保 Web 界面可访问
 */

import { spawn, ChildProcess } from 'child_process';
import http from 'http';
import https from 'https';
import { join } from 'path';
import * as fs from 'fs';

export interface WebServiceConfig {
  enabled: boolean;
  check: boolean;
  port: number;
  host: string;
  timeout: number;
  maxAttempts: number;
  production: boolean;
}

class WebServiceChecker {
  private config: WebServiceConfig;
  private webProcess: ChildProcess | null = null;
  private isRunning: boolean = false;

  constructor(config: Partial<WebServiceConfig> = {}) {
    this.config = {
      enabled: config.enabled ?? false,
      check: config.check ?? true,
      port: config.port ?? 5173,
      host: config.host ?? 'localhost',
      timeout: config.timeout ?? 30000,
      maxAttempts: config.maxAttempts ?? 30,
      production: config.production ?? false,
    };
  }

  /**
   * 检查 Web 服务是否可访问
   */
  async checkWebService(): Promise<boolean> {
    const url = `${this.config.host === '0.0.0.0' ? 'localhost' : this.config.host}:${this.config.port}`;
    const protocol = this.config.port === 443 ? https : http;
    
    return new Promise((resolve) => {
      const req = protocol.get(`http://${url}`, (res) => {
        if (res.statusCode === 200 || res.statusCode === 304) {
          resolve(true);
        } else {
          resolve(false);
        }
      });

      req.on('error', () => {
        resolve(false);
      });

      req.setTimeout(5000, () => {
        req.destroy();
        resolve(false);
      });
    });
  }

  /**
   * 等待 Web 服务就绪
   */
  async waitForWebService(): Promise<boolean> {
    console.log(`[WebService] 等待 Web 服务就绪（最多 ${this.config.maxAttempts} 秒）...`);
    
    for (let i = 0; i < this.config.maxAttempts; i++) {
      const isReady = await this.checkWebService();
      if (isReady) {
        console.log(`[WebService] ✅ Web 服务已就绪（${i + 1}秒）`);
        return true;
      }
      
      if (i % 5 === 0 && i > 0) {
        console.log(`[WebService] 已等待 ${i}秒...`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.error(`[WebService] ❌ Web 服务启动超时（${this.config.maxAttempts}秒）`);
    return false;
  }

  /**
   * 启动 Web 服务
   */
  async startWebService(): Promise<boolean> {
    if (!this.config.enabled) {
      console.log('[WebService] Web 服务已禁用');
      return false;
    }

    if (this.isRunning) {
      console.log('[WebService] Web 服务已在运行中');
      return true;
    }

    try {
      console.log(`[WebService] 启动 Web 服务：http://${this.config.host}:${this.config.port}`);
      
      // 查找 web 包目录
      const webDir = this.findWebDir();
      if (!webDir) {
        console.error('[WebService] 错误：找不到 Web 包目录');
        return false;
      }

      console.log(`[WebService] Web 包目录：${webDir}`);

      // 启动命令
      const command = this.config.production ? 'preview' : 'dev';
      const argsList = [command];
      
      if (this.config.host !== 'localhost' && this.config.host !== '0.0.0.0') {
        argsList.push('--host', this.config.host);
      }
      
      argsList.push('--port', this.config.port.toString());

      console.log(`[WebService] 执行：npx vite ${argsList.join(' ')}`);

      // 启动子进程
      this.webProcess = spawn('npx', argsList, {
        cwd: webDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: process.platform === 'win32',
      });

      this.isRunning = true;

      // 监听输出
      if (this.webProcess.stdout) {
        this.webProcess.stdout.on('data', (data) => {
          const output = data.toString();
          console.log(`[Web] ${output.trim()}`);
        });
      }

      if (this.webProcess.stderr) {
        this.webProcess.stderr.on('data', (data) => {
          const output = data.toString();
          if (output.includes('ready') || output.includes('Local:')) {
            console.log(`[Web] ${output.trim()}`);
          } else {
            console.error(`[Web] 错误：${output.trim()}`);
          }
        });
      }

      this.webProcess.on('close', (code) => {
        console.log(`[WebService] 进程退出，代码：${code}`);
        this.isRunning = false;
        this.webProcess = null;
      });

      this.webProcess.on('error', (error) => {
        console.error('[WebService] 进程错误:', error);
        this.isRunning = false;
      });

      // 等待 Web 服务就绪
      const success = await this.waitForWebService();
      
      if (!success) {
        console.error('[WebService] Web 服务启动失败');
        await this.stopWebService();
        return false;
      }

      console.log('[WebService] ✅ Web 服务启动成功');
      console.log(`[WebService] 访问地址：http://${this.config.host}:${this.config.port}`);
      return true;
    } catch (error) {
      console.error('[WebService] 启动失败:', error);
      this.isRunning = false;
      return false;
    }
  }

  /**
   * 停止 Web 服务
   */
  async stopWebService(): Promise<void> {
    if (this.webProcess && this.isRunning) {
      console.log('[WebService] 停止 Web 服务...');
      
      if (process.platform === 'win32') {
        // Windows
        spawn('taskkill', ['/pid', this.webProcess.pid!.toString(), '/f', '/t']);
      } else {
        // Unix/Linux/macOS
        this.webProcess.kill('SIGTERM');
      }

      this.webProcess = null;
      this.isRunning = false;
      
      console.log('[WebService] Web 服务已停止');
    }
  }

  /**
   * 重启 Web 服务
   */
  async restartWebService(): Promise<boolean> {
    console.log('[WebService] 重启 Web 服务...');
    await this.stopWebService();
    await new Promise(resolve => setTimeout(resolve, 1000));
    return await this.startWebService();
  }

  /**
   * 获取 Web 服务状态
   */
  getStatus(): {
    enabled: boolean;
    running: boolean;
    url: string;
    port: number;
    host: string;
  } {
    return {
      enabled: this.config.enabled,
      running: this.isRunning,
      url: `http://${this.config.host}:${this.config.port}`,
      port: this.config.port,
      host: this.config.host,
    };
  }

  /**
   * 查找 Web 包目录
   */
  private findWebDir(): string | null {
    const possiblePaths = [
      join(process.cwd(), 'node_modules', '@memory-os', 'web'),
      join(__dirname, '..', '..'),
      join(__dirname, '..'),
    ];

    for (const path of possiblePaths) {
      try {
        if (fs.existsSync(join(path, 'package.json'))) {
          const packageJson = JSON.parse(fs.readFileSync(join(path, 'package.json'), 'utf-8'));
          if (packageJson.name === '@memory-os/web') {
            return path;
          }
        }
      } catch (error) {
        // 继续尝试下一个路径
      }
    }

    return null;
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<WebServiceConfig>): void {
    const oldEnabled = this.config.enabled;
    this.config = { ...this.config, ...config };
    
    // 如果 enabled 状态改变，需要重启
    if (oldEnabled !== this.config.enabled) {
      this.restartWebService();
    }
  }

  /**
   * 获取当前配置
   */
  getConfig(): WebServiceConfig {
    return { ...this.config };
  }
}

export default WebServiceChecker;

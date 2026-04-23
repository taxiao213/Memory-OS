/**
 * MemoryOS 定时同步器
 * 
 * 功能：
 * - 定时检查对话记录
 * - 自动同步到文件系统
 * - 支持配置同步间隔
 */

import { MemoryManager } from '@memory-os/core';
import * as fs from 'fs';
import * as path from 'path';

export interface SyncConfig {
  interval: number; // 同步间隔（毫秒）
  enabled: boolean;
  storagePath: string;
  indexPath: string;
}

export interface ConversationRecord {
  id: string;
  timestamp: string;
  ide: string;
  workspace?: string;
  project?: string;
  conversation: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp?: string;
  }>;
  tags?: string[];
}

export class SyncScheduler {
  private config: SyncConfig;
  private memoryManager: MemoryManager;
  private intervalId: NodeJS.Timeout | null = null;
  private pendingConversations: ConversationRecord[] = [];
  private lastSyncTime: Date | null = null;
  private conversationBuffer: string;

  constructor(memoryManager: MemoryManager, config?: Partial<SyncConfig>) {
    this.memoryManager = memoryManager;
    this.config = {
      interval: config?.interval || 5 * 60 * 1000, // 默认 5 分钟
      enabled: config?.enabled ?? true,
      storagePath: config?.storagePath || path.join(process.cwd(), 'memories'),
      indexPath: config?.indexPath || path.join(process.cwd(), 'memories', 'index.json'),
    };
    this.conversationBuffer = path.join(process.cwd(), '.memoryos', 'conversation-buffer.json');
    
    // 确保目录存在
    this.ensureDirectories();
    
    // 加载待同步的对话
    this.loadPendingConversations();
  }

  private ensureDirectories(): void {
    const dirs = [
      this.config.storagePath,
      path.dirname(this.conversationBuffer),
    ];
    
    for (const dir of dirs) {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  private loadPendingConversations(): void {
    try {
      if (fs.existsSync(this.conversationBuffer)) {
        const data = fs.readFileSync(this.conversationBuffer, 'utf-8');
        this.pendingConversations = JSON.parse(data);
        console.error(`[Sync] 加载了 ${this.pendingConversations.length} 条待同步对话`);
      }
    } catch (error) {
      console.error('[Sync] 加载待同步对话失败:', error);
      this.pendingConversations = [];
    }
  }

  private savePendingConversations(): void {
    try {
      fs.writeFileSync(
        this.conversationBuffer,
        JSON.stringify(this.pendingConversations, null, 2),
        'utf-8'
      );
    } catch (error) {
      console.error('[Sync] 保存待同步对话失败:', error);
    }
  }

  /**
   * 添加对话到同步队列
   */
  addConversation(record: ConversationRecord): void {
    this.pendingConversations.push(record);
    this.savePendingConversations();
    console.error(`[Sync] 添加对话到同步队列: ${record.id}`);
  }

  /**
   * 启动定时同步
   */
  start(): void {
    if (!this.config.enabled) {
      console.error('[Sync] 定时同步已禁用');
      return;
    }

    if (this.intervalId) {
      console.error('[Sync] 定时同步已在运行');
      return;
    }

    console.error(`[Sync] 启动定时同步，间隔: ${this.config.interval / 1000} 秒`);
    
    // 立即执行一次同步
    this.sync();
    
    // 设置定时器
    this.intervalId = setInterval(() => {
      this.sync();
    }, this.config.interval);
  }

  /**
   * 停止定时同步
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.error('[Sync] 定时同步已停止');
    }
  }

  /**
   * 执行同步
   */
  async sync(): Promise<number> {
    console.error(`[Sync] 开始同步，待处理: ${this.pendingConversations.length} 条`);
    
    let synced = 0;
    const failed: string[] = [];

    for (const record of [...this.pendingConversations]) {
      try {
        await this.syncConversation(record);
        synced++;
        
        // 从队列中移除
        const index = this.pendingConversations.indexOf(record);
        if (index > -1) {
          this.pendingConversations.splice(index, 1);
        }
      } catch (error) {
        console.error(`[Sync] 同步失败: ${record.id}`, error);
        failed.push(record.id);
      }
    }

    // 保存更新后的队列
    this.savePendingConversations();
    
    this.lastSyncTime = new Date();
    console.error(`[Sync] 同步完成: ${synced} 条成功, ${failed.length} 条失败`);
    
    return synced;
  }

  /**
   * 同步单条对话
   */
  private async syncConversation(record: ConversationRecord): Promise<void> {
    const date = new Date(record.timestamp).toISOString().split('T')[0];
    const time = new Date(record.timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    });

    // 生成标题
    const firstUserMsg = record.conversation.find(m => m.role === 'user');
    const title = firstUserMsg
      ? firstUserMsg.content.substring(0, 50) + (firstUserMsg.content.length > 50 ? '...' : '')
      : `对话记录 - ${time}`;

    // 生成 Markdown 内容
    const content = this.generateMarkdown(record, title, date, time);

    // 创建记忆
    await this.memoryManager.create({
      date,
      title: `${record.ide} 对话 - ${title}`,
      content,
      tags: [...(record.tags || []), '对话记录', `source:${record.ide}`],
      project: record.project || 'conversations',
      priority: 'medium',
    });
  }

  /**
   * 生成 Markdown 内容
   */
  private generateMarkdown(
    record: ConversationRecord,
    _title: string,
    date: string,
    time: string
  ): string {
    const lines: string[] = [
      `# ${record.ide} 对话记录`,
      '',
      `**时间**: ${date} ${time}`,
      `**来源**: ${record.ide}`,
      `**工作区**: ${record.workspace || '未知'}`,
      `**项目**: ${record.project || '未分类'}`,
      '',
      '---',
      '',
      '## 对话内容',
      '',
    ];

    for (const msg of record.conversation) {
      const roleLabel = msg.role === 'user' ? '👤 用户' : '🤖 AI';
      const timestamp = msg.timestamp 
        ? ` (${new Date(msg.timestamp).toLocaleTimeString('zh-CN')})`
        : '';
      
      lines.push(`### ${roleLabel}${timestamp}`);
      lines.push('');
      lines.push(msg.content);
      lines.push('');
      lines.push('---');
      lines.push('');
    }

    lines.push('*此记录由 MemoryOS 自动同步*');
    
    return lines.join('\n');
  }

  /**
   * 获取同步状态
   */
  getStatus(): {
    enabled: boolean;
    running: boolean;
    interval: number;
    pending: number;
    lastSync: string | null;
  } {
    return {
      enabled: this.config.enabled,
      running: this.intervalId !== null,
      interval: this.config.interval,
      pending: this.pendingConversations.length,
      lastSync: this.lastSyncTime?.toISOString() || null,
    };
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<SyncConfig>): void {
    if (config.interval !== undefined) {
      this.config.interval = config.interval;
      
      // 如果正在运行，重启定时器
      if (this.intervalId) {
        this.stop();
        this.start();
      }
    }
    
    if (config.enabled !== undefined) {
      this.config.enabled = config.enabled;
      
      if (config.enabled && !this.intervalId) {
        this.start();
      } else if (!config.enabled && this.intervalId) {
        this.stop();
      }
    }
  }
}

export default SyncScheduler;

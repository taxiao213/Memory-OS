/**
 * AI 对话自动捕获模块
 * 
 * 用于监听和记录 IDE 中 AI 对话上下文
 */

import { MemoryManager } from '@memory-os/core';

export interface AIConversation {
  id: string;
  timestamp: string;
  workspace: string;
  ide: string; // 'trae' | 'codebuddy' | 'vscode' | etc.
  conversation: ConversationTurn[];
  summary?: string;
  codeSnippets?: CodeSnippet[];
  tags: string[];
  project?: string;
}

export interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  metadata?: {
    fileName?: string;
    lineNumber?: number;
    command?: string;
    [key: string]: any;
  };
}

export interface CodeSnippet {
  fileName: string;
  language: string;
  code: string;
  description?: string;
}

export interface CaptureOptions {
  autoSummarize?: boolean;
  includeCodeSnippets?: boolean;
  minConversationLength?: number; // 最小对话轮数
  dedupe?: boolean; // 是否去重
}

class AIConversationCapture {
  private memoryManager: MemoryManager;
  private recentConversations: Map<string, AIConversation> = new Map();
  private readonly DEDUPE_WINDOW = 5 * 60 * 1000; // 5 分钟去重窗口

  constructor(memoryManager: MemoryManager) {
    this.memoryManager = memoryManager;
  }

  /**
   * 捕获 AI 对话
   * 由 IDE 插件调用此方法
   */
  async captureConversation(
    conversation: AIConversation,
    options: CaptureOptions = {}
  ): Promise<string> {
    const {
      autoSummarize = true,
      includeCodeSnippets = true,
      minConversationLength = 2,
      dedupe = true,
    } = options;

    // 1. 基础验证
    if (conversation.conversation.length < minConversationLength) {
      console.error('[Capture] 对话长度不足，跳过记录');
      return '';
    }

    // 2. 去重检查
    if (dedupe && this.isDuplicate(conversation)) {
      console.error('[Capture] 重复对话，跳过记录');
      return '';
    }

    // 3. 提取代码片段
    if (includeCodeSnippets) {
      conversation.codeSnippets = this.extractCodeSnippets(conversation);
    }

    // 4. 生成摘要
    if (autoSummarize) {
      conversation.summary = await this.generateSummary(conversation);
    }

    // 5. 自动分类和打标签
    const tags = this.autoTag(conversation);
    conversation.tags = [...conversation.tags, ...tags];

    // 6. 创建记忆
    const memory = await this.createMemory(conversation);

    // 7. 缓存用于去重
    this.recentConversations.set(this.getConversationHash(conversation), conversation);

    console.log(`[Capture] 已记录 AI 对话：${memory.id}`);
    return memory.id;
  }

  /**
   * 从对话中提取代码片段
   */
  private extractCodeSnippets(conv: AIConversation): CodeSnippet[] {
    const snippets: CodeSnippet[] = [];
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;

    for (const turn of conv.conversation) {
      let match;
      while ((match = codeBlockRegex.exec(turn.content)) !== null) {
        const [, language, code] = match;
        snippets.push({
          fileName: turn.metadata?.fileName || 'unknown',
          language: language || 'plaintext',
          code: code.trim(),
          description: `来自${turn.role === 'user' ? '用户' : 'AI'}的回复`,
        });
      }
    }

    return snippets;
  }

  /**
   * 生成对话摘要
   * 可以调用 AI 模型生成，这里先使用规则提取
   */
  private async generateSummary(conv: AIConversation): Promise<string> {
    // 简单实现：提取关键信息
    const userQuestions = conv.conversation
      .filter(turn => turn.role === 'user')
      .map(turn => turn.content.substring(0, 100));

    const aiSolutions = conv.conversation
      .filter(turn => turn.role === 'assistant')
      .map(turn => {
        // 提取总结性语句
        const summaryPatterns = [
          /总结[：:].*$/m,
          /总之[，,].*$/m,
          /综上所述[，,].*$/m,
          /我为您.*$/m,
        ];
        for (const pattern of summaryPatterns) {
          const match = turn.content.match(pattern);
          if (match) return match[0];
        }
        return turn.content.substring(0, 200);
      });

    return [
      '## 对话摘要',
      '',
      '### 用户问题',
      ...userQuestions.map(q => `- ${q}`),
      '',
      '### AI 解决方案',
      ...aiSolutions.map(s => `- ${s}`),
      '',
      `**时间**: ${new Date(conv.timestamp).toLocaleString()}`,
      `**IDE**: ${conv.ide}`,
      `**项目**: ${conv.project || '未指定'}`,
    ].join('\n');
  }

  /**
   * 自动打标签
   */
  private autoTag(conv: AIConversation): string[] {
    const tags = new Set<string>();
    const content = conv.conversation.map(t => t.content).join(' ').toLowerCase();

    // 基于关键词的标签
    const keywordTags: Record<string, string[]> = {
      'bug': ['bug', 'debug'],
      '错误': ['bug', 'error'],
      'fix': ['bugfix'],
      '修复': ['bugfix'],
      'function': ['function', 'code'],
      '函数': ['function', 'code'],
      'class': ['class', 'oop'],
      '类': ['class', 'oop'],
      'api': ['api', 'http'],
      '接口': ['api', 'http'],
      'test': ['testing'],
      '测试': ['testing'],
      'react': ['react', 'frontend'],
      'typescript': ['typescript', 'type'],
      'python': ['python'],
      'node': ['nodejs', 'backend'],
    };

    for (const [keyword, tagsToAdd] of Object.entries(keywordTags)) {
      if (content.includes(keyword.toLowerCase())) {
        tagsToAdd.forEach(tag => tags.add(tag));
      }
    }

    // 基于代码语言的标签
    if (conv.codeSnippets) {
      conv.codeSnippets.forEach(snippet => {
        tags.add(snippet.language);
      });
    }

    // 始终添加的标签
    tags.add('ai-conversation');
    tags.add(conv.ide);

    return Array.from(tags);
  }

  /**
   * 创建记忆
   */
  private async createMemory(conv: AIConversation) {
    const conversationText = conv.conversation
      .map(turn => `**${turn.role === 'user' ? '👤 用户' : '🤖 AI'}**: ${turn.content}`)
      .join('\n\n---\n\n');

    const memoryContent = [
      `# AI 对话记录`,
      '',
      `**时间**: ${new Date(conv.timestamp).toLocaleString()}`,
      `**IDE**: ${conv.ide}`,
      `**工作区**: ${conv.workspace}`,
      conv.project ? `**项目**: ${conv.project}` : '',
      '',
      '## 对话内容',
      '',
      conversationText,
      '',
      conv.summary ? '## AI 总结\n\n' + conv.summary : '',
      conv.codeSnippets && conv.codeSnippets.length > 0
        ? '## 代码片段\n\n' + conv.codeSnippets.map((s, i) => 
            `### 片段 ${i + 1}: ${s.fileName}\n\n\`\`\`${s.language}\n${s.code}\n\`\`\``
          ).join('\n\n')
        : '',
    ].filter(Boolean).join('\n');

    const dateStr = new Date(conv.timestamp).toISOString().split('T')[0];
    return await this.memoryManager.create({
      date: dateStr,
      title: `AI 对话：${conv.conversation[0]?.content.substring(0, 50)}...`,
      content: memoryContent,
      tags: conv.tags,
      project: conv.project,
      priority: 'medium',
    });
  }

  /**
   * 去重检查
   */
  private isDuplicate(conv: AIConversation): boolean {
    const hash = this.getConversationHash(conv);
    const recent = this.recentConversations.get(hash);
    
    if (!recent) return false;

    const now = new Date(conv.timestamp).getTime();
    const recentTime = new Date(recent.timestamp).getTime();

    return (now - recentTime) < this.DEDUPE_WINDOW;
  }

  /**
   * 生成对话哈希
   */
  private getConversationHash(conv: AIConversation): string {
    const content = conv.conversation
      .map(t => t.content.substring(0, 100))
      .join('|');
    
    // 简单哈希
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return `${conv.ide}-${hash}`;
  }

  /**
   * 清理过期缓存
   */
  cleanupCache() {
    const now = Date.now();
    for (const [hash, conv] of this.recentConversations.entries()) {
      const convTime = new Date(conv.timestamp).getTime();
      if ((now - convTime) > this.DEDUPE_WINDOW) {
        this.recentConversations.delete(hash);
      }
    }
  }
}

export default AIConversationCapture;

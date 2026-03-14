import { useState, useEffect } from 'react'

interface Memory {
  id: string
  date: string
  title: string
  content: string
  tags: string[]
  project?: string
  priority?: 'low' | 'medium' | 'high'
}

interface Stats {
  total: number
  today: number
  thisWeek: number
  projects: number
}

function App() {
  const [memories, setMemories] = useState<Memory[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, today: 0, thisWeek: 0, projects: 0 })
  const [loading, setLoading] = useState(true)
  const [apiAvailable, setApiAvailable] = useState(false)

  useEffect(() => {
    // Check if API is available
    fetch('http://localhost:3000/health')
      .then(res => res.json())
      .then(() => setApiAvailable(true))
      .catch(() => setApiAvailable(false))
      .finally(() => setLoading(false))

    // Load memories from file system (mock data for now)
    const mockMemories: Memory[] = [
      {
        id: '2026-03-14',
        date: '2026-03-14',
        title: 'MemoryOS 项目启动',
        content: '今天启动了 MemoryOS 项目，这是一个通用的个人记忆管理系统...',
        tags: ['AI 集成', 'MCP 协议', '架构设计'],
        project: 'memory-os',
        priority: 'high'
      }
    ]
    setMemories(mockMemories)
    setStats({ total: 1, today: 1, thisWeek: 1, projects: 1 })
  }, [])

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <span style={styles.logoIcon}>🧠</span>
          <h1 style={styles.logoText}>MemoryOS</h1>
        </div>
        <div style={styles.status}>
          <span style={{
            ...styles.statusDot,
            background: apiAvailable ? '#4ade80' : '#f59e0b'
          }} />
          <span style={styles.statusText}>
            {apiAvailable ? 'API 已连接' : 'API 连接中...'}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        {/* Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.total}</div>
            <div style={styles.statLabel}>总记忆数</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.today}</div>
            <div style={styles.statLabel}>今日</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.thisWeek}</div>
            <div style={styles.statLabel}>本周</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.projects}</div>
            <div style={styles.statLabel}>项目</div>
          </div>
        </div>

        {/* Features */}
        <div style={styles.features}>
          <h2 style={styles.sectionTitle}>功能特性</h2>
          <div style={styles.featuresGrid}>
            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>⌨️</div>
              <h3 style={styles.featureTitle}>CLI 工具</h3>
              <p style={styles.featureDesc}>
                快速录入和查询记忆的命令行工具
              </p>
              <code style={styles.code}>memory-os add "内容"</code>
            </div>

            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>🔌</div>
              <h3 style={styles.featureTitle}>MCP 集成</h3>
              <p style={styles.featureDesc}>
                与 AI 工具（Gemini、Claude Code 等）无缝集成
              </p>
              <code style={styles.code}>@memory-os 创建记忆</code>
            </div>

            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>📝</div>
              <h3 style={styles.featureTitle}>Obsidian 同步</h3>
              <p style={styles.featureDesc}>
                与 Obsidian 笔记双向同步
              </p>
              <code style={styles.code}>memory-os sync</code>
            </div>

            <div style={styles.featureCard}>
              <div style={styles.featureIcon}>🌐</div>
              <h3 style={styles.featureTitle}>REST API</h3>
              <p style={styles.featureDesc}>
                完整的 RESTful API 接口
              </p>
              <code style={styles.code}>GET /api/memories</code>
            </div>
          </div>
        </div>

        {/* Recent Memories */}
        <div style={styles.memories}>
          <h2 style={styles.sectionTitle}>最近记忆</h2>
          {memories.length > 0 ? (
            memories.map(memory => (
              <div key={memory.id} style={styles.memoryCard}>
                <div style={styles.memoryDate}>{memory.date}</div>
                <h3 style={styles.memoryTitle}>{memory.title}</h3>
                <p style={styles.memoryContent}>{memory.content}</p>
                <div style={styles.memoryTags}>
                  {memory.tags.map(tag => (
                    <span key={tag} style={styles.tag}>{tag}</span>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>📝</div>
              <p style={styles.emptyText}>暂无记忆</p>
              <p style={styles.emptySubtext}>使用 CLI 工具添加第一条记忆</p>
            </div>
          )}
        </div>

        {/* Quick Start */}
        <div style={styles.quickStart}>
          <h2 style={styles.sectionTitle}>快速开始</h2>
          <div style={styles.steps}>
            <div style={styles.step}>
              <div style={styles.stepNumber}>1</div>
              <div style={styles.stepContent}>
                <h4 style={styles.stepTitle}>安装 CLI 工具</h4>
                <code style={styles.stepCode}>cd packages/cli && npm link</code>
              </div>
            </div>
            <div style={styles.step}>
              <div style={styles.stepNumber}>2</div>
              <div style={styles.stepContent}>
                <h4 style={styles.stepTitle}>添加记忆</h4>
                <code style={styles.stepCode}>memory-os add "内容" --tags 标签</code>
              </div>
            </div>
            <div style={styles.step}>
              <div style={styles.stepNumber}>3</div>
              <div style={styles.stepContent}>
                <h4 style={styles.stepTitle}>查询记忆</h4>
                <code style={styles.stepCode}>memory-os search "关键词"</code>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p style={styles.footerText}>
          MemoryOS v0.1.0 - 通用记忆管理系统
        </p>
        <p style={styles.footerLinks}>
          <a href="#" style={styles.footerLink}>文档</a>
          <span style={styles.footerSeparator}>·</span>
          <a href="#" style={styles.footerLink}>GitHub</a>
          <span style={styles.footerSeparator}>·</span>
          <a href="#" style={styles.footerLink}>API</a>
        </p>
      </footer>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 40px',
    background: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  logoIcon: {
    fontSize: '32px'
  },
  logoText: {
    fontSize: '24px',
    fontWeight: '700',
    color: 'white',
    margin: 0
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    background: 'rgba(255, 255, 255, 0.15)',
    borderRadius: '100px'
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%'
  },
  statusText: {
    color: 'white',
    fontSize: '14px',
    fontWeight: '500'
  },
  main: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '40px 20px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '40px'
  },
  statCard: {
    background: 'rgba(255, 255, 255, 0.15)',
    borderRadius: '16px',
    padding: '24px',
    textAlign: 'center' as const
  },
  statValue: {
    fontSize: '48px',
    fontWeight: '700',
    color: 'white',
    marginBottom: '8px'
  },
  statLabel: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase' as const,
    letterSpacing: '1px'
  },
  features: {
    marginBottom: '40px'
  },
  sectionTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: 'white',
    marginBottom: '24px'
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px'
  },
  featureCard: {
    background: 'rgba(255, 255, 255, 0.15)',
    borderRadius: '16px',
    padding: '24px',
    transition: 'transform 0.3s'
  },
  featureIcon: {
    fontSize: '40px',
    marginBottom: '12px'
  },
  featureTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: 'white',
    marginBottom: '8px'
  },
  featureDesc: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: '1.6',
    marginBottom: '12px'
  },
  code: {
    display: 'block',
    background: 'rgba(0, 0, 0, 0.3)',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#4ade80',
    fontFamily: 'monospace'
  },
  memories: {
    marginBottom: '40px'
  },
  memoryCard: {
    background: 'rgba(255, 255, 255, 0.15)',
    borderRadius: '16px',
    padding: '24px',
    marginBottom: '16px'
  },
  memoryDate: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: '8px',
    textTransform: 'uppercase' as const
  },
  memoryTitle: {
    fontSize: '20px',
    fontWeight: '600',
    color: 'white',
    marginBottom: '12px'
  },
  memoryContent: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: '1.7',
    marginBottom: '16px'
  },
  memoryTags: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const
  },
  tag: {
    padding: '4px 12px',
    background: 'rgba(255, 255, 255, 0.2)',
    borderRadius: '100px',
    fontSize: '12px',
    color: 'white',
    fontWeight: '500'
  },
  emptyState: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '16px'
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '16px',
    opacity: 0.5
  },
  emptyText: {
    fontSize: '18px',
    color: 'white',
    marginBottom: '8px'
  },
  emptySubtext: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.7)'
  },
  quickStart: {
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '16px',
    padding: '32px',
    backdropFilter: 'blur(10px)'
  },
  steps: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px'
  },
  step: {
    display: 'flex',
    gap: '16px',
    alignItems: 'flex-start'
  },
  stepNumber: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '18px',
    fontWeight: '700',
    color: 'white',
    flexShrink: 0
  },
  stepContent: {
    flex: 1
  },
  stepTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: 'white',
    marginBottom: '8px',
    margin: '0 0 8px 0'
  },
  stepCode: {
    display: 'block',
    background: 'rgba(0, 0, 0, 0.3)',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#4ade80',
    fontFamily: 'monospace',
    margin: 0
  },
  footer: {
    borderTop: '1px solid rgba(255, 255, 255, 0.2)',
    padding: '24px 40px',
    textAlign: 'center' as const
  },
  footerText: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: '8px'
  },
  footerLinks: {
    fontSize: '14px',
    color: 'rgba(255, 255, 255, 0.7)'
  },
  footerLink: {
    color: 'rgba(255, 255, 255, 0.9)',
    textDecoration: 'none'
  },
  footerSeparator: {
    margin: '0 8px',
    color: 'rgba(255, 255, 255, 0.5)'
  }
}

export default App

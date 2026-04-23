import React, { useState } from 'react'

interface Memory {
  id: string
  date: string
  title: string
  content: string
  tags: string[]
}

const colors = {
  primary: '#7C3AED',
  accent: '#7C3AED',
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F9FAFB',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  border: '#E5E7EB',
  shadow: 'rgba(0, 0, 0, 0.1)',
}

const CalendarPreview = () => {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null)

  // 示例记忆数据
  const memories: Memory[] = [
    { id: '1', date: '2026-03-01', title: '项目启动会议', content: '...', tags: ['会议'] },
    { id: '2', date: '2026-03-01', title: '需求分析', content: '...', tags: ['需求'] },
    { id: '3', date: '2026-03-05', title: '技术选型', content: '...', tags: ['技术'] },
    { id: '4', date: '2026-03-05', title: '架构设计', content: '...', tags: ['架构'] },
    { id: '5', date: '2026-03-05', title: '数据库设计', content: '...', tags: ['数据库'] },
    { id: '6', date: '2026-03-05', title: 'API 设计', content: '...', tags: ['API'] },
    { id: '7', date: '2026-03-05', title: '前端框架', content: '...', tags: ['前端'] },
    { id: '8', date: '2026-03-05', title: '部署方案', content: '...', tags: ['部署'] },
    { id: '9', date: '2026-03-05', title: '测试计划', content: '...', tags: ['测试'] },
    { id: '10', date: '2026-03-10', title: '编码实现', content: '...', tags: ['开发'] },
    { id: '11', date: '2026-03-10', title: '代码审查', content: '...', tags: ['审查'] },
    { id: '12', date: '2026-03-10', title: '单元测试', content: '...', tags: ['测试'] },
    { id: '13', date: '2026-03-15', title: '集成测试', content: '...', tags: ['测试'] },
    { id: '14', date: '2026-03-15', title: '性能优化', content: '...', tags: ['优化'] },
    { id: '15', date: '2026-03-15', title: '安全审计', content: '...', tags: ['安全'] },
    { id: '16', date: '2026-03-15', title: '文档编写', content: '...', tags: ['文档'] },
    { id: '17', date: '2026-03-15', title: '用户培训', content: '...', tags: ['培训'] },
    { id: '18', date: '2026-03-15', title: '上线准备', content: '...', tags: ['上线'] },
    { id: '19', date: '2026-03-15', title: '监控配置', content: '...', tags: ['监控'] },
    { id: '20', date: '2026-03-15', title: '备份策略', content: '...', tags: ['备份'] },
    { id: '21', date: '2026-03-15', title: '灾难恢复', content: '...', tags: ['灾备'] },
    { id: '22', date: '2026-03-15', title: '性能基准', content: '...', tags: ['性能'] },
  ]

  // 生成日历数据
  const generateCalendarDays = () => {
    const days: Array<{ type: 'empty' | 'day'; value?: number; count?: number; memories?: Memory[]; key: string }> = []
    
    // 空白天数（3 月 1 日是周六）
    for (let i = 0; i < 5; i++) {
      days.push({ type: 'empty', key: `empty-${i}` })
    }
    
    // 日期
    for (let day = 1; day <= 31; day++) {
      const dateStr = `2026-03-${String(day).padStart(2, '0')}`
      const dayMemories = memories.filter(m => m.date === dateStr)
      days.push({
        type: 'day',
        value: day,
        count: dayMemories.length,
        memories: dayMemories,
        key: `day-${day}`
      })
    }
    
    return days
  }

  const calendarDays = generateCalendarDays()

  // 方案一：颜色渐变
  const getColorByCount = (count: number) => {
    if (count >= 10) return '#7C3AED'      // 紫色
    if (count >= 6) return '#15803D'       // 深绿
    if (count >= 3) return '#22C55E'       // 中绿
    if (count >= 1) return '#86EFAC'       // 浅绿
    return colors.border
  }

  // 方案二：大小变化
  const getSizeByCount = (count: number) => {
    if (count >= 10) return { fontSize: '13px', padding: '4px 10px', fontWeight: '600' as const }
    if (count >= 6) return { fontSize: '12px', padding: '3px 8px' }
    if (count >= 3) return { fontSize: '11px', padding: '2px 6px' }
    return { fontSize: '10px', padding: '1px 4px' }
  }

  // 方案四：环形进度条
  const renderRing = (count: number, size: number = 28) => {
    const percentage = Math.min(count / 10, 1)
    const circumference = 2 * Math.PI * 10
    const strokeDashoffset = circumference - percentage * circumference
    
    return (
      <svg width={size} height={size} style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
        <circle
          cx="14"
          cy="14"
          r="10"
          fill="none"
          stroke={colors.border}
          strokeWidth="2"
        />
        <circle
          cx="14"
          cy="14"
          r="10"
          fill="none"
          stroke={colors.accent}
          strokeWidth="2"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform="rotate(-90 14 14)"
        />
      </svg>
    )
  }

  const styles = {
    container: {
      minHeight: '100vh',
      background: colors.bgSecondary,
      padding: '40px',
    } as React.CSSProperties,
    title: {
      fontSize: '32px',
      fontWeight: '700' as const,
      color: colors.textPrimary,
      marginBottom: '40px',
      textAlign: 'center' as const,
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
      gap: '40px',
      marginBottom: '60px',
    } as React.CSSProperties,
    card: {
      background: colors.bgPrimary,
      borderRadius: '16px',
      padding: '24px',
      boxShadow: `0 4px 12px ${colors.shadow}`,
    } as React.CSSProperties,
    cardTitle: {
      fontSize: '20px',
      fontWeight: '600' as const,
      color: colors.textPrimary,
      marginBottom: '8px',
    } as React.CSSProperties,
    cardDesc: {
      fontSize: '14px',
      color: colors.textSecondary,
      marginBottom: '20px',
    } as React.CSSProperties,
    calendarHeader: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7, 1fr)',
      gap: '8px',
      marginBottom: '12px',
    } as React.CSSProperties,
    weekday: {
      textAlign: 'center' as const,
      fontSize: '12px',
      fontWeight: '600' as const,
      color: colors.textTertiary,
      padding: '8px',
    } as React.CSSProperties,
    calendarGrid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(7, 1fr)',
      gap: '8px',
    } as React.CSSProperties,
    calendarDay: {
      aspectRatio: '1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: colors.bgPrimary,
      border: `1px solid ${colors.border}`,
      borderRadius: '8px',
      fontSize: '14px',
      color: colors.textPrimary,
      position: 'relative' as const,
      cursor: 'pointer',
      transition: 'all 0.2s',
    } as React.CSSProperties,
    calendarDayEmpty: {
      aspectRatio: '1',
    } as React.CSSProperties,
    calendarDayCount: {
      position: 'absolute' as const,
      bottom: '4px',
      fontSize: '10px',
      color: 'white',
      borderRadius: '10px',
      textAlign: 'center' as const,
      transition: 'all 0.2s',
    } as React.CSSProperties,
    tooltip: {
      position: 'absolute' as const,
      bottom: '100%',
      left: '50%',
      transform: 'translateX(-50%)',
      background: colors.textPrimary,
      color: 'white',
      padding: '8px 12px',
      borderRadius: '8px',
      fontSize: '12px',
      whiteSpace: 'nowrap' as const,
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      zIndex: 1000,
      marginBottom: '8px',
    } as React.CSSProperties,
    dots: {
      display: 'flex',
      gap: '3px',
      position: 'absolute' as const,
      bottom: '4px',
    } as React.CSSProperties,
    dot: {
      width: '6px',
      height: '6px',
      borderRadius: '50%',
      background: colors.accent,
    } as React.CSSProperties,
    legend: {
      display: 'flex',
      gap: '16px',
      marginTop: '16px',
      flexWrap: 'wrap' as const,
    } as React.CSSProperties,
    legendItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '12px',
      color: colors.textSecondary,
    } as React.CSSProperties,
    legendColor: {
      width: '16px',
      height: '16px',
      borderRadius: '4px',
    } as React.CSSProperties,
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>📅 日历记忆数量显示方案预览</h1>
      
      <div style={styles.grid}>
        {/* 方案一：颜色渐变 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>🎨 方案一：颜色渐变</h2>
          <p style={styles.cardDesc}>根据记忆数量使用不同颜色深浅</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              return (
                <div 
                  key={day.key}
                  style={{
                    ...styles.calendarDay,
                    background: day.count && day.count > 0 ? getColorByCount(day.count) : colors.bgPrimary,
                    color: day.count && day.count > 0 ? 'white' : colors.textPrimary,
                  }}
                >
                  {day.value}
                  {day.count && day.count > 0 && (
                    <span style={styles.calendarDayCount}>{day.count}</span>
                  )}
                </div>
              )
            })}
          </div>
          
          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#86EFAC' }}></div>
              <span>1-2 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#22C55E' }}></div>
              <span>3-5 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#15803D' }}></div>
              <span>6-9 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#7C3AED' }}></div>
              <span>10+ 条</span>
            </div>
          </div>
        </div>

        {/* 方案二：大小变化 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>📏 方案二：大小变化</h2>
          <p style={styles.cardDesc}>根据记忆数量动态调整标签大小</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              const sizeStyle = day.count && day.count > 0 ? getSizeByCount(day.count) : {}
              return (
                <div key={day.key} style={styles.calendarDay}>
                  {day.value}
                  {day.count && day.count > 0 && (
                    <span style={{ ...styles.calendarDayCount, ...sizeStyle, background: colors.accent }}>
                      {day.count}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* 方案三：圆点堆叠 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>⚫ 方案三：圆点堆叠</h2>
          <p style={styles.cardDesc}>使用圆点数量表示记忆范围</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              const dotCount = day.count && day.count > 0 ? Math.min(Math.ceil(day.count / 3), 3) : 0
              return (
                <div key={day.key} style={styles.calendarDay}>
                  {day.value}
                  {dotCount > 0 && (
                    <div style={styles.dots}>
                      {Array.from({ length: dotCount }).map((_, i) => (
                        <div key={i} style={styles.dot}></div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          
          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div style={{ display: 'flex', gap: '3px' }}>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
              </div>
              <span>1-3 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ display: 'flex', gap: '3px' }}>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
              </div>
              <span>4-6 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ display: 'flex', gap: '3px' }}>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
                <div style={{ ...styles.dot, width: '8px', height: '8px' }}></div>
              </div>
              <span>7+ 条</span>
            </div>
          </div>
        </div>

        {/* 方案四：环形进度条 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>⭕ 方案四：环形进度条</h2>
          <p style={styles.cardDesc}>环形进度条表示记忆丰富度</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              return (
                <div key={day.key} style={{ ...styles.calendarDay, background: day.count && day.count > 15 ? '#F3E8FF' : colors.bgPrimary }}>
                  {day.count && day.count > 0 && renderRing(day.count)}
                  <span style={{ position: 'relative', zIndex: 1 }}>{day.value}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 方案五：悬停详情 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>💡 方案五：悬停详情</h2>
          <p style={styles.cardDesc}>鼠标悬停显示记忆预览列表</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              const isHovered = hoveredDay === day.value
              return (
                <div 
                  key={day.key}
                  style={styles.calendarDay}
                  onMouseEnter={() => day.count && day.count > 0 && setHoveredDay(day.value!)}
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  {day.value}
                  {day.count && day.count > 0 && (
                    <span style={{ ...styles.calendarDayCount, background: colors.accent }}>
                      {day.count}
                    </span>
                  )}
                  {isHovered && day.memories && day.memories.length > 0 && (
                    <div style={styles.tooltip}>
                      <div style={{ fontWeight: '600', marginBottom: '4px' }}>{day.count} 条记忆</div>
                      {day.memories.slice(0, 3).map(m => (
                        <div key={m.id} style={{ fontSize: '11px', opacity: 0.9 }}>{m.title}</div>
                      ))}
                      {day.memories.length > 3 && (
                        <div style={{ fontSize: '11px', marginTop: '4px', opacity: 0.7 }}>
                          还有 {day.memories.length - 3} 条...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* 组合方案：颜色渐变 + 悬停详情 */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}>✨ 组合方案（推荐）</h2>
          <p style={styles.cardDesc}>颜色渐变 + 悬停详情预览</p>
          
          <div style={styles.calendarHeader}>
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} style={styles.weekday}>{day}</div>
            ))}
          </div>
          
          <div style={styles.calendarGrid}>
            {calendarDays.map(day => {
              if (day.type === 'empty') {
                return <div key={day.key} style={styles.calendarDayEmpty}></div>
              }
              const isHovered = hoveredDay === day.value
              return (
                <div 
                  key={day.key}
                  style={{
                    ...styles.calendarDay,
                    background: day.count && day.count > 0 ? getColorByCount(day.count) : colors.bgPrimary,
                    color: day.count && day.count > 0 ? 'white' : colors.textPrimary,
                  }}
                  onMouseEnter={() => day.count && day.count > 0 && setHoveredDay(day.value!)}
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  {day.value}
                  {day.count && day.count > 0 && (
                    <span style={{ ...styles.calendarDayCount, background: 'rgba(255,255,255,0.3)' }}>
                      {day.count}
                    </span>
                  )}
                  {isHovered && day.memories && day.memories.length > 0 && (
                    <div style={styles.tooltip}>
                      <div style={{ fontWeight: '600', marginBottom: '4px' }}>{day.count} 条记忆</div>
                      {day.memories.slice(0, 3).map(m => (
                        <div key={m.id} style={{ fontSize: '11px', opacity: 0.9 }}>{m.title}</div>
                      ))}
                      {day.memories.length > 3 && (
                        <div style={{ fontSize: '11px', marginTop: '4px', opacity: 0.7 }}>
                          还有 {day.memories.length - 3} 条...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          
          <div style={styles.legend}>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#86EFAC' }}></div>
              <span>1-2 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#22C55E' }}></div>
              <span>3-5 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#15803D' }}></div>
              <span>6-9 条</span>
            </div>
            <div style={styles.legendItem}>
              <div style={{ ...styles.legendColor, background: '#7C3AED' }}></div>
              <span>10+ 条</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CalendarPreview

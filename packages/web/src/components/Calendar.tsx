import { useState } from 'react'

interface Memory {
  id: string
  date: string
  title: string
  content: string
  tags: string[]
  project?: string
  priority?: 'low' | 'medium' | 'high'
}

interface CalendarDay {
  type: 'empty' | 'day'
  value?: number
  isToday?: boolean
  count?: number
  memories?: Memory[]
  key: string
}

interface CalendarProps {
  memories: Memory[]
  currentMonth: { year: number; month: number }
  onPrevMonth: () => void
  onNextMonth: () => void
  onToday: () => void
  onDayClick: (day: number) => void
}

const colors = {
  bgPrimary: '#ffffff',
  bgSecondary: '#f7f7f8',
  textPrimary: '#2d3436',
  textSecondary: '#636e72',
  textTertiary: '#b2bec3',
  accent: '#6c5ce7',
  border: '#dfe6e9',
  shadow: 'rgba(0, 0, 0, 0.08)',
}

const styles: Record<string, React.CSSProperties> = {
  calendarSection: {
    background: colors.bgPrimary,
    borderRadius: '16px',
    padding: '32px',
    marginBottom: '32px',
    boxShadow: `0 4px 16px ${colors.shadow}`,
  },
  calendarHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '28px',
  },
  calendarTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: '-0.5px',
  },
  calendarNav: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  calendarNavBtn: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    border: `1px solid ${colors.border}`,
    background: colors.bgPrimary,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    fontSize: '24px',
    color: colors.textSecondary,
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  calendarTodayBtn: {
    padding: '14px 24px',
    borderRadius: '12px',
    border: `1px solid ${colors.border}`,
    background: colors.bgPrimary,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    fontSize: '16px',
    fontWeight: '600' as const,
    color: colors.textSecondary,
    whiteSpace: 'nowrap' as const,
    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
  },
  calendarGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, 1fr)',
    gap: '4px',
  },
  calendarWeekday: {
    textAlign: 'center',
    fontSize: '13px',
    fontWeight: '600' as const,
    color: colors.textTertiary,
    padding: '12px 0',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  calendarDay: {
    aspectRatio: '1',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
    position: 'relative' as const,
    fontSize: '16px',
    minHeight: '56px',
    cursor: 'pointer',
  },
  calendarDayEmpty: {
    aspectRatio: '1',
    borderRadius: '8px',
    cursor: 'default' as const,
  },
  calendarDayCount: {
    position: 'absolute' as const,
    bottom: '10px',
    right: '10px',
    fontSize: '12px',
    color: 'white',
    borderRadius: '14px',
    padding: '4px 10px',
    minWidth: '28px',
    textAlign: 'center' as const,
    fontWeight: '700' as const,
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    lineHeight: '1',
  },
  legend: {
    display: 'flex',
    gap: '16px',
    marginTop: '16px',
    flexWrap: 'wrap',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: colors.textSecondary,
  },
  legendColor: {
    width: '16px',
    height: '16px',
    borderRadius: '4px',
  },
}

function Calendar({ memories, currentMonth, onPrevMonth, onNextMonth, onToday, onDayClick }: CalendarProps) {
  const [selectedDate, setSelectedDate] = useState<{ year: number; month: number; day: number } | null>(null)

  const getMemoryCountColor = (count: number) => {
    if (count >= 10) return '#7C3AED'
    if (count >= 6) return '#15803D'
    if (count >= 3) return '#22C55E'
    if (count >= 1) return '#86EFAC'
    return 'transparent'
  }

  const generateCalendarDays = (): CalendarDay[] => {
    const firstDay = new Date(currentMonth.year, currentMonth.month - 1, 1)
    const lastDay = new Date(currentMonth.year, currentMonth.month, 0)
    const startDay = firstDay.getDay()
    const totalDays = lastDay.getDate()
    const today = new Date()

    const days: CalendarDay[] = []

    for (let i = 0; i < startDay; i++) {
      days.push({ type: 'empty', key: `empty-${i}` })
    }

    for (let day = 1; day <= totalDays; day++) {
      const dateStr = `${currentMonth.year}-${String(currentMonth.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const dayMemories = memories.filter(m => m.date.startsWith(dateStr))
      const count = dayMemories.length

      const isToday =
        day === today.getDate() &&
        currentMonth.month === today.getMonth() + 1 &&
        currentMonth.year === today.getFullYear()

      days.push({
        type: 'day',
        value: day,
        isToday,
        count,
        memories: dayMemories,
        key: `day-${day}`,
      })
    }

    return days
  }

  const handleDayClick = (day: number) => {
    setSelectedDate({ year: currentMonth.year, month: currentMonth.month, day })
    onDayClick(day)
  }

  const calendarDays = generateCalendarDays()

  return (
    <>
      <div className="calendar-section" style={styles.calendarSection}>
        <div className="calendar-header" style={styles.calendarHeader}>
          <div className="calendar-title" style={styles.calendarTitle}>
            {currentMonth.year}年{currentMonth.month}月
          </div>
          <div className="calendar-nav" style={styles.calendarNav}>
            <button style={styles.calendarNavBtn} onClick={onPrevMonth} title="上个月">
              ‹
            </button>
            <button style={styles.calendarTodayBtn} onClick={onToday}>
              今天
            </button>
            <button style={styles.calendarNavBtn} onClick={onNextMonth} title="下个月">
              ›
            </button>
          </div>
        </div>
        <div className="calendar-grid" style={styles.calendarGrid}>
          {['日', '一', '二', '三', '四', '五', '六'].map((day) => (
            <div key={day} className="calendar-weekday" style={styles.calendarWeekday}>
              {day}
            </div>
          ))}

          {calendarDays.map((day: CalendarDay) => {
            if (day.type === 'empty') {
              return (
                <div key={day.key} className="calendar-day empty" style={styles.calendarDayEmpty}></div>
              )
            }

            const hasMemory = day.count !== undefined && day.count > 0
            const isToday = day.isToday

            const bgColor = isToday
              ? colors.accent
              : hasMemory
              ? getMemoryCountColor(day.count!)
              : colors.bgPrimary
            const textColor = isToday ? 'white' : hasMemory ? 'white' : colors.textPrimary

            return (
              <div
                key={day.key}
                className={`calendar-day ${isToday ? 'today' : ''} ${hasMemory ? 'has-memory' : ''}`}
                onClick={() => day.value && handleDayClick(day.value)}
                style={{
                  ...styles.calendarDay,
                  background: bgColor,
                  color: textColor,
                  fontWeight: isToday ? '600' : 'normal',
                  cursor: 'pointer',
                }}
              >
                <span style={{ position: 'relative', zIndex: 1 }}>{day.value}</span>
                {hasMemory ? (
                  <span
                    style={{
                      ...styles.calendarDayCount,
                      background: isToday ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)',
                    }}
                  >
                    {day.count}
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>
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
    </>
  )
}

export default Calendar

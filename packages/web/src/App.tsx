import { useState, useEffect, useRef } from 'react'
import Calendar from './components/Calendar'
// @ts-ignore
import JSZip from 'jszip'
// @ts-ignore
import { saveAs } from 'file-saver'

interface Memory {
  id: string
  date: string
  title: string
  content: string
  tags: string[]
  project?: string
  priority?: 'low' | 'medium' | 'high'
  source?: string
}

interface Stats {
  total: number
  aiTools: number
  aiToolsTags: string[]
  obsidianSync: number
  storage: string
  available?: string
}

function App() {
  const [activeNav, setActiveNav] = useState('dashboard')
  const [searchQuery, setSearchQuery] = useState('')
  const [memories, setMemories] = useState<Memory[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, aiTools: 0, aiToolsTags: [], obsidianSync: 0, storage: '' })
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  })
  const [isSyncing, setIsSyncing] = useState(false)
  const [isSessionSyncing, setIsSessionSyncing] = useState(false)
  const [sessionSyncStatus, setSessionSyncStatus] = useState<{agent: string; sessionCount: number; status: string}[]>([])
  const [filteredMemories, setFilteredMemories] = useState<Memory[]>([])
  const [searchMode, setSearchMode] = useState<'keyword' | 'semantic'>('semantic')
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([])
  const [showNewMemoryModal, setShowNewMemoryModal] = useState(false)
  const [showCalendarModal, setShowCalendarModal] = useState(false)
  const [selectedDate, setSelectedDate] = useState<{ year: number; month: number; day: number } | null>(null)
  const [selectedDateMemories, setSelectedDateMemories] = useState<Memory[]>([])
  const [newMemoryTitle, setNewMemoryTitle] = useState('')
  const [newMemoryContent, setNewMemoryContent] = useState('')
  const [newMemoryTags, setNewMemoryTags] = useState('')
  const [newMemoryProject, setNewMemoryProject] = useState('')
  const [newMemorySource, setNewMemorySource] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // 日历视图页面状态
  const [calendarViewMode, setCalendarViewMode] = useState<'month' | 'week' | 'day'>('month')
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null)
  
  // 全部记忆页面状态
  const [memoryFilter, setMemoryFilter] = useState<string>('all')
  const [memorySort, setMemorySort] = useState<string>('date-desc')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [selectedSource, setSelectedSource] = useState<string>('')
  const [selectedMemoryIds, setSelectedMemoryIds] = useState<string[]>([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<'single' | 'batch'>('single')
  const [memoryToDelete, setMemoryToDelete] = useState<string | null>(null)
  
  // 知识库页面状态
  const [trendViewMode, setTrendViewMode] = useState<'day' | 'week' | 'month'>('day')

  // 设置页面状态
  const [settingsTab, setSettingsTab] = useState<'general' | 'sync'>('general')
  const [syncEnabled, setSyncEnabled] = useState(false)
  const [obsidianPath, setObsidianPath] = useState('')
  const [filePath, setFilePath] = useState('./memory-os-files')
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [language, setLanguage] = useState<'zh-CN' | 'en'>('zh-CN')
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [previewMemory, setPreviewMemory] = useState<Memory | null>(null)

  // 初始化来源 - 从 URL 参数或 localStorage 获取
  useEffect(() => {
    // 1. 尝试从 URL 参数获取
    const urlParams = new URLSearchParams(window.location.search)
    const urlSource = urlParams.get('source')
    
    // 2. 尝试从 localStorage 获取
    const storedSource = localStorage.getItem('memory-source')
    
    // 3. 尝试从 window.name 获取
    const windowNameSource = window.name
    
    // 优先级：URL 参数 > localStorage > window.name > 默认值
    if (urlSource) {
      setNewMemorySource(urlSource)
      localStorage.setItem('memory-source', urlSource)
    } else if (storedSource) {
      setNewMemorySource(storedSource)
    } else if (windowNameSource) {
      setNewMemorySource(windowNameSource)
    } else {
      // 默认来源为 Web
      setNewMemorySource('Web')
    }
    
    // 加载主题设置
  const savedTheme = localStorage.getItem('memory-theme')
  if (savedTheme) {
    setIsDarkMode(savedTheme === 'dark')
  }
  
  // 加载语言设置
  const savedLanguage = localStorage.getItem('memory-language') as 'zh-CN' | 'en' | null
  if (savedLanguage) {
    setLanguage(savedLanguage)
  }
  
  // 加载 Obsidian 同步设置
  const savedSyncEnabled = localStorage.getItem('memory-sync-enabled')
  if (savedSyncEnabled) {
    setSyncEnabled(savedSyncEnabled === 'true')
  }
  
  const savedObsidianPath = localStorage.getItem('memory-obsidian-path')
  if (savedObsidianPath) {
    setObsidianPath(savedObsidianPath)
  }
  const savedFilePath = localStorage.getItem('memory-file-path')
  if (savedFilePath) {
    setFilePath(savedFilePath)
  }
}, [])

// 主题切换处理
const handleThemeChange = (theme: 'light' | 'dark') => {
  setIsDarkMode(theme === 'dark')
  localStorage.setItem('memory-theme', theme)
}

// 国际化文本
const i18n = {
  'zh-CN': {
    // 导航
    nav: {
      dashboard: '仪表盘',
      calendar: '日历视图',
      memories: '全部记忆',
      knowledge: '知识库',
      settings: '设置',
      about: '简介'
    },
    // 头部
    header: {
      welcome: '欢迎回来',
      sync: '同步',
      syncing: '同步中...',
      newMemory: '新建记忆'
    },
    // 仪表盘
    dashboard: {
      totalMemories: '总记忆数',
      aiTools: 'AI 工具',
      aiToolsTags: '标签列表',
      obsidianSync: 'Obsidian 同步',
      storage: '存储空间',
      thisWeek: '本周',
      connected: '已连接',
      files: '文件',
      available: '可用',
      recentMemories: '最近记忆',
      searchResults: '搜索结果'
    },
    // 日历
    calendar: {
      title: '日历视图',
      monthView: '月视图',
      weekView: '周视图',
      dayView: '日视图',
      weekOverview: '本周记忆概览',
      memories: '条记忆',
      more: '还有',
      dayMemories: '当日记忆',
      prevDay: '前一天',
      nextDay: '后一天',
      noMemories: '这一天暂无记忆',
      addMemory: '添加记忆'
    },
    // 全部记忆
    memories: {
      title: '全部记忆',
      allTime: '全部时间',
      today: '今天',
      last7Days: '最近 7 天',
      last30Days: '最近 30 天',
      newestFirst: '按时间降序',
      oldestFirst: '按时间升序',
      byTitle: '按标题',
      selectAll: '全选',
      deleteSelected: '删除选中',
      cancelSelection: '取消选择',
      clearTags: '清除标签',
      noMemories: '暂无记忆',
      addFirst: '点击"新建记忆"添加第一条'
    },
    // 删除确认
    delete: {
      title: '确认删除',
      singleConfirm: '确定要删除这条记忆吗？此操作不可恢复。',
      batchConfirm: '确定要删除选中的',
      memories: '条记忆吗？此操作不可恢复。',
      cancel: '取消',
      confirm: '确认删除'
    },
    // 知识库
    knowledge: {
      title: '知识库',
      description: '知识库功能说明',
      descriptionText: '知识库是您的个人记忆管理系统，收集和整理所有重要信息：',
      statsInfo: '统计信息：查看记忆总数、标签数量、项目分布等数据',
      tagCloudInfo: '标签云：快速浏览所有标签，点击标签可筛选对应记忆',
      projectInfo: '项目分类：按项目组织记忆，快速定位特定领域的知识',
      trendInfo: '趋势分析：了解记忆记录的频率和分布',
      totalMemories: '总记忆数',
      totalTags: '标签数量',
      totalProjects: '项目数量',
      avgPerDay: '日均记录',
      tagCloud: '标签云',
      projectCategory: '项目分类',
      trendAnalysis: '趋势分析',
      trendDescription: '过去 7 天的记忆记录趋势',
      memoriesCount: '条记忆'
    },
    // 设置
    settings: {
      title: '设置',
      general: '通用设置',
      sync: '同步设置',
      theme: '主题',
      light: '浅色',
      dark: '深色',
      language: '语言',
      simplifiedChinese: '简体中文',
      english: 'English',
      filePath: '系统文件存储路径',
      filePathPlaceholder: '输入文件存储路径，例如 ./memory-os-files',
      filePathHint: '记忆文件将保存到此目录下，路径格式：./文件夹名',
      dataManagement: '数据管理',
      exportData: '导出数据',
      importData: '导入数据',
      clearAllData: '清除所有数据',
      obsidianSync: 'Obsidian 同步',
      enableSync: '启用同步',
      syncDescription: '同步记忆到 Obsidian 仓库',
      obsidianPath: 'Obsidian 仓库路径',
      selectFolder: '选择文件夹',
      syncNow: 'Obsidian 导入',
      exportToObsidian: '导出到 Obsidian',
      pathPlaceholder: '/path/to/your/obsidian/vault'
    },
    // 新建记忆
    newMemory: {
      title: '新建记忆',
      memoryTitle: '标题',
      memoryTitlePlaceholder: '输入记忆标题...',
      content: '内容',
      contentPlaceholder: '输入记忆内容...',
      tags: '标签（逗号分隔）',
      tagsPlaceholder: 'AI, 开发，笔记',
      project: '项目',
      projectPlaceholder: '项目名称',
      source: '来源',
      sourcePlaceholder: '来源（如：Trae, Claude Code, Web）',
      sourceHint: '提示：点击预设标签选择，或在输入框中输入自定义来源',
      customSourcePlaceholder: '或输入自定义来源...',
      uploadFile: '上传文件',
      cancel: '取消',
      create: '创建',
      selectedFile: '已选择：'
    },
    // 数据管理
    dataManagement: {
      noDataToExport: '没有记忆数据可导出',
      exportSuccess: '导出成功！共导出',
      memoriesTo: '条记忆到',
      projectFolders: '个项目文件夹',
      unsupportedFormat: '不支持的文件格式，请上传 .zip、.md 或 .json 文件',
      noValidData: '未找到有效的记忆数据',
      importSuccess: '成功导入',
      newMemories: '条新记忆',
      duplicateMemories: '条重复',
      overwriteSuccess: '成功导入',
      memoriesWithOverwrite: '条记忆（覆盖',
      allImportSuccess: '成功导入',
      memoriesWithDuplicate: '条记忆（包含',
      duplicateDetected: '检测到重复数据',
      duplicateDescription: '导入的数据中有',
      duplicateWith: '条与现有数据重复，请选择处理方式：',
      duplicateList: '重复的记忆：',
      moreItems: '还有',
      newMemoriesWillImport: '条新记忆将被导入。',
      skipDuplicate: '跳过重复，导入新数据',
      overwriteDuplicate: '覆盖重复数据',
      importAll: '全部导入（保留重复）',
      cancelImport: '取消导入',
      clearConfirm: '确定要清除所有记忆数据吗？\n\n此操作将：\n- 删除所有记忆文件\n- 保留主题、语言等设置配置\n\n此操作不可恢复！',
      dataCleared: '记忆数据已清除！设置配置已保留。'
    },
    // 其他
    common: {
      emptyState: '暂无记忆',
      clickToAdd: '点击"新建记忆"添加第一条',
      semanticSearch: '语义搜索...',
      keywordSearch: '关键词搜索...',
      keyword: '关键词',
      semantic: '语义',
      source: '来源'
    }
  },
  'en': {
    // Navigation
    nav: {
      dashboard: 'Dashboard',
      calendar: 'Calendar',
      memories: 'All Memories',
      knowledge: 'Knowledge Base',
      settings: 'Settings',
      about: 'About'
    },
    // Header
    header: {
      welcome: 'Welcome Back',
      sync: 'Sync',
      syncing: 'Syncing...',
      newMemory: 'New Memory'
    },
    // Dashboard
    dashboard: {
      totalMemories: 'Total Memories',
      aiTools: 'AI Tools',
      aiToolsTags: 'Tag List',
      obsidianSync: 'Obsidian Sync',
      storage: 'Storage',
      thisWeek: 'This Week',
      connected: 'Connected',
      files: 'files',
      available: 'Available',
      recentMemories: 'Recent Memories',
      searchResults: 'Search Results'
    },
    // Calendar
    calendar: {
      title: 'Calendar View',
      monthView: 'Month',
      weekView: 'Week',
      dayView: 'Day',
      weekOverview: 'This Week Overview',
      memories: 'memories',
      more: 'more',
      dayMemories: 'Day Memories',
      prevDay: 'Previous Day',
      nextDay: 'Next Day',
      noMemories: 'No memories on this day',
      addMemory: 'Add Memory'
    },
    // All Memories
    memories: {
      title: 'All Memories',
      allTime: 'All Time',
      today: 'Today',
      last7Days: 'Last 7 Days',
      last30Days: 'Last 30 Days',
      newestFirst: 'Newest',
      oldestFirst: 'Oldest',
      byTitle: 'By Title',
      selectAll: 'Select All',
      deleteSelected: 'Delete Selected',
      cancelSelection: 'Cancel Selection',
      clearTags: 'Clear Tags',
      noMemories: 'No memories',
      addFirst: 'Click "New Memory" to add your first'
    },
    // Delete
    delete: {
      title: 'Confirm Delete',
      singleConfirm: 'Are you sure you want to delete this memory? This action cannot be undone.',
      batchConfirm: 'Are you sure you want to delete',
      memories: 'selected memories? This action cannot be undone.',
      cancel: 'Cancel',
      confirm: 'Confirm Delete'
    },
    // Knowledge
    knowledge: {
      title: 'Knowledge Base',
      description: 'Knowledge Base Description',
      descriptionText: 'Knowledge base is your personal memory management system, collecting and organizing all important information:',
      statsInfo: 'Statistics: View total memories, tags, projects distribution',
      tagCloudInfo: 'Tag Cloud: Browse all tags, click to filter memories',
      projectInfo: 'Project Categories: Organize memories by project',
      trendInfo: 'Trend Analysis: Track memory recording frequency',
      totalMemories: 'Total Memories',
      totalTags: 'Total Tags',
      totalProjects: 'Total Projects',
      avgPerDay: 'Avg/Day',
      tagCloud: 'Tag Cloud',
      projectCategory: 'Project Categories',
      trendAnalysis: 'Trend Analysis',
      trendDescription: 'Memory recording trend for the past 7 days',
      memoriesCount: 'memories'
    },
    // Settings
    settings: {
      title: 'Settings',
      general: 'General Settings',
      sync: 'Sync Settings',
      theme: 'Theme',
      light: 'Light',
      dark: 'Dark',
      language: 'Language',
      simplifiedChinese: '简体中文',
      english: 'English',
      filePath: 'File Storage Path',
      filePathPlaceholder: 'Enter file path, e.g. ./memory-os-files',
      filePathHint: 'Memory files will be saved to this directory, path format: ./folder-name',
      dataManagement: 'Data Management',
      exportData: 'Export Data',
      importData: 'Import Data',
      clearAllData: 'Clear All Data',
      obsidianSync: 'Obsidian Sync',
      enableSync: 'Enable Sync',
      syncDescription: 'Sync memories to Obsidian vault',
      obsidianPath: 'Obsidian Vault Path',
      selectFolder: 'Select Folder',
      syncNow: 'Obsidian Import',
      exportToObsidian: 'Export to Obsidian',
      pathPlaceholder: '/path/to/your/obsidian/vault'
    },
    // New Memory
    newMemory: {
      title: 'New Memory',
      memoryTitle: 'Title',
      memoryTitlePlaceholder: 'Enter memory title...',
      content: 'Content',
      contentPlaceholder: 'Enter memory content...',
      tags: 'Tags (comma separated)',
      tagsPlaceholder: 'AI, Development, Notes',
      project: 'Project',
      projectPlaceholder: 'Project name',
      source: 'Source',
      sourcePlaceholder: 'Source (e.g., Trae, Claude Code, Web)',
      sourceHint: 'Tip: Click a preset tag to select, or enter a custom source in the input box',
      customSourcePlaceholder: 'Or enter a custom source...',
      uploadFile: 'Upload File',
      cancel: 'Cancel',
      create: 'Create',
      selectedFile: 'Selected: '
    },
    // Data Management
    dataManagement: {
      noDataToExport: 'No memory data to export',
      exportSuccess: 'Export successful! Exported',
      memoriesTo: 'memories to',
      projectFolders: 'project folders',
      unsupportedFormat: 'Unsupported file format. Please upload .zip, .md or .json file',
      noValidData: 'No valid memory data found',
      importSuccess: 'Successfully imported',
      newMemories: 'new memories',
      duplicateMemories: 'duplicates',
      overwriteSuccess: 'Successfully imported',
      memoriesWithOverwrite: 'memories (overwritten',
      allImportSuccess: 'Successfully imported',
      memoriesWithDuplicate: 'memories (including',
      duplicateDetected: 'Duplicate Data Detected',
      duplicateDescription: 'Found',
      duplicateWith: 'duplicates in imported data. Please choose how to handle:',
      duplicateList: 'Duplicate memories:',
      moreItems: 'more',
      newMemoriesWillImport: 'new memories will be imported.',
      skipDuplicate: 'Skip duplicates, import new data',
      overwriteDuplicate: 'Overwrite duplicates',
      importAll: 'Import all (keep duplicates)',
      cancelImport: 'Cancel Import',
      clearConfirm: 'Are you sure you want to clear all memory data?\n\nThis will:\n- Delete all memory files\n- Keep theme, language and other settings\n\nThis action cannot be undone!',
      dataCleared: 'Memory data cleared! Settings preserved.'
    },
    // Common
    common: {
      emptyState: 'No memories',
      clickToAdd: 'Click "New Memory" to add your first',
      semanticSearch: 'Semantic search...',
      keywordSearch: 'Keyword search...',
      keyword: 'Keyword',
      semantic: 'Semantic',
      source: 'Source'
    }
  }
}

// 获取国际化文本
const t = (key: string): string => {
  const keys = key.split('.')
  let result: any = i18n[language]
  for (const k of keys) {
    if (result && typeof result === 'object') {
      result = result[k]
    } else {
      return key
    }
  }
  return typeof result === 'string' ? result : key
}

// 语言切换处理
const handleLanguageChange = (lang: 'zh-CN' | 'en') => {
  setLanguage(lang)
  localStorage.setItem('memory-language', lang)
}

const handleExportData = async () => {
  try {
    if (memories.length === 0) {
      alert(language === 'zh-CN' ? '没有记忆数据可导出' : 'No memory data to export')
      return
    }
    
    const zip = new JSZip()
    
    const projectGroups: Record<string, Memory[]> = {}
    memories.forEach(memory => {
      const project = memory.project || 'uncategorized'
      if (!projectGroups[project]) {
        projectGroups[project] = []
      }
      projectGroups[project].push(memory)
    })
    
    Object.entries(projectGroups).forEach(([project, projectMemories]) => {
      const projectFolder = zip.folder(project)
      if (projectFolder) {
        projectMemories.forEach(memory => {
          const safeTitle = memory.title.replace(/[\/\\?%*:|"<>]/g, '-').substring(0, 50)
          const fileName = `${memory.date}-${safeTitle}.md`
          
          const mdContent = `---
id: ${memory.id}
date: ${memory.date}
title: ${memory.title}
tags: [${memory.tags.map(t => `"${t}"`).join(', ')}]
project: ${memory.project || 'uncategorized'}
priority: ${memory.priority || 'medium'}
source: ${memory.source || 'Web'}
created: ${new Date().toISOString()}
---

# ${memory.title}

${memory.content}

## ${language === 'zh-CN' ? '标签' : 'Tags'}
${memory.tags.map(t => `- ${t}`).join('\n')}

---
*${language === 'zh-CN' ? '导出自 MemoryOS' : 'Exported from MemoryOS'}*
`
          projectFolder.file(fileName, mdContent)
        })
      }
    })
    
    const readmeContent = `# MemoryOS ${language === 'zh-CN' ? '导出数据' : 'Export Data'}

${language === 'zh-CN' ? '导出时间' : 'Export Time'}: ${new Date().toLocaleString(language === 'zh-CN' ? 'zh-CN' : 'en-US')}
${language === 'zh-CN' ? '总记忆数' : 'Total Memories'}: ${memories.length}

## ${language === 'zh-CN' ? '目录结构' : 'Directory Structure'}

\`\`\`
${Object.keys(projectGroups).map(p => `${p}/ (${projectGroups[p].length} ${language === 'zh-CN' ? '条记忆' : 'memories'})`).join('\n')}
\`\`\`

## ${language === 'zh-CN' ? '导入说明' : 'Import Instructions'}

${language === 'zh-CN' ? '将此 ZIP 文件导入 MemoryOS 时，系统会自动解析所有 Markdown 文件。' : 'When importing this ZIP file into MemoryOS, the system will automatically parse all Markdown files.'}
`
    zip.file('README.md', readmeContent)
    
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
    
    saveAs(blob, `memory-export-${new Date().toISOString().split('T')[0]}.zip`)
    
    alert(language === 'zh-CN' 
      ? `数据导出成功！共导出 ${memories.length} 条记忆到 ${Object.keys(projectGroups).length} 个项目文件夹`
      : `Export successful! Exported ${memories.length} memories to ${Object.keys(projectGroups).length} project folders`)
  } catch (error) {
    console.error('Export failed:', error)
    alert(language === 'zh-CN' 
      ? '导出失败：' + (error instanceof Error ? error.message : '未知错误')
      : 'Export failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
  }
}

// 导入数据处理的文件输入 ref
const fileImportRef = useRef<HTMLInputElement>(null)

// 导入状态
const [showImportDialog, setShowImportDialog] = useState(false)
const [importDuplicates, setImportDuplicates] = useState<Memory[]>([])
const [importNewMemories, setImportNewMemories] = useState<Memory[]>([])
const [pendingImportMemories, setPendingImportMemories] = useState<Memory[]>([])

const handleImportData = () => {
  fileImportRef.current?.click()
}

// 解析 Markdown 文件内容
const parseMarkdownMemory = (content: string, fileName: string, importDate: string): Memory | null => {
  try {
    let title = '', tags: string[] = [], project = '', source = ''

    // 尝试 YAML frontmatter 格式
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
    if (frontmatterMatch) {
      const frontmatter = frontmatterMatch[1]
      const body = frontmatterMatch[2]
      title = frontmatter.match(/title:\s*(.+)/)?.[1]?.trim() || ''
      const tagsMatch = frontmatter.match(/tags:\s*\[(.+)\]/)
      tags = tagsMatch ? tagsMatch[1].split(',').map(t => t.trim().replace(/"/g, '')) : []
      project = frontmatter.match(/project:\s*(.+)/)?.[1]?.trim() || ''
      source = frontmatter.match(/source:\s*(.+)/)?.[1]?.trim() || ''
      if (!title) {
        const titleMatch = body.match(/#\s*(.+)/)
        title = titleMatch ? titleMatch[1].trim() : fileName
      }
    } else {
      // 尝试粗体元数据格式（导出格式）
      const titleMatch = content.match(/#\s*(.+)/)
      title = titleMatch ? titleMatch[1].trim() : fileName.replace(/\.md$/, '')
      const tagsStr = content.match(/\*\*标签\*\*:\s*(.+)/)?.[1]?.trim() || ''
      tags = tagsStr ? tagsStr.split(',').map(t => t.trim()).filter(Boolean) : []
      project = content.match(/\*\*项目\*\*:\s*(.+)/)?.[1]?.trim() || ''
      source = content.match(/\*\*来源\*\*:\s*(.+)/)?.[1]?.trim() || ''
    }

    // 提取正文内容
    let mainContent = ''
    const contentParts = content.split('---')
    if (contentParts.length >= 3) {
      mainContent = contentParts[contentParts.length - 1].trim()
    } else {
      const lines = content.split('\n')
      const contentStart = lines.findIndex((l, i) => i > 0 && l.trim() && !l.startsWith('**') && !l.startsWith('#'))
      mainContent = contentStart > 0 ? lines.slice(contentStart).join('\n').trim() : content
    }

    // 使用导入当天的日期，生成唯一 ID
    const uniqueSuffix = Date.now().toString().slice(-8)
    const uniqueDate = `${importDate}-${uniqueSuffix}`

    return {
      id: uniqueDate,
      date: uniqueDate,
      title: title || fileName.replace(/\.md$/, ''),
      content: mainContent,
      tags,
      project: project || undefined,
      priority: 'medium' as const,
      source: source || 'Import'
    }
  } catch (e) {
    console.error('解析 Markdown 失败:', e)
    return null
  }
}

// 解析 ZIP 文件
const parseZipFile = async (arrayBuffer: ArrayBuffer, importDate: string): Promise<Memory[]> => {
  const memories: Memory[] = []
  const data = new Uint8Array(arrayBuffer)
  const decoder = new TextDecoder()

  let pos = 0
  while (pos < data.length - 30) {
    // 查找 local file header signature
    if (data[pos] === 0x50 && data[pos + 1] === 0x4b &&
        data[pos + 2] === 0x03 && data[pos + 3] === 0x04) {

      const view = new DataView(data.buffer, pos)
      const compressedSize = view.getUint32(18, true)
      const fileNameLength = view.getUint16(26, true)
      const extraLength = view.getUint16(28, true)

      const fileName = decoder.decode(data.slice(pos + 30, pos + 30 + fileNameLength))
      const fileData = data.slice(pos + 30 + fileNameLength + extraLength,
                                   pos + 30 + fileNameLength + extraLength + compressedSize)

      // 只处理 .md 文件
      if (fileName.endsWith('.md') && !fileName.includes('__MACOSX')) {
        const content = decoder.decode(fileData)
        const memory = parseMarkdownMemory(content, fileName, importDate)
        if (memory) {
          memories.push(memory)
        }
      }

      pos += 30 + fileNameLength + extraLength + compressedSize
    } else {
      pos++
    }
  }

  return memories
}

const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (!file) return

  // 获取当前本地日期
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const importDate = `${year}-${month}-${day}`

  try {
    let importedMemories: Memory[] = []

    if (file.name.endsWith('.zip')) {
      // 处理 ZIP 文件
      const arrayBuffer = await file.arrayBuffer()
      importedMemories = await parseZipFile(arrayBuffer, importDate)
    } else if (file.name.endsWith('.md')) {
      // 处理单个 Markdown 文件
      const text = await file.text()
      const memory = parseMarkdownMemory(text, file.name, importDate)
      if (memory) {
        importedMemories = [memory]
      }
    } else if (file.name.endsWith('.json')) {
      // 兼容旧的 JSON 格式，使用导入当天日期
      const text = await file.text()
      const parsed = JSON.parse(text)
      importedMemories = parsed.map((m: Memory) => {
        const uniqueSuffix = Date.now().toString().slice(-8) + Math.random().toString(36).substr(2, 4)
        return {
          ...m,
          id: `${importDate}-${uniqueSuffix}`,
          date: `${importDate}-${uniqueSuffix}`
        }
      })
    } else {
      alert('不支持的文件格式，请上传 .zip、.md 或 .json 文件')
      e.target.value = ''
      return
    }

    if (importedMemories.length === 0) {
      alert('未找到有效的记忆数据')
      e.target.value = ''
      return
    }

    // 检测重复数据（基于内容而非 ID，因为 ID 已使用当天日期重新生成）
    const existingIds = new Set(memories.map(m => m.id))
    const duplicates = importedMemories.filter(m => existingIds.has(m.id))
    const newMemories = importedMemories.filter(m => !existingIds.has(m.id))

    if (duplicates.length > 0) {
      // 有重复数据，显示选择对话框
      setImportDuplicates(duplicates)
      setImportNewMemories(newMemories)
      setPendingImportMemories(importedMemories)
      setShowImportDialog(true)
    } else {
      // 没有重复，直接导入到后端
      await saveImportedMemories(importedMemories)
      showToast(language === 'zh-CN' ? `成功导入 ${importedMemories.length} 条记忆！` : `Successfully imported ${importedMemories.length} memories!`)
    }
  } catch (error) {
    console.error('导入失败:', error)
    alert('导入失败：' + (error instanceof Error ? error.message : '未知错误'))
  }
  e.target.value = ''
}

// 保存导入的记忆到后端
const saveImportedMemories = async (memoriesToSave: Memory[]) => {
  try {
    // 逐个保存到后端
    for (const memory of memoriesToSave) {
      await fetch('http://localhost:3000/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(memory)
      })
    }

    // 刷新数据
    const memoriesRes = await fetch('http://localhost:3000/api/memories')
    if (memoriesRes.ok) {
      const data = await memoriesRes.json()
      setMemories(data)
      setFilteredMemories(data)
      localStorage.setItem('memory-data', JSON.stringify(data))
    }

    // 刷新统计
    const statsRes = await fetch('http://localhost:3000/api/stats')
    if (statsRes.ok) {
      const statsData = await statsRes.json()
      const formatSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes}B`
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)}KB`
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)}MB`
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
      }
      setStats({
        total: statsData.total,
        aiTools: statsData.aiTools || 0,
        aiToolsTags: statsData.aiToolsList || [],
        obsidianSync: statsData.byTag?.['Obsidian'] || 0,
        storage: formatSize(statsData.storageBytes || 0),
        available: formatSize(statsData.availableBytes || 0)
      })
    }
  } catch (error) {
    console.error('保存失败:', error)
    throw error
  }
}

// 处理重复数据选择
const handleImportChoice = async (choice: 'skip' | 'overwrite' | 'all') => {
  setShowImportDialog(false)

  try {
    if (choice === 'skip') {
      // 跳过重复，只导入新数据
      await saveImportedMemories(importNewMemories)
      showToast(language === 'zh-CN' ? `成功导入 ${importNewMemories.length} 条新记忆（跳过 ${importDuplicates.length} 条重复）` : `Imported ${importNewMemories.length} new memories (skipped ${importDuplicates.length} duplicates)`)
    } else if (choice === 'overwrite') {
      // 覆盖重复数据 - 先删除旧的，再导入新的
      for (const dup of importDuplicates) {
        await fetch(`http://localhost:3000/api/memories/${dup.id}`, { method: 'DELETE' })
      }
      await saveImportedMemories(pendingImportMemories)
      showToast(language === 'zh-CN' ? `成功导入 ${pendingImportMemories.length} 条记忆（覆盖 ${importDuplicates.length} 条重复）` : `Imported ${pendingImportMemories.length} memories (overwrote ${importDuplicates.length} duplicates)`)
    } else if (choice === 'all') {
      // 全部导入（重复的保留两份）
      await saveImportedMemories(pendingImportMemories)
      showToast(language === 'zh-CN' ? `成功导入 ${pendingImportMemories.length} 条记忆（包含 ${importDuplicates.length} 条重复）` : `Imported ${pendingImportMemories.length} memories (including ${importDuplicates.length} duplicates)`)
    }
  } catch (error) {
    console.error('导入失败:', error)
    showToast(language === 'zh-CN' ? '导入失败' : 'Import failed', 'error')
  }
  
  // 重置状态
  setImportDuplicates([])
  setImportNewMemories([])
  setPendingImportMemories([])
}

// 清除数据 - 仅清除记忆数据，保留设置
const handleClearData = async () => {
  if (window.confirm('确定要清除所有记忆数据吗？\n\n此操作将：\n- 删除所有记忆文件\n- 清除导入记录（同步时会重新导入）\n- 保留主题、语言等设置配置\n\n此操作不可恢复！')) {
    try {
      // 调用后端 API 清除所有数据
      const response = await fetch('http://localhost:3000/api/data/clear', {
        method: 'POST'
      })

      if (response.ok) {
        setMemories([])
        setFilteredMemories([])
        setStats({ total: 0, aiTools: 0, aiToolsTags: [], obsidianSync: 0, storage: '0KB' })
        localStorage.removeItem('memory-data')
        showToast(language === 'zh-CN' ? '记忆数据已清除！设置配置已保留。' : 'Memory data cleared! Settings preserved.')
      } else {
        throw new Error('Failed to clear data')
      }
    } catch (error) {
      // 离线模式：仅清除本地数据
      setMemories([])
      setFilteredMemories([])
      setStats({ total: 0, aiTools: 0, aiToolsTags: [], obsidianSync: 0, storage: '0KB' })
      localStorage.removeItem('memory-data')
      showToast(language === 'zh-CN' ? '本地数据已清除！（离线模式）' : 'Local data cleared! (Offline mode)')
    }
  }
}

// 删除单条记忆
const handleDeleteMemory = (memoryId: string) => {
  setMemoryToDelete(memoryId)
  setDeleteTarget('single')
  setShowDeleteConfirm(true)
}

// 批量删除记忆
const handleBatchDelete = () => {
  if (selectedMemoryIds.length === 0) return
  setDeleteTarget('batch')
  setShowDeleteConfirm(true)
}

// 确认删除
const confirmDelete = () => {
  if (deleteTarget === 'single' && memoryToDelete) {
    const updatedMemories = memories.filter(m => m.id !== memoryToDelete)
    setMemories(updatedMemories)
    setFilteredMemories(updatedMemories)
    localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
  } else if (deleteTarget === 'batch') {
    const updatedMemories = memories.filter(m => !selectedMemoryIds.includes(m.id))
    setMemories(updatedMemories)
    setFilteredMemories(updatedMemories)
    localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
    setSelectedMemoryIds([])
  }
  setShowDeleteConfirm(false)
  setMemoryToDelete(null)
}

  // 切换记忆选择
  const toggleMemorySelection = (memoryId: string) => {
    if (selectedMemoryIds.includes(memoryId)) {
      setSelectedMemoryIds(selectedMemoryIds.filter(id => id !== memoryId))
    } else {
      setSelectedMemoryIds([...selectedMemoryIds, memoryId])
    }
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    const filteredMemoriesList = getFilteredAndSortedMemories()
    if (selectedMemoryIds.length === filteredMemoriesList.length) {
      setSelectedMemoryIds([])
    } else {
      setSelectedMemoryIds(filteredMemoriesList.map(m => m.id))
    }
  }

  const handleExportToObsidian = async () => {
    if (!obsidianPath) {
      showToast(language === 'zh-CN' ? '请先设置 Obsidian 仓库路径' : 'Please set the Obsidian vault path first', 'error')
      return
    }

    if (memories.length === 0) {
      showToast(language === 'zh-CN' ? '没有记忆数据可导出' : 'No memories to export', 'error')
      return
    }

    setIsSyncing(true)
    try {
      const response = await fetch('http://localhost:3000/api/obsidian/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: obsidianPath, memories })
      })

      if (!response.ok) {
        throw new Error('Server error')
      }

      const result = await response.json()

      if (result.success) {
        showToast(language === 'zh-CN'
          ? `✅ 导出完成！新导出 ${result.synced} 条，跳过 ${result.skipped || 0} 条已存在`
          : `✅ Export complete! ${result.synced} new, ${result.skipped || 0} skipped (already exists)`,
          'success')
      } else {
        showToast(language === 'zh-CN' ? `❌ ${result.error || '导出失败'}` : `❌ ${result.error || 'Export failed'}`, 'error')
      }
    } catch (error) {
      showToast(language === 'zh-CN'
        ? '导出服务暂时不可用'
        : 'Export service unavailable', 'info')
    } finally {
      setIsSyncing(false)
    }
  }

  const handleObsidianSync = async () => {
    if (memories.length === 0) {
      showToast(language === 'zh-CN' ? '没有记忆数据可同步' : 'No memories to sync', 'error')
      return
    }

    setIsSyncing(true)

    // 尝试使用后端 API 同步
    if (obsidianPath) {
      try {
        const response = await fetch('http://localhost:3000/api/obsidian/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: obsidianPath, memories })
        })

        if (!response.ok) {
          throw new Error('Server error')
        }

        const result = await response.json()

        if (result.success) {
          const errorMsg = result.errors?.length > 0
            ? `\n${language === 'zh-CN' ? '部分失败' : 'Some failed'}: ${result.errors.length}`
            : ''
          showToast(language === 'zh-CN'
            ? `✅ 同步成功！已同步 ${result.synced}/${result.total} 条记忆到 Obsidian${errorMsg}`
            : `✅ Sync complete! ${result.synced}/${result.total} memories synced to Obsidian${errorMsg}`,
            result.errors?.length > 0 ? 'info' : 'success')
          setStats(prev => ({ ...prev, obsidianSync: result.synced }))
          setIsSyncing(false)
          return
        } else {
          showToast(language === 'zh-CN' ? `❌ ${result.error || '同步失败'}` : `❌ ${result.error || 'Sync failed'}`, 'error')
          setIsSyncing(false)
          return
        }
      } catch (error) {
        // 后端不可用，回退到 ZIP 导出
        console.log('Backend unavailable, falling back to ZIP export')
      }
    }

    // 回退：生成 ZIP 文件下载
    try {
      const zip = new JSZip()
      zip.file('README.md', `# MemoryOS Export\n\n导出时间：${new Date().toLocaleString()}\n记忆数量：${memories.length}\n\n请将此文件夹内容复制到您的 Obsidian 仓库目录。`)

      for (const memory of memories) {
        const project = memory.project || 'uncategorized'
        const dateStr = memory.date
        const titleSlug = memory.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-').substring(0, 30)
        const fileName = `${project}/${dateStr}-${titleSlug}.md`

        let mdContent = `# ${memory.title}\n\n`
        mdContent += `**日期**: ${memory.date}\n`
        mdContent += `**标签**: ${memory.tags.join(', ')}\n`
        if (memory.project) mdContent += `**项目**: ${memory.project}\n`
        if (memory.source) mdContent += `**来源**: ${memory.source}\n`
        mdContent += `\n---\n\n`
        mdContent += memory.content

        const mdStored = localStorage.getItem(`memory-md-${memory.id}`)
        if (mdStored) {
          zip.file(fileName, mdStored)
        } else {
          zip.file(fileName, mdContent)
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `memory-os-obsidian-sync-${getLocalDateString()}.zip`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      showToast(language === 'zh-CN'
        ? `同步完成！已导出 ${memories.length} 条记忆，请解压到 ${obsidianPath || 'Obsidian 仓库'}`
        : `Sync complete! Exported ${memories.length} memories. Extract to ${obsidianPath || 'Obsidian vault'}`, 'success')

      setStats(prev => ({ ...prev, obsidianSync: memories.length }))
    } catch (error) {
      showToast(language === 'zh-CN' ? '同步失败' : 'Sync failed', 'error')
    } finally {
      setIsSyncing(false)
    }
  }

  const handleImportFromObsidian = async () => {
    if (!obsidianPath) {
      showToast(language === 'zh-CN' ? '请先设置 Obsidian 仓库路径' : 'Please set the Obsidian vault path first', 'error')
      return
    }

    setIsSyncing(true)
    try {
      const response = await fetch('http://localhost:3000/api/obsidian/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: obsidianPath })
      })

      if (!response.ok) {
        throw new Error('Server error')
      }

      const result = await response.json()

      if (result.success) {
        // 刷新记忆列表
        const memoriesRes = await fetch('http://localhost:3000/api/memories')
        if (memoriesRes.ok) {
          const data = await memoriesRes.json()
          setMemories(data)
          setFilteredMemories(data)
        }
        showToast(language === 'zh-CN'
          ? `✅ 导入完成！新导入 ${result.imported} 条，跳过 ${result.skipped} 条已存在`
          : `✅ Import complete! ${result.imported} new, ${result.skipped} skipped (already exists)`,
          'success')
      } else {
        showToast(language === 'zh-CN' ? `❌ ${result.error || '导入失败'}` : `❌ ${result.error || 'Import failed'}`, 'error')
      }
    } catch (error) {
      showToast(language === 'zh-CN'
        ? '导入服务暂时不可用'
        : 'Import service unavailable', 'info')
    } finally {
      setIsSyncing(false)
    }
  }

  // 初始化数据 - 优先从 localStorage 加载，然后尝试 API
  useEffect(() => {
    const fetchData = async () => {
      // 首先检查 localStorage 是否有数据
      const storedData = localStorage.getItem('memory-data')
      if (storedData) {
        try {
          const parsedData = JSON.parse(storedData)
          if (Array.isArray(parsedData) && parsedData.length > 0) {
            setMemories(parsedData)
            setFilteredMemories(parsedData)
          }
        } catch (e) {
          console.error('Failed to parse stored data:', e)
        }
      }

      // 无论 localStorage 是否有数据，都尝试从 API 获取最新数据
      try {
        // 获取记忆列表
        const memoriesRes = await fetch('http://localhost:3000/api/memories')
        if (memoriesRes.ok) {
          const data = await memoriesRes.json()
          setMemories(data)
          setFilteredMemories(data)
        } else if (!storedData) {
          // 只有在 localStorage 也没有数据时才使用示例数据
          const mockMemories: Memory[] = [
            {
              id: '2026-03-14',
              date: getLocalDateString(),
              title: '搭建通用记忆系统架构设计',
              content: '设计支持多 AI 工具（Gemini、Claude Code、Trae 等）的记忆系统，使用 MCP 协议进行通信，Markdown 文件存储，支持 Obsidian 同步...',
              tags: ['AI 集成', 'MCP 协议', '架构设计'],
              project: 'memory-os',
              priority: 'high'
            },
            {
              id: '2026-03-13',
              date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
              title: '内网穿透配置完成',
              content: '使用 Tailscale 实现了从家里到公司内网服务器的访问，配置了 frp 作为备选方案...',
              tags: ['网络配置', 'Tailscale', 'frp'],
              project: 'infrastructure',
              priority: 'medium'
            },
            {
              id: '2026-03-12',
              date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
              title: 'CLI 工具开发计划',
              content: '创建跨平台的命令行工具，支持 Node.js 和 Python 实现，提供记忆的快速录入和查询功能...',
              tags: ['CLI', '跨平台'],
              project: 'memory-os',
              priority: 'medium'
            }
          ]
          setMemories(mockMemories)
          setFilteredMemories(mockMemories)
        }

        // 获取统计数据 - 始终从 API 获取准确的统计数据
        const statsRes = await fetch('http://localhost:3000/api/stats')
        if (statsRes.ok) {
          const statsData = await statsRes.json()
          // Format storage size
          const formatSize = (bytes: number): string => {
            if (bytes < 1024) return `${bytes}B`
            if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)}KB`
            if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)}MB`
            return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
          }
          setStats({
            total: statsData.total,
            aiTools: statsData.aiTools || 0,
            aiToolsTags: statsData.aiToolsList || [],
            obsidianSync: statsData.byTag?.['Obsidian'] || 0,
            storage: formatSize(statsData.storageBytes || 0),
            available: formatSize(statsData.availableBytes || 0)
          })
        } else {
          const total = memories.length
          const sourceTags = [...new Set(memories.map(m => m.source).filter((s): s is string => Boolean(s)))]
          const storageBytes = JSON.stringify(memories).length
          let storageDisplay: string
          if (storageBytes < 1024) {
            storageDisplay = `${storageBytes}B`
          } else if (storageBytes < 1024 * 1024) {
            storageDisplay = `${(storageBytes / 1024).toFixed(2)}KB`
          } else if (storageBytes < 1024 * 1024 * 1024) {
            storageDisplay = `${(storageBytes / (1024 * 1024)).toFixed(2)}MB`
          } else {
            storageDisplay = `${(storageBytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
          }
          setStats({
            total,
            aiTools: sourceTags.length,
            aiToolsTags: sourceTags,
            obsidianSync: memories.filter(m => m.tags.includes('Obsidian')).length,
            storage: storageDisplay,
            available: '--'
          })
        }
      } catch (error) {
        console.error('Failed to fetch data:', error)
        const sourceTags = [...new Set(memories.map(m => m.source).filter((s): s is string => Boolean(s)))]
        const storageBytes = JSON.stringify(memories).length
        let storageDisplay: string
        if (storageBytes < 1024) {
          storageDisplay = `${storageBytes}B`
        } else if (storageBytes < 1024 * 1024) {
          storageDisplay = `${(storageBytes / 1024).toFixed(2)}KB`
        } else if (storageBytes < 1024 * 1024 * 1024) {
          storageDisplay = `${(storageBytes / (1024 * 1024)).toFixed(2)}MB`
        } else {
          storageDisplay = `${(storageBytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
        }
        setStats({ total: memories.length, aiTools: sourceTags.length, aiToolsTags: sourceTags, obsidianSync: 0, storage: storageDisplay, available: '--' })
      }
    }

    fetchData()
  }, [])

  // 定时轮询更新数据（每 30 秒）
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        // 尝试从 API 获取最新数据
        const memoriesRes = await fetch('http://localhost:3000/api/memories')
        if (memoriesRes.ok) {
          const data = await memoriesRes.json()
          // 检查是否有新数据
          if (data.length !== memories.length) {
            console.log('[MemoryOS] 检测到新数据，更新中...')
            setMemories(data)
            setFilteredMemories(data)
            // 更新 localStorage 缓存
            localStorage.setItem('memory-data', JSON.stringify(data))
          }
        }
      } catch (error) {
        // 静默失败，不影响用户体验
        console.log('[MemoryOS] 轮询更新失败，使用本地数据')
      }
    }, 30000) // 30 秒轮询一次

    return () => clearInterval(pollInterval)
  }, [memories.length])

  // 会话同步功能
  const handleSessionSync = async () => {
    setIsSessionSyncing(true)
    try {
      // 同步会话
      const syncRes = await fetch('http://localhost:3000/api/sessions/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!syncRes.ok) {
        showToast(language === 'zh-CN' ? '会话同步失败' : 'Session sync failed', 'error')
        return
      }

      const result = await syncRes.json()

      // 获取最新的记忆列表
      const memoriesRes = await fetch('http://localhost:3000/api/memories')
      if (memoriesRes.ok) {
        const data: Memory[] = await memoriesRes.json()
        setMemories(data)
        setFilteredMemories(data)
        localStorage.setItem('memory-data', JSON.stringify(data))
      }

      // 获取最新的统计数据
      const statsRes = await fetch('http://localhost:3000/api/stats')
      if (statsRes.ok) {
        const statsData = await statsRes.json()
        const formatSize = (bytes: number): string => {
          if (bytes < 1024) return `${bytes}B`
          if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)}KB`
          if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)}MB`
          return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`
        }
        setStats({
          total: statsData.total,
          aiTools: statsData.aiTools || 0,
          aiToolsTags: statsData.aiToolsList || [],
          obsidianSync: statsData.byTag?.['Obsidian'] || 0,
          storage: formatSize(statsData.storageBytes || 0),
          available: formatSize(statsData.availableBytes || 0)
        })
      }

      // 重置日历视图为当前月份
      const now = new Date()
      setCurrentMonth({ year: now.getFullYear(), month: now.getMonth() + 1 })
      setCalendarViewMode('month')

      showToast(
        language === 'zh-CN'
          ? `同步完成！新增 ${result.imported} 条，共 ${result.total} 条会话`
          : `Sync complete! ${result.imported} new, ${result.total} total sessions`,
        result.imported > 0 ? 'success' : 'info'
      )
    } catch (error) {
      console.error('Session sync error:', error)
      const errorMsg = error instanceof Error ? error.message : String(error)
      showToast(
        language === 'zh-CN'
          ? `会话同步服务不可用: ${errorMsg}`
          : `Session sync service unavailable: ${errorMsg}`,
        'error'
      )
    } finally {
      setIsSessionSyncing(false)
    }
  }

  // 获取会话同步状态
  useEffect(() => {
    const fetchSessionStatus = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/sessions/status')
        if (response.ok) {
          const data = await response.json()
          setSessionSyncStatus(data)
        }
      } catch {
        // 忽略错误
      }
    }

    fetchSessionStatus()
    const interval = setInterval(fetchSessionStatus, 60000) // 每分钟更新一次
    return () => clearInterval(interval)
  }, [])

  // 搜索功能
  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery.trim()) {
        setFilteredMemories(memories)
        setSearchSuggestions([])
        return
      }

      try {
        const response = await fetch(`http://localhost:3000/api/search?q=${encodeURIComponent(searchQuery)}&type=${searchMode}`)
        if (response.ok) {
          const data = await response.json()
          // 按日期倒序排序
          const sorted = data.sort((a: Memory, b: Memory) => b.date.localeCompare(a.date))
          setFilteredMemories(sorted)
        } else {
          const filtered = memories.filter(memory =>
            memory.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            memory.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
            memory.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
          ).sort((a, b) => b.date.localeCompare(a.date))
          setFilteredMemories(filtered)
        }
      } catch {
        const filtered = memories.filter(memory =>
          memory.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          memory.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
          memory.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
        ).sort((a, b) => b.date.localeCompare(a.date))
        setFilteredMemories(filtered)
      }
    }

    const timeoutId = setTimeout(performSearch, 300)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, memories, searchMode])

  // 获取搜索建议
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchSuggestions([])
      return
    }
    
    const fetchSuggestions = async () => {
      try {
        const response = await fetch(`http://localhost:3000/api/search/suggestions?q=${encodeURIComponent(searchQuery)}`)
        if (response.ok) {
          const data = await response.json()
          setSearchSuggestions(data)
        }
      } catch {
        const suggestions = memories
          .flatMap(m => m.tags)
          .filter(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
          .slice(0, 5)
        setSearchSuggestions(suggestions)
      }
    }
    
    const timeoutId = setTimeout(fetchSuggestions, 500)
    return () => clearTimeout(timeoutId)
  }, [searchQuery, memories])

  const handleSync = async () => {
    setIsSyncing(true)
    try {
      const response = await fetch('http://localhost:3000/api/sync', { 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ memories })
      })
      if (response.ok) {
        const result = await response.json()
        alert(language === 'zh-CN' 
          ? `同步成功！已同步 ${result.synced || memories.length} 条记忆` 
          : `Sync successful! ${result.synced || memories.length} memories synced`)
      } else {
        alert(language === 'zh-CN' 
          ? '同步服务暂时不可用，请稍后重试' 
          : 'Sync service is temporarily unavailable, please try again later')
      }
    } catch {
      alert(language === 'zh-CN' 
        ? '同步服务暂时不可用，请稍后重试' 
        : 'Sync service is temporarily unavailable, please try again later')
    } finally {
      setIsSyncing(false)
    }
  }

  // 获取本地日期字符串 (解决时区问题)
  const getLocalDateString = () => {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  // 新建记忆（支持文件上传）
  const handleNewMemory = async () => {
    if (!newMemoryContent.trim() && !uploadFile) {
      alert(language === 'zh-CN' ? '请输入记忆内容或上传文件' : 'Please enter content or upload a file')
      return
    }

    let content = newMemoryContent
    let attachmentName = ''
    if (uploadFile) {
      const fileContent = await readFileContent(uploadFile)
      attachmentName = uploadFile.name
      content = `${content}\n\n---\n${language === 'zh-CN' ? '附件' : 'Attachment'}：${uploadFile.name}\n${fileContent}`
    }

    const dateStr = getLocalDateString()
    const uniqueSuffix = Date.now().toString().slice(-8)
    const newMemory: Memory = {
      id: `${dateStr}-${uniqueSuffix}`,
      date: `${dateStr}-${uniqueSuffix}`,
      title: newMemoryTitle.trim() || content.split('\n')[0].substring(0, 100) || 'Untitled',
      content: content,
      tags: newMemoryTags.split(',').map(t => t.trim()).filter(t => t),
      project: newMemoryProject || undefined,
      priority: 'medium',
      source: newMemorySource || undefined
    }

    if (newMemorySource) addCustomSource(newMemorySource)

    try {
      const response = await fetch('http://localhost:3000/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMemory)
      })
      
      if (response.ok) {
        const savedMemory = await response.json()
        const updatedMemories = [savedMemory, ...memories]
        setMemories(updatedMemories)
        setFilteredMemories(updatedMemories)
        localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
        const sourceTags = [...new Set(updatedMemories.map(m => m.source).filter((s): s is string => Boolean(s)))]
        const storageBytes = JSON.stringify(updatedMemories).length
        let storageDisplay: string
        if (storageBytes < 1024) {
          storageDisplay = `${storageBytes}B`
        } else if (storageBytes < 1024 * 1024) {
          storageDisplay = `${(storageBytes / 1024).toFixed(2)}KB`
        } else {
          storageDisplay = `${(storageBytes / (1024 * 1024)).toFixed(2)}MB`
        }
        setStats({
          total: updatedMemories.length,
          aiTools: sourceTags.length,
          aiToolsTags: sourceTags,
          obsidianSync: updatedMemories.filter(m => m.tags?.includes('Obsidian')).length,
          storage: storageDisplay
        })
        saveMemoryAsMdFile(newMemory, attachmentName)
        resetNewMemoryForm()
        setShowNewMemoryModal(false)
        showToast(language === 'zh-CN' ? '记忆创建成功！' : 'Memory created successfully!')
      } else {
        throw new Error('Failed to create memory')
      }
    } catch {
      const updatedMemories = [newMemory, ...memories]
      setMemories(updatedMemories)
      setFilteredMemories(updatedMemories)
      localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
      const sourceTags = [...new Set(updatedMemories.map(m => m.source).filter((s): s is string => Boolean(s)))]
      const storageBytes = JSON.stringify(updatedMemories).length
      let storageDisplay: string
      if (storageBytes < 1024) {
        storageDisplay = `${storageBytes}B`
      } else if (storageBytes < 1024 * 1024) {
        storageDisplay = `${(storageBytes / 1024).toFixed(2)}KB`
      } else {
        storageDisplay = `${(storageBytes / (1024 * 1024)).toFixed(2)}MB`
      }
      setStats({
        total: updatedMemories.length,
        aiTools: sourceTags.length,
        aiToolsTags: sourceTags,
        obsidianSync: updatedMemories.filter(m => m.tags?.includes('Obsidian')).length,
        storage: storageDisplay
      })
      saveMemoryAsMdFile(newMemory, attachmentName)
      resetNewMemoryForm()
      setShowNewMemoryModal(false)
      showToast(language === 'zh-CN' ? '记忆创建成功！（本地）' : 'Memory created! (local)')
    }
  }

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const getCustomSources = (): string[] => {
    try { return JSON.parse(localStorage.getItem('memory-custom-sources') || '[]') } catch { return [] }
  }

  const addCustomSource = (source: string) => {
    const defaults = ['Trae', 'CodeBuddy', 'Claude Code', 'OpenCode', 'Gemini', 'Cursor', 'OpenClaw', 'Codex', 'Web']
    if (!defaults.includes(source) && source.trim()) {
      const custom = getCustomSources()
      if (!custom.includes(source)) {
        custom.push(source)
        localStorage.setItem('memory-custom-sources', JSON.stringify(custom))
      }
    }
  }

  const saveMemoryAsMdFile = (memory: Memory, attachmentName?: string) => {
    const project = memory.project || 'default'
    const dateStr = memory.date
    const titleSlug = memory.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-').substring(0, 30)
    const basePath = filePath.replace(/\/$/, '')
    const fileName = `${basePath}/${project}/${dateStr}-${titleSlug}.md`
    
    let mdContent = `# ${memory.title}\n\n`
    mdContent += `**日期**: ${memory.date}\n`
    mdContent += `**标签**: ${memory.tags.join(', ')}\n`
    if (memory.project) mdContent += `**项目**: ${memory.project}\n`
    if (memory.source) mdContent += `**来源**: ${memory.source}\n`
    mdContent += `**路径**: ${fileName}\n`
    mdContent += `\n---\n\n`
    mdContent += memory.content
    
    if (attachmentName) {
      mdContent += `\n\n---\n\n**附件**: ${attachmentName}`
    }
    
    localStorage.setItem(`memory-md-${memory.id}`, mdContent)
  }

  const downloadMemoryMd = (memory: Memory) => {
    const mdContent = localStorage.getItem(`memory-md-${memory.id}`)
    if (!mdContent) {
      saveMemoryAsMdFile(memory)
    }
    const content = mdContent || localStorage.getItem(`memory-md-${memory.id}`) || ''
    const dateStr = memory.date
    const titleSlug = memory.title.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '-').substring(0, 30)
    const project = memory.project || 'default'
    const basePath = filePath.replace(/\/$/, '')
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${basePath}/${project}/${dateStr}-${titleSlug}.md`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const readFileContent = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsText(file)
    })
  }

  const resetNewMemoryForm = () => {
    setNewMemoryTitle('')
    setNewMemoryContent('')
    setNewMemoryTags('')
    setNewMemoryProject('')
    setUploadFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 手动更新来源（可选功能）
  const handleSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSource = e.target.value
    setNewMemorySource(newSource)
    localStorage.setItem('memory-source', newSource)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadFile(file)
    }
  }

  // 日历导航
  const handlePrevMonth = () => {
    setCurrentMonth(prev => {
      const newMonth = prev.month - 1
      return newMonth < 1 ? { year: prev.year - 1, month: 12 } : { ...prev, month: newMonth }
    })
  }

  const handleNextMonth = () => {
    setCurrentMonth(prev => {
      const newMonth = prev.month + 1
      return newMonth > 12 ? { year: prev.year + 1, month: 1 } : { ...prev, month: newMonth }
    })
  }

  const handleToday = () => {
    const now = new Date()
    setCurrentMonth({ year: now.getFullYear(), month: now.getMonth() + 1 })
  }

  // 获取所有标签
  const getAllTags = (): string[] => {
    const tags = new Set<string>()
    memories.forEach(m => m.tags.forEach(tag => tags.add(tag)))
    return Array.from(tags).sort()
  }

  // 获取当前周的日期范围
  const getWeekRange = (): { start: Date; end: Date } => {
    const today = new Date()
    const dayOfWeek = today.getDay()
    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - dayOfWeek)
    startOfWeek.setHours(0, 0, 0, 0)
    
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    return { start: startOfWeek, end: endOfWeek }
  }

  // 获取周视图的日期数组
  const getWeekDays = (): Date[] => {
    const { start } = getWeekRange()
    const days: Date[] = []
    for (let i = 0; i < 7; i++) {
      const date = new Date(start)
      date.setDate(start.getDate() + i)
      days.push(date)
    }
    return days
  }

  // 过滤和排序记忆
  const getFilteredAndSortedMemories = () => {
    let result = [...memories]
    
    // 应用过滤器
    if (memoryFilter === 'today') {
      const today = getLocalDateString()
      result = result.filter(m => m.date.startsWith(today))
    } else if (memoryFilter === 'week') {
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      const weekAgoStr = getLocalDateString()
      const d = new Date()
      d.setDate(d.getDate() - 7)
      const weekAgoLocal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      result = result.filter(m => m.date >= weekAgoLocal)
    } else if (memoryFilter === 'month') {
      const monthAgo = new Date()
      monthAgo.setMonth(monthAgo.getMonth() - 1)
      const monthAgoLocal = `${monthAgo.getFullYear()}-${String(monthAgo.getMonth() + 1).padStart(2, '0')}-${String(monthAgo.getDate()).padStart(2, '0')}`
      result = result.filter(m => m.date >= monthAgoLocal)
    }
    
    // 应用标签过滤
    if (selectedTags.length > 0) {
      result = result.filter(m => selectedTags.every(tag => m.tags.includes(tag)))
    }

    // 应用项目过滤
    if (selectedProject) {
      result = result.filter(m => m.project === selectedProject)
    }

    // 应用来源过滤
    if (selectedSource) {
      result = result.filter(m => m.source === selectedSource)
    }
    
    // 应用排序
    if (memorySort === 'date-desc') {
      result.sort((a, b) => {
        // 截取日期部分 (YYYY-MM-DD) 进行比较
        const aDate = a.date.substring(0, 10)
        const bDate = b.date.substring(0, 10)
        const dateDiff = bDate.localeCompare(aDate)
        if (dateDiff !== 0) return dateDiff
        // 同一天按完整 ID 排序
        return b.date.localeCompare(a.date)
      })
    } else if (memorySort === 'date-asc') {
      result.sort((a, b) => {
        const aDate = a.date.substring(0, 10)
        const bDate = b.date.substring(0, 10)
        const dateDiff = aDate.localeCompare(bDate)
        if (dateDiff !== 0) return dateDiff
        return a.date.localeCompare(b.date)
      })
    } else if (memorySort === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title))
    }
    
    return result
  }

  // 点击日期显示弹框
  const handleDayClick = (day: number) => {
    const dateStr = `${currentMonth.year}-${String(currentMonth.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    const dayMemories = memories.filter(m => m.date.startsWith(dateStr))
    setSelectedDate({ year: currentMonth.year, month: currentMonth.month, day })
    setSelectedDateMemories(dayMemories)
    setShowCalendarModal(true)
  }

  // 预览记忆
  const handleOpenMemory = (memory: Memory) => {
    setPreviewMemory(memory)
  }

  // 下载记忆文件
  const handleDownloadMemory = (memory: Memory) => {
    downloadMemoryMd(memory)
    showToast(language === 'zh-CN' ? '文件已下载' : 'File downloaded')
  }

  // 获取来源图标
  const getSourceIcon = (source: string): string => {
    const iconMap: Record<string, string> = {
      'Trae': '🎯',
      'Claude Code': '🤖',
      'OpenCode': '💻',
      'Gemini': '✨',
      'CodeBuddy': '👥',
      'Cursor': '🖱️',
      'OpenClaw': '🦀',
      'Codex': '📜',
      'Web': '🌐',
    }
    return iconMap[source] || '📝'
  }

  // 根据当前主题获取颜色和样式
  const colors = getColors(isDarkMode)
  const styles = getStyles(colors)

  // 渲染不同页面
  const renderContent = () => {
    switch (activeNav) {
      case 'dashboard':
        return (
          <>
            {/* Stats */}
            <div className="stats-grid" style={styles.statsGrid}>
              <div className="stat-card" style={styles.statCard}>
                <div className="stat-label" style={styles.statLabel}>{t('dashboard.totalMemories')}</div>
                <div className="stat-value" style={styles.statValue}>{stats.total.toLocaleString()}</div>
                <div className="stat-change" style={styles.statChange}>↑ {t('dashboard.thisWeek')} {(() => {
                  // 获取本地时间的今天日期
                  const now = new Date()
                  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

                  // 计算本周一的日期
                  const dayOfWeek = now.getDay() // 0=周日, 1=周一, ..., 6=周六
                  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
                  const mondayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysToMonday)
                  const mondayStr = `${mondayDate.getFullYear()}-${String(mondayDate.getMonth() + 1).padStart(2, '0')}-${String(mondayDate.getDate()).padStart(2, '0')}`

                  // 统计本周记忆数（日期字符串比较）
                  return memories.filter(m => {
                    const dateStr = m.date.substring(0, 10)
                    return dateStr >= mondayStr && dateStr <= todayStr
                  }).length
                })()}</div>
              </div>
              <div className="stat-card" style={styles.statCard} title={stats.aiToolsTags.length > 0 ? `${t('dashboard.aiToolsTags')}: ${stats.aiToolsTags.join(', ')}` : ''}>
                <div className="stat-label" style={styles.statLabel}>{t('dashboard.aiTools')}</div>
                <div className="stat-value" style={styles.statValue}>{stats.aiTools}</div>
                <div className="stat-change" style={{...styles.statChange, color: '#00b894'}}>{stats.aiToolsTags.length > 0 ? stats.aiToolsTags.slice(0, 3).join(', ') + (stats.aiToolsTags.length > 3 ? '...' : '') : t('dashboard.connected')}</div>
              </div>
              <div className="stat-card" style={styles.statCard}>
                <div className="stat-label" style={styles.statLabel}>{t('dashboard.obsidianSync')}</div>
                <div className="stat-value" style={styles.statValue}>{stats.obsidianSync}</div>
                <div className="stat-change" style={styles.statChange}>{t('dashboard.files')}</div>
              </div>
              <div className="stat-card" style={styles.statCard}>
                <div className="stat-label" style={styles.statLabel}>{t('dashboard.storage')}</div>
                <div className="stat-value" style={styles.statValue}>{stats.storage}</div>
                <div className="stat-change" style={{...styles.statChange, color: '#636e72'}}>{t('dashboard.available')} {stats.available || '--'}</div>
              </div>
            </div>

            {/* Calendar */}
            <Calendar
              memories={memories}
              currentMonth={currentMonth}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onToday={handleToday}
              onDayClick={handleDayClick}
            />

            {/* Memory List */}
            <h2 style={styles.sectionTitle}>
              {searchQuery ? `${t('dashboard.searchResults')} (${filteredMemories.length})` : t('dashboard.recentMemories')}
            </h2>
            <div className="memory-list" style={styles.memoryList}>
              {(searchQuery ? filteredMemories : getFilteredAndSortedMemories().slice(0, 10)).length > 0 ? (
                (searchQuery ? filteredMemories : getFilteredAndSortedMemories().slice(0, 10)).map(memory => (
                  <div key={memory.id} className="memory-card" style={styles.memoryCard}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div className="memory-date" style={styles.memoryDate}>{memory.date}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {memory.source && (
                          <span
                            style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            title={`${t('common.source')}：${memory.source}`}
                          >
                            {getSourceIcon(memory.source)} {memory.source}
                          </span>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenMemory(memory) }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, cursor: 'pointer', fontSize: '12px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          👁️ {language === 'zh-CN' ? '预览' : 'Preview'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDownloadMemory(memory) }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: colors.accent, color: 'white', cursor: 'pointer', fontSize: '12px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          ⬇️ {language === 'zh-CN' ? '下载' : 'Download'}
                        </button>
                      </div>
                    </div>
                    <h3 className="memory-title" style={styles.memoryTitle}>{memory.title}</h3>
                    <p className="memory-preview" style={styles.memoryPreview}>{memory.content.substring(0, 200)}...</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const }}>
                      {memory.project && (
                        <span style={{ fontSize: '12px', color: colors.accent, background: `${colors.accent}15`, padding: '2px 8px', borderRadius: '4px', fontWeight: '500' }}>
                          📁 {memory.project}
                        </span>
                      )}
                      <div className="memory-tags" style={{ ...styles.memoryTags, marginBottom: 0 }}>
                        {memory.tags.map((tag, index) => (
                          <span
                            key={tag}
                            className={`tag ${index === 0 ? 'accent' : ''}`}
                            style={{
                              ...styles.tag,
                              ...(index === 0 ? styles.tagAccent : {})
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>📝</div>
                  <p style={styles.emptyText}>{t('memories.noMemories')}</p>
                  <p style={styles.emptySubtext}>{t('memories.addFirst')}</p>
                </div>
              )}
            </div>
          </>
        )
      
      case 'calendar':
        return (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: '600', color: colors.textPrimary }}>{t('calendar.title')}</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setCalendarViewMode('month')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: calendarViewMode === 'month' ? colors.accent : colors.bgSecondary,
                    color: calendarViewMode === 'month' ? 'white' : colors.textSecondary,
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  {t('calendar.monthView')}
                </button>
                <button
                  onClick={() => setCalendarViewMode('week')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: calendarViewMode === 'week' ? colors.accent : colors.bgSecondary,
                    color: calendarViewMode === 'week' ? 'white' : colors.textSecondary,
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  {t('calendar.weekView')}
                </button>
                <button
                  onClick={() => setCalendarViewMode('day')}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: calendarViewMode === 'day' ? colors.accent : colors.bgSecondary,
                    color: calendarViewMode === 'day' ? 'white' : colors.textSecondary,
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  {t('calendar.dayView')}
                </button>
              </div>
            </div>
            
            {calendarViewMode === 'month' && (
              <Calendar
                memories={memories}
                currentMonth={currentMonth}
                onPrevMonth={handlePrevMonth}
                onNextMonth={handleNextMonth}
                onToday={handleToday}
                onDayClick={handleDayClick}
              />
            )}
            
            {calendarViewMode === 'week' && (() => {
              const weekDays = getWeekDays()
              const today = getLocalDateString()

              return (
                <div style={{ background: colors.bgPrimary, borderRadius: '16px', padding: '20px' }}>
                  <div style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600', color: colors.textPrimary }}>
                    {t('calendar.weekOverview')}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '12px' }}>
                    {weekDays.map((date, index) => {
                      const year = date.getFullYear()
                      const month = String(date.getMonth() + 1).padStart(2, '0')
                      const day = String(date.getDate()).padStart(2, '0')
                      const dateStr = `${year}-${month}-${day}`
                      const dayMemories = memories.filter(m => m.date.startsWith(dateStr))
                      const isToday = dateStr === today
                      const weekdayNames = language === 'zh-CN'
                        ? ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
                        : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

                      return (
                        <div
                          key={index}
                          onClick={() => {
                            // 和月视图一样，弹出模态框显示当天记忆
                            setSelectedDate({ year, month: parseInt(month), day: parseInt(day) })
                            setSelectedDateMemories(dayMemories)
                            setShowCalendarModal(true)
                          }}
                          style={{
                            background: isToday ? colors.accent : (dayMemories.length > 0 ? colors.bgSecondary : colors.bgPrimary),
                            border: `1px solid ${isToday ? colors.accent : colors.border}`,
                            borderRadius: '12px',
                            padding: '12px',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            height: '140px',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          <div style={{ fontSize: '11px', color: isToday ? 'rgba(255,255,255,0.8)' : colors.textSecondary, marginBottom: '4px' }}>
                            {weekdayNames[index]}
                          </div>
                          <div style={{ fontSize: '20px', fontWeight: '600', color: isToday ? 'white' : colors.textPrimary, marginBottom: '8px' }}>
                            {date.getDate()}
                          </div>
                          {dayMemories.length > 0 && (
                            <div style={{ flex: 1, overflow: 'hidden' }}>
                              <div style={{ fontSize: '10px', color: isToday ? 'rgba(255,255,255,0.9)' : colors.textSecondary, marginBottom: '4px' }}>
                                {dayMemories.length} 条
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                {dayMemories.slice(0, 3).map((m, i) => (
                                  <div
                                    key={i}
                                    style={{
                                      fontSize: '9px',
                                      color: isToday ? 'rgba(255,255,255,0.9)' : colors.textSecondary,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap'
                                    }}
                                  >
                                    • {m.title.length > 12 ? m.title.substring(0, 12) + '...' : m.title}
                                  </div>
                                ))}
                                {dayMemories.length > 3 && (
                                  <div style={{ fontSize: '9px', color: isToday ? 'rgba(255,255,255,0.6)' : colors.textTertiary }}>
                                    +{dayMemories.length - 3} 更多
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })()}
            
            {calendarViewMode === 'day' && (() => {
              const today = getLocalDateString()
              const selectedDate = selectedCalendarDate || today
              const dayMemories = memories.filter(m => m.date.startsWith(selectedDate))
              const dateObj = new Date(selectedDate)
              const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
              
              return (
                <div style={{ background: colors.bgPrimary, borderRadius: '16px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <div>
                      <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '4px' }}>
                        {selectedDate} {weekdayNames[dateObj.getDay()]}
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: '600', color: colors.textPrimary }}>
                        {language === 'zh-CN' ? '当日记忆' : 'Today\'s Memories'} ({dayMemories.length} {language === 'zh-CN' ? '条' : 'items'})
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => {
                          const prevDay = new Date(dateObj)
                          prevDay.setDate(prevDay.getDate() - 1)
                          const year = prevDay.getFullYear()
                          const month = String(prevDay.getMonth() + 1).padStart(2, '0')
                          const day = String(prevDay.getDate()).padStart(2, '0')
                          setSelectedCalendarDate(`${year}-${month}-${day}`)
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: `1px solid ${colors.border}`,
                          background: colors.bgPrimary,
                          color: colors.textPrimary,
                          cursor: 'pointer',
                          fontSize: '14px'
                        }}
                      >
                        ‹ {language === 'zh-CN' ? '前一天' : 'Previous'}
                      </button>
                      <button
                        onClick={() => {
                          const nextDay = new Date(dateObj)
                          nextDay.setDate(nextDay.getDate() + 1)
                          const year = nextDay.getFullYear()
                          const month = String(nextDay.getMonth() + 1).padStart(2, '0')
                          const day = String(nextDay.getDate()).padStart(2, '0')
                          setSelectedCalendarDate(`${year}-${month}-${day}`)
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: `1px solid ${colors.border}`,
                          background: colors.bgPrimary,
                          color: colors.textPrimary,
                          cursor: 'pointer',
                          fontSize: '14px'
                        }}
                      >
                        {language === 'zh-CN' ? '后一天' : 'Next'} ›
                      </button>
                    </div>
                  </div>
                  
                  {dayMemories.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {dayMemories.map(memory => (
                        <div
                          key={memory.id}
                          style={{
                            background: colors.bgSecondary,
                            borderRadius: '12px',
                            padding: '16px',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <div style={{ fontSize: '12px', color: colors.textTertiary }}>
                              {memory.date}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {memory.source && (
                                <span
                                  style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                  title={`来源：${memory.source}`}
                                >
                                  {getSourceIcon(memory.source)} {memory.source}
                                </span>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); handleOpenMemory(memory) }}
                                style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                              >
                                👁️ {language === 'zh-CN' ? '预览' : 'Preview'}
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDownloadMemory(memory) }}
                                style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: colors.accent, color: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                              >
                                ⬇️ {language === 'zh-CN' ? '下载' : 'Download'}
                              </button>
                            </div>
                          </div>
                          <div style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '8px' }}>
                            {memory.title}
                          </div>
                          <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '12px', lineHeight: '1.6' }}>
                            {memory.content.substring(0, 200)}...
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const }}>
                            {memory.project && (
                              <span style={{ fontSize: '12px', color: colors.accent, background: `${colors.accent}15`, padding: '2px 8px', borderRadius: '4px', fontWeight: '500' }}>
                                📁 {memory.project}
                              </span>
                            )}
                            {memory.tags.map(tag => (
                              <span
                                key={tag}
                                style={{
                                  padding: '4px 10px',
                                  background: colors.bgSecondary,
                                  borderRadius: '12px',
                                  fontSize: '12px',
                                  color: colors.textSecondary
                                }}
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '60px 20px', color: colors.textSecondary }}>
                      <div style={{ fontSize: '48px', marginBottom: '16px' }}>📝</div>
                      <p style={{ fontSize: '16px', marginBottom: '8px' }}>{t('calendar.noMemories')}</p>
                      <button
                        onClick={() => setShowNewMemoryModal(true)}
                        style={{
                          padding: '10px 20px',
                          borderRadius: '8px',
                          border: 'none',
                          background: colors.accent,
                          color: 'white',
                          cursor: 'pointer',
                          fontSize: '14px',
                          fontWeight: '500'
                        }}
                      >
                        {t('calendar.addMemory')}
                      </button>
                    </div>
                  )}
                </div>
              )
            })()}
          </>
        )
      
      case 'memories': {
        // 全部记忆页面
        const filteredMemoriesList = getFilteredAndSortedMemories()
        const allTags = getAllTags()
        const allProjects = Array.from(new Set(memories.map(m => m.project).filter(Boolean)))
        const allSources = Array.from(new Set(memories.map(m => m.source).filter(Boolean)))
        
        return (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: '600', color: colors.textPrimary }}>{t('memories.title')}</h2>
              <div style={{ display: 'flex', gap: '12px' }}>
                <select
                  value={memoryFilter}
                  onChange={(e) => setMemoryFilter(e.target.value)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: `1px solid ${colors.border}`,
                    background: colors.bgPrimary,
                    color: colors.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="all">{t('memories.allTime')}</option>
                  <option value="today">{t('memories.today')}</option>
                  <option value="week">{t('memories.last7Days')}</option>
                  <option value="month">{t('memories.last30Days')}</option>
                </select>

                {allSources.length > 0 && (
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${colors.border}`,
                      background: selectedSource ? colors.accent : colors.bgPrimary,
                      color: selectedSource ? 'white' : colors.textPrimary,
                      fontSize: '14px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">{language === 'zh-CN' ? '全部来源' : 'All Sources'}</option>
                    {allSources.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                )}

                {allProjects.length > 0 && (
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${colors.border}`,
                      background: selectedProject ? colors.accent : colors.bgPrimary,
                      color: selectedProject ? 'white' : colors.textPrimary,
                      fontSize: '14px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">{language === 'zh-CN' ? '全部项目' : 'All Projects'}</option>
                    {allProjects.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                )}
                
                <select
                  value={memorySort}
                  onChange={(e) => setMemorySort(e.target.value)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: `1px solid ${colors.border}`,
                    background: colors.bgPrimary,
                    color: colors.textPrimary,
                    fontSize: '14px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="date-desc">{t('memories.newestFirst')}</option>
                  <option value="date-asc">{t('memories.oldestFirst')}</option>
                  <option value="title">{t('memories.byTitle')}</option>
                </select>
              </div>
            </div>
            
            {/* 标签过滤 */}
            {allTags.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' as const }}>
                {allTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => {
                      if (selectedTags.includes(tag)) {
                        setSelectedTags(selectedTags.filter(t => t !== tag))
                      } else {
                        setSelectedTags([...selectedTags, tag])
                      }
                    }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '16px',
                      border: 'none',
                      background: selectedTags.includes(tag) ? colors.accent : colors.bgSecondary,
                      color: selectedTags.includes(tag) ? 'white' : colors.textSecondary,
                      fontSize: '13px',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                  >
                    #{tag}
                  </button>
                ))}
                {selectedTags.length > 0 && (
                  <button
                    onClick={() => setSelectedTags([])}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '16px',
                      border: 'none',
                      background: 'transparent',
                      color: colors.textSecondary,
                      fontSize: '13px',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    清除标签
                  </button>
                )}
              </div>
            )}
            
            {/* 批量操作栏 */}
            {filteredMemoriesList.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px', padding: '12px 16px', background: colors.bgSecondary, borderRadius: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selectedMemoryIds.length === filteredMemoriesList.length}
                    onChange={toggleSelectAll}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '14px', color: colors.textSecondary }}>{t('memories.selectAll')}</span>
                </label>
                {selectedMemoryIds.length > 0 && (
                  <button
                    onClick={() => {
                      setDeleteTarget('batch')
                      setShowDeleteConfirm(true)
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#fee',
                      color: '#c00',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '500'
                    }}
                  >
                    {t('memories.deleteSelected')} ({selectedMemoryIds.length})
                  </button>
                )}
                {selectedMemoryIds.length > 0 && (
                  <button
                    onClick={() => setSelectedMemoryIds([])}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      border: `1px solid ${colors.border}`,
                      background: 'transparent',
                      color: colors.textSecondary,
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    {t('memories.cancelSelection')}
                  </button>
                )}
              </div>
            )}
            
            {/* 记忆列表 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredMemoriesList.length > 0 ? (
                filteredMemoriesList.map(memory => (
                  <div 
                    key={memory.id}
                    style={{
                      background: colors.bgPrimary,
                      borderRadius: '12px',
                      padding: '24px',
                      boxShadow: `0 2px 8px ${colors.shadow}`,
                      transition: 'all 0.2s',
                      border: selectedMemoryIds.includes(memory.id) ? `2px solid ${colors.accent}` : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                      {/* 选择复选框 */}
                      <input
                        type="checkbox"
                        checked={selectedMemoryIds.includes(memory.id)}
                        onChange={() => toggleMemorySelection(memory.id)}
                        onClick={(e) => e.stopPropagation()}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', marginTop: '4px' }}
                      />
                      
                      {/* 记忆内容 */}
                      <div 
                        style={{ flex: 1 }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <div style={{ fontSize: '12px', color: colors.textTertiary, textTransform: 'uppercase' as const }}>
                            {memory.date}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {memory.source && (
                              <span
                                style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                title={`来源：${memory.source}`}
                              >
                                {getSourceIcon(memory.source)} {memory.source}
                              </span>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); handleOpenMemory(memory) }}
                              style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, cursor: 'pointer', fontSize: '12px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              👁️ {language === 'zh-CN' ? '预览' : 'Preview'}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDownloadMemory(memory) }}
                              style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: colors.accent, color: 'white', cursor: 'pointer', fontSize: '12px', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px' }}
                            >
                              ⬇️ {language === 'zh-CN' ? '下载' : 'Download'}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                setMemoryToDelete(memory.id)
                                setDeleteTarget('single')
                                setShowDeleteConfirm(true)
                              }}
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                background: 'transparent',
                                color: colors.textTertiary,
                                cursor: 'pointer',
                                fontSize: '16px',
                                transition: 'all 0.2s'
                              }}
                              title="删除此记忆"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '12px' }}>
                          {memory.title}
                        </div>
                        <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '16px', lineHeight: '1.6' }}>
                          {memory.content.substring(0, 200)}...
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const }}>
                          {memory.project && (
                            <span style={{ fontSize: '12px', color: colors.accent, background: `${colors.accent}15`, padding: '2px 8px', borderRadius: '4px', fontWeight: '500' }}>
                              📁 {memory.project}
                            </span>
                          )}
                          {memory.tags.map(tag => (
                            <span
                              key={tag}
                              style={{
                                padding: '4px 10px',
                                background: colors.bgSecondary,
                                borderRadius: '12px',
                                fontSize: '12px',
                                color: colors.textSecondary
                              }}
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: colors.textSecondary }}>
                  <div style={{ fontSize: '48px', marginBottom: '16px' }}>📝</div>
                  <p style={{ fontSize: '16px', marginBottom: '8px' }}>{t('memories.noMemories')}</p>
                  <p style={{ fontSize: '14px' }}>{t('memories.addFirst')}</p>
                </div>
              )}
            </div>
            
            {/* 删除确认对话框 */}
            {showDeleteConfirm && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <div style={{
                  background: colors.bgPrimary,
                  borderRadius: '16px',
                  padding: '32px',
                  maxWidth: '400px',
                  width: '90%',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
                }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '600', color: colors.textPrimary, marginBottom: '16px' }}>
                    {t('delete.title')}
                  </h3>
                  <p style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '24px' }}>
                    {deleteTarget === 'single' 
                      ? t('delete.singleConfirm')
                      : `${t('delete.batchConfirm')} ${selectedMemoryIds.length} ${t('delete.memories')}`
                    }
                  </p>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false)
                        setMemoryToDelete(null)
                      }}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: `1px solid ${colors.border}`,
                        background: 'transparent',
                        color: colors.textPrimary,
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      {t('delete.cancel')}
                    </button>
                    <button
                      onClick={async () => {
                        const memoriesToDelete = deleteTarget === 'single' && memoryToDelete
                          ? memories.filter(m => m.id === memoryToDelete)
                          : memories.filter(m => selectedMemoryIds.includes(m.id))

                        // 调用 API 删除记忆并标记会话
                        for (const memory of memoriesToDelete) {
                          try {
                            // 删除记忆文件
                            await fetch(`http://localhost:3000/api/memories/${memory.id}`, {
                              method: 'DELETE'
                            })

                            // 如果是会话记忆，标记为已删除
                            const sessionTag = memory.tags.find(t => t.startsWith('session:'))
                            if (sessionTag) {
                              const sessionId = sessionTag.substring(8)
                              const sourceTag = memory.tags.find(t => t.startsWith('source:'))
                              const agent = sourceTag ? sourceTag.substring(7) : 'claude-code'
                              await fetch('http://localhost:3000/api/sessions/mark-deleted', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ agent, sessionId })
                              })
                            }
                          } catch (error) {
                            console.error('Failed to delete memory:', error)
                          }
                        }

                        // 更新本地状态
                        if (deleteTarget === 'single' && memoryToDelete) {
                          const updatedMemories = memories.filter(m => m.id !== memoryToDelete)
                          setMemories(updatedMemories)
                          setFilteredMemories(updatedMemories)
                          localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
                        } else if (deleteTarget === 'batch') {
                          const updatedMemories = memories.filter(m => !selectedMemoryIds.includes(m.id))
                          setMemories(updatedMemories)
                          setFilteredMemories(updatedMemories)
                          localStorage.setItem('memory-data', JSON.stringify(updatedMemories))
                          setSelectedMemoryIds([])
                        }
                        // Clear filters if their values no longer exist in remaining memories
                        const remaining = deleteTarget === 'single'
                          ? memories.filter(m => m.id !== memoryToDelete)
                          : memories.filter(m => !selectedMemoryIds.includes(m.id))
                        if (selectedSource && !remaining.some(m => m.source === selectedSource)) {
                          setSelectedSource('')
                        }
                        if (selectedProject && !remaining.some(m => m.project === selectedProject)) {
                          setSelectedProject('')
                        }
                        setShowDeleteConfirm(false)
                        setMemoryToDelete(null)
                        showToast(language === 'zh-CN' ? '删除成功' : 'Deleted successfully')
                      }}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#dc3545',
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      {t('delete.confirm')}
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {/* 导入重复数据对话框 */}
            {showImportDialog && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000
              }}>
                <div style={{
                  background: colors.bgPrimary,
                  borderRadius: '16px',
                  padding: '32px',
                  maxWidth: '500px',
                  width: '90%',
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
                }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '600', color: colors.textPrimary, marginBottom: '16px' }}>
                    {t('dataManagement.duplicateDetected')}
                  </h3>
                  <p style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '16px' }}>
                    {t('dataManagement.duplicateDescription')} <strong style={{ color: '#dc3545' }}>{importDuplicates.length}</strong> {t('dataManagement.duplicateWith')}
                  </p>
                  <div style={{ 
                    background: colors.bgSecondary, 
                    borderRadius: '8px', 
                    padding: '12px', 
                    marginBottom: '16px',
                    maxHeight: '150px',
                    overflow: 'auto'
                  }}>
                    <div style={{ fontSize: '12px', color: colors.textTertiary, marginBottom: '8px' }}>{t('dataManagement.duplicateList')}</div>
                    {importDuplicates.slice(0, 5).map(m => (
                      <div key={m.id} style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '4px' }}>
                        • {m.title} ({m.date})
                      </div>
                    ))}
                    {importDuplicates.length > 5 && (
                      <div style={{ fontSize: '12px', color: colors.textTertiary }}>
                        {t('dataManagement.moreItems')} {importDuplicates.length - 5}...
                      </div>
                    )}
                  </div>
                  <p style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '24px' }}>
                    {t('dataManagement.newMemoriesWillImport')} <strong style={{ color: '#00b894' }}>{importNewMemories.length}</strong> 
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      onClick={() => handleImportChoice('skip')}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        background: colors.accent,
                        color: 'white',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      {t('dataManagement.skipDuplicate')} ({importNewMemories.length})
                    </button>
                    <button
                      onClick={() => handleImportChoice('overwrite')}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '8px',
                        border: `1px solid ${colors.border}`,
                        background: 'transparent',
                        color: colors.textPrimary,
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      {t('dataManagement.overwriteDuplicate')} ({pendingImportMemories.length})
                    </button>
                    <button
                      onClick={() => handleImportChoice('all')}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '8px',
                        border: `1px solid ${colors.border}`,
                        background: 'transparent',
                        color: colors.textSecondary,
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      {t('dataManagement.importAll')}
                    </button>
                    <button
                      onClick={() => {
                        setShowImportDialog(false)
                        setImportDuplicates([])
                        setImportNewMemories([])
                        setPendingImportMemories([])
                      }}
                      style={{
                        padding: '12px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'transparent',
                        color: colors.textTertiary,
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      {t('dataManagement.cancelImport')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )
      }
      
      case 'knowledge': {
        const knowledgeTags = getAllTags()
        const sourceFrequency: Record<string, number> = {}
        memories.forEach(m => { if (m.source) sourceFrequency[m.source] = (sourceFrequency[m.source] || 0) + 1 })
        const sortedSources = Object.entries(sourceFrequency).sort((a, b) => b[1] - a[1])
        
        const tagFrequency: Record<string, number> = {}
        memories.forEach(m => m.tags.forEach(tag => {
          tagFrequency[tag] = (tagFrequency[tag] || 0) + 1
        }))
        const sortedTags = Object.entries(tagFrequency).sort((a, b) => b[1] - a[1])
        
        const uniqueProjects = new Set(memories.map(m => m.project).filter(Boolean))
        const firstMemoryDate = memories.length > 0
          ? new Date(memories.reduce((oldest, m) => {
            const dateStr = m.date.substring(0, 10)
            return dateStr < oldest ? dateStr : oldest
          }, memories[0].date.substring(0, 10)))
          : new Date()
        const daysSinceFirst = memories.length > 0
          ? Math.max(1, Math.ceil((Date.now() - firstMemoryDate.getTime()) / (1000 * 60 * 60 * 24)))
          : 1
        
        const knowledgeStats = {
          totalMemories: memories.length,
          totalTags: sortedSources.length,
          totalProjects: uniqueProjects.size,
          avgPerDay: (memories.length / daysSinceFirst).toFixed(1)
        }
        
        return (
          <>
            <h2 style={{ fontSize: '24px', fontWeight: '600', color: colors.textPrimary, marginBottom: '24px' }}>{t('knowledge.title')}</h2>
            
            {/* 知识库功能说明 */}
            <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '20px', marginBottom: '24px', boxShadow: `0 2px 8px ${colors.shadow}`, borderLeft: `4px solid ${colors.accent}` }}>
              <h3 style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>💡</span> {t('knowledge.description')}
              </h3>
              <div style={{ fontSize: '14px', color: colors.textSecondary, lineHeight: '1.8' }}>
                <p style={{ marginBottom: '8px' }}>{t('knowledge.descriptionText')}</p>
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>📊 <strong>{t('knowledge.statsInfo')}</strong></li>
                  <li>🏷️ <strong>{t('knowledge.tagCloudInfo')}</strong></li>
                  <li>📁 <strong>{t('knowledge.projectInfo')}</strong></li>
                  <li>📈 <strong>{t('knowledge.trendInfo')}</strong></li>
                </ul>
              </div>
            </div>
            
            {/* 统计卡片 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '8px' }}>{t('knowledge.totalMemories')}</div>
                <div style={{ fontSize: '32px', fontWeight: '700', color: colors.accent }}>{knowledgeStats.totalMemories}</div>
              </div>
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '8px' }}>{t('knowledge.totalTags')}</div>
                <div style={{ fontSize: '32px', fontWeight: '700', color: '#00b894' }}>{knowledgeStats.totalTags}</div>
              </div>
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '8px' }}>{t('knowledge.totalProjects')}</div>
                <div style={{ fontSize: '32px', fontWeight: '700', color: '#fdcb6e' }}>{knowledgeStats.totalProjects}</div>
              </div>
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '8px' }}>{t('knowledge.avgPerDay')}</div>
                <div style={{ fontSize: '32px', fontWeight: '700', color: '#6c5ce7' }}>{knowledgeStats.avgPerDay}</div>
              </div>
            </div>
            
            {/* 标签云 */}
            <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', marginBottom: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
              <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.textPrimary, marginBottom: '16px' }}>{t('knowledge.tagCloud')}</h3>
              {sortedSources.length > 0 ? (
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' as const, alignItems: 'center' }}>
                  {(() => {
                    const maxCount = Math.max(...sortedSources.map(([, count]) => count), 1)
                    return sortedSources.map(([source, count]) => {
                      // 根据频率动态计算字体大小：最小12px，最大20px
                      const fontSize = Math.round(12 + (count / maxCount) * 8)
                      // 根据频率动态计算内边距
                      const padding = count / maxCount > 0.7 ? '10px 20px' : count / maxCount > 0.4 ? '8px 16px' : '6px 12px'
                      return (
                        <div
                          key={source}
                          style={{
                            padding,
                            background: colors.bgSecondary,
                            borderRadius: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            fontSize: `${fontSize}px`,
                            fontWeight: count / maxCount > 0.5 ? '600' : '400'
                          }}
                          onClick={() => {
                            setActiveNav('memories')
                            setSelectedSource(source)
                            setSelectedTags([])
                            setSelectedProject('')
                          }}
                        >
                          <span style={{ color: colors.textPrimary }}>{getSourceIcon(source)} {source}</span>
                          <span style={{ fontSize: `${Math.max(fontSize - 2, 10)}px`, color: colors.textSecondary, background: 'rgba(0,0,0,0.1)', padding: '2px 6px', borderRadius: '10px' }}>{count}</span>
                        </div>
                      )
                    })
                  })()}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: colors.textSecondary }}>
                  {language === 'zh-CN' ? '暂无来源数据' : 'No source data yet'}
                </div>
              )}
            </div>
            
            {/* 项目分类 */}
            <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', marginBottom: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
              <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.textPrimary, marginBottom: '16px' }}>{t('knowledge.projectCategory')}</h3>
              {uniqueProjects.size > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
                  {Array.from(uniqueProjects).map(project => {
                    const projectMemories = memories.filter(m => m.project === project)
                    return (
                      <div
                        key={project}
                        style={{
                          padding: '16px',
                          background: colors.bgSecondary,
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onClick={() => {
                          setActiveNav('memories')
                          setSelectedProject(project as string)
                          setSelectedTags([])
                        }}
                      >
                        <div style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '8px' }}>{project}</div>
                        <div style={{ fontSize: '14px', color: colors.textSecondary }}>{projectMemories.length} {t('knowledge.memoriesCount')}</div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: colors.textSecondary }}>
                  {language === 'zh-CN' ? '暂无项目' : 'No projects yet'}
                </div>
              )}
            </div>
            
            {/* 趋势分析 */}
            <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.textPrimary }}>📈 {t('knowledge.trendAnalysis')}</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => setTrendViewMode('day')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      background: trendViewMode === 'day' ? colors.accent : colors.bgSecondary,
                      color: trendViewMode === 'day' ? 'white' : colors.textSecondary,
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    {language === 'zh-CN' ? '按日' : 'Daily'}
                  </button>
                  <button
                    onClick={() => setTrendViewMode('week')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      background: trendViewMode === 'week' ? colors.accent : colors.bgSecondary,
                      color: trendViewMode === 'week' ? 'white' : colors.textSecondary,
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    {language === 'zh-CN' ? '按周' : 'Weekly'}
                  </button>
                  <button
                    onClick={() => setTrendViewMode('month')}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      background: trendViewMode === 'month' ? colors.accent : colors.bgSecondary,
                      color: trendViewMode === 'month' ? 'white' : colors.textSecondary,
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    {language === 'zh-CN' ? '按月' : 'Monthly'}
                  </button>
                </div>
              </div>
              <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '16px' }}>
                {t('knowledge.trendDescription')}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '120px' }}>
                {(() => {
                  const trendData: { label: string; count: number }[] = []

                  if (trendViewMode === 'day') {
                    // 最近7天
                    for (let i = 6; i >= 0; i--) {
                      const d = new Date()
                      d.setDate(d.getDate() - i)
                      const year = d.getFullYear()
                      const month = String(d.getMonth() + 1).padStart(2, '0')
                      const day = String(d.getDate()).padStart(2, '0')
                      const dateStr = `${year}-${month}-${day}`
                      const count = memories.filter(m => m.date.startsWith(dateStr)).length
                      trendData.push({
                        label: d.toLocaleDateString(language === 'zh-CN' ? 'zh-CN' : 'en-US', { weekday: 'short' }),
                        count
                      })
                    }
                  } else if (trendViewMode === 'week') {
                    // 最近4周
                    for (let i = 3; i >= 0; i--) {
                      const weekStart = new Date()
                      weekStart.setDate(weekStart.getDate() - (i * 7) - 6)
                      const weekEnd = new Date()
                      weekEnd.setDate(weekEnd.getDate() - (i * 7))

                      let count = 0
                      for (let j = 0; j < 7; j++) {
                        const d = new Date(weekStart)
                        d.setDate(d.getDate() + j)
                        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                        count += memories.filter(m => m.date.startsWith(dateStr)).length
                      }
                      trendData.push({
                        label: language === 'zh-CN' ? `第${4-i}周` : `W${4-i}`,
                        count
                      })
                    }
                  } else {
                    // 最近6个月
                    for (let i = 5; i >= 0; i--) {
                      const d = new Date()
                      d.setMonth(d.getMonth() - i)
                      const year = d.getFullYear()
                      const month = d.getMonth() + 1
                      const monthStr = `${year}-${String(month).padStart(2, '0')}`
                      const count = memories.filter(m => m.date.startsWith(monthStr)).length
                      trendData.push({
                        label: d.toLocaleDateString(language === 'zh-CN' ? 'zh-CN' : 'en-US', { month: 'short' }),
                        count
                      })
                    }
                  }

                  const maxCount = Math.max(...trendData.map(d => d.count), 1)
                  return trendData.map((item, index) => (
                    <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div style={{ fontSize: '12px', color: colors.textSecondary }}>{item.count}</div>
                      <div
                        style={{
                          width: '100%',
                          height: `${Math.max(item.count / maxCount * 80, 4)}px`,
                          background: item.count > 0 ? colors.accent : colors.bgSecondary,
                          borderRadius: '4px 4px 0 0',
                          transition: 'all 0.2s'
                        }}
                      />
                      <div style={{ fontSize: '11px', color: colors.textTertiary }}>
                        {item.label}
                      </div>
                    </div>
                  ))
                })()}
              </div>
            </div>
          </>
        )
      }
      
      case 'settings': {
        // 设置页面
        return (
          <>
            <h2 style={{ fontSize: '24px', fontWeight: '600', color: colors.textPrimary, marginBottom: '24px' }}>{t('settings.title')}</h2>
            
            {/* 设置标签页 */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '16px' }}>
              <button
                onClick={() => setSettingsTab('general')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: settingsTab === 'general' ? colors.accent : 'transparent',
                  color: settingsTab === 'general' ? 'white' : colors.textSecondary,
                  cursor: 'pointer',
                  fontSize: '14px',
                  transition: 'all 0.2s'
                }}
              >
                {t('settings.general')}
              </button>
              <button
                onClick={() => setSettingsTab('sync')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: settingsTab === 'sync' ? colors.accent : 'transparent',
                  color: settingsTab === 'sync' ? 'white' : colors.textSecondary,
                  cursor: 'pointer',
                  fontSize: '14px',
                  transition: 'all 0.2s'
                }}
              >
                {t('settings.sync')}
              </button>

            </div>
            
            {/* 通用设置 */}
            {settingsTab === 'general' && (
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.textPrimary, marginBottom: '20px' }}>{t('settings.general')}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '8px' }}>{t('settings.theme')}</div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        onClick={() => handleThemeChange('light')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: `2px solid ${!isDarkMode ? colors.accent : colors.border}`,
                          background: 'transparent',
                          color: !isDarkMode ? colors.textPrimary : colors.textSecondary,
                          cursor: 'pointer',
                          fontWeight: !isDarkMode ? '600' : 'normal'
                        }}
                      >
                        {t('settings.light')}
                      </button>
                      <button
                        onClick={() => handleThemeChange('dark')}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: `2px solid ${isDarkMode ? colors.accent : colors.border}`,
                          background: 'transparent',
                          color: isDarkMode ? colors.textPrimary : colors.textSecondary,
                          cursor: 'pointer',
                          fontWeight: isDarkMode ? '600' : 'normal'
                        }}
                      >
                        {t('settings.dark')}
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '8px' }}>{t('settings.language')}</div>
                    <select
                      value={language}
                      onChange={(e) => handleLanguageChange(e.target.value as 'zh-CN' | 'en')}
                      style={{ padding: '8px 12px', borderRadius: '8px', border: `1px solid ${colors.border}`, background: colors.bgSecondary, color: colors.textPrimary, fontSize: '14px', outline: 'none' }}
                    >
                      <option value="zh-CN">{t('settings.simplifiedChinese')}</option>
                      <option value="en">{t('settings.english')}</option>
                    </select>
                  </div>
                  
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '8px' }}>{t('settings.filePath')}</div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={filePath}
                        onChange={(e) => {
                          setFilePath(e.target.value)
                          localStorage.setItem('memory-file-path', e.target.value)
                        }}
                        placeholder={t('settings.filePathPlaceholder')}
                        style={{
                          flex: 1,
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: `1px solid ${colors.border}`,
                          background: colors.bgSecondary,
                          color: colors.textPrimary,
                          fontSize: '14px',
                          outline: 'none',
                          boxSizing: 'border-box' as const
                        }}
                      />
                      <button
                        onClick={() => {
                          setFilePath('./memory-os-files')
                          localStorage.setItem('memory-file-path', './memory-os-files')
                          showToast(language === 'zh-CN' ? '已重置为默认路径' : 'Reset to default path', 'info')
                        }}
                        style={{
                          padding: '10px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          background: colors.bgSecondary,
                          color: colors.textSecondary,
                          cursor: 'pointer',
                          fontSize: '14px',
                          whiteSpace: 'nowrap' as const
                        }}
                      >
                        {language === 'zh-CN' ? '重置' : 'Reset'}
                      </button>
                    </div>
                    <div style={{ fontSize: '12px', color: colors.textTertiary, marginTop: '6px' }}>
                      {t('settings.filePathHint')}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '8px' }}>{t('settings.dataManagement')}</div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        onClick={handleExportData}
                        style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: colors.bgSecondary, color: colors.textPrimary, cursor: 'pointer' }}
                      >
                        {t('settings.exportData')}
                      </button>
                      <button
                        onClick={handleImportData}
                        style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: colors.bgSecondary, color: colors.textPrimary, cursor: 'pointer' }}
                      >
                        {t('settings.importData')}
                      </button>
                      <input
                        ref={fileImportRef}
                        type="file"
                        accept=".zip,.md,.json"
                        multiple
                        style={{ display: 'none' }}
                        onChange={handleFileImport}
                      />
                      <button
                        onClick={handleClearData}
                        style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#fee', color: '#c00', cursor: 'pointer' }}
                      >
                        {t('settings.clearAllData')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* 同步设置 */}
            {settingsTab === 'sync' && (
              <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
                <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.textPrimary, marginBottom: '20px' }}>{t('settings.obsidianSync')}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '4px' }}>{t('settings.enableSync')}</div>
                      <div style={{ fontSize: '13px', color: colors.textSecondary }}>{t('settings.syncDescription')}</div>
                    </div>
                    <button
                      onClick={() => {
                        setSyncEnabled(!syncEnabled)
                        localStorage.setItem('memory-sync-enabled', (!syncEnabled).toString())
                      }}
                      style={{
                        width: '48px',
                        height: '28px',
                        borderRadius: '14px',
                        border: 'none',
                        background: syncEnabled ? colors.accent : colors.border,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        position: 'relative' as const
                      }}
                    >
                      <div style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '12px',
                        background: 'white',
                        position: 'absolute' as const,
                        top: '2px',
                        left: syncEnabled ? '22px' : '2px',
                        transition: 'all 0.2s'
                      }}></div>
                    </button>
                  </div>

                  {syncEnabled && (
                    <>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary, marginBottom: '8px' }}>{t('settings.obsidianPath')}</div>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <input
                            type="text"
                            value={obsidianPath}
                            onChange={(e) => {
                              setObsidianPath(e.target.value)
                              localStorage.setItem('memory-obsidian-path', e.target.value)
                            }}
                            placeholder={language === 'zh-CN' ? '例如: /Users/用户名/Documents/Obsidian' : 'e.g., /Users/username/Documents/Obsidian'}
                            style={{
                              flex: 1,
                              padding: '10px 12px',
                              borderRadius: '8px',
                              border: `1px solid ${colors.border}`,
                              background: colors.bgSecondary,
                              color: colors.textPrimary,
                              fontSize: '14px',
                              outline: 'none',
                              boxSizing: 'border-box' as const
                            }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' as const }}>
                        <button
                          onClick={handleImportFromObsidian}
                          disabled={isSyncing}
                          style={{
                            padding: '10px 20px',
                            borderRadius: '8px',
                            border: 'none',
                            background: colors.accent,
                            color: 'white',
                            cursor: isSyncing ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            fontWeight: '500',
                            opacity: isSyncing ? 0.7 : 1
                          }}
                        >
                          {isSyncing
                            ? (language === 'zh-CN' ? '导入中...' : 'Importing...')
                            : t('settings.syncNow')}
                        </button>
                        <button
                          onClick={handleExportToObsidian}
                          disabled={isSyncing}
                          style={{
                            padding: '10px 20px',
                            borderRadius: '8px',
                            border: 'none',
                            background: colors.bgSecondary,
                            color: colors.textPrimary,
                            cursor: isSyncing ? 'not-allowed' : 'pointer',
                            fontSize: '14px',
                            opacity: isSyncing ? 0.7 : 1
                          }}
                        >
                          {isSyncing
                            ? (language === 'zh-CN' ? '导出中...' : 'Exporting...')
                            : t('settings.exportToObsidian')}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
            

          </>
        )
      }
      
      case 'about': {
        return (
          <div style={{ maxWidth: '700px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '24px', fontWeight: '600', color: colors.textPrimary, marginBottom: '24px' }}>
              {language === 'zh-CN' ? '项目简介' : 'About MemoryOS'}
            </h2>

            <div style={{ background: colors.bgPrimary, borderRadius: '12px', padding: '32px', marginBottom: '24px', boxShadow: `0 2px 8px ${colors.shadow}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
                <div style={{ fontSize: '48px' }}>◈</div>
                <div>
                  <h3 style={{ fontSize: '24px', fontWeight: '700', color: colors.textPrimary, marginBottom: '4px' }}>MemoryOS</h3>
                  <p style={{ fontSize: '14px', color: colors.textSecondary }}>
                    {language === 'zh-CN' ? 'AI 驱动的个人记忆管理系统' : 'AI-Powered Personal Memory Management System'}
                  </p>
                </div>
              </div>

              <div style={{ fontSize: '15px', color: colors.textSecondary, lineHeight: '2', marginBottom: '24px' }}>
                <p style={{ marginBottom: '12px' }}>
                  {language === 'zh-CN'
                    ? 'MemoryOS 是一个基于 MCP 协议的 AI 记忆管理系统，目前支持 Claude Code，后续计划支持 OpenCode、Codex、Gemini、TRAE、CodeBuddy 等更多 AI Agent 环境，自动捕获和整理对话记忆，提供可视化界面管理、知识库分析、Obsidian 同步等功能。'
                    : 'MemoryOS is an AI memory management system based on the MCP protocol. Currently supports Claude Code, with plans to support OpenCode, Codex, Gemini, TRAE, CodeBuddy, and more AI Agent environments. Features automatic capture and organization of conversation memories, visual interface, knowledge base analysis, and Obsidian sync.'}
                </p>
                <p>
                  {language === 'zh-CN'
                    ? '核心功能包括：记忆创建与管理、来源标签追踪、日历视图、知识库统计分析、数据导入导出、Obsidian 双向同步等。'
                    : 'Core features: memory creation & management, source tag tracking, calendar view, knowledge base analytics, data import/export, and Obsidian sync.'}
                </p>
              </div>

              <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: '24px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '16px' }}>
                  {language === 'zh-CN' ? '联系方式' : 'Contact'}
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <a href="https://github.com/taxiao213/Memory-OS" target="_blank" rel="noopener noreferrer"
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: colors.bgSecondary, borderRadius: '8px', textDecoration: 'none', color: colors.textPrimary, transition: 'all 0.2s' }}>
                    <span style={{ fontSize: '24px' }}>💻</span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '500' }}>GitHub</div>
                      <div style={{ fontSize: '13px', color: colors.textSecondary }}>github.com/taxiao213/Memory-OS</div>
                    </div>
                  </a>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', background: colors.bgSecondary, borderRadius: '8px' }}>
                    <span style={{ fontSize: '24px' }}>📱</span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '500', color: colors.textPrimary }}>{language === 'zh-CN' ? '微信公众号' : 'WeChat'}</div>
                      <div style={{ fontSize: '13px', color: colors.textSecondary }}>他晓</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'center', color: colors.textTertiary, fontSize: '13px', padding: '16px' }}>
              MemoryOS v0.1.0 · MIT License
            </div>
          </div>
        )
      }
      
      default: {
        return null
      }
    }
  }

  return (
    <div className="app" style={styles.app}>
      {/* Sidebar */}
      <aside className="sidebar" style={styles.sidebar}>
        <div className="logo" style={styles.logo}>
          <div className="logo-icon" style={styles.logoIcon}>◈</div>
          <span style={styles.logoText}>MemoryOS</span>
        </div>

        <div className="search-box" style={styles.searchBox}>
          <span className="search-icon" style={styles.searchIcon}>⌕</span>
          <input 
            type="text" 
            placeholder={searchMode === 'semantic' ? t('common.semanticSearch') : t('common.keywordSearch')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
          <div style={styles.searchModeToggle}>
            <button
              onClick={() => setSearchMode('keyword')}
              style={{
                ...styles.searchModeBtn,
                ...(searchMode === 'keyword' ? styles.searchModeBtnActive : {})
              }}
              title={t('common.keyword')}
            >
              {t('common.keyword')}
            </button>
            <button
              onClick={() => setSearchMode('semantic')}
              style={{
                ...styles.searchModeBtn,
                ...(searchMode === 'semantic' ? styles.searchModeBtnActive : {})
              }}
              title={t('common.semantic')}
            >
              {t('common.semantic')}
            </button>
          </div>
          {searchSuggestions.length > 0 && (
            <div style={styles.searchSuggestions}>
              {searchSuggestions.map(suggestion => (
                <div 
                  key={suggestion}
                  style={styles.suggestionItem}
                  onClick={() => setSearchQuery(suggestion)}
                >
                  {suggestion}
                </div>
              ))}
            </div>
          )}
        </div>

        <nav className="nav-menu" style={styles.navMenu}>
          {[
            { id: 'dashboard', icon: '📊', label: t('nav.dashboard') },
            { id: 'calendar', icon: '📅', label: t('nav.calendar') },
            { id: 'memories', icon: '📝', label: t('nav.memories') },
            { id: 'knowledge', icon: '🧠', label: t('nav.knowledge') },
            { id: 'settings', icon: '⚙️', label: t('nav.settings') },
            { id: 'about', icon: 'ℹ️', label: t('nav.about') }
          ].map(item => (
            <div 
              key={item.id}
              className={`nav-item ${activeNav === item.id ? 'active' : ''}`}
              onClick={() => setActiveNav(item.id)}
              style={{
                ...styles.navItem,
                ...(activeNav === item.id ? styles.navItemActive : {})
              }}
            >
              <span className="nav-icon" style={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main" style={styles.main}>
        <header className="header" style={styles.header}>
          <h1 style={styles.headerTitle}>{t('header.welcome')}</h1>
          <div className="header-actions" style={styles.headerActions}>
            <button
              className="btn btn-secondary"
              style={{...styles.btnSecondary, opacity: isSessionSyncing ? 0.7 : 1}}
              onClick={handleSessionSync}
              disabled={isSessionSyncing}
              title={language === 'zh-CN' ? '同步会话并刷新数据' : 'Sync Sessions & Refresh Data'}
            >
              <span style={{ animation: isSessionSyncing ? 'spin 1s linear infinite' : 'none' }}>🔄</span>
              {isSessionSyncing ? (language === 'zh-CN' ? '同步中...' : 'Syncing...') : (language === 'zh-CN' ? '同步' : 'Sync')}
            </button>
            <button
              className="btn btn-primary"
              style={styles.btnPrimary}
              onClick={() => setShowNewMemoryModal(true)}
            >
              <span>+</span>
              {t('header.newMemory')}
            </button>
          </div>
        </header>

        {renderContent()}
      </main>

      {/* New Memory Modal */}
      {showNewMemoryModal && (
        <div style={styles.modalOverlay} onClick={() => setShowNewMemoryModal(false)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2 style={styles.modalTitle}>{t('newMemory.title')}</h2>
            
            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.memoryTitle')}</label>
              <input
                style={styles.input}
                value={newMemoryTitle}
                onChange={(e) => setNewMemoryTitle(e.target.value)}
                placeholder={t('newMemory.memoryTitlePlaceholder')}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.content')}</label>
              <textarea
                style={styles.textarea}
                value={newMemoryContent}
                onChange={(e) => setNewMemoryContent(e.target.value)}
                placeholder={t('newMemory.contentPlaceholder')}
                rows={6}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.tags')}</label>
              <input
                style={styles.input}
                value={newMemoryTags}
                onChange={(e) => setNewMemoryTags(e.target.value)}
                placeholder={t('newMemory.tagsPlaceholder')}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.project')}</label>
              <input
                style={styles.input}
                value={newMemoryProject}
                onChange={(e) => setNewMemoryProject(e.target.value)}
                placeholder={t('newMemory.projectPlaceholder')}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.source')}</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {['Trae', 'CodeBuddy', 'Claude Code', 'OpenCode', 'Gemini', 'Cursor', 'OpenClaw', 'Codex', 'Web', ...getCustomSources()].map(source => (
                  <button
                    key={source}
                    type="button"
                    onClick={() => {
                      setNewMemorySource(source)
                      localStorage.setItem('memory-source', source)
                    }}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '16px',
                      border: `2px solid ${newMemorySource === source ? colors.accent : colors.border}`,
                      background: newMemorySource === source ? colors.accent : 'transparent',
                      color: newMemorySource === source ? 'white' : colors.textSecondary,
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: newMemorySource === source ? '600' : 'normal',
                      transition: 'all 0.2s'
                    }}
                  >
                    {getSourceIcon(source)} {source}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center' }}>
                <input
                  style={{ ...styles.input, flex: 1 }}
                  value={!['Trae', 'CodeBuddy', 'Claude Code', 'OpenCode', 'Gemini', 'Cursor', 'OpenClaw', 'Codex', 'Web', ...getCustomSources()].includes(newMemorySource) ? newMemorySource : ''}
                  onChange={(e) => {
                    setNewMemorySource(e.target.value)
                    if (e.target.value) localStorage.setItem('memory-source', e.target.value)
                  }}
                  placeholder={t('newMemory.customSourcePlaceholder')}
                />
              </div>
              <div style={styles.formHint}>
                {t('newMemory.sourceHint')}
              </div>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>{t('newMemory.uploadFile')}</label>
              <input
                ref={fileInputRef}
                type="file"
                style={styles.fileInput}
                onChange={handleFileChange}
              />
              {uploadFile && (
                <div style={styles.fileInfo}>
                  {t('newMemory.selectedFile')}{uploadFile.name} ({(uploadFile.size / 1024).toFixed(2)} KB)
                </div>
              )}
            </div>

            <div style={styles.modalActions}>
              <button
                style={styles.btnSecondary}
                onClick={() => setShowNewMemoryModal(false)}
              >
                {t('newMemory.cancel')}
              </button>
              <button
                style={styles.btnPrimary}
                onClick={handleNewMemory}
              >
                {t('newMemory.create')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Day Modal */}
      {showCalendarModal && selectedDate && (
        <div style={styles.modalOverlay} onClick={() => setShowCalendarModal(false)}>
          <div style={styles.modal}>
            <h2 style={styles.modalTitle}>
              {selectedDate.year}年{selectedDate.month}月{selectedDate.day}日 的记忆
            </h2>
            
            {selectedDateMemories.length > 0 ? (
              <div style={styles.modalList}>
                {selectedDateMemories.map(memory => (
                  <div 
                    key={memory.id}
                    style={styles.modalListItem}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div style={{ fontSize: '12px', color: colors.textTertiary }}>
                        {memory.date}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {memory.source && (
                          <span
                            style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                            title={`来源：${memory.source}`}
                          >
                            {getSourceIcon(memory.source)} {memory.source}
                          </span>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenMemory(memory) }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: 'transparent', color: colors.textSecondary, cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          👁️ {language === 'zh-CN' ? '预览' : 'Preview'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDownloadMemory(memory) }}
                          style={{ padding: '4px 10px', borderRadius: '6px', border: `1px solid ${colors.border}`, background: colors.accent, color: 'white', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          ⬇️ {language === 'zh-CN' ? '下载' : 'Download'}
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: '600', color: colors.textPrimary, marginBottom: '8px' }}>
                      {memory.title}
                    </div>
                    <div style={{ fontSize: '14px', color: colors.textSecondary, marginBottom: '12px', lineHeight: '1.6' }}>
                      {memory.content.substring(0, 200)}...
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' as const }}>
                      {memory.project && (
                        <span style={{ fontSize: '12px', color: colors.accent, background: `${colors.accent}15`, padding: '2px 8px', borderRadius: '4px', fontWeight: '500' }}>
                          📁 {memory.project}
                        </span>
                      )}
                      {memory.tags.map(tag => (
                        <span
                          key={tag}
                          style={{
                            padding: '4px 10px',
                            background: colors.bgSecondary,
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: colors.textSecondary
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={styles.emptyState}>
                <div style={styles.emptyIcon}>📝</div>
                <p style={styles.emptyText}>该日期暂无记忆</p>
              </div>
            )}

            <div style={styles.modalActions}>
              <button
                style={styles.btnSecondary}
                onClick={() => setShowCalendarModal(false)}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewMemory && (
        <div style={styles.modalOverlay} onClick={() => setPreviewMemory(null)}>
          <div style={{ ...styles.modal, maxWidth: '700px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '16px' }}>
              <h2 style={{ ...styles.modalTitle, marginBottom: 0, marginTop: 0, flex: 1, wordBreak: 'break-word', lineHeight: '36px' }}>{previewMemory.title}</h2>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button
                  onClick={() => handleDownloadMemory(previewMemory)}
                  style={{
                    padding: '8px 16px',
                    height: '36px',
                    borderRadius: '8px',
                    border: 'none',
                    background: colors.accent,
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '14px',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  ⬇️ {language === 'zh-CN' ? '下载 MD' : 'Download MD'}
                </button>
                <button
                  onClick={() => setPreviewMemory(null)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    border: `1px solid ${colors.border}`,
                    background: 'transparent',
                    color: colors.textSecondary,
                    cursor: 'pointer',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '13px', color: colors.textSecondary }}>📅 {previewMemory.date}</span>
              {previewMemory.source && <span style={{ fontSize: '13px', color: colors.textSecondary }}>{getSourceIcon(previewMemory.source)} {previewMemory.source}</span>}
              {previewMemory.project && <span style={{ fontSize: '13px', color: colors.textSecondary }}>📁 {previewMemory.project}</span>}
            </div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
              {previewMemory.tags.map(tag => (
                <span key={tag} style={{ padding: '4px 10px', background: colors.bgSecondary, borderRadius: '12px', fontSize: '12px', color: colors.textSecondary }}>#{tag}</span>
              ))}
            </div>
            <div style={{ padding: '16px', background: colors.bgSecondary, borderRadius: '8px', fontSize: '14px', color: colors.textPrimary, lineHeight: '2', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
              {previewMemory.content}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          padding: '12px 24px',
          borderRadius: '8px',
          background: toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#ef4444' : '#3b82f6',
          color: 'white',
          fontSize: '14px',
          fontWeight: '500',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1001,
          animation: 'fadeIn 0.3s ease'
        }}>
          {toast.type === 'success' ? '✅ ' : toast.type === 'error' ? '❌ ' : 'ℹ️ '}{toast.message}
        </div>
      )}

      {/* Global Styles for Animations */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}

// CSS Variables
// 根据主题获取颜色
const getColors = (isDarkMode: boolean) => {
  if (isDarkMode) {
    return {
      bgPrimary: '#1e1e2e',
      bgSecondary: '#2a2a3e',
      bgTertiary: '#363650',
      textPrimary: '#cdd6f4',
      textSecondary: '#a6adc8',
      textTertiary: '#6c7086',
      accent: '#cba6f7',
      accentLight: '#f5c2e7',
      accentDark: '#b4befe',
      border: '#45475a',
      shadow: 'rgba(0, 0, 0, 0.4)',
    }
  }
  return {
    bgPrimary: '#ffffff',
    bgSecondary: '#f7f7f8',
    bgTertiary: '#efeff1',
    textPrimary: '#2d3436',
    textSecondary: '#636e72',
    textTertiary: '#b2bec3',
    accent: '#6c5ce7',
    accentLight: '#a29bfe',
    accentDark: '#5b4cdb',
    border: '#dfe6e9',
    shadow: 'rgba(0, 0, 0, 0.08)',
  }
}

// 根据主题获取样式
const getStyles = (colors: ReturnType<typeof getColors>): Record<string, React.CSSProperties> => ({
  app: {
    display: 'block',
    minHeight: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    background: colors.bgSecondary,
  },
  sidebar: {
    position: 'fixed',
    left: 0,
    top: 0,
    width: '240px',
    height: '100vh',
    overflowY: 'auto',
    background: colors.bgPrimary,
    borderRight: `1px solid ${colors.border}`,
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    zIndex: 100,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    fontSize: '20px',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  logoIcon: {
    width: '36px',
    height: '36px',
    background: `linear-gradient(135deg, ${colors.accent}, ${colors.accentLight})`,
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    fontSize: '18px',
  },
  logoText: {
    color: colors.textPrimary,
  },
  searchBox: {
    position: 'relative',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: colors.textTertiary,
    fontSize: '16px',
  },
  searchInput: {
    width: '100%',
    padding: '12px 16px 12px 40px',
    border: `1px solid ${colors.border}`,
    borderRadius: '12px',
    background: colors.bgSecondary,
    fontSize: '14px',
    transition: 'all 0.2s',
    outline: 'none',
    boxSizing: 'border-box',
  },
  searchModeToggle: {
    position: 'absolute',
    right: '8px',
    top: '50%',
    transform: 'translateY(-50%)',
    display: 'flex',
    gap: '4px',
  },
  searchModeBtn: {
    padding: '4px 8px',
    borderRadius: '6px',
    border: `1px solid ${colors.border}`,
    background: colors.bgPrimary,
    color: colors.textSecondary,
    fontSize: '11px',
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontWeight: '500' as const,
  },
  searchModeBtnActive: {
    background: colors.accent,
    color: 'white',
    borderColor: colors.accent,
  },
  searchSuggestions: {
    position: 'absolute',
    top: '100%',
    left: '0',
    right: '0',
    marginTop: '8px',
    background: colors.bgPrimary,
    borderRadius: '12px',
    boxShadow: `0 4px 16px ${colors.shadow}`,
    border: `1px solid ${colors.border}`,
    overflow: 'hidden',
    zIndex: 1000,
  },
  suggestionItem: {
    padding: '10px 16px',
    cursor: 'pointer',
    color: colors.textPrimary,
    fontSize: '14px',
    transition: 'background 0.2s',
  },
  navMenu: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '12px',
    color: colors.textSecondary,
    cursor: 'pointer',
    transition: 'all 0.2s',
    fontSize: '14px',
    userSelect: 'none' as const,
  },
  navItemActive: {
    background: 'rgba(108, 92, 231, 0.1)',
    color: colors.accent,
    fontWeight: '500' as const,
  },
  navIcon: {
    fontSize: '18px',
    width: '24px',
    textAlign: 'center' as const,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    marginLeft: '260px',
    padding: '32px 40px',
    minHeight: '100vh',
    overflowY: 'auto' as const,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '32px',
  },
  headerTitle: {
    fontSize: '28px',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerActions: {
    display: 'flex',
    gap: '12px',
  },
  btnSecondary: {
    padding: '10px 20px',
    borderRadius: '12px',
    border: `1px solid ${colors.border}`,
    background: colors.bgPrimary,
    color: colors.textSecondary,
    fontSize: '14px',
    fontWeight: '500' as const,
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  btnPrimary: {
    padding: '10px 20px',
    borderRadius: '12px',
    border: 'none',
    background: colors.accent,
    color: 'white',
    fontSize: '14px',
    fontWeight: '500' as const,
    cursor: 'pointer',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px',
    marginBottom: '32px',
  },
  statCard: {
    background: colors.bgPrimary,
    borderRadius: '12px',
    padding: '20px',
    boxShadow: `0 2px 8px ${colors.shadow}`,
  },
  statLabel: {
    fontSize: '12px',
    color: colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
    marginBottom: '8px',
  },
  statValue: {
    fontSize: '32px',
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statChange: {
    fontSize: '12px',
    color: '#00b894',
    marginTop: '4px',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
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
  calendarDayToday: {
    background: colors.accent,
    color: 'white',
    fontWeight: '600' as const,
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
  sectionTitle: {
    marginBottom: '20px',
    fontSize: '20px',
    color: colors.textPrimary,
  },
  memoryList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  memoryCard: {
    background: colors.bgPrimary,
    borderRadius: '12px',
    padding: '24px',
    boxShadow: `0 2px 8px ${colors.shadow}`,
    transition: 'all 0.2s',
    cursor: 'pointer',
  },
  memoryDate: {
    fontSize: '12px',
    color: colors.textTertiary,
    marginBottom: '8px',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  memoryTitle: {
    fontSize: '18px',
    fontWeight: '600' as const,
    marginBottom: '12px',
    color: colors.textPrimary,
  },
  memoryPreview: {
    fontSize: '14px',
    color: colors.textSecondary,
    lineHeight: '1.7',
    marginBottom: '16px',
  },
  memoryTags: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const,
  },
  tag: {
    padding: '4px 12px',
    background: colors.bgSecondary,
    borderRadius: '100px',
    fontSize: '12px',
    color: colors.textSecondary,
    fontWeight: '500' as const,
  },
  tagAccent: {
    background: 'rgba(108, 92, 231, 0.1)',
    color: colors.accent,
  },
  sourceIcon: {
    fontSize: '16px',
    cursor: 'help',
    opacity: 0.8,
    transition: 'opacity 0.2s',
  },
  emptyState: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    background: colors.bgPrimary,
    borderRadius: '12px',
    boxShadow: `0 2px 8px ${colors.shadow}`,
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '16px',
    opacity: 0.5,
  },
  emptyText: {
    fontSize: '18px',
    color: colors.textPrimary,
    marginBottom: '8px',
  },
  emptySubtext: {
    fontSize: '14px',
    color: colors.textSecondary,
  },
  placeholder: {
    textAlign: 'center' as const,
    padding: '100px 20px',
    color: colors.textSecondary,
    fontSize: '18px',
  },
  // Modal styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  modal: {
    background: colors.bgPrimary,
    borderRadius: '16px',
    padding: '32px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '80vh',
    overflow: 'auto',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
  },
  modalTitle: {
    fontSize: '24px',
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: '24px',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600' as const,
    color: colors.textPrimary,
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    border: `1px solid ${colors.border}`,
    borderRadius: '12px',
    fontSize: '14px',
    transition: 'all 0.2s',
    outline: 'none',
    boxSizing: 'border-box' as const,
  },
  inputReadOnly: {
    background: colors.bgSecondary,
    cursor: 'text',
  },
  formHint: {
    marginTop: '6px',
    fontSize: '12px',
    color: colors.textTertiary,
    lineHeight: '1.5',
  },
  code: {
    background: colors.bgSecondary,
    padding: '2px 6px',
    borderRadius: '4px',
    fontSize: '11px',
    fontFamily: 'monospace',
  },
  textarea: {
    width: '100%',
    padding: '12px 16px',
    border: `1px solid ${colors.border}`,
    borderRadius: '12px',
    fontSize: '14px',
    transition: 'all 0.2s',
    outline: 'none',
    resize: 'vertical' as const,
    fontFamily: 'inherit',
    boxSizing: 'border-box' as const,
  },
  fileInput: {
    width: '100%',
    padding: '12px',
    border: `1px dashed ${colors.border}`,
    borderRadius: '12px',
    fontSize: '14px',
    cursor: 'pointer',
  },
  fileInfo: {
    marginTop: '8px',
    padding: '8px 12px',
    background: colors.bgSecondary,
    borderRadius: '8px',
    fontSize: '13px',
    color: colors.textSecondary,
  },
  modalActions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '24px',
  },
  modalList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
    marginBottom: '24px',
  },
  modalListItem: {
    padding: '16px',
    background: colors.bgSecondary,
    borderRadius: '12px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  modalListItemTitle: {
    fontSize: '16px',
    fontWeight: '600' as const,
    color: colors.textPrimary,
    marginBottom: '8px',
  },
  modalListItemDesc: {
    fontSize: '14px',
    color: colors.textSecondary,
    marginBottom: '12px',
    lineHeight: '1.6',
  },
  modalListItemTags: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap' as const,
  },
})

export default App

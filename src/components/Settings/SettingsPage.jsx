import { useState, useEffect } from 'react'
import { ArrowLeft, Palette, TextT, Keyboard, Database, Robot, ArrowsClockwise, Eye, EyeSlash, DownloadSimple, Info, FolderOpen, PlugsConnected, Sun, Moon, Monitor } from '@phosphor-icons/react'
import { useUIStore, FONT_FAMILIES, ARCHIVE_DAY_OPTIONS } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'
import { electronService } from '../../services/electronService'
import { getAIStatus } from '../../services/aiService'

const SECTIONS = [
  { id: 'appearance',   label: 'Appearance',   icon: Palette,        description: 'Choose how Blott looks on your device' },
  { id: 'editor',       label: 'Editor',       icon: TextT,          description: 'How your notes look and save while you write' },
  { id: 'ai',           label: 'AI',           icon: Robot,          description: 'The connection behind Ask your notes and the writing tools' },
  { id: 'integrations', label: 'Integrations', icon: PlugsConnected, description: 'Connect Blott with your favourite tools. More integrations coming soon.' },
  { id: 'shortcuts',    label: 'Shortcuts',    icon: Keyboard,       description: 'Keyboard shortcuts available in Blott' },
  { id: 'data',         label: 'Data',         icon: Database,       description: 'Where your notes live and how to back them up' },
  { id: 'about',        label: 'About',        icon: Info,           description: 'Version, updates and startup' },
]

const INTEGRATIONS = [
  {
    id: 'google-drive',
    name: 'Google Drive',
    description: 'Sync and back up your notes automatically to Google Drive.',
    logo: '🔵',
    status: 'coming-soon',
  },
  {
    id: 'notion',
    name: 'Notion',
    description: 'Import pages from Notion or export notes as Notion pages.',
    logo: '⬛',
    status: 'coming-soon',
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Send notes or snippets directly to a Slack channel.',
    logo: '💬',
    status: 'coming-soon',
  },
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Connect Blott to 6,000+ apps via Zapier webhooks.',
    logo: '⚡',
    status: 'coming-soon',
  },
  {
    id: 'google-calendar',
    name: 'Google Calendar',
    description: 'Attach notes to calendar events and see upcoming tasks.',
    logo: '📅',
    status: 'coming-soon',
  },
  {
    id: 'github',
    name: 'GitHub',
    description: 'Save notes as Gists or link notes to issues and pull requests.',
    logo: '🐙',
    status: 'coming-soon',
  },
]

// Status pills — semantic tokens: moss (good), ochre (attention), madder (error).
const PILL_NEUTRAL = { pill: 'bg-bench dark:bg-gray-800 text-pencil dark:text-[#a8a399]',                     dot: 'bg-graphite' }
const PILL_GOOD    = { pill: 'bg-[#3f7a4e]/10 dark:bg-[#3f7a4e]/20 text-[#3f7a4e] dark:text-[#7fb48c]',       dot: 'bg-[#3f7a4e] dark:bg-[#7fb48c]' }
const PILL_WARN    = { pill: 'bg-[#b7801a]/10 dark:bg-[#b7801a]/20 text-[#8f6414] dark:text-[#e0b25a]',       dot: 'bg-[#b7801a] dark:bg-[#e0b25a]' }
const PILL_BAD     = { pill: 'bg-[#b4412f]/10 dark:bg-[#b4412f]/20 text-[#b4412f] dark:text-[#e07a68]',       dot: 'bg-[#b4412f] dark:bg-[#e07a68]' }

const AI_STATUS_META = {
  checking:     { label: 'Checking…',           ...PILL_NEUTRAL },
  connected:    { label: 'Connected',           ...PILL_GOOD },
  unconfigured: { label: 'Not configured',      ...PILL_WARN },
  error:        { label: 'Backend unreachable', ...PILL_BAD },
}

const UPDATE_STATUS_META = {
  checking:        { label: 'Checking…',        ...PILL_NEUTRAL },
  'not-available': { label: 'Up to date',       ...PILL_GOOD },
  available:       { label: 'Update available', ...PILL_WARN },
  downloading:     { label: 'Downloading…',     ...PILL_WARN },
  downloaded:      { label: 'Ready to install', ...PILL_GOOD },
  error:           { label: 'Check failed',     ...PILL_BAD },
  dev:             { label: 'Dev build',        ...PILL_NEUTRAL },
}

// Shared button looks
const SECONDARY_BTN = 'flex items-center gap-2 h-8 px-3 rounded-md text-[14px] font-medium border border-rule dark:border-gray-700 bg-white dark:bg-gray-800 text-ink dark:text-[#ece8e1] hover:bg-bench dark:hover:bg-white/[0.06] transition-colors'
const LINK_BTN = 'flex items-center gap-1 text-[13px] font-medium text-brown-600 dark:text-brown-400 hover:text-brown-700 dark:hover:text-brown-300 disabled:opacity-50 transition-colors'
const AI_LINK_BTN = 'flex items-center gap-1 text-[13px] font-medium text-ai dark:text-ai-dark hover:text-[#3d478c] dark:hover:text-[#b7bef2] disabled:opacity-50 transition-colors'

const SHORTCUTS = [
  { keys: 'Alt+Space', action: 'Quick capture (works anywhere)' },
  { keys: 'Ctrl+N', action: 'New note' },
  { keys: 'Ctrl+S', action: 'Save note' },
  { keys: 'Ctrl+F', action: 'Search notes' },
  { keys: 'Ctrl+Q', action: 'Ask your notes' },
  { keys: 'Ctrl+Shift+P', action: 'Command palette' },
  { keys: 'Ctrl+,', action: 'Open settings' },
  { keys: 'Ctrl+B', action: 'Bold' },
  { keys: 'Ctrl+I', action: 'Italic' },
  { keys: 'Ctrl+U', action: 'Underline' },
  { keys: 'Ctrl+Shift+L', action: 'Align left' },
  { keys: 'Ctrl+Shift+E', action: 'Align center' },
  { keys: 'Ctrl+Shift+R', action: 'Align right' },
  { keys: 'Ctrl+Shift+J', action: 'Justify' },
  { keys: 'Ctrl+Z', action: 'Undo' },
  { keys: 'Ctrl+Shift+Z', action: 'Redo' },
  { keys: 'Esc', action: 'Close modal/palette' },
]

// Miniature app window in Blott's own palette: bench sidebar with a walnut
// "current" row, paper editor with a serif-weight title and ruled body lines.
const PREVIEW_LIGHT = { bench: '#f6f5f2', paper: '#ffffff', rule: '#e8e6e1', row: '#eeece8', faint: '#d6d3cd', ink: '#1c1a17', line: '#e8e6e1', walnut: '#a4521a' }
const PREVIEW_DARK  = { bench: '#141311', paper: '#1a1917', rule: '#2e2c29', row: '#2a2825', faint: '#3a3732', ink: '#ece8e1', line: '#2e2c29', walnut: '#d98a4e' }

function PreviewPane({ p, x = 0, w = 220, sidebar = 58 }) {
  const ex = x + sidebar
  const ew = w - sidebar
  return (
    <g>
      <rect x={x} width={w} height="130" fill={p.paper}/>
      <rect x={x} width={sidebar} height="130" fill={p.bench}/>
      <rect x={x + sidebar - 1} width="1" height="130" fill={p.rule}/>
      <rect x={x + 5} y="12" width={sidebar - 10} height="12" rx="3" fill={p.row}/>
      <rect x={x + 5} y="15" width="2" height="6" rx="1" fill={p.walnut}/>
      <rect x={x + 10} y="16" width={sidebar * 0.5} height="4" rx="2" fill={p.faint}/>
      <rect x={x + 10} y="31" width={sidebar * 0.42} height="4" rx="2" fill={p.faint}/>
      <rect x={x + 10} y="43" width={sidebar * 0.55} height="4" rx="2" fill={p.faint}/>
      <rect x={x + 10} y="55" width={sidebar * 0.38} height="4" rx="2" fill={p.faint}/>
      <rect x={ex + 10} y="20" width={ew * 0.5} height="8" rx="2" fill={p.ink}/>
      <rect x={ex + 10} y="36" width={ew * 0.75} height="4" rx="2" fill={p.line}/>
      <rect x={ex + 10} y="45" width={ew * 0.63} height="4" rx="2" fill={p.line}/>
      <rect x={ex + 10} y="54" width={ew * 0.7} height="4" rx="2" fill={p.line}/>
      <rect x={ex + 10} y="63" width={ew * 0.54} height="4" rx="2" fill={p.line}/>
      <rect x={ex + 10} y="77" width={ew * 0.72} height="4" rx="2" fill={p.line}/>
      <rect x={ex + 10} y="86" width={ew * 0.6} height="4" rx="2" fill={p.line}/>
    </g>
  )
}

function LightPreview() {
  return (
    <svg viewBox="0 0 220 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full block">
      <PreviewPane p={PREVIEW_LIGHT} />
    </svg>
  )
}

function DarkPreview() {
  return (
    <svg viewBox="0 0 220 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full block">
      <PreviewPane p={PREVIEW_DARK} />
    </svg>
  )
}

function SystemPreview() {
  return (
    <svg viewBox="0 0 220 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full block">
      <PreviewPane p={PREVIEW_LIGHT} x={0} w={110} sidebar={38} />
      <PreviewPane p={PREVIEW_DARK} x={110} w={110} sidebar={38} />
      <rect x="109.5" width="1" height="130" fill="#9a968f"/>
    </svg>
  )
}

const THEME_CARDS = [
  {
    id: 'light',
    tileLabel: 'Light',
    label: 'Light theme',
    description: 'This theme will activate when your system is set to light mode',
    previewLabel: 'Default light',
    Icon: Sun,
    Preview: LightPreview,
  },
  {
    id: 'dark',
    tileLabel: 'Dark',
    label: 'Dark theme',
    description: 'This theme will activate when your system is set to dark mode',
    previewLabel: 'Default dark',
    Icon: Moon,
    Preview: DarkPreview,
  },
  {
    id: 'system',
    tileLabel: 'System',
    label: 'System',
    description: 'Uses your system preference and switches automatically',
    previewLabel: 'Default system',
    Icon: Monitor,
    Preview: SystemPreview,
  },
]

// Settings is a page in the main area (in place of the note list + editor),
// not a dialog. Leave with the back arrow, Esc, or anything in the sidebar.
export default function SettingsPage() {
  const closeSettings = useUIStore(s => s.closeSettings)
  const theme = useUIStore(s => s.theme)
  const setTheme = useUIStore(s => s.setTheme)
  const resolvedTheme = useUIStore(s => s.resolvedTheme)
  const fontSize = useUIStore(s => s.fontSize)
  const setFontSize = useUIStore(s => s.setFontSize)
  const fontFamily = useUIStore(s => s.fontFamily)
  const setFontFamily = useUIStore(s => s.setFontFamily)
  const autoSaveInterval = useUIStore(s => s.autoSaveInterval)
  const setAutoSaveInterval = useUIStore(s => s.setAutoSaveInterval)
  const autoArchive = useUIStore(s => s.autoArchive)
  const setAutoArchive = useUIStore(s => s.setAutoArchive)
  const autoArchiveDays = useUIStore(s => s.autoArchiveDays)
  const setAutoArchiveDays = useUIStore(s => s.setAutoArchiveDays)

  const [activeSection, setActiveSection] = useState('appearance')
  const [aiStatus, setAiStatus] = useState(null)
  const [encryptionStatus, setEncryptionStatus] = useState(null)
  const [appInfo, setAppInfo] = useState(null)
  const [openAtLogin, setOpenAtLoginState] = useState(false)
  const [openAtLoginSaving, setOpenAtLoginSaving] = useState(false)
  const [startMinimized, setStartMinimized] = useState(false)
  const updateStatus = useUIStore(s => s.updateStatus)
  const setUpdateStatus = useUIStore(s => s.setUpdateStatus)
  const [apiKey, setApiKey] = useState('')
  const [apiKeyVisible, setApiKeyVisible] = useState(false)
  const [apiKeySaved, setApiKeySaved] = useState(false)
  // Esc → closeSettings is handled globally in useKeyboardShortcuts.

  const checkAIStatus = async () => {
    setAiStatus('checking')
    try {
      const { configured } = await getAIStatus()
      setAiStatus(configured ? 'connected' : 'unconfigured')
    } catch {
      setAiStatus('error')
    }
  }

  useEffect(() => {
    if (activeSection === 'ai' && aiStatus === null) checkAIStatus()
  }, [activeSection])

  useEffect(() => {
    if (electronService.isElectron) {
      window.electronAPI.settings.get().then(s => {
        setApiKey(s.openRouterApiKey || '')
        setStartMinimized(!!s.startMinimized)
      })
    }
  }, [])

  const saveApiKey = async () => {
    await window.electronAPI.settings.set({ openRouterApiKey: apiKey.trim() })
    setApiKeySaved(true)
    setTimeout(() => setApiKeySaved(false), 2000)
    // The backend restarts to pick up the new key — give it a moment before rechecking.
    setAiStatus('checking')
    setTimeout(checkAIStatus, 1500)
  }

  useEffect(() => {
    if (activeSection === 'data' && encryptionStatus === null && electronService.isElectron) {
      window.electronAPI.encryption.getStatus().then(setEncryptionStatus)
    }
  }, [activeSection])

  useEffect(() => {
    if (activeSection === 'about' && appInfo === null && electronService.isElectron) {
      window.electronAPI.app.getInfo().then(info => {
        setAppInfo(info)
        setOpenAtLoginState(info.openAtLogin)
      })
    }
  }, [activeSection])

  const toggleOpenAtLogin = async () => {
    const next = !openAtLogin
    setOpenAtLoginState(next)
    setOpenAtLoginSaving(true)
    await window.electronAPI.app.setOpenAtLogin(next)
    setOpenAtLoginSaving(false)
  }

  const toggleStartMinimized = async () => {
    const next = !startMinimized
    setStartMinimized(next)
    await window.electronAPI.settings.set({ startMinimized: next })
  }

  const openDataFolder = () => window.electronAPI.app.openDataFolder()

  const checkForUpdates = async () => {
    setUpdateStatus({ status: 'checking' })
    const result = await window.electronAPI.updater.check()
    if (result.status === 'dev') setUpdateStatus({ status: 'dev' })
    else if (result.status === 'error') setUpdateStatus({ status: 'error', message: result.message })
  }

  const downloadUpdate = () => {
    setUpdateStatus(s => ({ ...s, status: 'downloading', percent: 0 }))
    window.electronAPI.updater.download()
  }

  const installUpdate = () => window.electronAPI.updater.install()

  const handleSave = async () => {
    // Read fresh from the store rather than the render closure — handleSave is
    // invoked in the same tick as setTheme/setFontSize/setAutoSaveInterval,
    // before React re-renders with the new value, so `theme` etc. here would
    // otherwise still be the previous selection.
    const { theme, fontSize, fontFamily, autoSaveInterval, autoArchive, autoArchiveDays } = useUIStore.getState()
    const settings = { theme, fontSize, fontFamily, autoSaveInterval, autoArchive, autoArchiveDays }
    if (electronService.isElectron) {
      await window.electronAPI.settings.set(settings)
    } else {
      localStorage.setItem('sn_settings', JSON.stringify(settings))
    }
  }

  const handleExportAll = () => {
    const notes = Object.values(useNotesStore.getState().notes)
    const payload = {
      app: 'Blott',
      version: 1,
      exportedAt: new Date().toISOString(),
      notes,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Blott-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const section = SECTIONS.find(s => s.id === activeSection) || SECTIONS[0]

  return (
    <div className="flex-1 min-w-0 flex flex-col bg-white dark:bg-gray-900" role="region" aria-labelledby="settings-page-title">
      {/* Top bar — same height as the editor header */}
      {/* Full-width rule; the bar's contents share the centred page block below */}
      <div className="h-[52px] border-b border-rule dark:border-gray-800 flex-shrink-0">
        <div className="mx-auto w-full max-w-[836px] h-full flex items-center gap-1 px-3">
        <button
          onClick={closeSettings}
          className="btn-icon"
          title="Back to your note (Esc)"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
        </button>
        <h1 id="settings-page-title" className="text-[14px] font-semibold text-ink dark:text-[#ece8e1]">Settings</h1>
        </div>
      </div>

      {/* The whole page scrolls (so the wheel works over the side margins on
          wide windows); nav + content are centred together as one block. */}
      <div className="flex-1 min-h-0 overflow-y-auto">
      <div className="mx-auto w-full max-w-[836px] flex">
        {/* Section list — plain text, walnut marker on the active section */}
        <nav className="w-[196px] flex-shrink-0 self-start sticky top-0 pt-6 pl-4 pr-2" aria-label="Settings sections">
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id
            return (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative w-full flex items-center gap-2.5 pl-3 pr-2 h-8 rounded-md text-[14px] text-left transition-colors ${
                  active
                    ? 'text-ink dark:text-[#ece8e1] font-semibold'
                    : 'text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-bench dark:hover:bg-white/[0.04]'
                }`}
              >
                {active && (
                  <span className={`absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full ${
                    id === 'ai' ? 'bg-ai dark:bg-ai-dark' : 'bg-brown-600 dark:bg-brown-400'
                  }`} />
                )}
                <Icon className={`w-4 h-4 flex-shrink-0 ${
                  active ? (id === 'ai' ? 'text-ai dark:text-ai-dark' : 'text-brown-600 dark:text-brown-400') : ''
                }`} />
                {label}
              </button>
            )
          })}
        </nav>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="max-w-[640px] px-10 pt-8 pb-16">
            <header className="mb-6">
              <h2 className="text-[23px] leading-[30px] font-semibold text-ink dark:text-[#ece8e1]">{section.label}</h2>
              <p className="text-[14px] text-pencil dark:text-[#a8a399] mt-1">{section.description}</p>
            </header>

            <div className="border-t border-rule dark:border-gray-800">
              {activeSection === 'appearance' && (
                <SettingRow label="Theme" description="Light, dark, or follow your system setting" stacked>
                  <div className="grid grid-cols-3 gap-3">
                    {THEME_CARDS.map(({ id, tileLabel, Icon, Preview }) => {
                      const active = theme === id
                      return (
                        <button
                          key={id}
                          onClick={() => { setTheme(id); handleSave() }}
                          aria-pressed={active}
                          className="group text-left"
                        >
                          <div className={`rounded-md overflow-hidden border transition-all ${
                            active
                              ? 'border-brown-600 dark:border-brown-400 ring-2 ring-brown-600/25 dark:ring-brown-400/30'
                              : 'border-rule dark:border-gray-700 group-hover:border-[#d6d3cd] dark:group-hover:border-gray-600'
                          }`}>
                            <Preview />
                          </div>
                          <div className="flex items-center gap-1.5 mt-2">
                            <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-brown-600 dark:text-brown-400' : 'text-pencil dark:text-[#a8a399]'}`} />
                            <span className={`text-[14px] ${active ? 'font-semibold text-ink dark:text-[#ece8e1]' : 'text-pencil dark:text-[#a8a399]'}`}>{tileLabel}</span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </SettingRow>
              )}

              {activeSection === 'editor' && (
                <>
                  <SettingRow label="Font size" description="Text size in the editor">
                    <Segmented
                      value={fontSize}
                      onChange={(s) => { setFontSize(s); handleSave() }}
                      options={['small', 'medium', 'large'].map(s => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))}
                    />
                  </SettingRow>

                  <SettingRow label="Font family" description="Typeface used in the editor">
                    <Segmented
                      value={fontFamily}
                      onChange={(id) => { setFontFamily(id); handleSave() }}
                      options={Object.entries(FONT_FAMILIES).map(([id, { label, value, features }]) => ({ value: id, label, style: { fontFamily: value, fontFeatureSettings: features } }))}
                    />
                  </SettingRow>

                  <SettingRow label="Auto-save delay" description="How long to wait before auto-saving">
                    <Segmented
                      value={autoSaveInterval}
                      onChange={(v) => { setAutoSaveInterval(v); handleSave() }}
                      options={[{ label: '1s', value: 1000 }, { label: '2s', value: 2000 }, { label: '5s', value: 5000 }]}
                    />
                  </SettingRow>
                </>
              )}

              {activeSection === 'ai' && (
                <>
                  {electronService.isElectron && (
                    <SettingRow label="OpenRouter API key" description="Powers Ask AI and writing tools. Get a free key at openrouter.ai/keys" stacked>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={apiKeyVisible ? 'text' : 'password'}
                            value={apiKey}
                            onChange={e => setApiKey(e.target.value)}
                            placeholder="sk-or-v1-..."
                            className="w-full h-9 text-[14px] pl-3 pr-9 rounded-md border border-rule dark:border-gray-700 bg-bench dark:bg-gray-800 outline-none focus:border-ai/60 focus:ring-2 focus:ring-ai/15 dark:focus:border-ai-dark/60 text-ink dark:text-[#ece8e1] placeholder:text-graphite font-mono transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setApiKeyVisible(v => !v)}
                            aria-label={apiKeyVisible ? 'Hide API key' : 'Show API key'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-graphite hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
                          >
                            {apiKeyVisible ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <button
                          onClick={saveApiKey}
                          className="h-9 px-4 text-[14px] font-medium bg-ai hover:bg-[#3d478c] dark:bg-ai-dark dark:hover:bg-[#b7bef2] dark:text-[#1a1917] text-white rounded-md transition-colors flex-shrink-0"
                        >
                          {apiKeySaved ? '✓ Saved' : 'Save'}
                        </button>
                      </div>
                    </SettingRow>
                  )}

                  <SettingRow label="AI connection" description="Status of the AI backend used for Ask AI and writing tools">
                    <div className="flex items-center gap-3">
                      <StatusPill meta={AI_STATUS_META[aiStatus] ?? AI_STATUS_META.checking}>
                        {(AI_STATUS_META[aiStatus] ?? AI_STATUS_META.checking).label}
                      </StatusPill>
                      <button
                        onClick={checkAIStatus}
                        disabled={aiStatus === 'checking'}
                        className={AI_LINK_BTN}
                      >
                        <ArrowsClockwise className={`w-3.5 h-3.5 ${aiStatus === 'checking' ? 'animate-spin' : ''}`} />
                        Recheck
                      </button>
                    </div>
                  </SettingRow>

                  {aiStatus !== 'connected' && (
                    <div className="mt-5 bg-bench dark:bg-gray-925 border-l-2 border-[#b7801a] rounded-r-md px-4 py-3">
                      <p className="text-[14px] font-semibold text-ink dark:text-[#ece8e1] mb-1.5">Setup instructions</p>
                      {electronService.isElectron ? (
                        <ol className="text-[13px] leading-[20px] text-pencil dark:text-[#a8a399] space-y-0.5 list-decimal list-inside">
                          <li>Get a free API key at <InlineCode>openrouter.ai/keys</InlineCode></li>
                          <li>Paste it into the "OpenRouter API Key" field above and click Save</li>
                          <li>Click "Recheck" above</li>
                        </ol>
                      ) : (
                        <ol className="text-[13px] leading-[20px] text-pencil dark:text-[#a8a399] space-y-0.5 list-decimal list-inside">
                          <li>Copy <InlineCode>.env.example</InlineCode> to <InlineCode>.env</InlineCode> in the backend folder</li>
                          <li>Add your OpenRouter API key as <InlineCode>OPENROUTER_API_KEY</InlineCode> in the .env file</li>
                          <li>Run <InlineCode>npm run dev:backend</InlineCode> in a terminal</li>
                          <li>Click "Recheck" above</li>
                        </ol>
                      )}
                    </div>
                  )}
                </>
              )}

              {activeSection === 'integrations' && (
                <div>
                  <div>
                    {INTEGRATIONS.map(({ id, name, description, logo, status }) => (
                      <div key={id} className="flex items-center gap-4 py-4 border-b border-rule dark:border-gray-800">
                        <span className="text-lg flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-lg bg-bench dark:bg-gray-800 border border-rule dark:border-gray-700">{logo}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-medium text-ink dark:text-[#ece8e1]">{name}</p>
                          <p className="text-[13px] text-pencil dark:text-[#a8a399] mt-0.5 leading-relaxed">{description}</p>
                        </div>
                        {status === 'coming-soon' ? (
                          <span className="flex-shrink-0 text-[12px] font-medium px-2 h-6 inline-flex items-center rounded-md bg-bench dark:bg-gray-800 border border-rule dark:border-gray-700 text-graphite dark:text-[#706b63]">
                            Coming soon
                          </span>
                        ) : (
                          <button className="flex-shrink-0 text-[14px] font-medium h-8 px-3 rounded-md bg-brown-600 hover:bg-brown-700 text-white transition-colors">
                            Connect
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'shortcuts' && (
                <div>
                  {SHORTCUTS.map(({ keys, action }) => (
                    <div key={keys} className="flex items-center justify-between h-11 border-b border-rule dark:border-gray-800">
                      <span className="text-[14px] text-ink dark:text-[#ece8e1]">{action}</span>
                      <span className="flex items-center gap-1">
                        {keys.split('+').map((k, ki) => (
                          <kbd key={ki} className="inline-flex items-center h-6 min-w-[24px] justify-center px-1.5 rounded border border-rule dark:border-gray-700 border-b-2 bg-white dark:bg-gray-800 font-sans text-[12px] font-medium text-pencil dark:text-[#a8a399]">
                            {k}
                          </kbd>
                        ))}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === 'data' && (
                <>
                  <SettingRow
                    label="Archive inactive notes"
                    description="Move notes you haven't opened or edited for a while to Archive. Pinned notes and favourites are never moved."
                  >
                    <Toggle checked={autoArchive} onChange={() => { setAutoArchive(!autoArchive); handleSave() }} />
                  </SettingRow>
                  <SettingRow label="Archive after" description="How long a note can go unused before it's archived">
                    <div className={autoArchive ? '' : 'opacity-40 pointer-events-none'} aria-disabled={!autoArchive}>
                      <Segmented
                        value={autoArchiveDays}
                        onChange={(v) => { setAutoArchiveDays(v); handleSave() }}
                        options={ARCHIVE_DAY_OPTIONS.map(d => ({ label: `${d} days`, value: d }))}
                      />
                    </div>
                  </SettingRow>

                  <SettingRow
                    label="Storage"
                    description={electronService.isElectron
                      ? 'Notes are saved locally on your device (Electron Store, AppData)'
                      : 'Notes are saved locally in your browser (LocalStorage)'}
                  >
                    <StatusPill meta={PILL_GOOD}>Active (offline-first)</StatusPill>
                  </SettingRow>

                  <SettingRow label="Export notes" description="Download a backup of every note as a single JSON file">
                    <button
                      onClick={handleExportAll}
                      className={SECONDARY_BTN}
                    >
                      <DownloadSimple className="w-4 h-4" />
                      Export all notes
                    </button>
                  </SettingRow>

                  {electronService.isElectron && (
                    <SettingRow
                      label="Encryption"
                      description={encryptionStatus?.osProtected === false
                        ? 'Note titles and content are encrypted at rest with AES-256-GCM. The encryption key is currently not protected by your OS keychain.'
                        : 'Note titles and content are encrypted at rest with AES-256-GCM. The encryption key is protected by your operating system (Windows Credential Store / Keychain).'}
                    >
                      {encryptionStatus?.osProtected === false ? (
                        <StatusPill meta={PILL_WARN}>Key not OS-protected</StatusPill>
                      ) : (
                        <StatusPill meta={PILL_GOOD}>Enabled (AES-256-GCM)</StatusPill>
                      )}
                    </SettingRow>
                  )}
                </>
              )}

              {activeSection === 'about' && (
                <>
                  <SettingRow label="Version" description="Blott">
                    <span className="text-[14px] text-pencil dark:text-[#a8a399] font-mono">
                      {electronService.isElectron ? (appInfo?.version ? `v${appInfo.version}` : 'Loading…') : 'Browser'}
                    </span>
                  </SettingRow>

                  {electronService.isElectron && (
                    <>
                      <SettingRow label="Updates" description="Blott checks for new versions on launch">
                        <div className="flex items-center gap-3">
                          <StatusPill meta={UPDATE_STATUS_META[updateStatus?.status] ?? UPDATE_STATUS_META.checking}>
                            {updateStatus?.status === 'available' && updateStatus.version
                              ? `Update available — v${updateStatus.version}`
                              : updateStatus?.status === 'downloading'
                                ? `Downloading… ${Math.round(updateStatus.percent || 0)}%`
                                : updateStatus?.status === 'downloaded' && updateStatus.version
                                  ? `Ready to install — v${updateStatus.version}`
                                  : (UPDATE_STATUS_META[updateStatus?.status] ?? UPDATE_STATUS_META.checking).label}
                          </StatusPill>

                          {updateStatus?.status === 'available' && (
                            <button
                              onClick={downloadUpdate}
                              className={LINK_BTN}
                            >
                              <DownloadSimple className="w-3.5 h-3.5" />
                              Download
                            </button>
                          )}

                          {updateStatus?.status === 'downloaded' && (
                            <button
                              onClick={installUpdate}
                              className={LINK_BTN}
                            >
                              Restart &amp; Install
                            </button>
                          )}

                          {!['downloading', 'downloaded'].includes(updateStatus?.status) && (
                            <button
                              onClick={checkForUpdates}
                              disabled={updateStatus?.status === 'checking' || updateStatus?.status === 'dev'}
                              className={LINK_BTN}
                            >
                              <ArrowsClockwise className={`w-3.5 h-3.5 ${updateStatus?.status === 'checking' ? 'animate-spin' : ''}`} />
                              Check for Updates
                            </button>
                          )}
                        </div>
                      </SettingRow>

                      <SettingRow label="Launch at startup" description="Automatically open Blott when you log in">
                        <Toggle checked={openAtLogin} onChange={toggleOpenAtLogin} disabled={openAtLoginSaving} />
                      </SettingRow>

                      <SettingRow label="Start minimised" description="Open directly to the tray instead of showing the window">
                        <Toggle checked={startMinimized} onChange={toggleStartMinimized} disabled={!openAtLogin} />
                      </SettingRow>

                      <SettingRow label="Data folder" description="Where your encrypted notes are stored on disk">
                        <button
                          onClick={openDataFolder}
                          className={SECONDARY_BTN}
                        >
                          <FolderOpen className="w-4 h-4" />
                          Open folder
                        </button>
                      </SettingRow>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}

// One setting: label + description on the left, control on the right
// (or below, when stacked). Rows sit flat on the page, separated by rules.
function SettingRow({ label, description, children, stacked }) {
  return (
    <div className={`py-5 border-b border-rule dark:border-gray-800 ${stacked ? 'space-y-4' : 'flex items-start justify-between gap-8'}`}>
      <div className={stacked ? '' : 'flex-1'}>
        <p className="text-[14px] font-semibold text-ink dark:text-[#ece8e1]">{label}</p>
        {description && <p className="text-[14px] leading-[21px] text-pencil dark:text-[#a8a399] mt-0.5">{description}</p>}
      </div>
      <div className={stacked ? '' : 'flex-shrink-0 pt-0.5'}>
        {children}
      </div>
    </div>
  )
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      disabled={disabled}
      className={`relative w-9 h-5 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown-600/40 focus-visible:ring-offset-2 ${
        checked ? 'bg-brown-600 dark:bg-brown-400' : 'bg-[#d6d3cd] dark:bg-gray-700'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-[0_1px_2px_rgba(28,26,23,0.25)] transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

// Segmented control — one connected group; the selected option is a raised
// paper chip on a bench track.
function Segmented({ value, onChange, options }) {
  return (
    <div role="radiogroup" className="inline-flex p-0.5 rounded-md bg-bench dark:bg-gray-950 border border-rule dark:border-gray-800">
      {options.map(opt => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            style={opt.style}
            className={`h-7 px-3 rounded-[5px] text-[14px] transition-colors ${
              selected
                ? 'bg-white dark:bg-gray-800 text-ink dark:text-[#ece8e1] font-semibold shadow-[0_1px_2px_rgba(28,26,23,0.1),0_0_0_1px_rgba(28,26,23,0.06)]'
                : 'text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1]'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

function StatusPill({ meta, children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-md text-[13px] font-medium ${meta.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {children}
    </span>
  )
}


function InlineCode({ children }) {
  return (
    <code className="font-mono text-[12px] bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 px-1 rounded text-ink dark:text-[#ece8e1]">{children}</code>
  )
}
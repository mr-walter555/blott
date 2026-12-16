import { create } from 'zustand'

// Editor typefaces. `features` is applied alongside the family so Inter's
// character variants never leak into the serif or mono faces.
export const FONT_FAMILIES = {
  sans:  { label: 'Sans', value: "'Inter Variable', Inter, 'Segoe UI', ui-sans-serif, system-ui, sans-serif", features: "'cv02', 'cv03', 'cv04', 'cv11', 'kern', 'calt'" },
  serif: { label: 'Serif', value: "'Newsreader Variable', Newsreader, Georgia, Cambria, 'Times New Roman', serif", features: 'normal' },
  mono:  { label: 'Mono',  value: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, 'Cascadia Code', Consolas, monospace", features: 'normal' },
}

// Older saved settings may hold a retired key; anything unknown becomes Sans.
const normalizeFontFamily = (id) => (id in FONT_FAMILIES ? id : 'sans')

// Choices offered in Settings → Data; anything else falls back to 15.
export const ARCHIVE_DAY_OPTIONS = [7, 15, 30, 60]
const normalizeArchiveDays = (d) => (ARCHIVE_DAY_OPTIONS.includes(d) ? d : 15)

const AI_LAYOUT_KEY = 'sn_ask_ai_layout'
const AI_LAYOUTS = ['sidebar', 'floating']
function loadAILayout() {
  try {
    const v = localStorage.getItem(AI_LAYOUT_KEY)
    return AI_LAYOUTS.includes(v) ? v : 'floating'
  } catch { return 'floating' }
}

export const useUIStore = create((set, get) => ({
  theme: 'light',
  resolvedTheme: 'light',
  sidebarCollapsed: false,
  commandPaletteOpen: false,
  settingsOpen: false,
  askAIOpen: false,
  askAILayout: loadAILayout(),
  activeWorkspaceId: null,
  // What the note-list column shows: 'all' | 'favorites' | 'pinned' |
  // 'archived' | 'trash', optionally narrowed to activeWorkspaceId.
  listView: 'all',
  searchQuery: '',
  fontSize: 'medium',
  autoSaveInterval: 2000,
  fontFamily: 'sans', // Inter
  // Move notes not edited or opened for `autoArchiveDays` days to Archive.
  autoArchive: false,
  autoArchiveDays: 15,
  focusMode: false,
  updateStatus: null,

  setTheme: (theme) => set({ theme }),
  setResolvedTheme: (resolvedTheme) => set({ resolvedTheme }),
  toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  openCommandPalette: () => set({ commandPaletteOpen: true }),
  closeCommandPalette: () => set({ commandPaletteOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openAskAI: () => set({ askAIOpen: true, commandPaletteOpen: false }),
  closeAskAI: () => set({ askAIOpen: false }),
  setAskAILayout: (id) => {
    if (!AI_LAYOUTS.includes(id)) return
    set({ askAILayout: id })
    try { localStorage.setItem(AI_LAYOUT_KEY, id) } catch {}
  },
  setActiveWorkspace: (id) => set({ activeWorkspaceId: id }),
  // Shows a workspace's notes in the note-list column.
  // (Both also leave the Settings page, since the list column returns.)
  showWorkspace: (id) => set({ activeWorkspaceId: id, listView: 'all', commandPaletteOpen: false, settingsOpen: false }),
  // Every list view (including Trash) is shown in the note-list column.
  openNotesList: (view) => set({ listView: view, activeWorkspaceId: null, commandPaletteOpen: false, settingsOpen: false }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setFontSize: (fontSize) => set({ fontSize }),
  setFontFamily: (fontFamily) => set({ fontFamily }),
  setAutoSaveInterval: (ms) => set({ autoSaveInterval: ms }),
  setAutoArchive: (on) => set({ autoArchive: !!on }),
  setAutoArchiveDays: (days) => set({ autoArchiveDays: normalizeArchiveDays(days) }),
  toggleFocusMode: () => set(s => ({ focusMode: !s.focusMode })),
  // Accepts either a status object or a React-style updater (prev => next),
  // since update progress is applied as `s => ({ ...s, percent })`.
  setUpdateStatus: (update) => set(s => ({
    updateStatus: typeof update === 'function' ? update(s.updateStatus) : update,
  })),

  applySettings: (settings) => set({
    theme: settings.theme ?? 'system',
    fontSize: settings.fontSize ?? 'medium',
    autoSaveInterval: settings.autoSaveInterval ?? 2000,
    fontFamily: normalizeFontFamily(settings.fontFamily),
    autoArchive: !!settings.autoArchive,
    autoArchiveDays: normalizeArchiveDays(settings.autoArchiveDays),
  }),
}))

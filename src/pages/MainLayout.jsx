import { useRef, useEffect, useLayoutEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { gsap } from 'gsap'
import Sidebar from '../components/Sidebar/Sidebar'
import NoteEditor from '../components/Editor/NoteEditor'
import NoteList from '../components/NoteList/NoteList'
import SettingsPage from '../components/Settings/SettingsPage'
import { useUIStore } from '../store/uiStore'
import { useNotesStore } from '../store/notesStore'
import { useNoteHousekeeping } from '../hooks/useNoteHousekeeping'

const AI_SIDEBAR_WIDTH = 384 // px — matches w-96 / matches panel content width
const SIDEBAR_WIDTH = 248
const SIDEBAR_RAIL_WIDTH = 52
const NOTE_LIST_WIDTH = 300 // keep in sync with NoteList.jsx

export default function MainLayout() {
  const sidebarCollapsed = useUIStore(s => s.sidebarCollapsed)
  const focusMode        = useUIStore(s => s.focusMode)
  const askAIOpen        = useUIStore(s => s.askAIOpen)
  const askAILayout      = useUIStore(s => s.askAILayout)
  const selectedNoteId   = useNotesStore(s => s.selectedNoteId)
  const settingsOpen     = useUIStore(s => s.settingsOpen)
  const closeSettings    = useUIStore(s => s.closeSettings)

  // Trash auto-delete (30 days) and optional auto-archive — main window only.
  useNoteHousekeeping()

  // Picking a note (from Recents, the palette, a link…) leaves Settings.
  const lastNoteRef = useRef(selectedNoteId)
  useEffect(() => {
    if (selectedNoteId !== lastNoteRef.current) {
      lastNoteRef.current = selectedNoteId
      if (selectedNoteId) closeSettings()
    }
  }, [selectedNoteId, closeSettings])

  // The note-list column steps aside in focus mode and while Settings is open.
  const listHidden = focusMode || settingsOpen

  const sidebarRef  = useRef(null)
  const listRef     = useRef(null)
  const aiSlotRef   = useRef(null)

  // ── Note-list column — hidden in focus mode, same motion as the sidebar ──
  useLayoutEffect(() => {
    if (!listRef.current) return
    gsap.set(listRef.current, { width: listHidden ? 0 : NOTE_LIST_WIDTH, opacity: listHidden ? 0 : 1 })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!listRef.current) return
    gsap.to(listRef.current, {
      width:     listHidden ? 0 : NOTE_LIST_WIDTH,
      opacity:   listHidden ? 0 : 1,
      duration:  0.42,
      ease:      'power3.out',
      overwrite: 'auto',
    })
  }, [listHidden])

  // ── Left sidebar ──────────────────────────────────────────────────────
  useLayoutEffect(() => {
    if (!sidebarRef.current) return
    gsap.set(sidebarRef.current, {
      width:   focusMode ? 0 : sidebarCollapsed ? SIDEBAR_RAIL_WIDTH : SIDEBAR_WIDTH,
      opacity: focusMode ? 0 : 1,
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sidebarRef.current) return
    gsap.to(sidebarRef.current, {
      width:     focusMode ? 0 : sidebarCollapsed ? SIDEBAR_RAIL_WIDTH : SIDEBAR_WIDTH,
      opacity:   focusMode ? 0 : 1,
      duration:  0.42,
      ease:      'power3.out',
      delay:     focusMode ? 0.04 : 0,
      overwrite: 'auto',
    })
  }, [sidebarCollapsed, focusMode])

  // ── AI sidebar slot ───────────────────────────────────────────────────
  const aiSidebarActive = askAIOpen && askAILayout === 'sidebar'

  useLayoutEffect(() => {
    if (!aiSlotRef.current) return
    gsap.set(aiSlotRef.current, { width: 0 })
  }, [])

  useEffect(() => {
    if (!aiSlotRef.current) return
    gsap.to(aiSlotRef.current, {
      width:     aiSidebarActive ? AI_SIDEBAR_WIDTH : 0,
      duration:  0.42,
      ease:      aiSidebarActive ? 'power3.out' : 'power3.inOut',
      overwrite: 'auto',
    })
  }, [aiSidebarActive])

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-white dark:bg-gray-900">
      {/* Left sidebar */}
      <div
        ref={sidebarRef}
        className="flex-shrink-0 overflow-hidden"
        style={{ willChange: 'width' }}
      >
        <Sidebar />
      </div>

      {/* Note-list column */}
      <div
        ref={listRef}
        className="flex-shrink-0 overflow-hidden"
        style={{ willChange: 'width' }}
      >
        <NoteList />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <AnimatePresence mode="wait">
          {settingsOpen ? (
            <motion.div
              key="settings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="flex-1 flex overflow-hidden"
            >
              <SettingsPage />
            </motion.div>
          ) : selectedNoteId ? (
            <motion.div
              key={selectedNoteId}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="flex-1 flex overflow-hidden"
            >
              <NoteEditor noteId={selectedNoteId} />
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex items-center justify-center flex-col gap-2 bg-white dark:bg-gray-900"
            >
              <p className="text-[23px] leading-[30px] font-semibold text-ink dark:text-[#ece8e1]">Nothing open</p>
              <p className="text-[14px] text-pencil dark:text-gray-400">
                Pick a note from the list, or press{' '}
                <kbd className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-800 font-mono text-[12px] text-pencil dark:text-gray-400">Ctrl N</kbd>
                {' '}to start a new one.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* AI sidebar slot — GSAP animates width; AskAIModal portals content here */}
      <div
        id="ai-sidebar-slot"
        ref={aiSlotRef}
        className="flex-shrink-0 overflow-hidden border-l border-gray-200 dark:border-gray-800"
        style={{ willChange: 'width' }}
      />
    </div>
  )
}

import { useState, useEffect, useRef, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  MagnifyingGlass, FileText, Plus, Star, PushPin as PushPinRaw, Archive, Trash,
  GearSix, Sun, Moon, Desktop, Sparkle, ArrowSquareOut
} from '@phosphor-icons/react'

const Pin = (props) => <PushPinRaw {...props} style={{ ...props.style, transform: 'rotate(-45deg)' }} />
import { useUIStore } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'
import { stripHtml } from '../../utils/helpers'
import { NOTE_COLORS } from '../../utils/noteColors'
import { createNoteHere } from '../../utils/newNote'
import { MODAL_BACKDROP, MODAL_CONTENT } from '../../utils/motionPresets'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import EmptyState from '../common/EmptyState'

// `shortcut` is display-only — the keys themselves are handled in useKeyboardShortcuts.
const STATIC_COMMAND_DEFS = [
  { id: 'new-note',        label: 'New note',      icon: Plus,       category: 'Actions', shortcut: 'Ctrl N' },
  { id: 'ask-ai',          label: 'Ask your notes', icon: Sparkle,   category: 'Actions', shortcut: 'Ctrl Q' },
  { id: 'view-all',        label: 'All notes',     icon: FileText,   category: 'Navigate' },
  { id: 'view-favorites',  label: 'Favourites',    icon: Star,       category: 'Navigate' },
  { id: 'view-pinned',     label: 'Pinned',        icon: Pin,        category: 'Navigate' },
  { id: 'view-archived',   label: 'Archive',       icon: Archive,    category: 'Navigate' },
  { id: 'view-trash',      label: 'Trash',         icon: Trash,      category: 'Navigate' },
  { id: 'settings',        label: 'Open settings', icon: GearSix,    category: 'Actions', shortcut: 'Ctrl ,' },
  { id: 'theme-light',     label: 'Light theme',   icon: Sun,        category: 'Theme'    },
  { id: 'theme-dark',      label: 'Dark theme',    icon: Moon,       category: 'Theme'    },
  { id: 'theme-system',    label: 'System theme',  icon: Desktop,    category: 'Theme'    },
]

export default function CommandPalette() {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const dialogRef = useFocusTrap()

  const closeCommandPalette = useUIStore(s => s.closeCommandPalette)
  const openNotesList = useUIStore(s => s.openNotesList)
  const openSettings = useUIStore(s => s.openSettings)
  const openAskAI = useUIStore(s => s.openAskAI)
  const setTheme = useUIStore(s => s.setTheme)
  const setSelectedNote = useNotesStore(s => s.setSelectedNote)
  const notes = useNotesStore(s => s.notes)

  const STATIC_COMMANDS = useMemo(() => STATIC_COMMAND_DEFS.map(def => ({
    ...def,
    action: def.id === 'new-note'       ? () => createNoteHere()
          : def.id === 'view-all'       ? () => openNotesList('all')
          : def.id === 'view-favorites' ? () => openNotesList('favorites')
          : def.id === 'view-pinned'    ? () => openNotesList('pinned')
          : def.id === 'view-archived'  ? () => openNotesList('archived')
          : def.id === 'view-trash'      ? () => openNotesList('trash')
          : def.id === 'ask-ai'         ? () => openAskAI()
          : def.id === 'settings'       ? () => openSettings()
          : def.id === 'theme-light'    ? () => setTheme('light')
          : def.id === 'theme-dark'     ? () => setTheme('dark')
          : /* theme-system */            () => setTheme('system'),
  })), [setSelectedNote, openNotesList, openSettings, openAskAI, setTheme])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const noteResults = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return Object.values(notes)
      .filter(n => !n.trashed && (
        n.title?.toLowerCase().includes(q) ||
        stripHtml(n.content).toLowerCase().includes(q)
      ))
      .slice(0, 5)
      .map(n => {
        // Show the part of the body around the match so the highlight is visible.
        const body = stripHtml(n.content)
        const at = body.toLowerCase().indexOf(q)
        const start = at > 24 ? at - 24 : 0
        const snippet = (start > 0 ? '…' : '') + body.slice(start, start + 80)
        return {
          id: `note-${n.id}`,
          label: n.title || 'Untitled',
          description: snippet,
          icon: FileText,
          category: 'Notes',
          color: NOTE_COLORS[n.color]?.swatch || null,
          action: () => setSelectedNote(n.id),
        }
      })
  }, [query, notes])

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return STATIC_COMMANDS
    const q = query.toLowerCase()
    return STATIC_COMMANDS.filter(c => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q))
  }, [query, STATIC_COMMANDS])

  // Rows are shown grouped by category, so keyboard navigation must follow
  // that same grouped order (commands aren't stored in category order).
  const groups = [...noteResults, ...filteredCommands].reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = []
    acc[item.category].push(item)
    return acc
  }, {})
  const allItems = Object.values(groups).flat()

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  const execute = (item) => {
    item.action()
    closeCommandPalette()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, allItems.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && allItems[selectedIndex]) {
      execute(allItems[selectedIndex])
    } else if (e.key === 'Escape') {
      closeCommandPalette()
    }
  }

  // Keep the highlighted row itself in view (not its whole category group).
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex])

  let globalIndex = 0

  return (
    <>
      <motion.div
        {...MODAL_BACKDROP}
        onClick={closeCommandPalette}
        className="fixed inset-0 z-50 bg-[#1c1a17]/20 dark:bg-black/50"
      />

      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      <motion.div
        {...MODAL_CONTENT}
        className="w-full max-w-[620px] mx-4 pointer-events-auto"
      >
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Command palette" className="bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-xl shadow-[0_24px_64px_rgba(28,26,23,0.22),0_2px_8px_rgba(28,26,23,0.08)] overflow-hidden">
          {/* Search */}
          <div className="flex items-center gap-3 px-4 h-14 border-b border-rule dark:border-gray-700">
            <MagnifyingGlass className="w-[18px] h-[18px] text-pencil dark:text-[#a8a399] flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search notes, commands…"
              className="flex-1 bg-transparent outline-none text-[17px] text-ink dark:text-[#ece8e1] placeholder:text-graphite dark:placeholder:text-[#706b63]"
            />
            <PaletteKbd>Esc</PaletteKbd>
          </div>

          {/* Results */}
          <div ref={listRef} className="max-h-[28rem] overflow-y-auto p-1.5">
            {allItems.length === 0 ? (
              <EmptyState message="No results" className="py-6" />
            ) : (
              Object.entries(groups).map(([category, items]) => (
                <div key={category} className="pb-1">
                  <p className="px-2.5 pt-2 pb-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-[#706b63]">
                    {category}
                  </p>
                  {items.map(item => {
                    const idx = globalIndex++
                    const isSelected = idx === selectedIndex
                    return (
                      <button
                        key={item.id}
                        data-index={idx}
                        onClick={() => execute(item)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 px-2.5 rounded-md text-left transition-colors ${
                          item.description ? 'py-2' : 'h-9'
                        } ${
                          isSelected ? 'bg-gray-100 dark:bg-white/[0.07]' : ''
                        }`}
                      >
                        {item.category === 'Notes' ? (
                          <span
                            className="w-[3px] self-stretch rounded-full flex-shrink-0"
                            style={{ backgroundColor: item.color || 'transparent', boxShadow: item.color ? 'none' : 'inset 0 0 0 1px #e8e6e1' }}
                          />
                        ) : (
                          <item.icon className={`w-4 h-4 flex-shrink-0 ${
                            item.id === 'ask-ai' ? 'text-ai dark:text-ai-dark' : 'text-pencil dark:text-[#a8a399]'
                          }`} />
                        )}
                        <div className="flex-1 min-w-0">
                          <span className="block text-[14px] font-medium text-ink dark:text-[#ece8e1] truncate">
                            <Highlight text={item.label} query={item.category === 'Notes' ? query : ''} />
                          </span>
                          {item.description && (
                            <p className="text-[13px] text-pencil dark:text-[#a8a399] truncate mt-0.5">
                              <Highlight text={item.description} query={query} />
                            </p>
                          )}
                        </div>
                        {item.shortcut && <PaletteKbd>{item.shortcut}</PaletteKbd>}
                      </button>
                    )
                  })}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-4 h-9 border-t border-rule dark:border-gray-700 bg-bench dark:bg-gray-925 text-[13px] text-graphite dark:text-[#706b63]">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><PaletteKbd>↑↓</PaletteKbd> Move</span>
              <span className="flex items-center gap-1.5"><PaletteKbd>↵</PaletteKbd> Open</span>
              <span className="flex items-center gap-1.5"><PaletteKbd>Esc</PaletteKbd> Close</span>
            </div>
            {query.trim() && noteResults.length > 0 && (
              <span className="tabular-nums">{noteResults.length} note{noteResults.length !== 1 ? 's' : ''} found</span>
            )}
          </div>
        </div>
      </motion.div>
      </div>
    </>
  )
}

function PaletteKbd({ children }) {
  return (
    <kbd className="inline-flex items-center h-5 px-1.5 rounded border border-rule dark:border-gray-700 bg-white dark:bg-gray-800 font-sans text-[12px] font-medium text-pencil dark:text-[#a8a399] whitespace-nowrap flex-shrink-0">
      {children}
    </kbd>
  )
}

// Marks the first case-insensitive occurrence of `query` inside `text`.
function Highlight({ text, query }) {
  const q = query?.trim()
  if (!q) return text
  const at = text.toLowerCase().indexOf(q.toLowerCase())
  if (at === -1) return text
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-brown-100 dark:bg-brown-950 text-ink dark:text-[#ece8e1] rounded-[2px] px-px">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  )
}
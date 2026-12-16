import { useMemo, useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Star, PushPin, Note, Archive, Trash, ArrowCounterClockwise, Plus,
  DotsThree, ArrowSquareOut, FolderSimple, CaretRight
} from '@phosphor-icons/react'
import WorkspacePicker from '../common/WorkspacePicker'
import CountBadge from '../common/CountBadge'
import { GUIDE_NOTE_ID } from '../../utils/guideNote'
import { createNoteHere } from '../../utils/newNote'
import { useUIStore } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'
import { useWorkspaceStore } from '../../store/workspaceStore'
import { NOTE_COLORS } from '../../utils/noteColors'
import { formatDate, stripHtml } from '../../utils/helpers'
import DeleteConfirmModal from '../Sidebar/DeleteConfirmModal'

// Keep in sync with NOTE_LIST_WIDTH in pages/MainLayout.jsx
const NOTE_LIST_WIDTH = 300

const VIEW_META = {
  all:       { title: 'All notes',  icon: Note,    empty: 'No notes yet' },
  favorites: { title: 'Favourites', icon: Star,    empty: 'No favourite notes yet' },
  pinned:    { title: 'Pinned',     icon: PushPin, empty: 'No pinned notes yet' },
  archived:  { title: 'Archive',    icon: Archive, empty: 'No archived notes' },
  trash:     { title: 'Trash',      icon: Trash,   empty: 'Trash is empty' },
}

// The middle column: the notes in the current library view or workspace,
// newest edits first (pinned notes on top — the order getActiveNotes returns).
export default function NoteList() {
  const listView          = useUIStore(s => s.listView)
  const activeWorkspaceId = useUIStore(s => s.activeWorkspaceId)
  const workspaces        = useWorkspaceStore(s => s.workspaces)
  const allNotes          = useNotesStore(s => s.notes)
  const getActiveNotes    = useNotesStore(s => s.getActiveNotes)
  const selectedNoteId    = useNotesStore(s => s.selectedNoteId)
  const setSelectedNote   = useNotesStore(s => s.setSelectedNote)
  const restoreNote       = useNotesStore(s => s.restoreNote)
  const deleteNote        = useNotesStore(s => s.deleteNote)

  const [confirmNote, setConfirmNote] = useState(null)
  // Row actions menu: { noteId, x, y, view: null | 'move' }
  const [menu, setMenu] = useState(null)
  const menuNote = menu ? allNotes[menu.noteId] : null

  const isTrash = listView === 'trash'
  // A deleted workspace can leave a stale id behind — fall back to the view.
  const workspace = !isTrash && activeWorkspaceId ? workspaces[activeWorkspaceId] ?? null : null
  const meta = VIEW_META[listView] || VIEW_META.all

  const notes = useMemo(() => {
    const list = getActiveNotes(listView, workspace?.id ?? null, '')
    // getActiveNotes returns Trash unsorted — show the most recently trashed first.
    return isTrash ? [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) : list
  }, [getActiveNotes, listView, workspace?.id, isTrash, allNotes])

  const title = workspace ? workspace.name : meta.title
  const EmptyIcon = meta.icon

  const handleRestore = (note) => {
    restoreNote(note.id)
    toast.success('Note restored')
  }

  const handleDelete = () => {
    deleteNote(confirmNote.id)
    setConfirmNote(null)
    toast.success('Note permanently deleted', { iconTheme: { primary: '#e07a68', secondary: '#1c1a17' } })
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900 border-r border-rule dark:border-gray-800" style={{ width: NOTE_LIST_WIDTH }}>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 h-12 px-4 flex-shrink-0">
        <div className="flex items-baseline gap-2 min-w-0">
          {workspace && (
            <span className="w-2 h-2 rounded-[2px] flex-shrink-0 self-center" style={{ background: workspace.color || '#9a968f' }} />
          )}
          <h2 className="text-[15px] font-semibold text-ink dark:text-[#ece8e1] truncate">{title}</h2>
          <CountBadge count={notes.length} tone={isTrash ? 'danger' : 'neutral'} className="self-center flex-shrink-0" />
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <span
            className="text-[13px] text-graphite dark:text-[#706b63]"
            title={isTrash ? 'Most recently trashed first' : 'Pinned notes first, then by last edit'}
          >
            Last edited
          </span>
          {workspace && (
            <button
              onClick={() => createNoteHere()}
              title={`New note in ${workspace.name}`}
              aria-label={`New note in ${workspace.name}`}
              className="w-7 h-7 -mr-1.5 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <Plus className="w-4 h-4 text-pencil dark:text-gray-400" />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3" style={{ scrollbarWidth: 'thin' }}>
        {notes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center gap-2 px-6 text-center">
            <EmptyIcon className="w-6 h-6 text-graphite/60 dark:text-[#706b63]" />
            <p className="text-[14px] text-pencil dark:text-[#a8a399]">
              {workspace ? 'No notes in this workspace' : meta.empty}
            </p>
            {workspace && (
              <>
                <button
                  onClick={() => createNoteHere()}
                  className="mt-2 inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[14px] font-medium bg-brown-600 hover:bg-brown-700 dark:bg-brown-400 dark:hover:bg-brown-300 text-white dark:text-gray-950 transition-colors"
                >
                  <Plus className="w-4 h-4" weight="bold" />
                  New note
                </button>
                <p className="mt-1 text-[13px] leading-[19px] text-graphite dark:text-[#706b63]">
                  Or move an existing note here with <span className="font-medium text-pencil dark:text-[#a8a399]">Move to…</span> in its ⋯ menu.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-px">
            {notes.map(note => (
              <NoteRow
                key={note.id}
                note={note}
                selected={note.id === selectedNoteId}
                onOpen={() => setSelectedNote(note.id)}
                trashActions={isTrash ? {
                  onRestore: () => handleRestore(note),
                  onDelete: () => setConfirmNote(note),
                } : null}
                menuOpen={menu?.noteId === note.id}
                onMenu={isTrash ? null : (x, y) => setMenu({ noteId: note.id, x, y, view: null })}
              />
            ))}
          </div>
        )}
      </div>

      {/* Trash footer */}
      {isTrash && (
        <div className="h-9 px-4 flex items-center border-t border-rule dark:border-gray-800 flex-shrink-0">
          <p className="text-[13px] text-graphite dark:text-[#706b63]">Notes auto-delete after 30 days.</p>
        </div>
      )}

      {menu && menuNote && (
        <NoteActionsMenu menu={menu} note={menuNote} setMenu={setMenu} onClose={() => setMenu(null)} />
      )}

      {/* Delete-forever confirmation */}
      <AnimatePresence>
        {confirmNote && (
          <DeleteConfirmModal
            key="delete-confirm"
            note={confirmNote}
            onConfirm={handleDelete}
            onCancel={() => setConfirmNote(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function NoteRow({ note, selected, onOpen, trashActions, menuOpen, onMenu }) {
  const swatch = NOTE_COLORS[note.color]?.swatch || null
  const snippet = useMemo(() => stripHtml(note.content || '').replace(/\s+/g, ' ').trim().slice(0, 160), [note.content])
  const tags = (note.tags || []).slice(0, 2)

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={e => {
        // Only keys on the row itself — not ones bubbling up from its buttons.
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen() }
      }}
      onContextMenu={onMenu ? e => { e.preventDefault(); onMenu(e.clientX, e.clientY) } : undefined}
      aria-current={selected ? 'true' : undefined}
      title={trashActions ? 'Open (read-only)' : undefined}
      className={`group relative w-full text-left rounded-md pl-3.5 pr-3 py-2.5 cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brown-600/40 ${
        selected ? 'bg-gray-100 dark:bg-white/[0.07]' : 'hover:bg-bench dark:hover:bg-white/[0.04]'
      }`}
    >
      {swatch && (
        <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full" style={{ background: swatch }} />
      )}

      <div className="flex items-start gap-2">
        <p className={`flex-1 min-w-0 text-[14px] leading-[20px] font-semibold truncate ${
          trashActions ? 'text-pencil dark:text-[#a8a399]' : 'text-ink dark:text-[#ece8e1]'
        }`}>
          {note.title || 'Untitled'}
        </p>

        {trashActions ? (
          <span className="flex items-center gap-0.5 -my-1 -mr-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex-shrink-0">
            <button
              onClick={e => { e.stopPropagation(); trashActions.onRestore() }}
              className="p-1.5 rounded-md text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-white dark:hover:bg-white/[0.08] transition-colors"
              title="Restore" aria-label="Restore"
            >
              <ArrowCounterClockwise className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={e => { e.stopPropagation(); trashActions.onDelete() }}
              className="p-1.5 rounded-md text-pencil dark:text-[#a8a399] hover:text-[#b4412f] dark:hover:text-[#e07a68] hover:bg-[#b4412f]/10 transition-colors"
              title="Delete forever" aria-label="Delete forever"
            >
              <Trash className="w-3.5 h-3.5" />
            </button>
          </span>
        ) : (
          <>
            {/* Pin/star at rest; swapped for the ⋯ button on hover/focus */}
            <span className={`items-center gap-2 flex-shrink-0 ${menuOpen ? 'hidden' : 'flex group-hover:hidden group-focus-within:hidden'}`}>
              {note.pinned && (
                <PushPin className="w-3.5 h-3.5 mt-[3px] text-graphite dark:text-[#706b63]" weight="fill" style={{ transform: 'rotate(-45deg)' }} />
              )}
              {note.favorite && (
                <Star className="w-3.5 h-3.5 mt-[3px] text-[#c9a24a]" weight="fill" />
              )}
            </span>
            {onMenu && (
              <button
                onClick={e => {
                  e.stopPropagation()
                  const r = e.currentTarget.getBoundingClientRect()
                  onMenu(r.left, r.bottom + 4)
                }}
                title="Note actions"
                aria-label="Note actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className={`-my-1 -mr-1.5 w-7 h-7 items-center justify-center rounded-md flex-shrink-0 transition-colors hover:bg-white dark:hover:bg-white/[0.08] ${
                  menuOpen ? 'flex bg-white dark:bg-white/[0.08]' : 'hidden group-hover:flex group-focus-within:flex'
                }`}
              >
                <DotsThree className="w-4 h-4 text-pencil dark:text-[#a8a399]" weight="bold" />
              </button>
            )}
          </>
        )}
      </div>

      {snippet && (
        <p className="mt-0.5 text-[14px] leading-[20px] text-pencil dark:text-[#a8a399] line-clamp-2 break-words">
          {snippet}
        </p>
      )}

      <p className="mt-1 flex items-center gap-2 text-[13px] text-graphite dark:text-[#706b63] min-w-0">
        <span className="flex-shrink-0 first-letter:uppercase">{formatDate(note.updatedAt)}</span>
        {tags.map(t => (
          <span key={t} className="truncate text-brown-600/80 dark:text-brown-400/80">#{t}</span>
        ))}
      </p>
    </div>
  )
}

const MENU_W = 224
const ITEM = 'w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-left text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors'

// Actions for one note in the list (⋯ button or right-click). Pin and
// favourite are saved as metadata so the row doesn't jump to the top while
// you're looking at it.
function NoteActionsMenu({ menu, note, setMenu, onClose }) {
  const updateNoteMeta = useNotesStore(s => s.updateNoteMeta)
  const archiveNote    = useNotesStore(s => s.archiveNote)
  const trashNote      = useNotesStore(s => s.trashNote)
  const openAsFloating = useNotesStore(s => s.openAsFloating)

  useEffect(() => {
    // Capture phase + stopImmediatePropagation so Esc closes only this menu,
    // not also Ask AI via the global shortcut handler on window.
    const onKey = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  // Keep the menu on screen near the window's right and bottom edges.
  const left = Math.min(menu.x, window.innerWidth - MENU_W - 8)
  const top = Math.min(menu.y, window.innerHeight - 320)

  const run = (fn) => () => { fn(); onClose() }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} onContextMenu={e => { e.preventDefault(); onClose() }} />
      <div
        role="menu"
        className="fixed z-50 p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.12),0_1px_3px_rgba(28,26,23,0.08)]"
        style={{ top, left, width: MENU_W }}
      >
        {menu.view === 'move' ? (
          <WorkspacePicker note={note} onBack={() => setMenu(m => ({ ...m, view: null }))} onDone={onClose} />
        ) : (
          <>
            <button role="menuitem" className={ITEM} onClick={run(() => updateNoteMeta(note.id, { pinned: !note.pinned }))}>
              <PushPin className="w-4 h-4 text-pencil dark:text-gray-400" weight={note.pinned ? 'fill' : 'regular'} />
              {note.pinned ? 'Unpin' : 'Pin to top'}
            </button>
            <button
              role="menuitem"
              className={ITEM}
              onClick={run(() => {
                updateNoteMeta(note.id, { favorite: !note.favorite })
                toast(note.favorite ? 'Removed from favourites' : 'Added to favourites', { icon: <Star className="w-4 h-4 text-[#c9a24a]" weight="fill" /> })
              })}
            >
              <Star className={`w-4 h-4 ${note.favorite ? 'text-[#c9a24a]' : 'text-pencil dark:text-gray-400'}`} weight={note.favorite ? 'fill' : 'regular'} />
              {note.favorite ? 'Remove from favourites' : 'Add to favourites'}
            </button>
            <button role="menuitem" className={ITEM} onClick={run(() => openAsFloating(note.id))}>
              <ArrowSquareOut className="w-4 h-4 text-pencil dark:text-gray-400" />
              Open as sticky note
            </button>
            <button role="menuitem" className={ITEM} onClick={() => setMenu(m => ({ ...m, view: 'move' }))}>
              <FolderSimple className="w-4 h-4 text-pencil dark:text-gray-400" />
              <span className="flex-1">Move to…</span>
              <CaretRight className="w-3 h-3 text-graphite" />
            </button>
            <button
              role="menuitem"
              className={ITEM}
              onClick={run(() => {
                archiveNote(note.id, !note.archived)
                toast(note.archived ? 'Note unarchived' : 'Note archived', { icon: <Archive className="w-4 h-4 text-pencil" /> })
              })}
            >
              <Archive className="w-4 h-4 text-pencil dark:text-gray-400" />
              {note.archived ? 'Unarchive' : 'Archive'}
            </button>
            {note.id !== GUIDE_NOTE_ID && (
              <>
                <div className="mx-1.5 my-1 border-t border-gray-200 dark:border-gray-700" />
                <button
                  role="menuitem"
                  className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-left text-madder dark:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash transition-colors"
                  onClick={run(() => {
                    trashNote(note.id, true)
                    toast('Moved to Trash', { icon: <Trash className="w-4 h-4 text-madder" /> })
                  })}
                >
                  <Trash className="w-4 h-4" />
                  Move to Trash
                </button>
              </>
            )}
          </>
        )}
      </div>
    </>
  )
}

import { useState, useRef } from 'react'
import {
  GearSix, Plus, SidebarSimple, MagnifyingGlass,
  CaretDown, CaretRight, Note, Star, ListDashes, PushPin, Sparkle,
  DotsThree, Trash, PencilSimple, BookOpen, Archive, Question, Folder, Clock,
  FolderSimple
} from '@phosphor-icons/react'
import toast from 'react-hot-toast'
import { useShallow } from 'zustand/react/shallow'
import { useUIStore } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'
import WorkspaceSection from './WorkspaceSection'
import EmptyState from '../common/EmptyState'
import { GUIDE_NOTE_ID } from '../../utils/guideNote'
import { createNoteHere } from '../../utils/newNote'
import WorkspacePicker from '../common/WorkspacePicker'
import CountBadge from '../common/CountBadge'

function NoteIcon({ note }) {
  if (note.id === GUIDE_NOTE_ID) return <BookOpen className="w-4 h-4 text-ochre dark:text-ochre-dark flex-shrink-0" />
  if (note.content?.includes('data-type="taskList"'))
    return <ListDashes className="w-4 h-4 text-graphite dark:text-gray-500 flex-shrink-0" />
  return <Note className="w-4 h-4 text-graphite dark:text-gray-500 flex-shrink-0" />
}

// Small keyboard hint, e.g. "Ctrl N". Hidden in the collapsed rail.
function Kbd({ children }) {
  return (
    <span className="font-mono text-[12px] text-graphite dark:text-gray-500 flex-shrink-0">{children}</span>
  )
}

// One navigation row. In the collapsed rail it becomes a centred 32px icon button.
function NavRow({ icon: Icon, label, onClick, count, countTone, hint, collapsed, active, iconClass, labelClass, title, trailing }) {
  if (collapsed) {
    return (
      <button
        onClick={onClick}
        title={title || label}
        aria-label={title || label}
        className={`w-8 h-8 mx-auto flex items-center justify-center rounded-md transition-colors ${
          active ? 'bg-gray-100 dark:bg-white/[0.06]' : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
        }`}
      >
        <Icon className={`w-4 h-4 ${iconClass || 'text-pencil dark:text-gray-400'}`} />
      </button>
    )
  }
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-full h-8 flex items-center gap-2.5 px-2 rounded-md text-left transition-colors ${
        active ? 'bg-gray-100 dark:bg-white/[0.06]' : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
      }`}
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${iconClass || (active ? 'text-ink dark:text-gray-100' : 'text-pencil dark:text-gray-400')}`} />
      <span className={`flex-1 min-w-0 truncate text-[14px] ${
        labelClass || (active ? 'font-medium text-ink dark:text-gray-100' : 'text-pencil dark:text-gray-400')
      }`}>
        {label}
      </span>
      {trailing}
      {count != null && count > 0 && (
        // Fixed lane keeps counts right-aligned with the workspace rows below.
        <span className="w-8 flex justify-end flex-shrink-0">
          <CountBadge count={count} tone={countTone || (active ? 'active' : 'neutral')} />
        </span>
      )}
      {hint && <Kbd>{hint}</Kbd>}
    </button>
  )
}

function SectionLabel({ children, onClick, expanded }) {
  return (
    <button
      onClick={onClick}
      className="w-full h-6 flex items-center gap-1 px-2 mt-4 mb-0.5 text-left group"
    >
      <span className="flex-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-gray-500">
        {children}
      </span>
      {expanded != null && (
        expanded
          ? <CaretDown className="w-3 h-3 text-graphite opacity-0 group-hover:opacity-100 transition-opacity" />
          : <CaretRight className="w-3 h-3 text-graphite" />
      )}
    </button>
  )
}

export default function Sidebar() {
  const sidebarCollapsed   = useUIStore(s => s.sidebarCollapsed)
  const toggleSidebar      = useUIStore(s => s.toggleSidebar)
  const openGearSix        = useUIStore(s => s.openSettings)
  const closeSettings      = useUIStore(s => s.closeSettings)
  const settingsOpen       = useUIStore(s => s.settingsOpen)
  const openCommandPalette = useUIStore(s => s.openCommandPalette)
  const openNotesList      = useUIStore(s => s.openNotesList)
  const openAskAI          = useUIStore(s => s.openAskAI)
  const activeWorkspaceId  = useUIStore(s => s.activeWorkspaceId)
  const listView           = useUIStore(s => s.listView)
  // Which library row is showing in the note-list column (none while a workspace is).
  const isListActive = (view) => !settingsOpen && !activeWorkspaceId && listView === view
  // Opening a note always leaves Settings — even if that note is already selected.
  const openNote = (id) => { setSelectedNote(id); closeSettings() }

  const setSelectedNote = useNotesStore(s => s.setSelectedNote)
  const selectedNoteId  = useNotesStore(s => s.selectedNoteId)
  const updateNote      = useNotesStore(s => s.updateNote)
  const archiveNote     = useNotesStore(s => s.archiveNote)
  const trashNote       = useNotesStore(s => s.trashNote)

  const favoriteNotes = useNotesStore(useShallow(s =>
    Object.values(s.notes)
      .filter(n => n.favorite && !n.trashed && !n.archived)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  ))

  const recentNotes = useNotesStore(useShallow(s =>
    Object.values(s.notes)
      .filter(n => !n.trashed && !n.archived)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 5)
  ))

  const activeCount = useNotesStore(
    s => Object.values(s.notes).filter(n => !n.trashed && !n.archived).length
  )
  const pinnedCount = useNotesStore(
    s => Object.values(s.notes).filter(n => n.pinned && !n.trashed && !n.archived).length
  )
  const trashedCount = useNotesStore(
    s => Object.values(s.notes).filter(n => n.trashed).length
  )

  const [workspacesExpanded, setWorkspacesExpanded] = useState(true)
  const [menu,         setMenu]         = useState(null)
  const [renamingId,   setRenamingId]   = useState(null)
  const [renameValue,  setRenameValue]  = useState('')
  const renameRef = useRef(null)

  const menuNote = useNotesStore(s => menu ? s.notes[menu.noteId] ?? null : null)

  function openMenu(e, note) {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    setMenu({ noteId: note.id, x: rect.right + 8, y: rect.top })
  }

  // Into the open workspace, if any (shared with Ctrl+N and the palette).
  const handleNewNote = () => createNoteHere()

  const c = sidebarCollapsed

  // A note row used by Recents and Favourites.
  const renderNoteRow = (note) => (
    <div key={note.id} className="relative group">
      {renamingId === note.id ? (
        <div className="flex items-center gap-2.5 h-8 px-2">
          <NoteIcon note={note} />
          <input
            ref={renameRef}
            value={renameValue}
            onChange={e => setRenameValue(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') { if (renameValue.trim()) updateNote(note.id, { title: renameValue.trim() }); setRenamingId(null) }
              if (e.key === 'Escape') setRenamingId(null)
            }}
            onBlur={() => { if (renameValue.trim()) updateNote(note.id, { title: renameValue.trim() }); setRenamingId(null) }}
            className="flex-1 min-w-0 text-[14px] bg-white dark:bg-gray-900 border border-brown-300 dark:border-brown-700 rounded px-1.5 py-0.5 outline-none text-ink dark:text-gray-100"
            autoFocus
          />
        </div>
      ) : (
        <div
          onClick={() => openNote(note.id)}
          className={`w-full h-8 flex items-center gap-2.5 px-2 text-left rounded-md transition-colors cursor-pointer ${
            note.id === selectedNoteId
              ? 'bg-gray-100 dark:bg-white/[0.06]'
              : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
          }`}
        >
          <NoteIcon note={note} />
          <p className={`flex-1 min-w-0 text-[14px] truncate ${
            note.id === selectedNoteId
              ? 'font-medium text-ink dark:text-gray-100'
              : 'text-pencil dark:text-gray-400'
          }`}>
            {note.title || 'Untitled'}
          </p>
          <button
            onClick={e => openMenu(e, note)}
            aria-label="Note options"
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-800 transition-opacity flex-shrink-0"
            tabIndex={0}
          >
            <DotsThree className="w-4 h-4 text-pencil dark:text-gray-400" />
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800 select-none overflow-hidden w-full">

      {/* Collapse toggle */}
      <div className={`flex items-center pt-2.5 pb-1 ${c ? 'justify-center' : 'justify-end px-2'}`}>
        <button
          onClick={toggleSidebar}
          className="w-7 h-7 flex items-center justify-center rounded-md text-pencil dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
          title={c ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={c ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <SidebarSimple className="w-4 h-4" />
        </button>
      </div>

      {/* Search + New note */}
      <div className={`flex flex-col gap-1 pb-1 ${c ? 'items-center' : 'px-2'}`}>
        {c ? (
          <>
            <NavRow collapsed icon={MagnifyingGlass} label="Search" title="Search (Ctrl F)" onClick={openCommandPalette} />
            <NavRow collapsed icon={Plus} label="New note" title="New note (Ctrl N)" onClick={handleNewNote} iconClass="text-brown-600 dark:text-brown-400" />
          </>
        ) : (
          <>
            <button
              onClick={openCommandPalette}
              title="Search notes and commands (Ctrl F)"
              className="w-full h-8 flex items-center gap-2 px-2 rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 transition-colors min-w-0"
            >
              <MagnifyingGlass className="w-3.5 h-3.5 text-graphite dark:text-gray-500 flex-shrink-0" />
              <span className="flex-1 text-left truncate text-[14px] text-graphite dark:text-gray-500">Search or jump to…</span>
              <Kbd>Ctrl F</Kbd>
            </button>
            <NavRow
              icon={Plus}
              label="New note"
              hint="Ctrl N"
              onClick={handleNewNote}
              iconClass="text-brown-600 dark:text-brown-400"
              labelClass="font-medium text-brown-600 dark:text-brown-400"
            />
          </>
        )}
      </div>

      {/* Scrollable nav */}
      <div className={`flex-1 overflow-y-auto overflow-x-hidden pt-1.5 ${c ? 'flex flex-col items-center gap-1' : 'px-2'}`} style={{ scrollbarWidth: 'none' }}>

        {/* Library */}
        <div className={c ? 'flex flex-col items-center gap-1' : 'flex flex-col gap-px'}>
          <NavRow collapsed={c} icon={Note} label="All notes" count={activeCount} active={isListActive('all')} onClick={() => openNotesList('all')} />
          <NavRow
            collapsed={c}
            icon={Star}
            label="Favourites"
            count={favoriteNotes.length}
            active={isListActive('favorites')}
            onClick={() => openNotesList('favorites')}
          />
          <NavRow collapsed={c} icon={PushPin} label="Pinned" count={pinnedCount} active={isListActive('pinned')} onClick={() => openNotesList('pinned')} />
          <NavRow
            collapsed={c}
            icon={Sparkle}
            label="Ask your notes"
            title="Ask your notes (Ctrl Q)"
            hint="Ctrl Q"
            onClick={openAskAI}
            iconClass="text-ai dark:text-ai-dark"
          />
        </div>

        {/* Recents */}
        {c ? (
          <>
            <div className="w-5 border-t border-gray-200 dark:border-gray-800 my-1.5" />
            <NavRow collapsed icon={Clock} label="Recents" onClick={toggleSidebar} title="Expand sidebar" />
          </>
        ) : (
          <>
            <SectionLabel>Recents</SectionLabel>
            {recentNotes.length === 0 ? (
              <EmptyState message="No notes yet" className="py-2" />
            ) : (
              <div className="flex flex-col gap-px">{recentNotes.map(renderNoteRow)}</div>
            )}
          </>
        )}

        {/* Workspaces */}
        {c ? (
          <NavRow collapsed icon={Folder} label="Workspaces" onClick={toggleSidebar} title="Expand sidebar" />
        ) : (
          <>
            <SectionLabel onClick={() => setWorkspacesExpanded(!workspacesExpanded)} expanded={workspacesExpanded}>
              Workspaces
            </SectionLabel>
            {workspacesExpanded && <WorkspaceSection />}
          </>
        )}
      </div>

      {/* Footer */}
      <div className={`py-2 border-t border-gray-200 dark:border-gray-800 flex flex-col gap-px ${c ? 'items-center gap-1' : 'mx-2'}`}>
        <NavRow collapsed={c} icon={Archive} label="Archive" active={isListActive('archived')} onClick={() => openNotesList('archived')} />
        <NavRow
          collapsed={c}
          icon={Trash}
          label="Trash"
          count={trashedCount}
          countTone="danger"
          active={isListActive('trash')}
          onClick={() => openNotesList('trash')}
        />
        <NavRow collapsed={c} icon={GearSix} label="Settings" title="Settings (Ctrl ,)" hint="Ctrl ," active={settingsOpen} onClick={openGearSix} />
        <NavRow collapsed={c} icon={Question} label="Help" onClick={() => openNote(GUIDE_NOTE_ID)} />
      </div>

      {/* Note context menu */}
      {menu && menuNote && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div
            className="fixed z-50 w-52 p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.12),0_1px_3px_rgba(28,26,23,0.08)]"
            style={{ top: menu.y, left: menu.x }}
          >
            {menu.view === 'move' ? (
              <WorkspacePicker
                note={menuNote}
                onBack={() => setMenu(m => ({ ...m, view: null }))}
                onDone={() => setMenu(null)}
              />
            ) : (
            <>
            <button
              onClick={() => { updateNote(menuNote.id, { favorite: !menuNote.favorite }); setMenu(null); toast(menuNote.favorite ? 'Removed from favourites' : 'Added to favourites', { icon: <Star className="w-4 h-4 text-[#c9a24a]" /> }) }}
              className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <Star className={`w-4 h-4 ${menuNote.favorite ? 'text-[#c9a24a]' : 'text-pencil dark:text-gray-400'}`} weight={menuNote.favorite ? 'fill' : 'regular'} />
              {menuNote.favorite ? 'Remove from favourites' : 'Add to favourites'}
            </button>

            <button
              onClick={() => { setRenamingId(menuNote.id); setRenameValue(menuNote.title || ''); setMenu(null) }}
              className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <PencilSimple className="w-4 h-4 text-pencil dark:text-gray-400" />
              Rename
            </button>

            <button
              onClick={() => setMenu(m => ({ ...m, view: 'move' }))}
              className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <FolderSimple className="w-4 h-4 text-pencil dark:text-gray-400" />
              <span className="flex-1 text-left">Move to…</span>
              <CaretRight className="w-3 h-3 text-graphite" />
            </button>

            <button
              onClick={() => { archiveNote(menuNote.id, !menuNote.archived); setMenu(null); toast(menuNote.archived ? 'Note unarchived' : 'Note archived', { icon: <Archive className="w-4 h-4 text-pencil" /> }) }}
              className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <Archive className={`w-4 h-4 ${menuNote.archived ? 'text-brown-600' : 'text-pencil dark:text-gray-400'}`} weight={menuNote.archived ? 'fill' : 'regular'} />
              {menuNote.archived ? 'Unarchive' : 'Archive'}
            </button>

            {menuNote.id !== GUIDE_NOTE_ID && (
              <>
                <div className="mx-1.5 my-1 border-t border-gray-200 dark:border-gray-700" />
                <button
                  onClick={() => { trashNote(menuNote.id, true); setMenu(null); toast('Moved to Trash', { icon: <Trash className="w-4 h-4 text-[#b4412f]" /> }) }}
                  className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-madder dark:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash transition-colors"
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
      )}
    </div>
  )
}

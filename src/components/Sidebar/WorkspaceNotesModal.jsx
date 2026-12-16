import { useState, useMemo, useEffect, useRef } from 'react'
import { Plus, FileText, X } from '@phosphor-icons/react'
import { useNotesStore } from '../../store/notesStore'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import EmptyState from '../common/EmptyState'
import ListSearch from '../common/ListSearch'

export default function WorkspaceNotesModal({ workspace, anchorY, onClose }) {
  const [search, setSearch] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useFocusTrap()

  const allNotes        = useNotesStore(s => s.notes)
  const createNote      = useNotesStore(s => s.createNote)
  const setSelectedNote = useNotesStore(s => s.setSelectedNote)
  const selectedNoteId  = useNotesStore(s => s.selectedNoteId)

  const notes = useMemo(() => {
    const list = Object.values(allNotes).filter(
      n => n.workspaceId === workspace.id && !n.trashed && !n.archived
    )
    if (!search.trim()) return list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    return list
      .filter(n => (n.title || '').toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  }, [allNotes, workspace.id, search])

  useEffect(() => {
    inputRef.current?.focus()
    const handler = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  async function handleNewNote() {
    const note = await createNote({ workspaceId: workspace.id })
    setSelectedNote(note.id)
    onClose()
  }

  function openNote(noteId) {
    setSelectedNote(noteId)
    onClose()
  }

  const top = Math.min(anchorY - 8, window.innerHeight - 440)

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-notes-modal-title"
        className="fixed z-50 bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-[10px] shadow-[0_12px_32px_rgba(28,26,23,0.16),0_1px_3px_rgba(28,26,23,0.08)] overflow-hidden flex flex-col"
        style={{ top, left: 268, width: 360, maxHeight: 440 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between pl-4 pr-2 pt-2.5 pb-2 flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-[2px] flex-shrink-0" style={{ background: workspace.color || '#a4521a' }} />
            <span id="workspace-notes-modal-title" className="text-[14px] font-semibold text-ink dark:text-[#ece8e1] truncate">{workspace.name}</span>
          </div>
          <div className="flex items-center gap-0.5">
            <button onClick={handleNewNote}
              className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.08] text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
              title="New note in workspace" aria-label="New note in workspace">
              <Plus className="w-4 h-4" />
            </button>
            <button onClick={onClose}
              className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.08] text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
              aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-3 pb-2 flex-shrink-0">
          <ListSearch inputRef={inputRef} value={search} onChange={setSearch} placeholder="Search in workspace…" />
        </div>

        {/* Notes list */}
        <div className="flex-1 overflow-y-auto px-1.5 pb-1.5" style={{ scrollbarWidth: 'none' }}>
          {notes.length === 0 ? (
            <EmptyState
              icon={FileText}
              message={search ? 'No results found' : 'No notes in this workspace'}
              className="py-10"
              centered
              action={!search && (
                <button onClick={handleNewNote}
                  className="text-[13px] text-brown-600 dark:text-brown-400 hover:text-brown-700 dark:hover:text-brown-300 font-medium transition-colors">
                  Create the first note
                </button>
              )}
            />
          ) : (
            notes.map(note => (
              <button
                key={note.id}
                onClick={() => openNote(note.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-left transition-colors ${
                  note.id === selectedNoteId ? 'bg-gray-100 dark:bg-white/[0.08]' : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                <FileText className="w-4 h-4 text-graphite dark:text-[#706b63] flex-shrink-0" />
                <span className={`text-[14px] truncate text-ink dark:text-[#ece8e1] ${
                  note.id === selectedNoteId ? 'font-semibold' : ''
                }`}>
                  {note.title || 'Untitled'}
                </span>
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 h-9 flex items-center border-t border-rule dark:border-gray-700 bg-bench dark:bg-gray-925 flex-shrink-0">
          <p className="text-[13px] text-graphite dark:text-[#706b63]">{notes.length} {notes.length === 1 ? 'note' : 'notes'} in workspace</p>
        </div>
      </div>
    </>
  )
}

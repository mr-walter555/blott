import { useState, useMemo, useEffect, useRef } from 'react'
import { ArrowCounterClockwise, Trash, FileText, Eye } from '@phosphor-icons/react'
import { AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useNotesStore } from '../../store/notesStore'
import DeleteConfirmModal from './DeleteConfirmModal'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import EmptyState from '../common/EmptyState'
import ListSearch from '../common/ListSearch'

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

export default function TrashModal({ anchorY, onClose }) {
  const [search, setMagnifyingGlass]         = useState('')
  const [confirmNote, setConfirmNote] = useState(null)
  const inputRef = useRef(null)
  const dialogRef = useFocusTrap()

  const allNotes      = useNotesStore(s => s.notes)
  const restoreNote   = useNotesStore(s => s.restoreNote)
  const deleteNote    = useNotesStore(s => s.deleteNote)
  const setSelectedNote = useNotesStore(s => s.setSelectedNote)

  const trashed = useMemo(() => {
    const list = Object.values(allNotes).filter(n => n.trashed)
    if (!search.trim()) return list
    return list.filter(n => (n.title || '').toLowerCase().includes(search.toLowerCase()))
  }, [allNotes, search])

  useEffect(() => {
    inputRef.current?.focus()
    const handler = e => {
      if (e.key === 'Escape') {
        if (confirmNote) { setConfirmNote(null); return }
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [confirmNote])

  const handleDelete = () => {
    deleteNote(confirmNote.id)
    setConfirmNote(null)
    toast.success('Note permanently deleted', { iconTheme: { primary: '#b4412f', secondary: '#fff' } })
  }

  const top = Math.min(anchorY, window.innerHeight - 560)

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Trash"
        className="fixed z-50 bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-[10px] shadow-[0_12px_32px_rgba(28,26,23,0.16),0_1px_3px_rgba(28,26,23,0.08)] overflow-hidden flex flex-col"
        style={{ top, left: 268, width: 360, maxHeight: 560 }}
      >
        {/* Header + search */}
        <div className="px-3 pt-3 pb-2 flex-shrink-0 space-y-2">
          <p className="px-1 text-[14px] font-semibold text-ink dark:text-[#ece8e1]">Trash</p>
          <ListSearch inputRef={inputRef} value={search} onChange={setMagnifyingGlass} placeholder="Search in Trash…" />
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-1.5 pb-1.5" style={{ scrollbarWidth: 'none' }}>
          {trashed.length === 0 ? (
            <EmptyState icon={Trash} message={search ? 'No results found' : 'Trash is empty'} className="py-12" iconClassName="w-7 h-7 text-graphite/50 dark:text-[#706b63]" centered />
          ) : (
            trashed.map(note => (
              <div
                key={note.id}
                onClick={() => { setSelectedNote(note.id); onClose() }}
                className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors group cursor-pointer"
                title="Open (read-only)"
              >
                <FileText className="w-4 h-4 text-graphite dark:text-[#706b63] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] text-ink dark:text-[#ece8e1] truncate">{note.title || 'Untitled'}</p>
                  <p className="text-[12px] text-graphite dark:text-[#706b63]">{timeAgo(note.updatedAt)}</p>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <span className="p-1.5 text-graphite dark:text-[#706b63]" title="Click to preview">
                    <Eye className="w-3.5 h-3.5" />
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); restoreNote(note.id); toast.success('Note restored') }}
                    className="p-1.5 rounded-md hover:bg-white dark:hover:bg-white/[0.08] text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
                    title="Restore" aria-label="Restore"
                  >
                    <ArrowCounterClockwise className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setConfirmNote(note) }}
                    className="p-1.5 rounded-md hover:bg-[#b4412f]/10 text-pencil dark:text-[#a8a399] hover:text-[#b4412f] dark:hover:text-[#e07a68] transition-colors"
                    title="Delete permanently" aria-label="Delete permanently"
                  >
                    <Trash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 h-9 border-t border-rule dark:border-gray-700 bg-bench dark:bg-gray-925 flex-shrink-0 flex items-center justify-between">
          <p className="text-[13px] text-graphite dark:text-[#706b63]">Notes auto-delete after 30 days.</p>
          {trashed.length > 0 && (
            <span className="text-[13px] text-graphite dark:text-[#706b63] tabular-nums">{trashed.length} note{trashed.length !== 1 ? 's' : ''}</span>
          )}
        </div>
      </div>

      {/* Delete confirmation modal */}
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
    </>
  )
}

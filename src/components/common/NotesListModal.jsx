import { useState, useMemo, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { FileText, Star, PushPin as PushPinRaw, Archive, X } from '@phosphor-icons/react'
import { useNotesStore } from '../../store/notesStore'
import { MODAL_BACKDROP, MODAL_CONTENT } from '../../utils/motionPresets'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { formatDate } from '../../utils/helpers'
import EmptyState from './EmptyState'
import ListSearch from './ListSearch'

const VIEW_META = {
  all:       { title: 'All Notes', icon: FileText,  empty: 'No notes yet' },
  favorites: { title: 'Favorites', icon: Star,       empty: 'No favourite notes yet' },
  pinned:    { title: 'Pinned',    icon: PushPinRaw, empty: 'No pinned notes yet' },
  archived:  { title: 'Archived',  icon: Archive,    empty: 'No archived notes' },
}

export default function NotesListModal({ view, onClose }) {
  const [search, setSearch] = useState('')
  const inputRef = useRef(null)
  const dialogRef = useFocusTrap()

  const getActiveNotes  = useNotesStore(s => s.getActiveNotes)
  const allNotes        = useNotesStore(s => s.notes)
  const setSelectedNote = useNotesStore(s => s.setSelectedNote)

  const notes = useMemo(
    () => getActiveNotes(view, null, search),
    [getActiveNotes, view, search, allNotes]
  )

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const meta = VIEW_META[view] || VIEW_META.all
  const Icon = meta.icon

  return (
    <>
      <motion.div {...MODAL_BACKDROP} onClick={onClose} className="fixed inset-0 z-50 bg-[#1c1a17]/25 dark:bg-black/50" />

      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
        <motion.div {...MODAL_CONTENT} className="w-full max-w-[460px] mx-4 pointer-events-auto">
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={meta.title}
            className="bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-xl shadow-[0_24px_64px_rgba(28,26,23,0.22),0_2px_8px_rgba(28,26,23,0.08)] overflow-hidden flex flex-col"
            style={{ maxHeight: '32rem' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between h-12 pl-4 pr-2 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
                <span className="text-[14px] font-semibold text-ink dark:text-[#ece8e1]">{meta.title}</span>
              </div>
              <button onClick={onClose} className="btn-icon" aria-label="Close">
                <X className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
              </button>
            </div>

            {/* Search */}
            <div className="px-3 pb-2 flex-shrink-0">
              <ListSearch inputRef={inputRef} value={search} onChange={setSearch} placeholder={`Search ${meta.title.toLowerCase()}…`} />
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-1.5 pb-1.5" style={{ scrollbarWidth: 'none' }}>
              {notes.length === 0 ? (
                <EmptyState icon={Icon} message={search ? 'No results found' : meta.empty} className="py-12" />
              ) : (
                notes.map(note => (
                  <button
                    key={note.id}
                    onClick={() => { setSelectedNote(note.id); onClose() }}
                    className="w-full flex items-center gap-2.5 px-2.5 h-9 rounded-md text-left hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <FileText className="w-4 h-4 text-graphite dark:text-[#706b63] flex-shrink-0" />
                    <span className="flex-1 min-w-0 text-[14px] text-ink dark:text-[#ece8e1] truncate">{note.title || 'Untitled'}</span>
                    <span className="text-[13px] text-graphite dark:text-[#706b63] flex-shrink-0 tabular-nums">{formatDate(note.updatedAt)}</span>
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-4 h-9 flex items-center border-t border-rule dark:border-gray-700 bg-bench dark:bg-gray-925 flex-shrink-0">
              <p className="text-[13px] text-graphite dark:text-[#706b63]">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</p>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  )
}

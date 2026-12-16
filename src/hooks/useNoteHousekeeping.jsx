import { useEffect } from 'react'
import toast from 'react-hot-toast'
import { useNotesStore } from '../store/notesStore'
import { useUIStore } from '../store/uiStore'

// Background note upkeep for the main window:
//  • Trash  — notes trashed more than 30 days ago are permanently deleted
//             (what the Trash view has always promised).
//  • Archive — when enabled in Settings → Data, notes not opened or edited for
//             `autoArchiveDays` days are moved to Archive.
// Both run once notes have loaded, then every few hours while Blott is open.

const TRASH_DAYS = 30
const RUN_EVERY = 6 * 60 * 60 * 1000

function showArchivedToast(ids, days) {
  const n = ids.length
  toast(
    (t) => (
      <span className="flex items-center gap-3">
        <span>
          Archived {n} {n === 1 ? 'note' : 'notes'} unused for {days} days
        </span>
        <button
          className="font-semibold text-[#d98a4e] hover:underline"
          onClick={() => {
            useNotesStore.getState().unarchiveNotes(ids)
            toast.dismiss(t.id)
          }}
        >
          Undo
        </button>
        <button
          className="font-semibold text-[#d98a4e] hover:underline"
          onClick={() => {
            useUIStore.getState().openNotesList('archived')
            toast.dismiss(t.id)
          }}
        >
          View
        </button>
      </span>
    ),
    { duration: 10000 },
  )
}

export function useNoteHousekeeping() {
  const ready = useNotesStore(s => s.ready)
  const autoArchive = useUIStore(s => s.autoArchive)
  const autoArchiveDays = useUIStore(s => s.autoArchiveDays)

  // Trash auto-delete — always on.
  useEffect(() => {
    if (!ready) return
    const run = () => useNotesStore.getState().purgeTrash(TRASH_DAYS)
    run()
    const timer = setInterval(run, RUN_EVERY)
    return () => clearInterval(timer)
  }, [ready])

  // Auto-archive — only when switched on; re-runs right away when the
  // setting is turned on or the number of days changes.
  useEffect(() => {
    if (!ready || !autoArchive) return
    const run = () => {
      const ids = useNotesStore.getState().archiveInactive(autoArchiveDays)
      if (ids.length) showArchivedToast(ids, autoArchiveDays)
    }
    run()
    const timer = setInterval(run, RUN_EVERY)
    return () => clearInterval(timer)
  }, [ready, autoArchive, autoArchiveDays])
}

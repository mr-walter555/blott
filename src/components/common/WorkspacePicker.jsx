import toast from 'react-hot-toast'
import { Check, ArrowLeft } from '@phosphor-icons/react'
import { useNotesStore } from '../../store/notesStore'
import { useWorkspaceStore } from '../../store/workspaceStore'

const ROW = 'w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-left text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors'

// "Move to…" list: every workspace plus "No workspace", ticking the current
// one. Moving is organisation, not editing, so it leaves the note's "Edited"
// date and list position alone. Rendered inside whichever menu hosts it.
export default function WorkspacePicker({ note, onDone, onBack }) {
  const workspaces    = useWorkspaceStore(s => s.workspaces)
  const getAll        = useWorkspaceStore(s => s.getAll)
  const updateNoteMeta = useNotesStore(s => s.updateNoteMeta)

  const list = getAll()
  // A note can point at a workspace that has since been deleted.
  const currentId = note.workspaceId && workspaces[note.workspaceId] ? note.workspaceId : null

  const move = (id) => {
    if (id !== currentId) {
      updateNoteMeta(note.id, { workspaceId: id })
      toast(id ? `Moved to ${workspaces[id].name}` : 'Removed from workspace')
    }
    onDone?.()
  }

  return (
    <div role="menu" aria-label="Move to workspace">
      <div className="flex items-center gap-1 px-1 pt-0.5 pb-1">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back"
            className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-pencil dark:text-gray-400" />
          </button>
        )}
        <p className="px-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-gray-500">Move to</p>
      </div>

      {list.length === 0 ? (
        <p className="px-2.5 pb-2 text-[13px] text-pencil dark:text-[#a8a399]">
          No workspaces yet. Create one from the sidebar.
        </p>
      ) : (
        list.map(ws => (
          <button key={ws.id} role="menuitemradio" aria-checked={ws.id === currentId} onClick={() => move(ws.id)} className={ROW}>
            <span className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0" style={{ background: ws.color || '#9a968f' }} />
            <span className="flex-1 min-w-0 truncate">{ws.name}</span>
            {ws.id === currentId && <Check className="w-3.5 h-3.5 text-brown-600 dark:text-brown-400 flex-shrink-0" weight="bold" />}
          </button>
        ))
      )}

      <div className="mx-1.5 my-1 border-t border-gray-200 dark:border-gray-700" />
      <button role="menuitemradio" aria-checked={currentId === null} onClick={() => move(null)} className={ROW}>
        <span className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0 border border-dashed border-gray-400 dark:border-gray-600" />
        <span className="flex-1 min-w-0 truncate text-pencil dark:text-[#a8a399]">No workspace</span>
        {currentId === null && <Check className="w-3.5 h-3.5 text-brown-600 dark:text-brown-400 flex-shrink-0" weight="bold" />}
      </button>
    </div>
  )
}

import { useState, useRef, useEffect } from 'react'
import { Plus, DotsThree, PencilSimple, Trash, X } from '@phosphor-icons/react'
import toast from 'react-hot-toast'
import CountBadge from '../common/CountBadge'
import DropdownMenu from '../common/DropdownMenu'
import { motion, AnimatePresence } from 'framer-motion'
import { useShallow } from 'zustand/react/shallow'
import { useWorkspaceStore } from '../../store/workspaceStore'
import { useUIStore } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'

const DEFAULT_COLOR = '#b45309'

const PALETTE = [
  '#b45309', '#6366f1', '#0ea5e9', '#10b981',
  '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
  '#14b8a6', '#f97316', '#6b7280', '#1d4ed8',
]

function WorkspaceAvatar({ name, color, size = 'sm' }) {
  const letter = (name || '?')[0].toUpperCase()
  const sz = size === 'sm' ? 'w-5 h-5 text-[12px]' : 'w-8 h-8 text-sm'
  return (
    <div
      className={`${sz} rounded-md flex items-center justify-center font-semibold flex-shrink-0`}
      style={{ background: (color || '#6b7280') + '20', color: color || '#6b7280' }}
    >
      {letter}
    </div>
  )
}

export default function WorkspaceSection() {
  const workspaces      = useWorkspaceStore(useShallow(s => s.getAll()))
  const createWorkspace = useWorkspaceStore(s => s.createWorkspace)
  const updateWorkspace = useWorkspaceStore(s => s.updateWorkspace)
  const deleteWorkspace = useWorkspaceStore(s => s.deleteWorkspace)
  const activeWorkspaceId = useUIStore(s => s.activeWorkspaceId)
  const showWorkspace = useUIStore(s => s.showWorkspace)
  const settingsOpen  = useUIStore(s => s.settingsOpen)
  const openNotesList = useUIStore(s => s.openNotesList)

  // Count active notes per workspace — returns a stable object that only
  // changes when workspace membership changes, not on every content edit.
  const noteCountByWorkspace = useNotesStore(useShallow(s => {
    const counts = {}
    Object.values(s.notes).forEach(n => {
      if (!n.trashed && !n.archived && n.workspaceId) {
        counts[n.workspaceId] = (counts[n.workspaceId] || 0) + 1
      }
    })
    return counts
  }))

  const [menuId, setMenuId]                   = useState(null)
  const [confirmWorkspace, setConfirmWorkspace] = useState(null)
  const menuTriggerRef = useRef(null)
  const [modal, setModal] = useState(null)

  const openCreate = ()   => setModal({ mode: 'create' })
  const openRename = (ws) => { setModal({ mode: 'rename', ws }); setMenuId(null) }
  const closeModal = ()   => setModal(null)

  const handleSave = async (name, color, description) => {
    if (!name.trim()) return
    if (modal.mode === 'create') {
      const ws = await createWorkspace({ name: name.trim(), color, description: description.trim() })
      showWorkspace(ws.id)
      toast.success(`Workspace "${name.trim()}" created`)
    } else {
      updateWorkspace(modal.ws.id, { name: name.trim(), color, description: description.trim() })
      toast.success('Workspace updated')
    }
    closeModal()
  }

  const handleDelete = (ws) => {
    deleteWorkspace(ws.id)
    setConfirmWorkspace(null)
    setMenuId(null)
    toast.error(`"${ws.name}" deleted`)
  }

  return (
    <div className="flex flex-col gap-px">
      {workspaces.map(ws => {
        const isActive = !settingsOpen && activeWorkspaceId === ws.id
        return (
        <div key={ws.id} className="group relative">
          <div
            onClick={() => (isActive ? openNotesList('all') : showWorkspace(ws.id))}
            className={`w-full h-8 flex items-center gap-2.5 px-2 rounded-md cursor-pointer transition-colors ${
              isActive ? 'bg-gray-100 dark:bg-white/[0.06]' : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
            }`}
          >
            <span className="w-4 h-4 flex items-center justify-center flex-shrink-0">
              <span className="w-2 h-2 rounded-[2px]" style={{ background: ws.color || '#9a968f' }} />
            </span>
            <span className={`flex-1 min-w-0 text-left truncate text-[14px] ${
              isActive ? 'font-medium text-ink dark:text-gray-100' : 'text-pencil dark:text-gray-400'
            }`}>{ws.name}</span>
            {/* Count and menu share one lane so counts stay aligned with the rows above */}
            <span className="relative w-8 h-5 flex items-center justify-end flex-shrink-0">
              <span className="flex group-hover:opacity-0 transition-opacity">
                <CountBadge count={noteCountByWorkspace[ws.id]} tone={isActive ? 'active' : 'neutral'} />
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  menuTriggerRef.current = e.currentTarget
                  setMenuId(menuId === ws.id ? null : ws.id)
                }}
                aria-label={`${ws.name} options`}
                className="absolute right-0 opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-800 transition-opacity"
              >
                <DotsThree className="w-4 h-4 text-pencil dark:text-gray-400" weight="bold" />
              </button>
            </span>
          </div>

          <DropdownMenu anchor={menuTriggerRef} open={menuId === ws.id} onClose={() => setMenuId(null)} align="right">
            <div className="w-40 p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.12),0_1px_3px_rgba(28,26,23,0.08)]">
              <button onClick={() => openRename(ws)} className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors">
                <PencilSimple className="w-4 h-4 text-pencil dark:text-gray-400" /> Rename
              </button>
              <button
                onClick={() => { setConfirmWorkspace(ws); setMenuId(null) }}
                className="w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] text-madder dark:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash transition-colors"
              >
                <Trash className="w-4 h-4" /> Delete
              </button>
            </div>
          </DropdownMenu>
        </div>
        )
      })}

      <button
        onClick={openCreate}
        className="w-full h-8 flex items-center gap-2.5 px-2 rounded-md text-[14px] text-graphite dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.06] hover:text-pencil dark:hover:text-gray-300 transition-colors"
      >
        <span className="w-4 h-4 flex items-center justify-center flex-shrink-0"><Plus className="w-3.5 h-3.5" /></span>
        Add workspace
      </button>

      <AnimatePresence>
        {modal && (
          <WorkspaceModal
            mode={modal.mode}
            initial={{ name: modal.ws?.name ?? '', color: modal.ws?.color ?? DEFAULT_COLOR, description: modal.ws?.description ?? '' }}
            onSave={handleSave}
            onClose={closeModal}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmWorkspace && (
          <WorkspaceDeleteModal
            key="ws-delete-confirm"
            workspace={confirmWorkspace}
            onConfirm={() => handleDelete(confirmWorkspace)}
            onCancel={() => setConfirmWorkspace(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function WorkspaceDeleteModal({ workspace, onConfirm, onCancel }) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[60] bg-black/50"
        onClick={onCancel}
      />
      <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 6 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto w-full max-w-sm mx-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-[0_30px_80px_rgba(28,26,23,0.25)] overflow-hidden"
        >
          <div className="flex flex-col gap-2 px-6 pt-6 pb-5">
            <h3 className="text-[15px] font-semibold text-ink dark:text-gray-100">Delete workspace?</h3>
            <p className="text-[14px] text-pencil dark:text-gray-400 leading-relaxed">
              <span className="font-medium text-ink dark:text-gray-200">"{workspace.name}"</span> will be deleted. Notes inside will not be removed.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 px-6 pb-5">
            <button
              onClick={onCancel}
              className="h-8 px-3.5 text-[14px] rounded-md border border-gray-200 dark:border-gray-700 text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="h-8 px-3.5 text-[14px] rounded-md bg-[#b4412f] hover:bg-[#9c3727] text-white font-medium transition-colors"
            >
              Delete
            </button>
          </div>
        </motion.div>
      </div>
    </>
  )
}

function WorkspaceModal({ mode, initial, onSave, onClose }) {
  const [name, setName]               = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
  const [color, setColor]             = useState(initial.color || DEFAULT_COLOR)

  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const submit = () => {
    if (!name.trim()) return
    onSave(name, color, description)
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.08 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/40"
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.1 }}
          className="pointer-events-auto w-full max-w-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-[0_30px_80px_rgba(28,26,23,0.25)] overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {mode === 'create' ? 'New Workspace' : 'Edit Workspace'}
            </h2>
            <button onClick={onClose} className="btn-icon">
              <X className="w-4 h-4 text-muted" />
            </button>
          </div>

          <div className="px-5 py-5 space-y-4">
            {/* Preview + Name */}
            <div>
              <label className="block text-[13px] font-medium text-muted mb-1.5">Name</label>
              <div className="flex items-center gap-3 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-brown-400/30 dark:focus-within:ring-brown-500/20 focus-within:border-brown-300 dark:focus-within:border-brown-500 transition-all">
                <WorkspaceAvatar name={name || '?'} color={color} size="lg" />
                <input
                  autoFocus
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); submit() } }}
                  placeholder="Workspace name"
                  className="flex-1 bg-transparent outline-none text-sm text-gray-900 dark:text-gray-100 placeholder:text-muted dark:placeholder:text-gray-600"
                />
              </div>
            </div>

            {/* Color picker */}
            <div>
              <label className="block text-[13px] font-medium text-muted mb-2">Colour</label>
              <div className="flex items-center gap-2 flex-wrap">
                {PALETTE.map(c => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full transition-transform hover:scale-110 focus:outline-none ${
                      color === c ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-gray-900' : ''
                    }`}
                    style={{ background: c, ...(color === c ? { '--tw-ring-color': c } : {}) }}
                    title={c}
                    aria-label={`Colour ${c}`}
                  />
                ))}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-[13px] font-medium text-muted mb-1.5">
                Description <span className="text-muted dark:text-gray-600 font-normal">(optional)</span>
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="What is this workspace for?"
                rows={3}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-muted dark:placeholder:text-gray-600 resize-none focus:outline-none focus:ring-2 focus:ring-brown-400/30 dark:focus:ring-brown-500/20 focus:border-brown-300 dark:focus:border-brown-500 transition-all bg-transparent"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 dark:border-gray-800">
            <button onClick={onClose} className="px-3 py-1.5 text-sm rounded-lg text-gray-600 dark:text-muted hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={!name.trim()}
              className="h-8 px-3.5 text-[14px] rounded-md bg-brown-600 hover:bg-brown-700 text-white font-medium transition-colors disabled:opacity-40"
            >
              {mode === 'create' ? 'Create' : 'Save'}
            </button>
          </div>
        </motion.div>
      </div>
    </>
  )
}

import { useState } from 'react'
import {
  ArrowSquareOut, Trash, Archive, Star, Sparkle, Export,
  ArrowCounterClockwise, ArrowsOutSimple, FileArrowDown, FileText as FileMd, DotsThree, BookOpen, Check,
  FolderSimple
} from '@phosphor-icons/react'
import WorkspacePicker from '../common/WorkspacePicker'
import { AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useNotesStore } from '../../store/notesStore'
import { useUIStore } from '../../store/uiStore'
import { exportAsPDF, exportAsMarkdown } from '../../utils/exportNote'
import { GUIDE_NOTE_ID } from '../../utils/guideNote'
import { NOTE_COLORS } from '../../utils/noteColors'
import DeleteConfirmModal from '../Sidebar/DeleteConfirmModal'

const SAVE_STATES = {
  saved:   { label: 'Saved',           dot: 'bg-[#3f7a4e]', text: 'text-graphite dark:text-gray-500' },
  saving:  { label: 'Saving…',         dot: 'bg-[#b7801a]', text: 'text-graphite dark:text-gray-500' },
  unsaved: { label: 'Unsaved changes', dot: 'bg-[#b7801a]', text: 'text-graphite dark:text-gray-500' },
  error:   { label: 'Failed to save',  dot: 'bg-[#b4412f]', text: 'text-madder dark:text-madder-dark' },
}

function IconButton({ title, onClick, active, children }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`w-[30px] h-[30px] flex items-center justify-center rounded-md transition-colors ${
        active
          ? 'bg-gray-100 dark:bg-white/[0.08]'
          : 'hover:bg-gray-100 dark:hover:bg-white/[0.06]'
      }`}
    >
      {children}
    </button>
  )
}

// Small popover menu anchored under a toolbar button.
function Menu({ onClose, children, width = 'w-52' }) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className={`absolute right-0 top-9 z-50 ${width} p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.12),0_1px_3px_rgba(28,26,23,0.08)]`}>
        {children}
      </div>
    </>
  )
}

function MenuItem({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full h-8 flex items-center gap-2.5 px-2.5 rounded-md text-[14px] transition-colors ${
        danger
          ? 'text-madder dark:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash'
          : 'text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06]'
      }`}
    >
      <Icon className={`w-4 h-4 flex-shrink-0 ${danger ? '' : 'text-pencil dark:text-gray-400'}`} />
      <span className="whitespace-nowrap">{label}</span>
    </button>
  )
}

export default function NoteHeader({ note, saveStatus = 'saved' }) {
  const trashNote       = useNotesStore(s => s.trashNote)
  const restoreNote     = useNotesStore(s => s.restoreNote)
  const deleteNote      = useNotesStore(s => s.deleteNote)
  const archiveNote     = useNotesStore(s => s.archiveNote)
  const updateNote      = useNotesStore(s => s.updateNote)
  const openAsFloating  = useNotesStore(s => s.openAsFloating)
  const toggleFocusMode = useUIStore(s => s.toggleFocusMode)
  const openAskAI       = useUIStore(s => s.openAskAI)

  const [openMenu, setOpenMenu] = useState(null) // 'color' | 'export' | 'more' | null
  const [confirmDelete, setConfirmDelete] = useState(false)

  const save = SAVE_STATES[saveStatus] || SAVE_STATES.saved
  const color = NOTE_COLORS[note.color] || NOTE_COLORS.default
  const isGuide = note.id === GUIDE_NOTE_ID
  const close = () => setOpenMenu(null)

  const handleDeleteForever = () => {
    deleteNote(note.id)
    setConfirmDelete(false)
    toast.success('Note permanently deleted', { iconTheme: { primary: '#b4412f', secondary: '#fff' } })
  }

  return (
    <div className="flex flex-col flex-shrink-0">
      {/* Centred and capped so the actions stay near the text on wide windows */}
      <div className="h-[52px] w-full max-w-[1040px] mx-auto flex items-center gap-0.5 pl-6 pr-4">

        {/* Save state */}
        <div className="flex-1 min-w-0 flex items-center gap-1.5" aria-live="polite">
          {!note.trashed && (
            <>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${save.dot}`} />
              <span className={`text-[13px] ${save.text}`}>{save.label}</span>
            </>
          )}
        </div>

        {!note.trashed && (
          <>
            {/* Note colour */}
            <div className="relative">
              <IconButton title="Note colour" onClick={() => setOpenMenu(openMenu === 'color' ? null : 'color')} active={openMenu === 'color'}>
                <span
                  className="w-3 h-3 rounded-full ring-1 ring-black/15 dark:ring-white/20"
                  style={{ background: color.swatch || 'transparent' }}
                />
              </IconButton>
              {openMenu === 'color' && (
                <Menu onClose={close} width="w-[196px]">
                  <p className="px-2 pt-1.5 pb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-gray-500">Note colour</p>
                  <div className="grid grid-cols-5 gap-2 px-2 pb-2">
                    {Object.entries(NOTE_COLORS).map(([key, c]) => {
                      const selected = (note.color || 'default') === key
                      return (
                        <button
                          key={key}
                          title={c.label}
                          aria-label={c.label}
                          onClick={() => { updateNote(note.id, { color: key }); close() }}
                          className={`w-6 h-6 rounded-full flex items-center justify-center ring-1 ring-black/10 dark:ring-white/15 transition-transform hover:scale-110 ${
                            selected ? 'ring-2 ring-offset-2 ring-ink dark:ring-gray-200 ring-offset-white dark:ring-offset-gray-800' : ''
                          }`}
                          style={{ background: c.swatch || '#ffffff' }}
                        >
                          {selected && !c.swatch && <Check className="w-3 h-3 text-pencil" weight="bold" />}
                        </button>
                      )
                    })}
                  </div>
                </Menu>
              )}
            </div>

            {/* Favourite */}
            <IconButton
              title={note.favorite ? 'Remove from favourites' : 'Add to favourites'}
              onClick={() => updateNote(note.id, { favorite: !note.favorite })}
            >
              <Star
                className={`w-4 h-4 ${note.favorite ? 'text-[#c9a24a]' : 'text-pencil dark:text-gray-400'}`}
                weight={note.favorite ? 'fill' : 'regular'}
              />
            </IconButton>

            {/* Pop out as sticky note */}
            <IconButton title="Open as sticky note" onClick={() => openAsFloating(note.id)}>
              <ArrowSquareOut className="w-4 h-4 text-pencil dark:text-gray-400" />
            </IconButton>

            {/* Export */}
            <div className="relative">
              <IconButton title="Export" onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')} active={openMenu === 'export'}>
                <Export className="w-4 h-4 text-pencil dark:text-gray-400" />
              </IconButton>
              {openMenu === 'export' && (
                <Menu onClose={close}>
                  <MenuItem icon={FileArrowDown} label="Export as PDF" onClick={() => { exportAsPDF(note.title, note.content); close(); toast.success('Exported as PDF') }} />
                  <MenuItem icon={FileMd} label="Export as Markdown" onClick={() => { exportAsMarkdown(note.title, note.content); close(); toast.success('Exported as Markdown') }} />
                </Menu>
              )}
            </div>

            {/* Focus mode */}
            <IconButton title="Focus mode" onClick={toggleFocusMode}>
              <ArrowsOutSimple className="w-4 h-4 text-pencil dark:text-gray-400" />
            </IconButton>

            {/* More */}
            <div className="relative">
              <IconButton title="More options" onClick={() => setOpenMenu(openMenu === 'more' || openMenu === 'move' ? null : 'more')} active={openMenu === 'more' || openMenu === 'move'}>
                <DotsThree className="w-4 h-4 text-pencil dark:text-gray-400" weight="bold" />
              </IconButton>
              {openMenu === 'move' && (
                <Menu onClose={close} width="w-56">
                  <WorkspacePicker note={note} onBack={() => setOpenMenu('more')} onDone={close} />
                </Menu>
              )}
              {openMenu === 'more' && (
                <Menu onClose={close}>
                  <MenuItem icon={FolderSimple} label="Move to…" onClick={() => setOpenMenu('move')} />
                  <MenuItem
                    icon={Archive}
                    label={note.archived ? 'Unarchive' : 'Archive'}
                    onClick={() => {
                      archiveNote(note.id, !note.archived)
                      close()
                      toast(note.archived ? 'Note unarchived' : 'Note archived', { icon: <Archive className="w-4 h-4 text-pencil" /> })
                    }}
                  />
                  {!isGuide && (
                    <>
                      <div className="mx-1.5 my-1 border-t border-gray-200 dark:border-gray-700" />
                      <MenuItem
                        icon={Trash}
                        label="Move to Trash"
                        danger
                        onClick={() => { trashNote(note.id, true); close(); toast('Moved to Trash', { icon: <Trash className="w-4 h-4 text-[#b4412f]" /> }) }}
                      />
                    </>
                  )}
                </Menu>
              )}
            </div>

            {isGuide && (
              <span
                className="flex items-center gap-1.5 ml-1 px-2 py-1 rounded-md text-[13px] font-medium text-ochre dark:text-ochre-dark bg-ochre-wash dark:bg-ochre-dark-wash select-none"
                title="This guide cannot be deleted"
              >
                <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                Guide
              </span>
            )}

            <div className="w-px h-[18px] bg-gray-200 dark:bg-gray-800 mx-1.5" />

            {/* Ask AI */}
            <button
              onClick={openAskAI}
              title="Ask your notes (Ctrl Q)"
              className="h-[30px] flex items-center gap-1.5 px-2.5 rounded-md text-[14px] font-medium text-ai dark:text-ai-dark hover:bg-ai-wash dark:hover:bg-ai-dark-wash transition-colors"
            >
              <Sparkle className="w-3.5 h-3.5" weight="fill" />
              Ask
            </button>
          </>
        )}
      </div>

      {/* Trash banner — note is read-only while trashed */}
      {note.trashed && (
        <div className="bg-gray-50 dark:bg-white/[0.03] border-y border-gray-200 dark:border-gray-800">
        <div className="max-w-[1040px] mx-auto flex items-center justify-between gap-3 px-6 py-2">
          <p className="text-[13px] text-pencil dark:text-gray-400">
            This note is in Trash and read-only. It'll be permanently deleted after 30 days.
          </p>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => { restoreNote(note.id); toast.success('Note restored') }}
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[13px] font-medium text-moss dark:text-moss-dark hover:bg-moss-wash dark:hover:bg-moss-dark-wash transition-colors"
            >
              <ArrowCounterClockwise className="w-3.5 h-3.5" />
              Restore
            </button>
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 h-7 px-2.5 rounded-md text-[13px] font-medium text-madder dark:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash transition-colors"
            >
              <Trash className="w-3.5 h-3.5" />
              Delete forever
            </button>
          </div>
        </div>
        </div>
      )}

      <AnimatePresence>
        {confirmDelete && (
          <DeleteConfirmModal
            key="delete-confirm"
            note={note}
            onConfirm={handleDeleteForever}
            onCancel={() => setConfirmDelete(false)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

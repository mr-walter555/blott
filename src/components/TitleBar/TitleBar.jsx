import { useState, useEffect } from 'react'
import blottIcon from '../../../assets/icon.png'
import { useNotesStore } from '../../store/notesStore'
import { useWorkspaceStore } from '../../store/workspaceStore'

const MinimizeIcon = () => (
  <svg width="10" height="1" viewBox="0 0 10 1" fill="currentColor">
    <rect width="10" height="1" />
  </svg>
)

const MaximizeIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1">
    <rect x="0.5" y="0.5" width="9" height="9" />
  </svg>
)

const RestoreIcon = () => (
  <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1">
    <rect x="0" y="3" width="8" height="8" />
    <polyline points="3,3 3,0 11,0 11,8 8,8" />
  </svg>
)

const CloseIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" stroke="currentColor" strokeWidth="1.2">
    <line x1="0" y1="0" x2="10" y2="10" />
    <line x1="10" y1="0" x2="0" y2="10" />
  </svg>
)

// On Windows the main process overlays the NATIVE caption buttons
// (titleBarOverlay), so Windows 11 snap layouts work; we only reserve their
// space. Other platforms keep the custom buttons below.
const IS_WINDOWS = typeof navigator !== 'undefined' && /Windows/i.test(navigator.userAgent)
const NATIVE_CONTROLS_WIDTH = 138 // 3 × 46px caption buttons

export default function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)

  // Read-only breadcrumb: "Workspace / Note title" for the open note.
  const note = useNotesStore(s => (s.selectedNoteId ? s.notes[s.selectedNoteId] : null))
  const workspace = useWorkspaceStore(s => (note?.workspaceId ? s.workspaces[note.workspaceId] : null))

  useEffect(() => {
    window.electronAPI.window.isMaximized().then(setIsMaximized)
    return window.electronAPI.window.onMaximizeChange(setIsMaximized)
  }, [])

  return (
    <div
      className="flex items-center flex-shrink-0 bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 select-none"
      style={{ height: 36, WebkitAppRegion: 'drag' }}
    >
      {/* Icon + title */}
      <div className="flex items-center gap-2 pl-3.5 pr-4">
        <img src={blottIcon} alt="" className="w-4 h-4 object-contain flex-shrink-0" draggable={false} />
        <span className="text-[14px] font-semibold tracking-tight text-ink dark:text-[#ece8e1]">
          Blott
        </span>
      </div>

      {/* Breadcrumb — part of the drag region, so it never steals clicks */}
      <div className="flex-1 min-w-0 flex items-center gap-1.5 text-[13px]">
        {note && (
          <>
            {workspace && (
              <>
                <span className="text-graphite dark:text-gray-500 truncate flex-shrink-0">{workspace.name}</span>
                <span className="text-graphite dark:text-gray-600">/</span>
              </>
            )}
            <span className="text-pencil dark:text-gray-400 truncate">{note.title || 'Untitled'}</span>
          </>
        )}
      </div>

      {/* Window controls — native on Windows (space reserved), custom elsewhere */}
      {IS_WINDOWS ? (
        <div className="h-full flex-shrink-0" style={{ width: NATIVE_CONTROLS_WIDTH }} aria-hidden="true" />
      ) : (
      <div
        className="flex items-stretch h-full"
        style={{ WebkitAppRegion: 'no-drag' }}
      >
        <button
          onClick={() => window.electronAPI.window.minimize()}
          className="flex items-center justify-center w-[46px] text-pencil dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.08] hover:text-ink dark:hover:text-gray-100 transition-colors"
          tabIndex={-1}
          aria-label="Minimize"
        >
          <MinimizeIcon />
        </button>
        <button
          onClick={() => window.electronAPI.window.maximize()}
          className="flex items-center justify-center w-[46px] text-pencil dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.08] hover:text-ink dark:hover:text-gray-100 transition-colors"
          tabIndex={-1}
          aria-label={isMaximized ? 'Restore' : 'Maximize'}
        >
          {isMaximized ? <RestoreIcon /> : <MaximizeIcon />}
        </button>
        <button
          onClick={() => window.electronAPI.window.close()}
          className="flex items-center justify-center w-[46px] text-pencil dark:text-gray-400 hover:bg-[#c42b1c] hover:text-white transition-colors"
          tabIndex={-1}
          aria-label="Close"
        >
          <CloseIcon />
        </button>
      </div>
      )}
    </div>
  )
}

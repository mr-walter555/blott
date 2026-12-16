import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link as LinkIcon, LinkBreak } from '@phosphor-icons/react'

const WIDTH = 320

// Adds https:// to bare domains ("example.com") but leaves mailto:, tel:,
// anchors and anything that already has a scheme alone.
function normalizeUrl(raw) {
  const url = raw.trim()
  if (!url) return ''
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('#') || url.startsWith('/')) return url
  return `https://${url}`
}

// Where to show the popover: just under the current selection.
function anchorFor(editor) {
  const { from, to } = editor.state.selection
  const start = editor.view.coordsAtPos(from)
  const end = editor.view.coordsAtPos(to)
  return { x: start.left, y: Math.max(start.bottom, end.bottom) + 8 }
}

// In-app replacement for window.prompt (which Electron doesn't support):
// edit, add or remove the link on the current selection.
export default function LinkPopover({ editor, onClose }) {
  const existing = editor.getAttributes('link').href || ''
  // Measured once on open, so it doesn't move while you type.
  const [anchor] = useState(() => anchorFor(editor))
  const [value, setValue] = useState(existing)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const apply = () => {
    const href = normalizeUrl(value)
    if (!href) {
      if (existing) editor.chain().focus().extendMarkRange('link').unsetLink().run()
      onClose()
      return
    }
    const { empty } = editor.state.selection
    if (empty && !editor.isActive('link')) {
      // Nothing selected: insert the URL itself as linked text.
      editor.chain().focus().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
    }
    onClose()
  }

  const remove = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
    onClose()
  }

  const cancel = () => {
    editor.commands.focus()
    onClose()
  }

  // Keep it on screen.
  const left = Math.max(8, Math.min(anchor.x, window.innerWidth - WIDTH - 8))
  const top = Math.min(anchor.y, window.innerHeight - 64)

  return createPortal(
    <>
      <div className="fixed inset-0 z-[60]" onMouseDown={cancel} />
      <div
        role="dialog"
        aria-label={existing ? 'Edit link' : 'Add link'}
        className="fixed z-[61] flex items-center gap-1 p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.14),0_1px_3px_rgba(28,26,23,0.08)]"
        style={{ top, left, width: WIDTH }}
      >
        <LinkIcon className="w-4 h-4 ml-1.5 flex-shrink-0 text-graphite dark:text-gray-500" />
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') { e.preventDefault(); apply() }
            if (e.key === 'Escape') { e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); cancel() }
          }}
          placeholder="Paste or type a link…"
          spellCheck={false}
          className="flex-1 min-w-0 h-8 px-1.5 bg-transparent text-[14px] text-ink dark:text-[#ece8e1] placeholder:text-graphite outline-none"
        />
        {existing && (
          <button
            onClick={remove}
            title="Remove link"
            aria-label="Remove link"
            className="w-8 h-8 flex items-center justify-center rounded-md text-pencil dark:text-gray-400 hover:text-madder dark:hover:text-madder-dark hover:bg-madder-wash dark:hover:bg-madder-dark-wash transition-colors"
          >
            <LinkBreak className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={apply}
          className="h-8 px-3 rounded-md text-[14px] font-medium bg-brown-600 hover:bg-brown-700 dark:bg-brown-400 dark:hover:bg-brown-300 text-white dark:text-gray-950 transition-colors"
        >
          {existing ? 'Update' : 'Apply'}
        </button>
      </div>
    </>,
    document.body,
  )
}

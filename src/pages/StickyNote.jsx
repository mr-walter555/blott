import { useState, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Link from '@tiptap/extension-link'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import CharacterCount from '@tiptap/extension-character-count'
import TextStyle from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { createLowlight, common } from 'lowlight'
import ResizableImage from '../components/Editor/extensions/ResizableImage'
import { X, Minus, CaretDown, PencilSimple } from '@phosphor-icons/react'
import { useNotesStore } from '../store/notesStore'
import { useTheme } from '../hooks/useTheme'
import { NOTE_COLORS } from '../utils/noteColors'
import { formatDate } from '../utils/helpers'
import { handleLinkClick } from '../utils/handleLinkClick'

const lowlight = createLowlight(common)

const CODE_KEYWORDS = /\b(function|const|let|var|import|export|def|async|await|=>|interface|typeof|instanceof)\b/
const CODE_SYMBOLS = /[{};]|=>|::|->|&&|\|\||\/\//

function looksLikeCode(text) {
  const lines = text.split('\n')
  if (lines.length < 3) return false
  const hasIndent = lines.some(l => /^(\t| {2,})/.test(l))
  const hasCodeMarkers = CODE_KEYWORDS.test(text) || CODE_SYMBOLS.test(text)
  return hasIndent && hasCodeMarkers
}

export default function StickyNote({ noteId }) {
  useTheme()

  const note = useNotesStore(s => s.notes[noteId])
  const initNotes = useNotesStore(s => s.init)
  const updateNote = useNotesStore(s => s.updateNote)
  const addNoteFromExternal = useNotesStore(s => s.addNoteFromExternal)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [hydrated, setHydrated] = useState(false)
  const [colorPickerOpen, setColorPickerOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [expandedHeight, setExpandedHeight] = useState(320)

  const HEADER_HEIGHT = 64

  useEffect(() => {
    initNotes()
  }, [])

  // The window is frameless+transparent so only the rounded card should be
  // visible; without this, index.css's `body` background paints the square
  // window rect, showing as dark "tips" in the corners outside the rounded card.
  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
  }, [])

  // Keeps `note` (color, updatedAt, etc.) fresh if it's edited from the main window.
  useEffect(() => {
    if (!window.electronAPI?.onNoteUpdated) return
    return window.electronAPI.onNoteUpdated((updated) => {
      if (updated.id === noteId) addNoteFromExternal(updated)
    })
  }, [noteId, addNoteFromExternal])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, history: { depth: 500, newGroupDelay: 300 }, code: { HTMLAttributes: { spellcheck: 'false' } } }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'plaintext', HTMLAttributes: { class: 'code-block' } }),
      ResizableImage.configure({ inline: false, allowBase64: true, HTMLAttributes: { class: 'editor-image' } }),
      Placeholder.configure({ placeholder: 'Take a note…' }),
      Highlight.configure({ multicolor: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      CharacterCount,
      TextStyle,
      Color,
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'tiptap-editor ProseMirror min-h-full focus:outline-none',
        spellcheck: 'true',
      },
      handleClick: handleLinkClick,
      handlePaste: (view, event) => {
        const imageFiles = Array.from(event.clipboardData?.items || [])
          .filter(item => item.kind === 'file' && item.type.startsWith('image/'))
          .map(item => item.getAsFile())
          .filter(Boolean)

        if (imageFiles.length) {
          event.preventDefault()
          imageFiles.forEach(file => {
            const reader = new FileReader()
            reader.onload = () => {
              editor?.chain().focus().insertContent([
                { type: 'image', attrs: { src: reader.result, alt: file.name || 'pasted-image' } },
                { type: 'paragraph' },
              ]).run()
            }
            reader.readAsDataURL(file)
          })
          return true
        }

        const text = event.clipboardData?.getData('text/plain')
        if (!text || !looksLikeCode(text)) return false
        const { schema, tr } = view.state
        const codeBlock = schema.nodes.codeBlock
        if (!codeBlock) return false
        const node = codeBlock.create({}, schema.text(text))
        view.dispatch(tr.replaceSelectionWith(node).scrollIntoView())
        return true
      },
    },
    onUpdate: ({ editor }) => setContent(editor.getHTML()),
  })

  // Loads this note's content/title into the editor once it's available —
  // the floating window starts with an empty store until init() resolves.
  useEffect(() => {
    if (!note || !editor || hydrated) return
    setTitle(note.title || '')
    setContent(note.content || '')
    editor.commands.setContent(note.content || '', false)
    setHydrated(true)
  }, [note, editor, hydrated])

  // Debounced autosave — skipped until hydrated so loading the note doesn't
  // immediately "save" it back and bump its updatedAt timestamp.
  useEffect(() => {
    if (!hydrated) return
    if (content === note?.content && title === note?.title) return
    const timer = setTimeout(() => {
      updateNote(noteId, { content, title })
    }, 600)
    return () => clearTimeout(timer)
  }, [hydrated, content, title])

  useEffect(() => {
    editor?.setEditable(!note?.trashed, false)
  }, [editor, note?.trashed])

  if (!note) {
    return (
      <div className="h-screen flex items-center justify-center bg-white dark:bg-gray-900 text-muted">
        <div className="animate-spin w-5 h-5 border-2 border-brown-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  const colorInfo = NOTE_COLORS[note.color] || NOTE_COLORS.default
  const bgClass = colorInfo.card
    ? `${colorInfo.card} ${colorInfo.cardDark}`
    : 'bg-white dark:bg-[#24221f]'

  const handleCollapse = () => {
    if (isCollapsed) {
      window.electronAPI?.floating?.setHeight(noteId, expandedHeight, 160)
      setIsCollapsed(false)
    } else {
      setExpandedHeight(window.innerHeight)
      window.electronAPI?.floating?.setHeight(noteId, HEADER_HEIGHT, HEADER_HEIGHT)
      setColorPickerOpen(false)
      setIsCollapsed(true)
    }
  }

  const handleClose = () => {
    if (window.electronAPI?.floating) {
      window.electronAPI.floating.close(noteId)
    } else {
      window.close()
    }
  }

  const handleEdit = () => {
    if (window.electronAPI?.floating) {
      window.electronAPI.floating.editInMain(noteId)
    }
  }

  const handleColorChange = (colorKey) => {
    updateNote(noteId, { color: colorKey })
    setColorPickerOpen(false)
  }

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault()
      editor?.commands.focus('start')
    }
  }

  // Window controls and the bottom bar stay quiet until the sticky is hovered
  // or focused (or the color picker is open), so the note reads as paper.
  const reveal = colorPickerOpen
    ? 'opacity-100'
    : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'

  return (
    <div className={`group h-screen flex flex-col rounded-xl overflow-hidden border border-rule dark:border-[#2e2c29] ${bgClass}`}>
      {/* Header — drag region */}
      <div
        className="flex items-start gap-2 pl-4 pr-2 pt-3.5 pb-2 cursor-grab active:cursor-grabbing select-none"
        style={{ WebkitAppRegion: 'drag' }}
      >
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleTitleKeyDown}
            placeholder="Untitled"
            style={{ WebkitAppRegion: 'no-drag' }}
            className="w-full text-[14px] leading-[20px] font-semibold text-ink dark:text-[#ece8e1] bg-transparent border-none outline-none placeholder:text-graphite dark:placeholder:text-[#706b63] truncate"
          />
          <p className="text-[12px] leading-[17px] text-graphite dark:text-[#706b63] mt-0.5">
            Edited {formatDate(note.updatedAt)}
          </p>
        </div>
        <div className={`flex items-center gap-0.5 flex-shrink-0 transition-opacity duration-150 ${reveal}`} style={{ WebkitAppRegion: 'no-drag' }}>
          <button onClick={handleCollapse} className="w-7 h-7 rounded-md flex items-center justify-center text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors" title={isCollapsed ? 'Expand' : 'Collapse'} aria-label={isCollapsed ? 'Expand' : 'Collapse'}>
            {isCollapsed ? <CaretDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button onClick={handleClose} className="w-7 h-7 rounded-md flex items-center justify-center text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors" title="Close" aria-label="Close">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Content — directly editable */}
      {!isCollapsed && (
        <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-3 text-[14px] leading-[22px] text-ink dark:text-[#ece8e1]">
          <div className="tiptap-editor">
            <EditorContent editor={editor} />
          </div>
        </div>
      )}

      {/* Color picker panel — shown inline above the bottom bar */}
      {!isCollapsed && colorPickerOpen && (
        <div
          className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.06]"
          style={{ WebkitAppRegion: 'no-drag' }}
        >
          <div className="grid grid-cols-5 gap-1.5 w-fit">
            {Object.entries(NOTE_COLORS).map(([key, color]) => {
              const selected = (note.color || 'default') === key
              return (
                <button
                  key={key}
                  onClick={() => handleColorChange(key)}
                  className={`w-6 h-6 rounded-full transition-transform hover:scale-110 ${
                    selected
                      ? 'ring-2 ring-offset-2 ring-ink dark:ring-[#ece8e1] ring-offset-white dark:ring-offset-[#24221f]'
                      : 'ring-1 ring-inset ring-black/10 dark:ring-white/15'
                  }`}
                  style={{ background: color.swatch || '#ffffff' }}
                  title={color.label}
                  aria-label={color.label}
                  aria-pressed={selected}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* Bottom bar */}
      {!isCollapsed && <div
        className={`flex items-center h-10 pl-2 pr-2 border-t border-black/[0.06] dark:border-white/[0.06] transition-opacity duration-150 ${reveal}`}
        style={{ WebkitAppRegion: 'no-drag' }}
      >
        <button
          onClick={handleEdit}
          className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[13px] font-medium text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors"
          title="Edit in main editor"
          aria-label="Open in Blott"
        >
          <PencilSimple className="w-3.5 h-3.5" />
          Open in Blott
        </button>
        <div className="flex-1" />
        <button
          onClick={() => setColorPickerOpen(o => !o)}
          className={`flex items-center gap-1.5 h-7 px-2 rounded-md text-[13px] text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors ${
            colorPickerOpen ? 'bg-black/[0.05] dark:bg-white/[0.07] text-ink dark:text-[#ece8e1]' : ''
          }`}
          title="Note color"
          aria-label="Note color"
          aria-expanded={colorPickerOpen}
        >
          <span
            className="w-3 h-3 rounded-full ring-1 ring-inset ring-black/15 dark:ring-white/20"
            style={{ background: colorInfo.swatch || '#ffffff' }}
          />
          {colorInfo.label}
        </button>
      </div>}
    </div>
  )
}

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useEditor, EditorContent, BubbleMenu } from '@tiptap/react'
import { Sparkle, TextB, TextItalic, TextUnderline, TextStrikethrough, Highlighter, Link as LinkIcon, TextHTwo } from '@phosphor-icons/react'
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
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableHeader from '@tiptap/extension-table-header'
import TableCell from '@tiptap/extension-table-cell'
import ResizableImage from './extensions/ResizableImage'
import { createLowlight, common } from 'lowlight'
import { useNotesStore } from '../../store/notesStore'
import { useUIStore, FONT_FAMILIES } from '../../store/uiStore'
import { useAutoSave } from '../../hooks/useAutoSave'
import EditorToolbar from './EditorToolbar'
import AIActionMenu, { AI_ACTIONS } from './AIActionMenu'
import AIResultPanel from './AIResultPanel'
import { processText } from '../../services/aiService'
import { AnimatePresence, motion } from 'framer-motion'
import NoteHeader from './NoteHeader'
import TagsBar from './TagsBar'
import { getWordCount, formatDate } from '../../utils/helpers'
import { useWorkspaceStore } from '../../store/workspaceStore'
import WorkspacePicker from '../common/WorkspacePicker'
import LinkPopover from './LinkPopover'
import { markdownToHtml } from '../../utils/markdownToHtml'
import { handleLinkClick } from '../../utils/handleLinkClick'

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

// Writing column: 680px of text inside 40px side padding.
const PROSE_WIDTH = 680
const PROSE_PAD = 40

// Places AI cards in line with the writing column.
function proseColumnBox(editorRect) {
  const editorW    = editorRect?.width || window.innerWidth
  const editorLeft = editorRect?.left  || 0
  const contentW   = Math.min(PROSE_WIDTH + PROSE_PAD * 2, editorW)
  return {
    left:  editorLeft + (editorW - contentW) / 2 + PROSE_PAD,
    width: contentW - PROSE_PAD * 2,
  }
}

function AILoadingBar({ label, top, scrollRef, onStop }) {
  const { left, width } = proseColumnBox(scrollRef.current?.getBoundingClientRect())
  // Esc cancels, same as the Cancel button.
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onStop() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onStop])
  return (
    <motion.div
      key="ai-loading"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, transition: { duration: 0.15 } }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed z-50"
      style={{ top, left, width: Math.min(width, 420) }}
    >
      <div className="flex flex-col gap-3 px-4 py-3.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-2 border-l-ai dark:border-l-ai-dark rounded-[10px] shadow-[0_10px_30px_rgba(28,26,23,0.08)]">
        <div className="flex items-center gap-2">
          <span className="flex-1 text-[13px] font-medium text-ai dark:text-ai-dark">{label}…</span>
          <button
            onMouseDown={e => { e.preventDefault(); onStop() }}
            className="flex items-center gap-1.5 text-[13px] text-pencil dark:text-gray-400 hover:text-ink dark:hover:text-gray-100 transition-colors"
            title="Cancel (Esc)"
          >
            Cancel <span className="font-mono text-[12px] text-graphite dark:text-gray-500">Esc</span>
          </button>
        </div>
        <div className="flex flex-col gap-2" aria-hidden="true">
          <div className="h-2 w-[92%] rounded bg-ai-wash dark:bg-ai-dark-wash animate-pulse" />
          <div className="h-2 w-[78%] rounded bg-ai-wash dark:bg-ai-dark-wash animate-pulse" />
          <div className="h-2 w-[54%] rounded bg-ai-wash dark:bg-ai-dark-wash animate-pulse" />
        </div>
      </div>
    </motion.div>
  )
}

// The workspace in the meta line — click to move the note (same list as
// "Move to…" in the ⋯ menu). Read-only for trashed notes.
function WorkspaceChip({ note, workspace }) {
  const [open, setOpen] = useState(false)
  const hasWorkspaces = useWorkspaceStore(s => Object.keys(s.workspaces).length > 0)

  if (note.trashed) {
    return workspace ? (
      <span className="flex items-center gap-1.5 text-pencil dark:text-gray-400">
        <span className="w-[7px] h-[7px] rounded-[2px]" style={{ background: workspace.color || '#9a968f' }} />
        {workspace.name}
      </span>
    ) : null
  }
  // Nothing to offer until at least one workspace exists.
  if (!workspace && !hasWorkspaces) return null

  return (
    <span className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        title="Move to another workspace"
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-1.5 -mx-1.5 px-1.5 h-6 rounded-md transition-colors hover:bg-gray-100 dark:hover:bg-white/[0.06] ${
          workspace ? 'text-pencil dark:text-gray-400' : 'text-graphite dark:text-gray-500'
        }`}
      >
        {workspace
          ? <span className="w-[7px] h-[7px] rounded-[2px]" style={{ background: workspace.color || '#9a968f' }} />
          : <span className="w-[7px] h-[7px] rounded-[2px] border border-dashed border-gray-400 dark:border-gray-600" />}
        {workspace ? workspace.name : 'No workspace'}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-7 z-50 w-56 p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-[0_10px_30px_rgba(28,26,23,0.12),0_1px_3px_rgba(28,26,23,0.08)]">
            <WorkspacePicker note={note} onDone={() => setOpen(false)} />
          </div>
        </>
      )}
    </span>
  )
}

// Contextual formatting toolbar shown over a text selection.
function SelectionToolbar({ editor, hidden, onImprove }) {
  const [linkOpen, setLinkOpen] = useState(false)
  if (!editor) return null

  // window.prompt isn't supported in Electron — use the in-app popover.
  const setLink = () => setLinkOpen(true)

  const Btn = ({ onClick, active, title, children }) => (
    <button
      onMouseDown={e => { e.preventDefault(); onClick(e) }}
      title={title}
      aria-label={title}
      className={`w-7 h-7 flex items-center justify-center rounded-[5px] transition-colors ${
        active ? 'bg-white/15 text-white' : 'text-[#f2efea] hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  )

  return (
    <>
    <BubbleMenu
      editor={editor}
      tippyOptions={{ duration: 120, placement: 'top', offset: [0, 10] }}
      shouldShow={({ editor, state }) => {
        const { from, to, empty } = state.selection
        if (empty || from === to) return false
        if (!editor.isEditable) return false
        if (editor.isActive('codeBlock') || editor.isActive('image')) return false
        return state.doc.textBetween(from, to, ' ').trim().length > 0
      }}
    >
      <div
        className={`flex items-center gap-0.5 h-9 px-1 rounded-lg bg-ink dark:bg-[#2e2c29] shadow-[0_6px_20px_rgba(28,26,23,0.18),0_1px_2px_rgba(28,26,23,0.2)] ${hidden ? 'invisible' : ''}`}
      >
        <Btn title="Bold (Ctrl+B)" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><TextB className="w-4 h-4" weight="bold" /></Btn>
        <Btn title="Italic (Ctrl+I)" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><TextItalic className="w-4 h-4" /></Btn>
        <Btn title="Underline (Ctrl+U)" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><TextUnderline className="w-4 h-4" /></Btn>
        <Btn title="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><TextStrikethrough className="w-4 h-4" /></Btn>
        <Btn title="Highlight" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}><Highlighter className="w-4 h-4" /></Btn>
        <Btn title="Link" active={editor.isActive('link')} onClick={setLink}><LinkIcon className="w-4 h-4" /></Btn>
        <Btn title="Heading" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><TextHTwo className="w-4 h-4" /></Btn>
        <div className="w-px h-4 bg-white/20 mx-1" />
        <button
          onMouseDown={e => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); onImprove({ x: r.left, y: r.bottom }) }}
          className="h-7 flex items-center gap-1.5 pl-2 pr-2.5 rounded-[5px] text-[14px] font-medium text-[#b7bef2] hover:bg-white/10 transition-colors"
          title="Improve with AI"
        >
          <Sparkle className="w-3.5 h-3.5" weight="fill" />
          Improve
        </button>
      </div>
    </BubbleMenu>
    {/* Portalled to <body>, so it stays put when the bubble menu hides */}
    {linkOpen && <LinkPopover editor={editor} onClose={() => setLinkOpen(false)} />}
    </>
  )
}

export default function NoteEditor({ noteId }) {
  const note            = useNotesStore(s => s.notes[noteId])
  const pendingNoteAppend = useNotesStore(s => s.pendingNoteAppend)
  const clearPendingNoteAppend = useNotesStore(s => s.clearPendingNoteAppend)
  const fontSize        = useUIStore(s => s.fontSize)
  const fontFamily      = useUIStore(s => s.fontFamily)
  const focusMode       = useUIStore(s => s.focusMode)
  const toggleFocusMode = useUIStore(s => s.toggleFocusMode)

  const [title, setTitle]     = useState(note?.title || '')
  const [content, setContent] = useState(note?.content || '')
  const [saveStatus, setSaveStatus] = useState('saved') // 'saved' | 'unsaved' | 'saving' | 'error'
  const saveStatusRef = useRef(saveStatus)
  useEffect(() => { saveStatusRef.current = saveStatus }, [saveStatus])
  const [menuPos,   setMenuPos]   = useState(null)
  const [aiResult,  setAiResult]  = useState(null)
  const [aiLoadingVer, setAiLoadingVer] = useState(0)
  const aiLoadingRef = useRef(null)
  const aiAbortRef = useRef(null)
  const menuRef = useRef(null)

  const aiLoading = aiLoadingRef.current

  function showLoading(data) {
    aiLoadingRef.current = data
    setAiLoadingVer(v => v + 1)
  }
  function hideLoading() {
    aiLoadingRef.current = null
    setAiLoadingVer(v => v + 1)
  }
  const [scrollPct, setScrollPct] = useState(0)
  const scrollRef = useRef(null)

  const handleScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const max = el.scrollHeight - el.clientHeight
    setScrollPct(max > 0 ? el.scrollTop / max : 0)
  }, [])

  useEffect(() => {
    if (!focusMode) return
    const handler = (e) => { if (e.key === 'Escape') toggleFocusMode() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [focusMode, toggleFocusMode])

  const onSaving = useCallback(() => setSaveStatus('saving'), [])
  const onSaved  = useCallback(() => setSaveStatus('saved'),  [])
  const onError  = useCallback(() => setSaveStatus('error'),  [])
  const saveNow = useAutoSave(noteId, content, title, { onSaving, onSaved, onError })

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        saveNow()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [saveNow])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, history: { depth: 500, newGroupDelay: 300 }, code: { HTMLAttributes: { spellcheck: 'false' } } }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'plaintext', HTMLAttributes: { class: 'code-block' } }),
      ResizableImage.configure({ inline: false, allowBase64: true, HTMLAttributes: { class: 'editor-image' } }),
      Placeholder.configure({ placeholder: 'Start writing… or right-click selected text for AI tools' }),
      Highlight.configure({ multicolor: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      CharacterCount,
      TextStyle,
      Color,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: note?.content || '',
    editable: !note?.trashed,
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
              // Pair each image with a trailing paragraph — TipTap leaves the
              // freshly-inserted image selected, so without it a second pasted
              // image would replace the first instead of adding alongside it.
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
        const { schema, tr, selection } = view.state
        const codeBlock = schema.nodes.codeBlock
        if (!codeBlock) return false
        const node = codeBlock.create({}, schema.text(text))
        view.dispatch(tr.replaceSelectionWith(node).scrollIntoView())
        return true
      },
    },
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML())
      setSaveStatus('unsaved')
    },
  })


  useEffect(() => {
    if (!note) return
    setTitle(note.title || '')
    if (editor && editor.getHTML() !== note.content) {
      editor.commands.setContent(note.content || '', false)
      setContent(note.content || '')
    }
  }, [noteId])

  // If this note is edited elsewhere (e.g. a floating sticky note) while open
  // here, refresh title/content from the broadcast — but only when this
  // editor has no unsaved local changes, so we never clobber active edits.
  // saveStatus is read via ref so this effect doesn't re-run on every save cycle.
  useEffect(() => {
    if (!window.electronAPI?.onNoteUpdated) return
    return window.electronAPI.onNoteUpdated((updated) => {
      if (updated.id !== noteId || saveStatusRef.current !== 'saved') return
      setTitle(updated.title || '')
      if (editor && editor.getHTML() !== updated.content) {
        editor.commands.setContent(updated.content || '', false)
        setContent(updated.content || '')
      }
    })
  }, [noteId, editor])

  // Live-insert content appended from elsewhere (e.g. "Add to note" in Ask AI)
  // when this note's editor happens to be open.
  useEffect(() => {
    if (!editor || !pendingNoteAppend || pendingNoteAppend.noteId !== noteId) return
    editor.chain().focus('end').insertContent(pendingNoteAppend.html).run()
    clearPendingNoteAppend()
  }, [pendingNoteAppend, editor, noteId, clearPendingNoteAppend])

  useEffect(() => {
    if (editor) {
      const size = fontSize === 'small' ? '14px' : fontSize === 'large' ? '18px' : '17px'
      editor.view.dom.style.fontSize = size
      const face = FONT_FAMILIES[fontFamily] || FONT_FAMILIES.sans
      editor.view.dom.style.fontFamily = face.value
      editor.view.dom.style.fontFeatureSettings = face.features
    }
  }, [editor, fontSize, fontFamily])

  // Trashed notes are read-only — restoring flips the editor back to editable.
  useEffect(() => {
    editor?.setEditable(!note?.trashed, false)
  }, [editor, note?.trashed])

  useEffect(() => {
    if (!menuPos) return
    const close = (e) => {
      if (menuRef.current?.contains(e.target)) return
      setMenuPos(null)
      // Never clear aiLoading here — only the stop button or AI completion should do that
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [menuPos])

  async function handleAIAction(actionId) {
    if (!editor) return
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, ' ')
    if (!text.trim()) return

    const action = AI_ACTIONS.find(a => a.id === actionId)
    const coords = editor.view.coordsAtPos(to)

    const editorRect = scrollRef.current?.getBoundingClientRect()

    // Close menu, show loading bar
    setMenuPos(null)
    setAiResult(null)
    const barTop = Math.min(Math.max(coords.bottom + 10, 60), window.innerHeight - 64)
    showLoading({ label: action?.label || 'Processing', top: barTop, left: coords.left })

    aiAbortRef.current = new AbortController()

    try {
      const result = await processText(actionId, text, { signal: aiAbortRef.current.signal })
      setAiResult({ text: result, actionId, selFrom: from, selTo: to, x: coords.left, y: coords.bottom, editorRect })
    } catch (err) {
      if (err.code === 'ERR_CANCELED') return
      setAiResult({ error: err?.response?.data?.error || err.message || 'AI not available', actionId, selFrom: from, selTo: to, x: coords.left, y: coords.bottom, editorRect })
    } finally {
      hideLoading()
    }
  }

  function applyAIResult(mode) {
    if (!aiResult || !editor) return
    const { text, selFrom, selTo } = aiResult
    const html = markdownToHtml(text)
    if (mode === 'replace') {
      editor.chain().focus().setTextSelection({ from: selFrom, to: selTo }).insertContent(html).run()
    } else {
      editor.chain().focus().setTextSelection(selTo).insertContent(html).run()
    }
    setAiResult(null)
  }

  const handleTitleChange = (e) => { setTitle(e.target.value); setSaveStatus('unsaved') }

  const handleContextMenu = (e) => {
    if (!editor || note?.trashed) return
    const { from, to } = editor.state.selection
    const hasSelection = from !== to && !editor.isActive('codeBlock')
    if (!hasSelection) return
    e.preventDefault()
    setMenuPos({ x: e.clientX, y: e.clientY })
  }

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); editor?.commands.focus('start') }
    if (e.key === 'ArrowDown') { e.preventDefault(); editor?.commands.focus('start') }
  }

  const wordCount = useMemo(() => getWordCount(content), [content])
  const workspace = useWorkspaceStore(s => (note?.workspaceId ? s.workspaces[note.workspaceId] : null))

  if (!note) return null

  return (
    <div className="flex h-full bg-white dark:bg-gray-900 flex-1 overflow-hidden">
      <div className="flex flex-col flex-1 overflow-hidden">
        <NoteHeader note={note} editor={editor} saveStatus={saveStatus} />

        {!note.trashed && <EditorToolbar editor={editor} />}

        <div className="flex-1 flex overflow-hidden relative">
          <div className="flex-1 overflow-y-auto tiptap-scroll" ref={scrollRef} onScroll={handleScroll} style={{scrollbarWidth:'none'}}>
          <div className="mx-auto px-10 pt-7 pb-24" style={{ maxWidth: PROSE_WIDTH + PROSE_PAD * 2 }}>
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              onKeyDown={handleTitleKeyDown}
              readOnly={note.trashed}
              placeholder="Untitled"
              className={`w-full text-[34px] leading-[42px] font-semibold text-ink dark:text-[#ece8e1] bg-transparent border-none outline-none placeholder:text-gray-300 dark:placeholder:text-gray-700 ${note.trashed ? 'cursor-default' : ''}`}
            />

            {/* Meta line: workspace · edited · words */}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 pt-3 pb-3 text-[13px]">
              <WorkspaceChip note={note} workspace={workspace} />
              <span className="text-graphite dark:text-gray-500">Edited {formatDate(note.updatedAt)}</span>
              <span className="text-graphite dark:text-gray-500">{wordCount.toLocaleString()} {wordCount === 1 ? 'word' : 'words'}</span>
            </div>

            <TagsBar note={note} />
            <div className="tiptap-editor" onContextMenu={handleContextMenu}>
              <EditorContent editor={editor} />
            </div>
          </div>
          </div>

          {/* Scroll position — a single hairline track with a short thumb */}
          <div className="w-3 flex-shrink-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
            <div className="relative w-[2px] h-24 rounded-full bg-gray-200 dark:bg-gray-800">
              <div
                className="absolute left-0 w-[2px] h-5 rounded-full bg-gray-400 dark:bg-gray-500 transition-[top] duration-150"
                style={{ top: `calc(${scrollPct} * (100% - 20px))` }}
              />
            </div>
          </div>
        </div>

        {/* Contextual formatting toolbar over a selection. Always mounted:
            BubbleMenu moves its element elsewhere in the DOM, so unmounting it
            conditionally (e.g. on trash) makes React's removeChild throw.
            shouldShow already hides it when the note isn't editable. */}
        <SelectionToolbar
          editor={editor}
          hidden={!!menuPos}
          onImprove={pos => setMenuPos(pos)}
        />


        {/* AI action menu */}
        <AnimatePresence>
          {menuPos && editor && (
            <div ref={menuRef} className="fixed z-50"
              style={{ top: Math.min(menuPos.y + 8, window.innerHeight - 420), left: Math.min(menuPos.x + 4, window.innerWidth - 240) }}>
              <AIActionMenu onSelect={id => { setMenuPos(null); handleAIAction(id) }} />
            </div>
          )}
        </AnimatePresence>

        {/* Loading bar + result panel — single AnimatePresence for seamless handoff */}
        <AnimatePresence mode="wait">
          {aiLoading ? (
            <AILoadingBar
              key="loading"
              label={aiLoading.label}
              top={aiLoading.top}
              scrollRef={scrollRef}
              onStop={() => { aiAbortRef.current?.abort(); hideLoading() }}
            />
          ) : aiResult ? (
            <AIResultPanel
              key="result"
              result={aiResult}
              actionLabel={AI_ACTIONS.find(a => a.id === aiResult.actionId)?.label || 'Result'}
              showReplace={AI_ACTIONS.find(a => a.id === aiResult.actionId)?.showReplace ?? true}
              showInsert={AI_ACTIONS.find(a => a.id === aiResult.actionId)?.showInsert ?? true}
              x={aiResult.x}
              y={aiResult.y}
              editorRect={aiResult.editorRect}
              onReplace={() => applyAIResult('replace')}
              onInsertBelow={() => applyAIResult('insert')}
              onDiscard={() => setAiResult(null)}
              onRetry={() => { const id = aiResult.actionId; setAiResult(null); handleAIAction(id) }}
            />
          ) : null}
        </AnimatePresence>
      </div>

    </div>
  )
}

import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { v4 as uuidv4 } from 'uuid'
import {
  Sparkle, X, ArrowUp, FileText, CaretDown, CaretLeft, CaretRight, PlusCircle,
  Copy, Plus, ThumbsUp, ThumbsDown, ArrowRight,
  ClockCounterClockwise, Trash, ChatCircleText, PencilSimple,
  SidebarSimple, PictureInPicture, Check, ArrowClockwise, Key, Eye, EyeSlash,
} from '@phosphor-icons/react'
import toast from 'react-hot-toast'
import { useUIStore } from '../../store/uiStore'
import { useNotesStore } from '../../store/notesStore'
import { askNotesStream, getAIStatus } from '../../services/aiService'
import { electronService } from '../../services/electronService'
import { rankNotesByRelevance } from '../../utils/noteSearch'
import { loadConversations, saveConversation, deleteConversation } from '../../utils/askAIHistory'
import { formatDate, truncate } from '../../utils/helpers'
import { markdownToHtml } from '../../utils/markdownToHtml'

const SUGGESTIONS = [
  'What have I written about lately?',
  'Summarize my notes from this week',
  'Do I have any unfinished tasks?',
]

const LAYOUTS = [
  { id: 'sidebar',  label: 'Sidebar',  icon: SidebarSimple },
  { id: 'floating', label: 'Floating', icon: PictureInPicture },
]

// Each turn can hold multiple regenerated answers ("versions"). Older saved
// conversations only have a single flat { answer, sources, cited, feedback }
// shape — normalize those into a one-item versions array on read.
function getVersions(turn) {
  return turn.versions || [{ answer: turn.answer, sources: turn.sources, cited: turn.cited, feedback: turn.feedback ?? null }]
}

function getCurrentVersion(turn) {
  const versions = getVersions(turn)
  return versions[Math.min(turn.versionIndex ?? 0, versions.length - 1)]
}

// Builds the { question, answer } pairs sent as conversation context for
// follow-up questions, using each turn's currently displayed version.
function toClockCounterClockwisePayload(thread) {
  return thread
    .filter(t => !t.error)
    .map(t => ({ question: t.question, answer: getCurrentVersion(t).answer }))
}

// Strips citation markers and markdown emphasis so copied text reads as
// clean prose when pasted into a note or elsewhere.
function toPlainText(text) {
  return text
    .replace(/```\w*\n?([\s\S]*?)```/g, '$1')
    .replace(/\s*\[\d+\]/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

// Splits answer text into alternating prose/code segments on fenced code blocks.
function splitCodeBlocks(text) {
  const regex = /```(\w*)\n?([\s\S]*?)```/g
  const parts = []
  let lastIndex = 0
  let match
  while ((match = regex.exec(text))) {
    if (match.index > lastIndex) parts.push({ type: 'text', text: text.slice(lastIndex, match.index) })
    parts.push({ type: 'code', language: match[1], code: match[2].replace(/\n$/, '') })
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) parts.push({ type: 'text', text: text.slice(lastIndex) })
  return parts
}

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div className="rounded-lg overflow-hidden border border-rule dark:border-gray-800">
      <div className="flex items-center justify-between px-3 py-1 bg-bench dark:bg-gray-925 border-b border-rule dark:border-gray-800">
        <span className="text-[12px] font-mono text-graphite dark:text-[#706b63]">{language || 'text'}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-[12px] text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
        >
          {copied
            ? <Check className="w-3 h-3 text-[#3f7a4e]" />
            : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 bg-bench dark:bg-gray-925">
        <code className="font-mono text-[13px] text-ink dark:text-[#ece8e1] leading-relaxed whitespace-pre">{code}</code>
      </pre>
    </div>
  )
}

function InlineText({ text, sources, onOpenNote }) {
  const parts = text.split(/(\[\d+\]|`[^`]+`|\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    const citation = part.match(/^\[(\d+)\]$/)
    if (citation) {
      const source = sources[Number(citation[1]) - 1]
      if (!source) return <span key={i}>{part}</span>
      return (
        <button
          key={i}
          onClick={() => onOpenNote(source.id)}
          className="inline-flex items-center justify-center mx-0.5 min-w-[16px] h-4 px-1 rounded text-[11px] font-semibold tabular-nums bg-ai-wash dark:bg-ai-dark-wash text-ai dark:text-ai-dark hover:bg-[#dfe3f6] dark:hover:bg-[#2e3150] transition-colors align-[2px]"
          title={source.title}
          aria-label={`Source ${citation[1]}: ${source.title}`}
        >
          {citation[1]}
        </button>
      )
    }
    const code = part.match(/^`([^`]+)`$/)
    if (code) return (
      <code key={i} className="mx-0.5 px-1 py-0.5 rounded text-[13px] font-mono bg-bench dark:bg-gray-800 text-ink dark:text-[#ece8e1]">
        {code[1]}
      </code>
    )
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (bold) return <strong key={i} className="font-semibold">{bold[1]}</strong>
    return <span key={i}>{part}</span>
  })
}

function AnswerText({ text, sources, onOpenNote }) {
  const baseText = 'text-[14px] leading-[22px] text-ink dark:text-[#ece8e1]'
  const segments = splitCodeBlocks(text)

  return (
    <div className="space-y-2">
      {segments.map((seg, si) => {
        if (seg.type === 'code') {
          return <CodeBlock key={si} language={seg.language} code={seg.code} />
        }

        // Split into blocks separated by blank lines
        const blocks = seg.text.split(/\n{2,}/).filter(b => b.trim())

        const classified = blocks.map(block => {
          const lines = block.split('\n').filter(l => l.trim())
          const isBullet = lines.length > 0 && lines.every(l => /^[\*\-]\s/.test(l.trim()))
          const isNumbered = lines.length > 0 && lines.every(l => /^\d+\.\s/.test(l.trim()))
          if (isBullet) return { type: 'ul', lines }
          if (isNumbered) return { type: 'ol', lines }
          return { type: 'p', block }
        })

        // The AI's blank-line spacing between list items is inconsistent —
        // merge consecutive blocks of the same list type so one conceptual
        // list isn't fragmented into several <ol>/<ul> elements, each of
        // which would restart its numbering/bullets from scratch.
        const merged = []
        for (const item of classified) {
          const prev = merged[merged.length - 1]
          if (prev && prev.type === item.type && item.type !== 'p') {
            prev.lines.push(...item.lines)
          } else {
            merged.push(item.type === 'p' ? item : { ...item, lines: [...item.lines] })
          }
        }

        return merged.map((item, bi) => {
          if (item.type === 'p') {
            return (
              <p key={`${si}-${bi}`} className={`${baseText} whitespace-pre-wrap`}>
                <InlineText text={item.block} sources={sources} onOpenNote={onOpenNote} />
              </p>
            )
          }

          const Tag = item.type === 'ol' ? 'ol' : 'ul'
          return (
            <Tag key={`${si}-${bi}`} className={`${baseText} ${item.type === 'ol' ? 'list-decimal pl-5 space-y-0.5' : 'list-disc pl-5 space-y-0.5'}`}>
              {item.lines.map((line, li) => {
                const content = line.trim().replace(/^[\*\-]\s+/, '').replace(/^\d+\.\s+/, '')
                return (
                  <li key={li}>
                    <InlineText text={content} sources={sources} onOpenNote={onOpenNote} />
                  </li>
                )
              })}
            </Tag>
          )
        })
      })}
    </div>
  )
}

export default function AskAIModal() {
  const closeAskAI     = useUIStore(s => s.closeAskAI)
  const askAIOpen      = useUIStore(s => s.askAIOpen)
  const layoutId       = useUIStore(s => s.askAILayout)
  const setAskAILayout = useUIStore(s => s.setAskAILayout)
  const setSelectedNote = useNotesStore(s => s.setSelectedNote)
  const notes          = useNotesStore(s => s.notes)
  const selectedNoteId = useNotesStore(s => s.selectedNoteId)

  // Pre-filter active notes once — shared by ask() and regenerate()
  const activeNotes = useMemo(
    () => Object.values(notes).filter(n => !n.trashed),
    [notes]
  )
  const appendToNote   = useNotesStore(s => s.appendToNote)
  const createNote     = useNotesStore(s => s.createNote)

  const [conversationId, setConversationId] = useState(() => uuidv4())
  const [question, setQuestion]   = useState('')
  const [thread, setThread]       = useState([])
  const [loading, setLoading]     = useState(false)
  const [showJumpToBottom, setShowJumpToBottom] = useState(false)
  const [history, setClockCounterClockwise]     = useState(() => loadConversations())
  const [historyOpen, setClockCounterClockwiseOpen]       = useState(false)
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false)
  const [editingIndex, setEditingIndex]     = useState(null)
  const [editingText, setEditingText]       = useState('')
  const [copiedIndex, setCopiedIndex]       = useState(null)
  const [transcriptCopied, setTranscriptCopied] = useState(false)
  const [aiStatus, setAiStatus]   = useState(null)
  const [apiKey, setApiKey]       = useState('')
  const [apiKeyVisible, setApiKeyVisible] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const inputRef     = useRef(null)
  const scrollRef    = useRef(null)
  const layoutMenuRef = useRef(null)
  const slotRef      = useRef(null)

  useLayoutEffect(() => {
    slotRef.current = document.getElementById('ai-sidebar-slot')
  })

  // Tracks the panel's mount lifecycle so closing can play a "retract" exit
  // animation (the reverse of the open animation) before unmounting.
  const [phase, setPhase] = useState(askAIOpen ? 'open' : 'closed')

  useEffect(() => {
    if (askAIOpen) {
      setPhase('open')
    } else {
      setPhase(prev => (prev === 'open' ? 'closing' : 'closed'))
    }
  }, [askAIOpen])

  useEffect(() => {
    if (phase !== 'closing') return
    // Matches the 0.2s duration of both the scale-out and fade-out exit animations.
    const t = setTimeout(() => setPhase('closed'), 200)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => { if (askAIOpen) inputRef.current?.focus() }, [askAIOpen])

  const checkAIStatus = useCallback(async () => {
    try {
      const { configured } = await getAIStatus()
      setAiStatus(configured ? 'connected' : 'unconfigured')
    } catch {
      setAiStatus('error')
    }
  }, [])

  useEffect(() => {
    if (askAIOpen && aiStatus === null) checkAIStatus()
  }, [askAIOpen, aiStatus, checkAIStatus])

  const connectAI = async () => {
    const trimmed = apiKey.trim()
    if (!trimmed || connecting) return
    setConnecting(true)
    await window.electronAPI.settings.set({ openRouterApiKey: trimmed })
    try {
      const { configured } = await getAIStatus()
      setAiStatus(configured ? 'connected' : 'unconfigured')
      if (configured) toast.success('AI connected')
      else toast.error('Still not connected — check your key and try again')
    } catch {
      setAiStatus('error')
    }
    setConnecting(false)
  }

  useEffect(() => {
    if (!layoutMenuOpen) return
    const handler = (e) => {
      if (!layoutMenuRef.current?.contains(e.target)) setLayoutMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [layoutMenuOpen])

  const chooseLayout = (id) => {
    setAskAILayout(id)
    setLayoutMenuOpen(false)
  }

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior })
  }, [])

  useEffect(() => { scrollToBottom() }, [thread, loading, scrollToBottom])

  const handleScroll = () => {
    const el = scrollRef.current
    if (!el) return
    setShowJumpToBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 80)
  }

  const openNote = (id) => {
    setSelectedNote(id)
    closeAskAI()
  }

  const ask = async (q, baseThread = thread) => {
    const trimmed = q.trim()
    if (!trimmed || loading) return
    setQuestion('')
    setLoading(true)
    const candidates = rankNotesByRelevance(trimmed, activeNotes)
    let nextThread
    try {
      const streamingTurn = { question: trimmed, versions: [{ answer: '', sources: candidates, cited: [], feedback: null }], versionIndex: 0, streaming: true }
      setThread([...baseThread, streamingTurn])
      let accumulated = ''
      const { citedIds } = await askNotesStream(trimmed, candidates, toClockCounterClockwisePayload(baseThread), (token) => {
        accumulated += token
        setThread(prev => {
          const updated = [...prev]
          const last = { ...updated[updated.length - 1] }
          const versions = [...getVersions(last)]
          versions[last.versionIndex ?? 0] = { ...versions[last.versionIndex ?? 0], answer: accumulated }
          last.versions = versions
          updated[updated.length - 1] = last
          return updated
        })
      })
      const cited = candidates.filter(s => citedIds?.includes(s.id))
      nextThread = [...baseThread, { question: trimmed, versions: [{ answer: accumulated, sources: candidates, cited, feedback: null }], versionIndex: 0 }]
      setThread(nextThread)
    } catch (err) {
      nextThread = [...baseThread, { question: trimmed, error: err?.response?.data?.error || err.message || 'Something went wrong.' }]
      setThread(nextThread)
    } finally {
      setLoading(false)
    }
    if (nextThread) setClockCounterClockwise(saveConversation({ id: conversationId, thread: nextThread }))
  }

  const regenerate = async (index) => {
    if (loading) return
    const turn = thread[index]
    if (!turn) return
    const trimmed = turn.question
    const baseThread = thread.slice(0, index)
    setLoading(true)
    const candidates = rankNotesByRelevance(trimmed, activeNotes)
    let nextThread
    try {
      const existingVersions = turn.error ? [] : getVersions(turn)
      const newVersionIndex = existingVersions.length
      const streamingVersions = [...existingVersions, { answer: '', sources: candidates, cited: [], feedback: null }]
      setThread([...baseThread, { question: trimmed, versions: streamingVersions, versionIndex: newVersionIndex, streaming: true }])
      let accumulated = ''
      const { citedIds } = await askNotesStream(trimmed, candidates, toClockCounterClockwisePayload(baseThread), (token) => {
        accumulated += token
        setThread(prev => {
          const updated = [...prev]
          const last = { ...updated[updated.length - 1] }
          const versions = [...getVersions(last)]
          versions[newVersionIndex] = { ...versions[newVersionIndex], answer: accumulated }
          last.versions = versions
          updated[updated.length - 1] = last
          return updated
        })
      })
      const cited = candidates.filter(s => citedIds?.includes(s.id))
      const finalVersions = [...existingVersions, { answer: accumulated, sources: candidates, cited, feedback: null }]
      nextThread = [...baseThread, { question: trimmed, versions: finalVersions, versionIndex: newVersionIndex }]
      setThread(nextThread)
    } catch (err) {
      nextThread = [...baseThread, { question: trimmed, error: err?.response?.data?.error || err.message || 'Something went wrong.' }]
      setThread(nextThread)
    } finally {
      setLoading(false)
    }
    if (nextThread) setClockCounterClockwise(saveConversation({ id: conversationId, thread: nextThread }))
  }

  const submitEdit = (index, text) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const truncated = thread.slice(0, index)
    setThread(truncated)
    setEditingIndex(null)
    setEditingText('')
    ask(trimmed, truncated)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(question) }
    else if (e.key === 'Escape') closeAskAI()
  }

  const copyTranscript = () => {
    if (!thread.length) return
    navigator.clipboard?.writeText(
      thread.map(t => `Q: ${t.question}\n${t.error ? `(error) ${t.error}` : `A: ${toPlainText(getCurrentVersion(t).answer)}`}`).join('\n\n')
    ).then(() => {
      setTranscriptCopied(true)
      toast.success('Conversation copied')
      setTimeout(() => setTranscriptCopied(false), 1500)
    })
  }

  const copyAnswer = (index, text) => {
    navigator.clipboard?.writeText(toPlainText(text)).then(() => {
      setCopiedIndex(index)
      toast.success('Copied')
      setTimeout(() => setCopiedIndex(c => (c === index ? null : c)), 1500)
    })
  }

  const addToNote = (text) => {
    const html = markdownToHtml(text)
    if (selectedNoteId && notes[selectedNoteId]) {
      appendToNote(selectedNoteId, html)
      toast.success(`Added to "${notes[selectedNoteId].title || 'Untitled'}"`)
    } else {
      createNote({ title: 'From Ask your notes', content: html })
      toast.success('Added to a new note')
    }
  }

  const setFeedback = (index, value) => {
    let cleared = false
    setThread(prev => {
      const next = prev.map((t, i) => {
        if (i !== index || t.error) return t
        const versions = getVersions(t)
        const vi = Math.min(t.versionIndex ?? 0, versions.length - 1)
        const updatedVersions = versions.map((v, j) => {
          if (j !== vi) return v
          cleared = v.feedback === value
          return { ...v, feedback: cleared ? null : value }
        })
        return { question: t.question, versions: updatedVersions, versionIndex: vi }
      })
      setClockCounterClockwise(saveConversation({ id: conversationId, thread: next }))
      return next
    })
    if (!cleared) {
      if (value === 'up') toast.success('Thanks for the feedback!')
      else toast('Thanks — noted for improvement')
    }
  }

  const setVersionIndex = (index, vi) => {
    setThread(prev => {
      const next = prev.map((t, i) => {
        if (i !== index) return t
        const versions = getVersions(t)
        return { question: t.question, versions, versionIndex: Math.max(0, Math.min(vi, versions.length - 1)) }
      })
      setClockCounterClockwise(saveConversation({ id: conversationId, thread: next }))
      return next
    })
  }

  const newConversation = () => {
    setConversationId(uuidv4())
    setThread([])
    setQuestion('')
    setClockCounterClockwiseOpen(false)
    inputRef.current?.focus()
  }

  const openConversation = (conv) => {
    setConversationId(conv.id)
    setThread(conv.thread)
    setQuestion('')
    setClockCounterClockwiseOpen(false)
  }

  const removeConversation = (e, id) => {
    e.stopPropagation()
    setClockCounterClockwise(deleteConversation(id))
    if (id === conversationId) newConversation()
  }

  // ── Shared panel UI ────────────────────────────────────────────────────────
  const panel = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between h-12 pl-2 pr-2 border-b border-rule dark:border-gray-800 flex-shrink-0">
        <button
          onClick={() => setClockCounterClockwiseOpen(o => !o)}
          className="flex items-center gap-1.5 min-w-0 pl-2 pr-2 h-8 rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
        >
          {historyOpen
            ? <CaretLeft className="w-3.5 h-3.5 text-pencil dark:text-[#a8a399] flex-shrink-0" />
            : <Sparkle className="w-4 h-4 text-ai dark:text-ai-dark flex-shrink-0" weight="fill" />}
          <h2 className="text-[14px] font-semibold text-ink dark:text-[#ece8e1] truncate">
            {historyOpen ? 'History' : 'Ask your notes'}
          </h2>
          {!historyOpen && <CaretDown className="w-3 h-3 text-graphite dark:text-[#706b63] flex-shrink-0" />}
        </button>

        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button
            onClick={() => setClockCounterClockwiseOpen(o => !o)}
            className={`btn-icon ${historyOpen ? 'bg-gray-100 dark:bg-white/[0.08]' : ''}`}
            title="Conversation history"
            aria-label="Conversation history"
          >
            <ClockCounterClockwise className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
          </button>
          <button onClick={copyTranscript} disabled={!thread.length} className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed" title="Copy conversation" aria-label="Copy conversation">
            {transcriptCopied
              ? <Check className="w-4 h-4 text-[#3f7a4e]" />
              : <Copy className="w-4 h-4 text-pencil dark:text-[#a8a399]" />}
          </button>
          <button onClick={newConversation} disabled={!thread.length} className="btn-icon disabled:opacity-30 disabled:cursor-not-allowed" title="New conversation" aria-label="New conversation">
            <PlusCircle className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
          </button>

          {/* Layout switcher */}
          <div className="relative" ref={layoutMenuRef}>
            <button
              onClick={() => setLayoutMenuOpen(o => !o)}
              className={`btn-icon ${layoutMenuOpen ? 'bg-gray-100 dark:bg-white/[0.08]' : ''}`}
              title="Chat layout"
              aria-label="Chat layout"
            >
              {(() => { const L = LAYOUTS.find(l => l.id === layoutId) || LAYOUTS[0]; return <L.icon className="w-4 h-4 text-pencil dark:text-[#a8a399]" /> })()}
            </button>
            <AnimatePresence>
              {layoutMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.1 }}
                  className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-[10px] shadow-[0_8px_24px_rgba(28,26,23,0.12)] p-1 z-10"
                >
                  {LAYOUTS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => chooseLayout(id)}
                      className="w-full flex items-center gap-2.5 px-2.5 h-8 rounded-md text-[14px] text-ink dark:text-[#ece8e1] hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
                    >
                      <Icon className="w-4 h-4 text-pencil dark:text-[#a8a399] flex-shrink-0" />
                      <span className="flex-1 text-left">{label}</span>
                      {id === layoutId && <Check className="w-3.5 h-3.5 text-ai dark:text-ai-dark flex-shrink-0" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-px h-4 bg-rule dark:bg-gray-700 mx-1" />
          <button onClick={closeAskAI} className="btn-icon" title="Close" aria-label="Close">
            <X className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="relative flex-1 min-h-0">
        <AnimatePresence initial={false}>
          {historyOpen ? (
            <motion.div
              key="history"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.12 }}
              className="absolute inset-0 overflow-y-auto px-2.5 py-2.5"
            >
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-2 px-6">
                  <ChatCircleText className="w-7 h-7 text-graphite dark:text-[#706b63]" />
                  <p className="text-[14px] text-pencil dark:text-[#a8a399]">No past conversations yet</p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {history.map(conv => (
                    <button
                      key={conv.id}
                      onClick={() => openConversation(conv)}
                      className={`group w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-left transition-colors ${
                        conv.id === conversationId
                          ? 'bg-gray-100 dark:bg-white/[0.08]'
                          : 'hover:bg-gray-50 dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <ChatCircleText className="w-4 h-4 text-ai dark:text-ai-dark flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-medium text-ink dark:text-[#ece8e1] truncate">{truncate(conv.title, 56)}</p>
                        <p className="text-[13px] text-graphite dark:text-[#706b63]">
                          {formatDate(conv.updatedAt)} · {conv.thread.length} {conv.thread.length === 1 ? 'message' : 'messages'}
                        </p>
                      </div>
                      <button
                        onClick={(e) => removeConversation(e, conv.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-graphite hover:text-[#b4412f] hover:bg-[#b4412f]/10 transition-all flex-shrink-0"
                        title="Delete conversation"
                        aria-label="Delete conversation"
                      >
                        <Trash className="w-3.5 h-3.5" />
                      </button>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="conversation"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.12 }}
              className="absolute inset-0"
            >
              <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto px-4 py-4 space-y-5">
                {thread.length === 0 && !loading && (
                  <div className="h-full flex flex-col items-center justify-center text-center gap-3 px-4">
                    <div className="w-10 h-10 rounded-full bg-ai-wash dark:bg-ai-dark-wash flex items-center justify-center">
                      <Sparkle className="w-5 h-5 text-ai dark:text-ai-dark" weight="fill" />
                    </div>
                    <div>
                      <p className="text-[17px] leading-[24px] font-semibold text-ink dark:text-[#ece8e1]">Ask anything about your notes</p>
                      <p className="text-[14px] leading-[21px] text-pencil dark:text-[#a8a399] mt-1.5">
                        {aiStatus === 'unconfigured'
                          ? 'Connect an AI provider below to get started'
                          : "I'll search what you've written and answer with sources, cited like [1]"}
                      </p>
                    </div>
                  </div>
                )}

                {thread.map((turn, i) => (
                  <div key={i} className="space-y-2.5">
                    {editingIndex === i ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.97, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full"
                      >
                        <div className="rounded-[10px] overflow-hidden bg-white dark:bg-gray-800 border border-ai/40 dark:border-ai-dark/40 ring-2 ring-ai/10">
                          {/* Edit-mode label */}
                          <div className="flex items-center gap-1.5 px-4 pt-3 pb-1">
                            <PencilSimple className="w-3 h-3 text-ai dark:text-ai-dark flex-shrink-0" />
                            <span className="text-[11px] font-semibold tracking-widest uppercase text-ai dark:text-ai-dark select-none">
                              Editing
                            </span>
                          </div>

                          {/* Textarea */}
                          <textarea
                            autoFocus
                            value={editingText}
                            onChange={e => setEditingText(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitEdit(i, editingText) }
                              if (e.key === 'Escape') { setEditingIndex(null); setEditingText('') }
                            }}
                            className="w-full bg-transparent px-4 pb-3 pt-1.5 text-[14px] text-ink dark:text-[#ece8e1] outline-none resize-none leading-[22px]"
                            rows={Math.max(2, Math.min(6, (editingText.match(/\n/g) || []).length + 2))}
                          />

                          {/* Action bar */}
                          <div className="flex items-center justify-between px-3 py-2 border-t border-rule dark:border-gray-700">
                            <button
                              onClick={() => { setEditingIndex(null); setEditingText('') }}
                              className="text-[13px] font-medium text-pencil dark:text-[#a8a399] hover:text-ink dark:hover:text-[#ece8e1] px-2.5 h-7 rounded-md hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
                            >
                              Cancel
                            </button>
                            <div className="flex items-center gap-2.5">
                              <span className="text-[12px] text-graphite dark:text-[#706b63] select-none">Enter to send</span>
                              <button
                                onClick={() => submitEdit(i, editingText)}
                                disabled={!editingText.trim()}
                                className="flex items-center justify-center w-7 h-7 rounded-md bg-ai hover:bg-[#3d478c] dark:bg-ai-dark dark:hover:bg-[#b7bef2] dark:text-[#1a1917] disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors"
                                title="Send edit"
                                aria-label="Send edit"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="flex items-start gap-1.5 group">
                        <p className="flex-1 min-w-0 text-[14px] leading-[22px] font-semibold text-ink dark:text-[#ece8e1] whitespace-pre-wrap break-words">
                          {turn.question}
                        </p>
                        <button
                          onClick={() => { setEditingIndex(i); setEditingText(turn.question) }}
                          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 btn-icon !p-1 transition-opacity flex-shrink-0"
                          title="Edit message"
                          aria-label="Edit message"
                        >
                          <PencilSimple className="w-3.5 h-3.5 text-graphite dark:text-[#706b63]" />
                        </button>
                      </div>
                    )}
                    {turn.error ? (
                      <p className="text-[14px] leading-[21px] text-[#b4412f] dark:text-[#e07a68] border-l-2 border-[#b4412f] pl-3">{turn.error}</p>
                    ) : (() => {
                      const versions = getVersions(turn)
                      const vi = Math.min(turn.versionIndex ?? 0, versions.length - 1)
                      const current = versions[vi]
                      return (
                        <div className="space-y-2">
                          <AnswerText text={current.answer} sources={current.sources} onOpenNote={openNote} />
                          <div className="flex items-center gap-1 pt-0.5">
                            {versions.length > 1 && (
                              <div className="flex items-center gap-0.5 mr-1 px-1 h-7 rounded-md border border-rule dark:border-gray-700">
                                <button
                                  onClick={() => setVersionIndex(i, vi - 1)}
                                  disabled={vi === 0}
                                  className="flex items-center justify-center w-5 h-5 rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors"
                                  title="Previous response"
                                  aria-label="Previous response"
                                >
                                  <CaretLeft className="w-3 h-3 text-muted" />
                                </button>
                                <span className="text-[12px] text-muted select-none tabular-nums px-0.5">
                                  {vi + 1}/{versions.length}
                                </span>
                                <button
                                  onClick={() => setVersionIndex(i, vi + 1)}
                                  disabled={vi === versions.length - 1}
                                  className="flex items-center justify-center w-5 h-5 rounded disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors"
                                  title="Next response"
                                  aria-label="Next response"
                                >
                                  <CaretRight className="w-3 h-3 text-muted" />
                                </button>
                              </div>
                            )}
                            <button onClick={() => copyAnswer(i, current.answer)} className="btn-icon !w-7 !h-7" title="Copy answer" aria-label="Copy answer">
                              {copiedIndex === i
                                ? <Check className="w-3.5 h-3.5 text-[#3f7a4e]" />
                                : <Copy className="w-3.5 h-3.5 text-muted" />}
                            </button>
                            <button onClick={() => addToNote(current.answer)} className="btn-icon !w-7 !h-7" title="Add to note" aria-label="Add to note">
                              <Plus className="w-3.5 h-3.5 text-muted" />
                            </button>
                            <button
                              onClick={() => regenerate(i)}
                              disabled={loading}
                              className="btn-icon !w-7 !h-7 disabled:opacity-30 disabled:cursor-not-allowed"
                              title="Regenerate response"
                              aria-label="Regenerate response"
                            >
                              <ArrowClockwise className="w-3.5 h-3.5 text-muted" />
                            </button>
                            <div className="w-px h-4 bg-rule dark:bg-gray-700 mx-0.5" />
                            <button onClick={() => setFeedback(i, 'up')} className="btn-icon !w-7 !h-7" title="Good response" aria-label="Good response">
                              <ThumbsUp
                                className={`w-3.5 h-3.5 ${current.feedback === 'up' ? 'text-ai dark:text-ai-dark' : 'text-muted'}`}
                                weight={current.feedback === 'up' ? 'fill' : 'regular'}
                              />
                            </button>
                            <button onClick={() => setFeedback(i, 'down')} className="btn-icon !w-7 !h-7" title="Bad response" aria-label="Bad response">
                              <ThumbsDown
                                className={`w-3.5 h-3.5 ${current.feedback === 'down' ? 'text-ai dark:text-ai-dark' : 'text-muted'}`}
                                weight={current.feedback === 'down' ? 'fill' : 'regular'}
                              />
                            </button>
                          </div>
                          {current.cited?.length > 0 && (
                            <div className="border-l-2 border-ai/30 dark:border-ai-dark/30 pl-3 pt-0.5">
                              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-[#706b63] mb-0.5">Sources</p>
                              {current.cited.map((s, ci) => {
                                const n = (current.sources?.findIndex(x => x.id === s.id) ?? -1) + 1 || ci + 1
                                return (
                                  <button
                                    key={s.id}
                                    onClick={() => openNote(s.id)}
                                    className="group w-full flex items-center gap-2 h-7 text-left text-[14px] text-ink dark:text-[#ece8e1] hover:text-ai dark:hover:text-ai-dark transition-colors"
                                  >
                                    <span className="w-4 flex-shrink-0 text-[12px] font-semibold tabular-nums text-ai dark:text-ai-dark">{n}</span>
                                    <FileText className="w-3.5 h-3.5 flex-shrink-0 text-graphite dark:text-[#706b63] group-hover:text-ai dark:group-hover:text-ai-dark" />
                                    <span className="truncate">{s.title || 'Untitled'}</span>
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                ))}

                {loading && !thread.some(t => t.streaming) && (
                  <div className="flex items-center gap-2 text-[14px] text-pencil dark:text-[#a8a399]">
                    <svg className="w-4 h-4 animate-spin text-ai dark:text-ai-dark" viewBox="0 0 24 24" fill="none">
                      <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
                      <path d="M12 2a10 10 0 0 0-10 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.3"/>
                    </svg>
                    Searching your notes…
                  </div>
                )}
              </div>

              {showJumpToBottom && (
                <motion.button
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  onClick={() => scrollToBottom()}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 text-pencil dark:text-[#a8a399] flex items-center justify-center shadow-[0_4px_12px_rgba(28,26,23,0.12)] hover:text-ink dark:hover:text-[#ece8e1] transition-colors"
                  title="Jump to latest"
                  aria-label="Jump to latest"
                >
                  <CaretDown className="w-4 h-4" />
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Connect AI prompt — replaces suggestions + input when no key is configured */}
      {!historyOpen && aiStatus === 'unconfigured' && (
        <div className="px-4 pb-4 pt-2 flex-shrink-0">
          <div className="rounded-[10px] border border-rule dark:border-gray-700 border-l-2 border-l-ai dark:border-l-ai-dark bg-white dark:bg-gray-800 p-4 space-y-3.5">

            {/* Icon + heading */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-ai-wash dark:bg-ai-dark-wash flex items-center justify-center flex-shrink-0">
                <Sparkle className="w-4 h-4 text-ai dark:text-ai-dark" weight="fill" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-ink dark:text-[#ece8e1] leading-tight">Ask AI about your notes</p>
                <p className="text-[13px] text-pencil dark:text-[#a8a399] mt-0.5">
                  {electronService.isElectron
                    ? 'Add a free OpenRouter key to get started'
                    : 'Set OPENROUTER_API_KEY in the backend .env'}
                </p>
              </div>
            </div>

            {electronService.isElectron && (
              <>
                {/* API key input */}
                <div className="relative">
                  <input
                    type={apiKeyVisible ? 'text' : 'password'}
                    value={apiKey}
                    onChange={e => setApiKey(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') connectAI() }}
                    placeholder="sk-or-v1-..."
                    className="w-full text-[13px] pl-3 pr-9 h-9 rounded-md border border-rule dark:border-gray-700 bg-bench dark:bg-gray-900 outline-none focus:border-ai/60 focus:ring-2 focus:ring-ai/15 dark:focus:border-ai-dark/60 text-ink dark:text-[#ece8e1] font-mono placeholder:text-graphite transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setApiKeyVisible(v => !v)}
                    aria-label={apiKeyVisible ? 'Hide API key' : 'Show API key'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  >
                    {apiKeyVisible ? <EyeSlash className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Connect button */}
                <div className="flex justify-end">
                  <button
                    onClick={connectAI}
                    disabled={!apiKey.trim() || connecting}
                    className="px-3.5 h-8 text-[14px] font-medium bg-ai hover:bg-[#3d478c] dark:bg-ai-dark dark:hover:bg-[#b7bef2] dark:text-[#1a1917] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-md transition-colors"
                  >
                    {connecting ? 'Connecting…' : 'Connect'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Suggestion chips */}
      {!historyOpen && aiStatus !== 'unconfigured' && thread.length === 0 && (
        <div className="px-4 pb-2 flex-shrink-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-graphite dark:text-[#706b63] mb-1">Try asking</p>
          <div className="border-t border-rule dark:border-gray-800">
            {SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="group w-full flex items-center justify-between gap-2 h-9 border-b border-rule dark:border-gray-800 text-left text-[14px] text-ink dark:text-[#ece8e1] hover:text-ai dark:hover:text-ai-dark transition-colors"
              >
                <span className="truncate">{s}</span>
                <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-graphite dark:text-[#706b63] group-hover:text-ai dark:group-hover:text-ai-dark transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      {!historyOpen && aiStatus !== 'unconfigured' && (
        <div className="px-3 pb-3 pt-1.5 flex-shrink-0">
          <div className="flex items-end gap-2 rounded-[10px] border border-rule dark:border-gray-700 bg-white dark:bg-gray-800 pl-3 pr-1.5 py-1.5 focus-within:border-ai/60 focus-within:ring-2 focus-within:ring-ai/15 dark:focus-within:border-ai-dark/60 transition-all">
            <textarea
              ref={inputRef}
              value={question}
              onChange={e => setQuestion(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about your notes…"
              rows={1}
              className="flex-1 min-w-0 self-center bg-transparent outline-none resize-none py-1 text-[14px] leading-[20px] text-ink dark:text-[#ece8e1] placeholder:text-graphite dark:placeholder:text-[#706b63] max-h-24"
            />
            <button
              onClick={() => ask(question)}
              disabled={!question.trim() || loading}
              className="flex items-center justify-center w-7 h-7 rounded-md bg-ai hover:bg-[#3d478c] dark:bg-ai-dark dark:hover:bg-[#b7bef2] dark:text-[#1a1917] disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors flex-shrink-0"
              title="Send"
              aria-label="Send"
            >
              <ArrowUp className="w-4 h-4" weight="bold" />
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // ── Rendering ──────────────────────────────────────────────────────────────

  return (
    <>
      {/* Sidebar mode: portal panel into the GSAP-animated slot inside MainLayout.
          The slot's width animation (0 ↔ 384px) creates the "push content" effect.
          Fades in on mount and fades out on close (reverse of the open animation)
          so it doesn't pop abruptly while the slot expands/collapses. */}
      {phase !== 'closed' && layoutId === 'sidebar' && slotRef.current && createPortal(
        <div className={`bg-white dark:bg-gray-900 h-full flex flex-col overflow-hidden ${phase === 'closing' ? 'animate-fade-out' : 'animate-fade-in'}`}>
          {panel}
        </div>,
        slotRef.current
      )}

      {/* Floating mode: bottom-right card with a short fade-and-rise (CSS keyframes
          in index.css). Plain conditional render (no AnimatePresence) so switching
          back and forth always mounts/unmounts cleanly in both directions; the
          closing phase plays the reverse animation before unmounting. */}
      {phase !== 'closed' && layoutId === 'floating' && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <div className={`pointer-events-auto absolute right-3 bottom-3 w-[30rem] h-[34rem] max-h-[calc(100%-1.5rem)] flex flex-col ${phase === 'closing' ? 'animate-rise-out' : 'animate-rise-in'}`}>
            <div className="bg-white dark:bg-gray-900 border border-rule dark:border-gray-700 rounded-xl shadow-[0_16px_48px_rgba(28,26,23,0.18),0_2px_6px_rgba(28,26,23,0.08)] overflow-hidden flex flex-col h-full">
              {panel}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { X } from '@phosphor-icons/react'
import { useTheme } from '../hooks/useTheme'
import { markdownToHtml } from '../utils/markdownToHtml'

// Keep in sync with QUICK_CAPTURE_HEIGHT / QUICK_CAPTURE_MAX_HEIGHT in electron/main.js
const MIN_HEIGHT = 180
const MAX_HEIGHT = 480
const LINE_HEIGHT = 28

export default function QuickCapture() {
  useTheme()

  const [value, setValue] = useState('')
  const containerRef = useRef(null)
  const textareaRef = useRef(null)
  const headerRef = useRef(null)
  const footerRef = useRef(null)

  // Grows/shrinks the popup to fit the current text, animating both the
  // window (via IPC) and the page itself in lockstep.
  const resize = () => {
    const container = containerRef.current
    const textarea = textareaRef.current
    if (!container || !textarea) return

    textarea.style.height = '0px'
    const contentHeight = textarea.scrollHeight
    textarea.style.height = ''

    const chrome = (headerRef.current?.offsetHeight ?? 0) + (footerRef.current?.offsetHeight ?? 0)
    const target = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, chrome + contentHeight))

    gsap.to(container, {
      height: target,
      duration: 0.35,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: () => window.electronAPI?.quickCapture?.resize(container.getBoundingClientRect().height),
    })
  }

  const focus = () => {
    setValue('')
    if (containerRef.current) {
      gsap.killTweensOf(containerRef.current)
      gsap.set(containerRef.current, { height: MIN_HEIGHT })
    }
    window.electronAPI?.quickCapture?.resize(MIN_HEIGHT)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const submit = () => {
    const text = textareaRef.current?.value ?? ''
    if (text.trim()) {
      window.electronAPI?.quickCapture?.save(markdownToHtml(text))
    } else {
      window.electronAPI?.quickCapture?.close()
    }
    setValue('')
  }

  const discard = () => {
    setValue('')
    window.electronAPI?.quickCapture?.close()
  }

  useEffect(() => {
    focus()
    if (!window.electronAPI?.quickCapture) return

    const unsubShow = window.electronAPI.quickCapture.onShow(focus)
    const unsubDismiss = window.electronAPI.quickCapture.onDismiss(submit)

    return () => {
      unsubShow()
      unsubDismiss()
    }
  }, [])

  const handleChange = (e) => {
    setValue(e.target.value)
    resize()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      discard()
    }
  }

  const canSave = value.trim().length > 0

  return (
    <div
      ref={containerRef}
      className="w-screen flex flex-col rounded-xl overflow-hidden border border-rule dark:border-[#2e2c29] bg-white dark:bg-[#24221f]"
      style={{ height: MIN_HEIGHT }}
    >
      {/* Drag handle / title bar */}
      <div
        ref={headerRef}
        className="flex items-center justify-between h-9 pl-4 pr-1.5 cursor-grab active:cursor-grabbing select-none"
        style={{ WebkitAppRegion: 'drag' }}
      >
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-brown-600 dark:bg-brown-400" />
          <span className="text-[13px] font-semibold text-pencil dark:text-[#a8a399]">
            Quick capture
          </span>
        </div>
        <button
          onClick={discard}
          className="w-6 h-6 rounded-md flex items-center justify-center text-graphite dark:text-[#706b63] hover:text-ink dark:hover:text-[#ece8e1] hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
          style={{ WebkitAppRegion: 'no-drag' }}
          title="Close"
          aria-label="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Writing area */}
      <div className="relative flex-1 min-h-0">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Capture a quick note…"
          className="absolute inset-0 resize-none bg-transparent px-4 pt-0.5 pb-2 text-[16px] text-ink dark:text-[#ece8e1] caret-brown-600 dark:caret-brown-400 placeholder:text-graphite dark:placeholder:text-[#706b63] focus:outline-none overflow-y-auto"
          style={{ WebkitAppRegion: 'no-drag', userSelect: 'text', lineHeight: `${LINE_HEIGHT}px` }}
          autoFocus
        />
      </div>

      {/* Footer */}
      <div
        ref={footerRef}
        className="flex items-center justify-between gap-3 h-11 pl-4 pr-2 border-t border-rule dark:border-[#2e2c29] bg-bench dark:bg-[#1a1917] select-none"
      >
        <span className="text-[13px] text-graphite dark:text-[#706b63] truncate">
          Shift + Enter for a new line · Esc to dismiss
        </span>
        <button
          onClick={submit}
          disabled={!canSave}
          className="flex items-center gap-2 h-7 pl-3 pr-1.5 rounded-md bg-brown-600 hover:bg-brown-700 dark:bg-brown-400 dark:hover:bg-brown-300 text-white dark:text-[#1a1917] text-[14px] font-medium disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          Save
          <kbd className="h-[18px] px-1 rounded bg-white/20 dark:bg-black/15 font-sans text-[12px] leading-[18px]">Enter</kbd>
        </button>
      </div>
    </div>
  )
}

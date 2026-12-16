import { motion } from 'framer-motion'
import { Check, ArrowBendDownLeft, X, ArrowCounterClockwise, Sparkle, ThumbsUp, ThumbsDown } from '@phosphor-icons/react'

function FormattedText({ text }) {
  const lines = (text || '').split('\n')
  return (
    <div className="space-y-2">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />
        const isBullet = /^[-*•]\s/.test(line.trim())
        const clean    = line.replace(/^[-*•]\s/, '')
        const parts    = clean.split(/(\*\*\*[^*]+?\*\*\*|\*\*[^*]+?\*\*|\*[^*]+?\*)/g).map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**'))
            return <strong key={j} className="font-semibold">{part.slice(2,-2)}</strong>
          if (part.startsWith('*') && part.endsWith('*'))
            return <em key={j}>{part.slice(1,-1)}</em>
          return part
        })
        return isBullet ? (
          <div key={i} className="flex items-start gap-2.5">
            <span className="mt-[11px] w-1 h-1 rounded-full bg-pencil dark:bg-gray-500 flex-shrink-0" />
            <p className="text-[15px] leading-[25px] text-ink dark:text-[#ece8e1]">{parts}</p>
          </div>
        ) : (
          <p key={i} className="text-[15px] leading-[25px] text-ink dark:text-[#ece8e1]">{parts}</p>
        )
      })}
    </div>
  )
}

export default function AIResultPanel({
  result, actionLabel, x, y, editorRect,
  showReplace = true, showInsert = true,
  onReplace, onInsertBelow, onDiscard, onRetry
}) {
  const hasError = Boolean(result.error)
  // Align with the 680px writing column (40px side padding), see NoteEditor.
  const editorW    = editorRect?.width  || window.innerWidth
  const editorLeft = editorRect?.left   || 0
  const contentW   = Math.min(680 + 80, editorW)
  const paddedLeft = editorLeft + (editorW - contentW) / 2 + 40
  const paddedW    = contentW - 80
  const top        = Math.min(y + 8, window.innerHeight - 380)

  const primaryBtn   = 'h-7 flex items-center gap-1.5 px-3 rounded-md text-[13px] font-medium bg-ink hover:bg-[#33302b] dark:bg-gray-100 dark:hover:bg-white text-[#f2efea] dark:text-ink transition-colors'
  const secondaryBtn = 'h-7 flex items-center gap-1.5 px-3 rounded-md text-[13px] font-medium border border-gray-200 dark:border-gray-700 text-ink dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors'
  const iconBtn      = 'w-7 h-7 flex items-center justify-center rounded-md text-pencil dark:text-gray-400 hover:text-ink dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors'

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{    opacity: 0, y: 4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="fixed z-50"
      style={{ top, left: paddedLeft, width: paddedW }}
    >
      <div className={`flex flex-col gap-3 px-4 py-3.5 bg-white dark:bg-gray-800 rounded-[10px] border border-gray-200 dark:border-gray-700 border-l-2 shadow-[0_10px_30px_rgba(28,26,23,0.08)] ${
        hasError ? 'border-l-[#b4412f]' : 'border-l-ai dark:border-l-ai-dark'
      }`}>

        {hasError ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-[14px] font-semibold text-ink dark:text-gray-100">Couldn't complete {actionLabel.toLowerCase()}</p>
            <p className="text-[14px] leading-[20px] text-pencil dark:text-gray-400">
              Your text hasn't changed. {result.error}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <Sparkle className="w-3 h-3 text-ai dark:text-ai-dark flex-shrink-0" weight="fill" />
              <span className="text-[13px] font-medium text-ai dark:text-ai-dark">{actionLabel}</span>
            </div>
            <div className="max-h-60 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
              <FormattedText text={result.text} />
            </div>
          </>
        )}

        <div className="flex items-center gap-1.5 pt-0.5">
          {hasError ? (
            <>
              <button onMouseDown={e => { e.preventDefault(); onRetry() }} className={primaryBtn}>Try again</button>
              <button onMouseDown={e => { e.preventDefault(); onDiscard() }} className="h-7 px-3 rounded-md text-[13px] font-medium text-pencil dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors">Dismiss</button>
            </>
          ) : (
            <>
              {showReplace && (
                <button onMouseDown={e => { e.preventDefault(); onReplace() }} className={primaryBtn}>
                  <Check className="w-3 h-3" weight="bold" />
                  Replace
                </button>
              )}
              {showInsert && (
                <button onMouseDown={e => { e.preventDefault(); onInsertBelow() }} className={showReplace ? secondaryBtn : primaryBtn}>
                  <ArrowBendDownLeft className="w-3 h-3" />
                  Insert below
                </button>
              )}
              <div className="flex items-center gap-0.5 ml-auto">
                <button onMouseDown={e => { e.preventDefault(); onRetry() }} className={iconBtn} title="Retry" aria-label="Retry">
                  <ArrowCounterClockwise className="w-3.5 h-3.5" />
                </button>
                <button onMouseDown={e => { e.preventDefault(); onDiscard() }} className={iconBtn} title="Dismiss" aria-label="Dismiss">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  )
}

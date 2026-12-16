import { motion } from 'framer-motion'
import { Sparkle, Article, PencilSimple, TextT, ListBullets, ListChecks, ArrowsOutSimple, ArrowsInSimple } from '@phosphor-icons/react' // icons kept on AI_ACTIONS for other consumers

export const AI_ACTIONS = [
  // showReplace: result transforms selected text — replaces it in place
  // showInsert:  result is supplementary content — inserts below
  { id: 'summarize', label: 'Summarise',    icon: Article,         desc: 'Condense key points',    showReplace: false, showInsert: true  },
  { id: 'rewrite',   label: 'Rewrite',      icon: PencilSimple,    desc: 'Professional tone',      showReplace: true,  showInsert: true  },
  { id: 'grammar',   label: 'Fix grammar',  icon: TextT,           desc: 'Spelling & punctuation', showReplace: true,  showInsert: false },
  { id: 'bullets',   label: 'Turn into bullets', icon: ListBullets,     desc: 'Convert to list',        showReplace: true,  showInsert: false },
  { id: 'actions',   label: 'Action items', icon: ListChecks,      desc: 'Extract tasks',          showReplace: false, showInsert: true  },
  { id: 'expand',    label: 'Expand',       icon: ArrowsOutSimple, desc: 'Add more detail',        showReplace: true,  showInsert: false },
  { id: 'simplify',  label: 'Simplify',     icon: ArrowsInSimple,  desc: 'Make it clearer',        showReplace: true,  showInsert: false },
]

// Transforms (edit the selection) first, then additive actions (insert below).
const TRANSFORM_IDS = ['rewrite', 'grammar', 'simplify', 'expand', 'bullets']
const ADDITIVE_IDS  = ['summarize', 'actions']
const byId = id => AI_ACTIONS.find(a => a.id === id)

function ActionRow({ action, onSelect }) {
  const { id, label, desc, showReplace } = action
  return (
    <button
      onMouseDown={e => { e.preventDefault(); onSelect(id) }}
      className="w-full h-8 flex items-center gap-3 px-2.5 rounded-md text-left hover:bg-ai-wash dark:hover:bg-ai-dark-wash transition-colors"
    >
      <span className="flex-1 text-[14px] text-ink dark:text-gray-100">{label}</span>
      <span className="text-[13px] text-graphite dark:text-gray-500">{showReplace ? desc : 'Inserts below'}</span>
    </button>
  )
}

// Pure action picker — no async logic, just emits the chosen action
export default function AIActionMenu({ onSelect }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="w-[264px] p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-[10px] shadow-[0_10px_30px_rgba(28,26,23,0.10),0_1px_3px_rgba(28,26,23,0.08)]"
      role="menu"
    >
      <div className="flex items-center gap-2 px-2.5 pt-2 pb-1.5">
        <Sparkle className="w-3 h-3 text-ai dark:text-ai-dark" weight="fill" />
        <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-ai dark:text-ai-dark">Improve selection</span>
      </div>

      {TRANSFORM_IDS.map(id => <ActionRow key={id} action={byId(id)} onSelect={onSelect} />)}
      <div className="mx-1.5 my-1 border-t border-gray-200 dark:border-gray-700" />
      {ADDITIVE_IDS.map(id => <ActionRow key={id} action={byId(id)} onSelect={onSelect} />)}
    </motion.div>
  )
}

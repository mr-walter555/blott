// Note-count pill used beside sidebar rows and list headers.
//   neutral — quiet grey (most counts)
//   active  — solid walnut, the primary-button colour (the selected row)
//   danger  — soft madder red (Trash: something to clear)
const TONES = {
  neutral: 'bg-gray-200/80 text-pencil dark:bg-white/[0.08] dark:text-[#a8a399]',
  active:  'bg-brown-600 text-white dark:bg-brown-400 dark:text-gray-950',
  danger:  'bg-madder-wash text-madder dark:bg-madder-dark-wash dark:text-madder-dark',
}

export default function CountBadge({ count, tone = 'neutral', className = '' }) {
  if (!count) return null
  return (
    <span
      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[12px] font-semibold leading-none tabular-nums ${TONES[tone] || TONES.neutral} ${className}`}
    >
      {count > 999 ? '999+' : count}
    </span>
  )
}

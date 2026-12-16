import { MagnifyingGlass } from '@phosphor-icons/react'

// Compact search field used at the top of the list popovers/dialogs
// (notes list, Trash, workspace notes).
export default function ListSearch({ inputRef, value, onChange, placeholder }) {
  return (
    <div className="flex items-center gap-2 h-8 px-2.5 rounded-md border border-rule dark:border-gray-700 bg-bench dark:bg-gray-900 focus-within:border-brown-600/50 focus-within:ring-2 focus-within:ring-brown-600/15 dark:focus-within:border-brown-400/50 transition-all">
      <MagnifyingGlass className="w-3.5 h-3.5 text-graphite dark:text-[#706b63] flex-shrink-0" />
      <input
        ref={inputRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 min-w-0 text-[14px] outline-none bg-transparent text-ink dark:text-[#ece8e1] placeholder:text-graphite dark:placeholder:text-[#706b63]"
      />
    </div>
  )
}

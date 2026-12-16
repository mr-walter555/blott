import { Trash } from '@phosphor-icons/react'
import { motion } from 'framer-motion'
import { useFocusTrap } from '../../hooks/useFocusTrap'

export default function DeleteConfirmModal({ note, onConfirm, onCancel }) {
  const dialogRef = useFocusTrap()

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[60] bg-[#1c1a17]/30 dark:bg-black/55"
        onClick={onCancel}
      />
      <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 6 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-auto w-full max-w-[400px] mx-4 bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-xl shadow-[0_24px_64px_rgba(28,26,23,0.22),0_2px_8px_rgba(28,26,23,0.08)] overflow-hidden"
        >
          {/* Copy */}
          <div className="px-6 pt-5 pb-4">
            <h3 id="delete-confirm-title" className="text-[15px] font-semibold text-ink dark:text-[#ece8e1] mb-1.5">Delete permanently?</h3>
            <p className="text-[14px] leading-[21px] text-pencil dark:text-[#a8a399]">
              <span className="font-medium text-ink dark:text-[#ece8e1]">"{note.title || 'Untitled'}"</span> will be gone forever and cannot be recovered.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 px-6 pb-5">
            <button
              onClick={onCancel}
              className="h-8 px-3.5 text-[14px] rounded-md border border-rule dark:border-gray-700 text-ink dark:text-[#ece8e1] hover:bg-bench dark:hover:bg-white/[0.06] font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex items-center gap-1.5 h-8 px-3.5 text-[14px] rounded-md bg-[#b4412f] hover:bg-[#9c3727] active:bg-[#86301f] text-white font-medium transition-colors"
            >
              <Trash className="w-3.5 h-3.5" />
              Delete forever
            </button>
          </div>
        </motion.div>
      </div>
    </>
  )
}

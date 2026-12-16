import { motion } from 'framer-motion'
import { X, Sparkle } from '@phosphor-icons/react'
import { MODAL_BACKDROP, MODAL_CONTENT } from '../../utils/motionPresets'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { WHATS_NEW_ITEMS } from '../../utils/whatsNewContent'

export default function WhatsNewModal({ version, onClose }) {
  const dialogRef = useFocusTrap()

  return (
    <>
      <motion.div
        {...MODAL_BACKDROP}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-[#1c1a17]/25 dark:bg-black/50"
      />

      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
        <motion.div
          {...MODAL_CONTENT}
          className="pointer-events-auto w-full max-w-[440px]"
        >
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="whats-new-title" className="bg-white dark:bg-gray-800 border border-rule dark:border-gray-700 rounded-xl shadow-[0_24px_64px_rgba(28,26,23,0.22),0_2px_8px_rgba(28,26,23,0.08)] overflow-hidden">
            {/* Header */}
            <div className="relative px-6 pt-6 pb-5 border-b border-rule dark:border-gray-700">
              <button onClick={onClose} className="btn-icon absolute top-3 right-3" aria-label="Close">
                <X className="w-4 h-4 text-pencil dark:text-[#a8a399]" />
              </button>
              <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-brown-600 dark:text-brown-400 mb-1.5">
                <Sparkle className="w-3.5 h-3.5" weight="fill" />
                Release notes
              </p>
              <h2 id="whats-new-title" className="text-[23px] leading-[30px] font-semibold text-ink dark:text-[#ece8e1]">What's new in v{version}</h2>
              <p className="text-[14px] text-pencil dark:text-[#a8a399] mt-1">A couple of small improvements since your last update</p>
            </div>

            {/* Highlights */}
            <div className="px-6 py-4 space-y-4 max-h-[45vh] overflow-y-auto">
              {WHATS_NEW_ITEMS.map(({ icon: Icon, title, description, shortcut }, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-8 h-8 rounded-md bg-brown-100 dark:bg-brown-950 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-brown-600 dark:text-brown-400" />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-semibold text-ink dark:text-[#ece8e1]">{title}</p>
                      {shortcut && (
                        <kbd className="inline-flex items-center h-5 px-1.5 rounded border border-rule dark:border-gray-700 bg-bench dark:bg-gray-900 font-sans text-[12px] font-medium text-pencil dark:text-[#a8a399] flex-shrink-0">
                          {shortcut}
                        </kbd>
                      )}
                    </div>
                    <p className="text-[14px] leading-[21px] text-pencil dark:text-[#a8a399] mt-0.5">{description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="px-6 pb-5 pt-1 flex justify-end">
              <button
                onClick={onClose}
                className="h-8 px-4 rounded-md bg-ink hover:bg-[#33302b] dark:bg-[#ece8e1] dark:hover:bg-white text-white dark:text-[#1a1917] text-[14px] font-medium transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  )
}

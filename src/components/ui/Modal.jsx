import { useLanguage } from '../../i18n/useLanguage'
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export function Modal({ isOpen, onClose, title, subtitle, maxWidth = 'max-w-2xl', fullScreen = false, children }) {
  const { tr } = useLanguage()
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className={fullScreen ? 'fixed inset-0 z-50' : 'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6'}
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Dialog'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-navy/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className={fullScreen ? 'relative h-full w-full bg-softwhite dark:bg-navy overflow-hidden' : `relative w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-navy-soft border border-slate-200/80 dark:border-slate-700/70 shadow-2xl overflow-hidden`}
          >
            {!fullScreen && (title || onClose) && (
              <div className="relative z-10 bg-white dark:bg-navy-soft flex items-start justify-between gap-4 px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div>
                  {title && (
                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {subtitle}
                    </p>
                  )}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label={tr("Close modal")}
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}
            <div className={fullScreen ? 'h-full overflow-hidden' : 'relative z-0 overflow-y-auto px-5 sm:px-7 py-5 [clip-path:inset(0)]'}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

import { useLanguage } from '../../i18n/useLanguage'
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  fullScreen = false,
  bottomSheet = false,
  hideHeader = false,
  footer = null,
  children,
}) {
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
          className={
            fullScreen
              ? 'fixed inset-0 z-50'
              : `fixed inset-0 z-50 flex justify-center items-center p-3 sm:p-6 ${
                  bottomSheet ? 'max-[699px]:items-end max-[699px]:p-0' : ''
                }`
          }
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
            className={
              fullScreen
                ? 'relative h-full w-full overflow-hidden'
                : `relative w-full ${maxWidth} max-h-[92vh] flex flex-col rounded-3xl border-2 overflow-hidden ${
                    bottomSheet
                      ? 'max-[699px]:rounded-t-3xl max-[699px]:rounded-b-none max-[699px]:max-h-[92dvh] max-[699px]:border-b-0'
                      : ''
                  }`
            }
            style={{
              background: fullScreen ? 'var(--bg)' : 'var(--surface)',
              borderColor: fullScreen ? undefined : 'var(--line)',
              boxShadow: fullScreen ? undefined : '0 8px 0 rgba(0, 0, 0, 0.5)',
            }}
          >
            {!fullScreen && !hideHeader && (title || onClose) && (
              <div
                className="relative z-10 flex items-start justify-between gap-4 px-5 sm:px-7 py-4 sm:py-5 border-b shrink-0"
                style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
              >
                <div>
                  {title && (
                    <h3 className="font-display text-lg sm:text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                      {title}
                    </h3>
                  )}
                  {subtitle && (
                    <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {subtitle}
                    </p>
                  )}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-outline p-2 cursor-pointer"
                    aria-label={tr("Close modal")}
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}
            <div
              className={
                fullScreen
                  ? 'h-full overflow-hidden'
                  : 'relative z-0 flex-1 overflow-y-auto px-4 sm:px-6 py-4 [clip-path:inset(0)]'
              }
            >
              {children}
            </div>
            {!fullScreen && footer && (
              <div
                className="relative z-20 shrink-0 px-4 sm:px-6 py-3 border-t-2"
                style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

import { useLanguage } from '../../i18n/useLanguage'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function ToastContainer() {
  const { tr } = useLanguage()
  const { toasts, dismissToast } = useApp()

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'warning'
                ? AlertTriangle
                : Info
          const iconColor =
            toast.variant === 'success'
              ? 'var(--pink)'
              : toast.variant === 'warning'
                ? 'var(--yellow)'
                : 'var(--cream)'
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-start gap-3 rounded-2xl px-4 py-3 border-2"
              style={{
                background: 'var(--ink)',
                color: 'var(--cream)',
                borderColor: 'var(--cream)',
                boxShadow: '0 4px 0 rgba(0, 0, 0, 0.5)',
              }}
            >
              <Icon className="w-5 h-5 shrink-0 mt-0.5" style={{ color: iconColor }} />
              <p className="text-sm font-medium flex-1 leading-snug">{tr(toast.message)}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100 p-0.5 cursor-pointer"
                aria-label={tr("Dismiss notification")}
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

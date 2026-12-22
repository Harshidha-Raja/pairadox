import { useLanguage } from '../../i18n/useLanguage'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Building2, CheckCheck, HeartHandshake, MessageSquare, Sparkles, UserCheck, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatRelativeTime } from '../../services/format'

const TYPE_META = {
  match: { icon: Sparkles, bg: 'bg-cyan/15 text-ocean dark:text-cyan' },
  request: { icon: HeartHandshake, bg: 'bg-fire/15 text-fire' },
  message: { icon: MessageSquare, bg: 'bg-ocean/15 text-ocean dark:text-cyan' },
  room: { icon: Building2, bg: 'bg-aqua/15 text-teal-600 dark:text-aqua' },
  vacancy: { icon: Building2, bg: 'bg-gold/20 text-amber-700 dark:text-gold' },
  profile: { icon: UserCheck, bg: 'bg-lavender/20 text-lavender' },
}

export function NotificationDrawer() {
  const { tr, locale } = useLanguage()
  const {
    notifOpen,
    setNotifOpen,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = useApp()

  return (
    <AnimatePresence>
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={tr("Notification centre")}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setNotifOpen(false)}
            className="absolute inset-0 bg-navy/50 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative w-full max-w-md bg-white dark:bg-navy-soft border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col h-full"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5 text-ocean dark:text-cyan" />
                <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {tr("Notifications")}
                </h2>
                {unreadNotificationsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-fire text-white">
                    {unreadNotificationsCount} {tr("new")}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={tr("Close notifications")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean dark:text-cyan hover:underline cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" />
                  {tr("Mark all read")}
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-slate-500 dark:text-slate-400">
                  <Bell className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm font-medium">{tr("You're all caught up!")}</p>
                </div>
              ) : (
                notifications.map((n) => {
                  const meta = TYPE_META[n.type] || TYPE_META.match
                  const Icon = meta.icon
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id)
                        setNotifOpen(false)
                        if (n.route) navigate(n.route)
                      }}
                      className={`w-full text-left px-5 py-4 flex items-start gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer ${
                        !n.read ? 'bg-ocean/[0.04] dark:bg-cyan/[0.06]' : ''
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.bg}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {tr(n.title)}
                          </p>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-fire shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {tr(n.body)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          {tr(formatRelativeTime(n.timestamp, locale))}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

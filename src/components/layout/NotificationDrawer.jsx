import { useLanguage } from '../../i18n/useLanguage'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Building2, CheckCheck, HeartHandshake, MessageSquare, Sparkles, UserCheck, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatRelativeTime } from '../../services/format'

const TYPE_META = {
  match: { icon: Sparkles, style: { background: 'var(--pink-soft)', color: 'var(--pink)' } },
  request: { icon: HeartHandshake, style: { background: 'var(--pink-soft)', color: 'var(--pink-deep)' } },
  message: { icon: MessageSquare, style: { background: 'var(--yellow-soft)', color: 'var(--yellow)' } },
  room: { icon: Building2, style: { background: 'var(--surface-2)', color: 'var(--cream)' } },
  vacancy: { icon: Building2, style: { background: 'var(--yellow-soft)', color: 'var(--yellow)' } },
  profile: { icon: UserCheck, style: { background: 'var(--pink-soft)', color: 'var(--pink)' } },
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
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--line)' }}>
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5" style={{ color: 'var(--pink)' }} />
                <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
                  {tr("Notifications")}
                </h2>
                {unreadNotificationsCount > 0 && (
                  <span className="sticker-badge text-xs" style={{ '--tilt': '-2deg', background: 'var(--pink)', color: 'var(--ink)' }}>
                    {unreadNotificationsCount} {tr("new")}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-2 rounded-xl cursor-pointer"
                aria-label={tr("Close notifications")}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {notifications.length > 0 && (
              <div className="px-5 py-2.5 border-b flex justify-end" style={{ borderColor: 'var(--line)' }}>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--pink)' }}
                >
                  <CheckCheck className="w-4 h-4" />
                  {tr("Mark all read")}
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: 'var(--line)' }}>
              {notifications.length === 0 ? (
                <div className="p-10 text-center" style={{ color: 'var(--text-muted)' }}>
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
                      className="w-full text-left px-5 py-4 flex items-start gap-3 transition-colors cursor-pointer"
                      style={!n.read ? { background: 'var(--pink-soft)' } : undefined}
                    >
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={meta.style}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                            {tr(n.title)}
                          </p>
                          {!n.read && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--pink)' }} />}
                        </div>
                        <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                          {tr(n.body)}
                        </p>
                        <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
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

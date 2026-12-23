import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Building2,
  Calculator,
  Compass,
  Home,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { getFriendlyAuthError } from '../../lib/authHelpers'
import { DEMO_ACCOUNT_IDS } from '../../data/mockProfiles'
import { Avatar } from '../ui/Avatar'

export function MobileNav() {
  const { tr } = useLanguage()
  const {
    route,
    navigate,
    showToast,
    unreadMessagesCount,
    incomingRequestsCount,
    profiles,
    currentUser,
    switchDemoAccount,
    resetDemo,
  } = useApp()
  const { user, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    setMenuOpen(false)
    const { error } = await signOut()
    if (error) {
      showToast(getFriendlyAuthError(error), 'warning')
      return
    }
    showToast('You have been logged out.', 'info')
    navigate('auth')
  }

  const badge = unreadMessagesCount + incomingRequestsCount
  const demoAccounts = profiles.filter((p) => DEMO_ACCOUNT_IDS.includes(p.id))

  const tabs = [
    { id: 'landing', label: 'Home', icon: Home },
    { id: 'explore', label: 'Discover', icon: Compass },
    { id: 'rooms', label: 'Rooms', icon: Building2 },
    { id: 'messages', label: 'Chat', icon: MessageSquare, badge },
    { id: 'profile', label: 'Me', icon: User },
  ]

  const secondaryLinks = [
    { id: 'matches', label: 'Matches', icon: Sparkles },
    { id: 'requests', label: 'Requests', icon: MessageSquare },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'quiz', label: 'Lifestyle Quiz', icon: Sparkles },
    { id: 'compare', label: 'Compare Roommates', icon: Users },
    { id: 'calculator', label: 'Expense Calculator', icon: Calculator },
    { id: 'living', label: 'Living Together', icon: Home },
    { id: 'saved', label: 'Saved Items', icon: Bookmark },
    { id: 'auth', label: 'Login / Sign Up', icon: Lock },
    { id: 'settings', label: 'Settings & Privacy', icon: Settings },
    { id: 'moderation', label: 'Moderation', icon: ShieldAlert },
  ]

  return (
    <>
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-nav border-t border-slate-200/80 dark:border-slate-800"
        aria-label={tr("Mobile navigation")}
      >
        <div className="grid grid-cols-6 h-16 px-1">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = route === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  navigate(tab.id)
                }}
                className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
                style={{ color: active ? 'var(--pink)' : 'var(--text-muted)' }}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {tab.badge > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center border"
                      style={{ background: 'var(--pink)', color: 'var(--ink)', borderColor: 'var(--cream)' }}
                    >
                      {tab.badge}
                    </span>
                  )}
                </span>
                <span>{tr(tab.label)}</span>
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
            style={{ color: menuOpen ? 'var(--pink)' : 'var(--text-muted)' }}
            aria-label={tr("More features menu")}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            <span>{tr("More")}</span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              className="absolute inset-0 bg-navy/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative rounded-t-3xl bg-white dark:bg-navy-soft border-t border-slate-200 dark:border-slate-700 p-5 max-h-[82vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  {tr("All Pairadox Features")}
                </h3>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label={tr("Close menu")}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                {secondaryLinks.map((item) => {
                  const Icon = item.icon
                  if (item.id === 'auth' && user) {
                    return (
                      <button
                        key="logout"
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-sm font-semibold text-left border transition-colors cursor-pointer bg-slate-50 dark:bg-navy-card border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tr("Log out")}</span>
                      </button>
                    )
                  }
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMenuOpen(false)
                        navigate(item.id)
                      }}
                      className="flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-sm font-semibold text-left border-2 cursor-pointer"
                      style={
                        route === item.id
                          ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--pink)' }
                          : { background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{tr(item.label)}</span>
                    </button>
                  )
                })}
              </div>

              <div className="pt-3 border-t" style={{ borderColor: 'var(--line)' }}>
                <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                  {tr("Switch Demo Account")}
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {demoAccounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        switchDemoAccount(acc.id)
                        setMenuOpen(false)
                      }}
                      className="flex items-center gap-2 p-2 rounded-xl text-xs font-semibold border-2 cursor-pointer"
                      style={
                        acc.id === currentUser?.id
                          ? { borderColor: 'var(--pink)', background: 'var(--pink-soft)', color: 'var(--pink)' }
                          : { borderColor: 'var(--line)', color: 'var(--text-muted)' }
                      }
                    >
                      <Avatar profile={acc} size={24} showRing={false} />
                      <span className="truncate">{acc.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetDemo()
                    setMenuOpen(false)
                  }}
                  className="btn-outline w-full py-2.5 text-sm cursor-pointer"
                  style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
                >
                  <RotateCcw className="w-4 h-4" />
                  {tr("Reset Demo Data")}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}

import { useState, useRef, useEffect } from 'react'
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogIn,
  Moon,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sun,
  Users,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { DEMO_ACCOUNT_IDS } from '../../data/mockProfiles'
import { RoomSyncLogo } from '../ui/RoomSyncLogo'
import { Avatar } from '../ui/Avatar'

export function Navbar() {
  const {
    theme,
    toggleTheme,
    route,
    navigate,
    currentUser,
    profiles,
    isAuthenticated,
    unreadNotificationsCount,
    unreadMessagesCount,
    incomingRequestsCount,
    setNotifOpen,
    switchDemoAccount,
    resetDemo,
  } = useApp()

  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const navItems = [
    { id: 'landing', label: 'Home' },
    { id: 'explore', label: 'Explore' },
    { id: 'rooms', label: 'Find Rooms' },
    { id: 'how-it-works', label: 'How It Works', anchor: 'how-it-works' },
    { id: 'saved', label: 'Saved' },
    { id: 'messages', label: 'Messages', badge: unreadMessagesCount + incomingRequestsCount },
    { id: 'profile', label: 'Profile' },
  ]

  const demoAccounts = profiles.filter((p) => DEMO_ACCOUNT_IDS.includes(p.id))

  return (
    <header className="sticky top-0 z-40 glass-nav border-b border-slate-200/70 dark:border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="cursor-pointer rounded-xl focus-visible:outline-2"
          aria-label="RoomSync home"
        >
          <RoomSyncLogo size={32} />
        </button>

        {/* Desktop links */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive = !item.anchor && route === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  item.anchor ? navigate('landing', { anchor: item.anchor }) : navigate(item.id)
                }
                className={`relative px-3 py-1.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-ocean dark:text-cyan bg-ocean/10 dark:bg-cyan/10'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                }`}
              >
                {item.label}
                {item.badge > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-fire text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Quick workspace button */}
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-ocean dark:text-cyan" />
            <span>Dashboard</span>
          </button>

          {/* Notifications bell */}
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={`Notifications (${unreadNotificationsCount} unread)`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-sunset ring-2 ring-white dark:ring-navy" />
            )}
          </button>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-gold" /> : <Moon className="w-5 h-5 text-ocean" />}
          </button>

          {/* Demo account menu */}
          <div className="relative" ref={accountRef}>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => setAccountOpen((prev) => !prev)}
                className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-white dark:bg-navy-card border border-slate-200/80 dark:border-slate-700/80 hover:border-ocean/40 transition-colors cursor-pointer"
                aria-label="Open account menu"
              >
                <Avatar profile={currentUser} size={28} showRing={false} />
                <span className="hidden xl:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[90px] truncate">
                  {currentUser?.name?.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('auth')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold btn-fire cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}

            {accountOpen && isAuthenticated && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-navy-soft border border-slate-200 dark:border-slate-700 shadow-2xl p-2 z-50">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {currentUser?.name}
                    {currentUser?.isMinor && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-lavender/20 text-lavender">
                        Under-18
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {currentUser?.college} · Demo Mode
                  </p>
                </div>

                {/* Quick Tool Links */}
                <div className="py-1 border-b border-slate-100 dark:border-slate-800">
                  {[
                    { id: 'compare', label: 'Compare Roommates', icon: Users },
                    { id: 'calculator', label: 'Expense Calculator', icon: SlidersHorizontal },
                    { id: 'living', label: 'Living Together Tools', icon: LayoutDashboard },
                    { id: 'moderation', label: 'Moderation Queue', icon: Shield },
                    { id: 'settings', label: 'Settings & Privacy', icon: SlidersHorizontal },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAccountOpen(false)
                        navigate(item.id)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <item.icon className="w-4 h-4 text-slate-400" />
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Demo Account Switcher */}
                <div className="py-2">
                  <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Switch Demo Account
                  </p>
                  <div className="space-y-0.5">
                    {demoAccounts.map((acc) => {
                      const active = acc.id === currentUser?.id
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            switchDemoAccount(acc.id)
                            setAccountOpen(false)
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-ocean/10 text-ocean dark:text-cyan font-bold'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <Avatar profile={acc} size={24} showRing={false} />
                          <span className="flex-1 truncate">{acc.name}</span>
                          {acc.isMinor && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-lavender/15 text-lavender font-semibold">
                              &lt;18
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      resetDemo()
                      setAccountOpen(false)
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-fire hover:bg-fire/10 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false)
                      navigate('auth')
                    }}
                    className="flex-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Auth Screen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

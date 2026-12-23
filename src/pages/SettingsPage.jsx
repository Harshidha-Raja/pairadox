import { useAuth } from '../context/AuthContext'
import { getFriendlyAuthError } from '../lib/authHelpers'
import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import {
  AlertTriangle,
  Database,
  Flag,
  LogOut,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Trash2,
  UserCog,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { INTEGRATION_STATUS } from '../services/api'
import { Modal } from '../components/ui/Modal'

export function SettingsPage() {
  const { tr } = useLanguage()
  const {
    theme,
    toggleTheme,
    currentUser,
    profiles,
    blockedUserIds,
    unblockUser,
    accountSettings,
    updateSettings,
    submitReport,
    showToast,
    deleteAccountDemo,
    resetDemo,
    navigate,
  } = useApp()

  const { signOut } = useAuth()
  async function logout() {
    const { error } = await signOut()
    if (error) showToast(getFriendlyAuthError(error), 'warning')
    else navigate('auth')
  }

  const [problemText, setProblemText] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)

  const handleReportProblem = (e) => {
    e.preventDefault()
    if (!problemText.trim()) return
    submitReport({
      targetType: 'platform',
      targetId: 'general',
      targetTitle: 'Platform Feedback / Issue',
      reason: 'User-submitted problem report',
      details: problemText.trim(),
    })
    setProblemText('')
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">{tr("Settings")}</h1>
      </div>

      {/* Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => navigate('profile')}
          className="surface-card rounded-2xl p-4 flex items-center gap-3 text-left hover:border-ocean/40 cursor-pointer"
        >
          <UserCog className="w-5 h-5 text-ocean dark:text-cyan" />
          <div>
            <p className="font-bold text-sm text-slate-900 dark:text-white">{tr("Edit Profile")}</p>
            <p className="text-xs text-slate-500">{tr("Bio, budget, college")}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('quiz')}
          className="surface-card rounded-2xl p-4 flex items-center gap-3 text-left hover:border-fire/40 cursor-pointer"
        >
          <Flag className="w-5 h-5 text-fire" />
          <div>
            <p className="font-bold text-sm text-slate-900 dark:text-white">{tr("Edit Preferences")}</p>
            <p className="text-xs text-slate-500">{tr("15 lifestyle habits")}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('moderation')}
          className="surface-card rounded-2xl p-4 flex items-center gap-3 text-left hover:border-lavender/40 cursor-pointer"
        >
          <Shield className="w-5 h-5 text-lavender" />
          <div>
            <p className="font-bold text-sm text-slate-900 dark:text-white">{tr("Moderation Queue")}</p>
            <p className="text-xs text-slate-500">{tr("Review reports")}</p>
          </div>
        </button>
      </div>

      {/* Theme & Privacy Toggles */}
      <div className="surface-card rounded-3xl p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
          {tr("Visibility, Appearance & Notifications")}
        </h2>

        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">{tr("Theme Mode")}</p>
            <p className="text-xs text-slate-500">{tr("Switch between light and dark")}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-gold" /> : <Moon className="w-4 h-4 text-ocean" />}
            {tr(theme === 'dark' ? 'Cherry Cola' : 'Sticky Notes')}
          </button>
        </div>

        {[
          { key: 'isVisible', label: 'Account Visibility in Explore', desc: 'Hide your profile temporarily once you find a roommate.' },
          { key: 'matchAlerts', label: 'New Compatible Roommates Alerts', desc: 'Notify when someone matches ≥80% core habits.' },
          { key: 'messageAlerts', label: 'Incoming Messages & Requests', desc: 'Show badge counters in navigation.' },
          { key: 'vacancyAlerts', label: 'Saved Room Vacancy Updates', desc: 'Alert if a shortlisted room gets marked filled.' },
        ].map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800 last:border-b-0 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{tr(item.label)}</p>
              <p className="text-xs text-slate-500">{tr(item.desc)}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(accountSettings[item.key])}
              onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
              className="w-5 h-5 accent-ocean"
            />
          </label>
        ))}

        {currentUser?.isMinor && (
          <div className="rounded-2xl bg-lavender/15 border border-lavender/35 p-4 text-xs text-slate-800 dark:text-slate-100">
            <strong>{tr("Under-18 Guardian Flow Active:")}</strong> {tr("Unknown adults cannot message you directly, and Find Rooms filters strictly to guardian- or institution-approved accommodations.")}
          </div>
        )}
      </div>

      {/* Blocked Users */}
      <div className="surface-card rounded-3xl p-6 space-y-3">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
          {tr("Blocked Users (")}{blockedUserIds.length})
        </h2>
        {blockedUserIds.length === 0 ? (
          <p className="text-xs text-slate-500">{tr("You haven't blocked anyone.")}</p>
        ) : (
          <div className="space-y-2">
            {blockedUserIds.map((id) => {
              const p = profiles.find((u) => u.id === id)
              return (
                <div key={id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-navy-card text-sm">
                  <span className="font-semibold text-slate-800 dark:text-white">{p?.name || id}</span>
                  <button
                    type="button"
                    onClick={() => unblockUser(id)}
                    className="text-xs font-bold text-ocean dark:text-cyan hover:underline cursor-pointer"
                  >
                    {tr("Unblock")}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* API vs Demo Transparency Table */}
      <div className="surface-card rounded-3xl p-6 space-y-3">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-5 h-5 text-ocean dark:text-cyan" />
          {tr("Data Source Status (Demo Transparency)")}
        </h2>
        <p className="text-xs text-slate-500">
          {tr("Live Backend Connected:")} <strong>{tr(INTEGRATION_STATUS.isLiveBackendConnected ? 'Yes' : 'No (Frontend Demo Mode)')}</strong>
        </p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {INTEGRATION_STATUS.capabilities.map((cap) => (
            <div key={cap.feature} className="py-2 flex flex-wrap justify-between gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-200">{tr(cap.feature)}</span>
              <span className="text-slate-500 dark:text-slate-400">{tr(cap.source)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Report a Problem */}
      <form onSubmit={handleReportProblem} className="surface-card rounded-3xl p-6 space-y-3">
        <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">
          {tr("Report a Problem")}
        </h2>
        <textarea
          rows={3}
          value={problemText}
          onChange={(e) => setProblemText(e.target.value)}
          placeholder={tr("Describe a bug, privacy concern, or suspicious listing...")}
          className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm resize-none"
        />
        <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer">
          {tr("Submit Report")}
        </button>
      </form>

      {/* Danger / Session Zone */}
      <div className="surface-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-fire/12 text-fire hover:bg-fire/20 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> {tr("Reset Demo Data")}
          </button>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> {tr("Logout")}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-sunset/12 text-sunset hover:bg-sunset/20 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" /> {tr("Delete demo data")}
        </button>
      </div>

      <Modal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={tr("Confirm Account Deletion")}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-sunset/12 text-sunset text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{tr("This removes your local demo changes from")} <code>{tr("localStorage")}</code> {tr("and signs you out.")}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 cursor-pointer"
            >
              {tr("Cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmDeleteOpen(false)
                deleteAccountDemo()
                logout()
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sunset text-white cursor-pointer"
            >
              {tr("Yes, Delete Demo Account")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

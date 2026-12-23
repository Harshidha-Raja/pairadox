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
        <h1 className="display-title text-4xl sm:text-5xl mt-1" style={{ color: 'var(--text)' }}>
          <span className="hl">{tr("Settings")}</span>
        </h1>
      </div>

      {/* Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => navigate('profile')}
          className="paper-card p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <UserCog className="w-5 h-5" style={{ color: 'var(--pink)' }} />
          <div>
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>{tr("Edit Profile")}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Bio, budget, college")}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('quiz')}
          className="paper-card p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <Flag className="w-5 h-5" style={{ color: 'var(--yellow)' }} />
          <div>
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>{tr("Edit Preferences")}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("15 lifestyle habits")}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => navigate('moderation')}
          className="paper-card p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <Shield className="w-5 h-5" style={{ color: 'var(--pink)' }} />
          <div>
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>{tr("Moderation Queue")}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Review reports")}</p>
          </div>
        </button>
      </div>

      {/* Theme & Privacy Toggles */}
      <div className="paper-card p-6 space-y-4">
        <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
          {tr("Visibility, Appearance & Notifications")}
        </h2>

        <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: 'var(--line)' }}>
          <div>
            <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{tr("Theme Mode")}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Switch between light and dark")}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="btn-outline px-4 py-2 text-xs cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" style={{ color: 'var(--yellow)' }} /> : <Moon className="w-4 h-4" style={{ color: 'var(--pink)' }} />}
            {tr(theme === 'dark' ? 'Cherry Cola' : 'Sticky Notes')}
          </button>
        </div>

        {[
          { key: 'isVisible', label: 'Account Visibility in Explore', desc: 'Hide your profile temporarily once you find a roommate.' },
          { key: 'matchAlerts', label: 'New Compatible Roommates Alerts', desc: 'Notify when someone matches ≥80% core habits.' },
          { key: 'messageAlerts', label: 'Incoming Messages & Requests', desc: 'Show badge counters in navigation.' },
          { key: 'vacancyAlerts', label: 'Saved Room Vacancy Updates', desc: 'Alert if a shortlisted room gets marked filled.' },
        ].map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-4 py-2 border-b last:border-b-0 cursor-pointer" style={{ borderColor: 'var(--line)' }}>
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{tr(item.label)}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr(item.desc)}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(accountSettings[item.key])}
              onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
              className="w-5 h-5"
              style={{ accentColor: 'var(--pink)' }}
            />
          </label>
        ))}

        {currentUser?.isMinor && (
          <div className="rounded-2xl border-2 p-4 text-xs" style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }}>
            <strong>{tr("Under-18 Guardian Flow Active:")}</strong> {tr("Unknown adults cannot message you directly, and Find Rooms filters strictly to guardian- or institution-approved accommodations.")}
          </div>
        )}
      </div>

      {/* Blocked Users */}
      <div className="paper-card p-6 space-y-3">
        <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
          {tr("Blocked Users (")}{blockedUserIds.length})
        </h2>
        {blockedUserIds.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("You haven't blocked anyone.")}</p>
        ) : (
          <div className="space-y-2">
            {blockedUserIds.map((id) => {
              const p = profiles.find((u) => u.id === id)
              return (
                <div key={id} className="flex items-center justify-between p-3 rounded-xl border text-sm" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
                  <span className="font-semibold" style={{ color: 'var(--text)' }}>{p?.name || id}</span>
                  <button
                    type="button"
                    onClick={() => unblockUser(id)}
                    className="text-xs font-bold hover:underline cursor-pointer"
                    style={{ color: 'var(--pink)' }}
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
      <div className="paper-card p-6 space-y-3">
        <h2 className="font-display font-extrabold text-lg flex items-center gap-2" style={{ color: 'var(--text)' }}>
          <Database className="w-5 h-5" style={{ color: 'var(--pink)' }} />
          {tr("Data Source Status (Demo Transparency)")}
        </h2>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {tr("Live Backend Connected:")} <strong style={{ color: 'var(--text)' }}>{tr(INTEGRATION_STATUS.isLiveBackendConnected ? 'Yes' : 'No (Frontend Demo Mode)')}</strong>
        </p>
        <div className="divide-y text-xs" style={{ borderColor: 'var(--line)' }}>
          {INTEGRATION_STATUS.capabilities.map((cap) => (
            <div key={cap.feature} className="py-2 flex flex-wrap justify-between gap-2">
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{tr(cap.feature)}</span>
              <span style={{ color: 'var(--text-muted)' }}>{tr(cap.source)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Feedback & Feature Ideas */}
      <form onSubmit={handleReportProblem} className="paper-card p-6 space-y-3">
        <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
          {tr("Feedback & Feature Ideas")}
        </h2>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {tr("Tell us any features you’d love to see on Pairadox, or report a bug or concern.")}
        </p>
        <textarea
          rows={3}
          value={problemText}
          onChange={(e) => setProblemText(e.target.value)}
          placeholder={tr("Share a feature idea, bug, or privacy concern...")}
          className="w-full px-4 py-2.5 rounded-xl border-2 text-sm resize-none"
          style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
        />
        <button type="submit" className="btn-seal px-5 py-2.5 text-xs cursor-pointer">
          {tr("Send Feedback")}
        </button>
      </form>

      {/* Danger / Session Zone */}
      <div className="paper-card p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={resetDemo}
            className="btn-outline px-4 py-2 text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> {tr("Reset Demo Data")}
          </button>
          <button
            type="button"
            onClick={logout}
            className="btn-outline px-4 py-2 text-xs cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> {tr("Logout")}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="btn-outline px-4 py-2 text-xs cursor-pointer"
          style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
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
          <div className="flex items-start gap-3 p-3.5 rounded-2xl border-2 text-xs" style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)', color: 'var(--pink-deep)' }}>
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>{tr("This removes your local demo changes from")} <code>{tr("localStorage")}</code> {tr("and signs you out.")}</p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="btn-outline px-4 py-2 text-xs cursor-pointer"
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
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {tr("Yes, Delete Demo Account")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

import { getDetails, profileIssue } from './lib/profileDetails'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { AppProvider, useApp } from './context/AppContext'
import { useLanguage } from './i18n/useLanguage'
import { LoginHeader } from './components/layout/LoginHeader'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ErrorBoundary } from './components/auth/ErrorBoundary'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { isSupabaseConfigured, supabaseConfigError } from './lib/supabase'
import { Navbar } from './components/layout/Navbar'
import { MobileNav } from './components/layout/MobileNav'
import { NotificationDrawer } from './components/layout/NotificationDrawer'
import { InfoModal } from './components/layout/InfoModal'
import { Footer } from './components/layout/Footer'
import { ToastContainer } from './components/ui/ToastContainer'
import { LandingPage } from './pages/LandingPage'
import { AuthPage } from './pages/AuthPage'
import { ProfilePage } from './pages/ProfilePage'
import { QuizPage } from './pages/QuizPage'
import { MatchesPage } from './pages/MatchesPage'
import { RequestsPage } from './pages/RequestsPage'
import { DashboardPage } from './pages/DashboardPage'
import { ExplorePage } from './pages/ExplorePage'
import { ComparePage } from './pages/ComparePage'
import { lazy, Suspense, useState } from 'react'
import { CalculatorPage } from './pages/CalculatorPage'
import { MessagesPage } from './pages/MessagesPage'
import { LivingPage } from './pages/LivingPage'
import { SavedPage } from './pages/SavedPage'
import { SettingsPage } from './pages/SettingsPage'
import { ModerationPage } from './pages/ModerationPage'

const RoomsPage = lazy(() => import('./pages/RoomsPage').then(module => ({ default: module.RoomsPage })))
const MyListingsPage = lazy(() => import('./pages/MyListingsPage').then(module => ({ default: module.MyListingsPage })))
const AdminListingsPage = lazy(() => import('./pages/AdminListingsPage').then(module => ({ default: module.AdminListingsPage })))
const SubmitPropertyPage = lazy(() => import('./pages/SubmitPropertyPage').then(module => ({ default: module.SubmitPropertyPage })))
const SharedListingPreview = lazy(() => import('./components/rooms/SharedListingPreview').then(module => ({ default: module.SharedListingPreview })))

function PageRouter() {
  const { tr } = useLanguage()
  const { route, currentUser } = useApp()

  const pages = {
    landing: LandingPage,
    auth: LandingPage,
    profile: ProfilePage,
    quiz: QuizPage,
    matches: MatchesPage,
    requests: RequestsPage,
    dashboard: DashboardPage,
    explore: ExplorePage,
    compare: ComparePage,
    rooms: RoomsPage,
    'my-listings': MyListingsPage,
    'admin-listings': AdminListingsPage,
    'admin/listings': AdminListingsPage,
    submit: SubmitPropertyPage,
    'list-property': SubmitPropertyPage,
    calculator: CalculatorPage,
    messages: MessagesPage,
    living: LivingPage,
    saved: SavedPage,
    settings: SettingsPage,
    moderation: ModerationPage,
  }

  const protectedRoutes = new Set(['quiz', 'matches', 'requests', 'messages', 'my-listings', 'admin-listings', 'admin/listings'])
  const ActivePage = pages[route] || LandingPage

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={route}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="flex-1"
      >
        <Suspense fallback={<p className="p-8 text-center">{tr('Loading rooms…')}</p>}>
          {protectedRoutes.has(route) ? (
            <ProtectedRoute>
              <ActivePage key={currentUser.id} />
            </ProtectedRoute>
          ) : (
            <ActivePage key={currentUser.id} />
          )}
        </Suspense>
      </motion.main>
    </AnimatePresence>
  )
}

function SetNewPasswordView() {
  const { tr } = useLanguage()
  const { updatePassword } = useAuth()
  const { showToast, navigate } = useApp()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSaving(true)
    const { error: updateErr } = await updatePassword(newPassword)
    setSaving(false)
    if (updateErr) {
      setError(updateErr.message || 'Could not update your password. Please try again.')
      return
    }
    showToast('Password updated!', 'success')
    navigate('landing')
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <form onSubmit={handleSave} className="paper-card p-6 sm:p-8 space-y-4">
        <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
          {tr('Set a new')} <span className="hl">{tr('password')}</span>
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {tr('Choose a strong password (minimum 8 characters).')}
        </p>
        <div>
          <label htmlFor="recover-pass" className="block text-xs font-bold mb-1">{tr('New password')}</label>
          <input
            id="recover-pass"
            type="password"
            minLength={8}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border-2 text-sm"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
          />
        </div>
        <div>
          <label htmlFor="recover-confirm" className="block text-xs font-bold mb-1">{tr('Confirm password')}</label>
          <input
            id="recover-confirm"
            type="password"
            minLength={8}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border-2 text-sm"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs font-bold" style={{ color: 'var(--pink-deep)' }}>
            {tr(error)}
          </p>
        )}
        <button type="submit" disabled={saving} className="btn-seal w-full py-3 text-sm cursor-pointer">
          {tr(saving ? 'Saving...' : 'Update password')}
        </button>
      </form>
    </div>
  )
}

function SessionView() {
  const { user, profile, authLoading, profileLoading, passwordRecovery } = useAuth()
  const { navigate, route } = useApp()
  const { tr } = useLanguage()
  // Track mandatory first-time fridge onboarding so auto-saving sticker #1 doesn't exit early.
  const [onboardingQuizFor, setOnboardingQuizFor] = useState(null)

  // Public invite-only landlord/broker submission route (no SRM login required).
  if (route === 'submit' || route === 'list-property') {
    return (
      <>
        <LoginHeader />
        <main className="flex-1">
          <Suspense fallback={<p className="p-8 text-center">{tr('Loading form…')}</p>}>
            <SubmitPropertyPage />
          </Suspense>
        </main>
      </>
    )
  }

  if (authLoading || profileLoading) return <p role="status" className="p-8 text-center">{tr('Checking your login session…')}</p>
  if (!user) {
    const hasSharedRoom =
      route === 'rooms' &&
      typeof window !== 'undefined' &&
      window.location.hash.includes('room=')
    if (hasSharedRoom) {
      return (
        <>
          <LoginHeader />
          <main className="flex-1">
            <Suspense fallback={<p className="p-8 text-center">{tr('Loading listing…')}</p>}>
              <SharedListingPreview />
            </Suspense>
          </main>
        </>
      )
    }
    return (
      <>
        <LoginHeader />
        {!isSupabaseConfigured && <p role="alert" className="px-5 py-2 text-center text-sm text-sunset">{tr(supabaseConfigError)}</p>}
        <main className="flex-1"><AuthPage /></main>
      </>
    )
  }

  if (passwordRecovery) {
    return (
      <>
        <LoginHeader />
        <main className="flex-1"><SetNewPasswordView /></main>
      </>
    )
  }

  // First-time users only: must build profile once, then complete the fridge quiz once.
  const needsProfile = Boolean(profileIssue(getDetails(user)))
  if (needsProfile) {
    return (
      <>
        <LoginHeader />
        <main className="flex-1">
          <ProfilePage
            key={user.id}
            onComplete={() => {
              if (!profile?.stickers?.length) setOnboardingQuizFor(user.id)
              else navigate('landing')
            }}
          />
        </main>
      </>
    )
  }

  if (onboardingQuizFor === user.id) {
    return (
      <>
        <LoginHeader />
        <main className="flex-1">
          <QuizPage
            key={user.id}
            onComplete={() => {
              setOnboardingQuizFor(null)
              navigate('matches')
            }}
          />
        </main>
      </>
    )
  }

  return (
    <>
      <Navbar />
      <PageRouter key={user.id} />
      <MobileNav />
      <NotificationDrawer />
    </>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <AppProvider>
            <div className="min-h-svh flex flex-col bg-softwhite dark:bg-navy text-slate-900 dark:text-slate-100">
              <SessionView />
              <Footer />
              <InfoModal />
              <ToastContainer />
            </div>
          </AppProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}

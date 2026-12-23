import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Mail, UserRound } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import {
  getFriendlyAuthError,
  validateLoginForm,
  validateSignUpForm,
} from '../lib/authHelpers'

export function AuthPage() {
  const { tr } = useLanguage()
  const { navigate, showToast } = useApp()
  const { signUp, signIn } = useAuth()

  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [showPass, setShowPass] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
  })

  function switchMode(nextMode) {
    setMode(nextMode)
    setError('')
    setSuccessMessage('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    // 1. Validate inputs on the frontend before calling Supabase
    const validationError =
      mode === 'signup' ? validateSignUpForm(form) : validateLoginForm(form)

    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)

    try {
      if (mode === 'signup') {
        // 2a. Create a new Supabase account with display_name stored in user metadata
        const { error: signUpError } = await signUp({
          displayName: form.displayName,
          email: form.email,
          password: form.password,
        })

        if (signUpError) {
          setError(getFriendlyAuthError(signUpError))
          return
        }

        setSuccessMessage('Check your email to confirm your account.')
        setForm((prev) => ({ ...prev, password: '' }))
        showToast('Account created! Check your email to confirm.', 'success')
        return
      }

      // 2b. Sign in with email and password
      const { error: signInError } = await signIn({
        email: form.email,
        password: form.password,
      })

      if (signInError) {
        setError(getFriendlyAuthError(signInError))
        return
      }

      navigate('profile')
    } catch (unexpectedError) {
      setError(getFriendlyAuthError(unexpectedError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="paper-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <aside className="auth-art lg:col-span-5">
          <h1 className="display-title text-4xl sm:text-5xl">
            {mode === 'signup' ? (
              <>{tr("Create an")} <span className="hl">{tr("account")}</span></>
            ) : (
              <>{tr("Welcome")} <span className="hl">{tr("back")}</span></>
            )}
          </h1>
          <p>
            {tr(mode === 'signup'
              ? 'Sign up with your @srmist.edu.in email to verify your student account.'
              : 'Sign in with your SRM email and password to pick your stickers and matches.')}
          </p>
          <img src="/flatmates.png" alt="" />
        </aside>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-navy-card w-fit">
            {[
              { id: 'login', label: 'Login' },
              { id: 'signup', label: 'Sign Up' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => switchMode(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  mode === t.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tr(t.label)}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {tr("Display Name")}
                </label>
                <div className="relative">
                  <UserRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-display-name"
                    type="text"
                    autoComplete="name"
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    placeholder={tr("e.g. Aarav Nair")}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {tr("SRM Email Address")}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@srmist.edu.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                {tr("Password")}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={tr("Minimum 8 characters")}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={tr(showPass ? 'Hide password' : 'Show password')}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {successMessage && (
              <div
                role="status"
                className="rounded-2xl border-2 p-3.5 text-xs font-semibold flex items-center gap-2"
                style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--pink)' }} />
                <span>{tr(successMessage)}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border-2 px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2"
                style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)', color: 'var(--pink-deep)' }}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{tr(error)}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-seal w-full py-3 text-sm cursor-pointer"
            >
              {tr(submitting
                ? mode === 'signup'
                  ? 'Creating account...'
                  : 'Signing in...'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Sign in')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

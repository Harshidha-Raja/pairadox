import { useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Mail, ShieldAlert, UserCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DEMO_ACCOUNT_IDS } from '../data/mockProfiles'
import { COLLEGES } from '../data/quizQuestions'
import { FlameMascot2D, WaterMascot2D } from '../components/visuals/Mascots2D'
import { Avatar } from '../components/ui/Avatar'

export function AuthPage() {
  const { profiles, switchDemoAccount, loginDemo, signUpDemo, navigate, showToast } = useApp()
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'verify' | 'forgot'
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [verifyOtp, setVerifyOtp] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    college: COLLEGES?.[0] || 'SRM IST Kattankulathur',
    age: 19,
  })

  const demoAccounts = profiles.filter((p) => DEMO_ACCOUNT_IDS.includes(p.id))

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (mode === 'forgot') {
      if (!form.email.includes('@')) {
        setError('Please enter a valid email address.')
        return
      }
      setResetSent(true)
      showToast('Demo password reset link preview triggered (no email sent).', 'info')
      return
    }

    if (mode === 'verify') {
      if (verifyOtp.trim().length < 4) {
        setError('Enter any 4–6 digit sample code to preview the verification step.')
        return
      }
      showToast('Demo UI completed — account stays marked "Unverified (Demo)" until a live backend confirms.', 'warning')
      navigate('profile')
      return
    }

    if (!form.email.includes('@')) {
      setError('Enter a valid college email address (e.g. name@srmist.edu.in).')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    if (mode === 'signup') {
      if (form.name.trim().length < 2) {
        setError('Please enter your display name.')
        return
      }
      signUpDemo({
        name: form.name,
        email: form.email,
        college: form.college,
        age: form.age,
      })
      return
    }

    loginDemo(form.email)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="surface-card rounded-[2rem] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Mascots Split Panel */}
        <div className="lg:col-span-5 relative p-8 sm:p-10 bg-gradient-to-br from-orange-50 via-white to-sky-50 dark:from-[#1b1828] dark:via-navy-soft dark:to-[#0f2342] flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-slate-200/70 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-ocean dark:text-cyan">
              Safe Student Access
            </span>
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-2 leading-tight">
              Meet your opposite energy,{' '}
              <span className="balance-text">safely.</span>
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Sign in with a fictional demo account to explore matching, chat requests, room listings, and under-18 guardian-managed flows.
            </p>
          </div>

          <div className="flex items-end justify-center gap-3 py-4">
            <FlameMascot2D size={116} mood={mode === 'signup' ? 'excited' : 'happy'} className="animate-float-slow" />
            <WaterMascot2D size={116} mood={mode === 'verify' ? 'curious' : 'happy'} className="animate-float-alt" />
          </div>

          <div className="rounded-2xl bg-white/80 dark:bg-navy-card/80 border border-slate-200/70 dark:border-slate-700 p-3.5 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-fire shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Honest Verification:</strong> RoomSync never shows a genuine verified badge unless confirmed by a live backend server.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-navy-card w-fit">
            {[
              { id: 'login', label: 'Login' },
              { id: 'signup', label: 'Sign Up' },
              { id: 'verify', label: 'College Email Check' },
              { id: 'forgot', label: 'Forgot Password' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id)
                  setError('')
                  setResetSent(false)
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  mode === t.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Aarav Nair"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Age</label>
                  <input
                    type="number"
                    min={15}
                    max={35}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && Number(form.age) < 18 && (
              <div className="rounded-2xl bg-lavender/15 border border-lavender/35 p-3.5 text-xs text-slate-800 dark:text-slate-100 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-lavender shrink-0 mt-0.5" />
                <span>
                  Because you entered under 18, your profile will automatically use <strong>institution- or guardian-managed accommodation</strong> flows and block direct messaging with unknown adults.
                </span>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">College / Institution</label>
                <select
                  value={form.college}
                  onChange={(e) => setForm({ ...form, college: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {['SRM IST Kattankulathur', 'SRM Medical College', 'VIT Chennai (Nearby)', 'B.S. Abdur Rahman Crescent', 'Tagore Engineering College'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}

            {mode !== 'verify' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  College Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@srmist.edu.in"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'verify' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-ocean/10 border border-ocean/20 p-4 text-xs text-slate-700 dark:text-slate-200 space-y-1">
                  <p className="font-bold text-ocean dark:text-cyan">College Email Verification Preview</p>
                  <p>Status: <strong>Unverified — awaiting live backend confirmation</strong>.</p>
                  <p>Enter any sample 4–6 digit OTP below to preview the verification screen. No genuine badge is displayed in demo mode.</p>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={verifyOtp}
                  onChange={(e) => setVerifyOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit demo OTP (e.g. 204810)"
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm tracking-widest text-center font-bold"
                />
              </div>
            )}

            {mode === 'forgot' && resetSent && (
              <div className="rounded-2xl bg-aqua/15 border border-aqua/35 p-3.5 text-xs text-teal-800 dark:text-aqua flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Reset preview completed for {form.email}. No real email is sent in demo mode.</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-sunset/12 border border-sunset/30 px-3.5 py-2.5 text-xs font-semibold text-sunset flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl font-bold text-sm btn-fire cursor-pointer"
            >
              {mode === 'login'
                ? 'Continue to Dashboard (Demo)'
                : mode === 'signup'
                  ? 'Create Student Profile (Demo)'
                  : mode === 'verify'
                    ? 'Submit Verification Preview'
                    : 'Send Reset Preview'}
            </button>
          </form>

          {/* Demo Account Selection */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Or jump in with a demo account
              </p>
              <span className="text-[11px] font-semibold text-ocean dark:text-cyan">Instant switch</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    switchDemoAccount(acc.id)
                    navigate('dashboard')
                  }}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700 hover:border-ocean/50 hover:bg-ocean/[0.03] transition-all text-left cursor-pointer"
                >
                  <Avatar profile={acc} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      {acc.name}
                      {acc.isMinor && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-lavender/20 text-lavender">
                          &lt;18
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {acc.element === 'fire' ? '🔥 Fire vibe' : '💧 Water vibe'} · {acc.locality}
                    </p>
                  </div>
                  <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

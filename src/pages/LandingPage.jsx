import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  HeartHandshake,
  Home,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Waves,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { HeroScene3D } from '../components/visuals/HeroScene3D'
import { FlameMascot2D, WaterMascot2D } from '../components/visuals/Mascots2D'
import { CompatibilityRing } from '../components/ui/CompatibilityRing'
import { parseSmartSearchQuery } from '../services/smartSearch'

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Create your profile',
    desc: 'Share your college, preferred area, INR budget, move-in window, and hobbies in minutes.',
    icon: UserPlus,
    accent: 'fire',
    chip: 'Privacy-safe profile',
  },
  {
    step: '02',
    title: 'Tell us about your lifestyle',
    desc: 'Complete 13 bite-sized prompts covering sleep, cleanliness, guests, AC, and groceries.',
    icon: Sparkles,
    accent: 'gold',
    chip: 'Flexible · Important · Must-have',
  },
  {
    step: '03',
    title: 'Discover compatible roommates',
    desc: 'See explainable compatibility rings (5 core categories × 20 pts) with honest conflict insights.',
    icon: Compass,
    accent: 'ocean',
    chip: 'Side-by-side comparison',
  },
  {
    step: '04',
    title: 'Connect and plan your shared space',
    desc: 'Unlock chat after mutual acceptance, calculate rent splits, and organize chores together.',
    icon: HeartHandshake,
    accent: 'aqua',
    chip: 'Living Together suite',
  },
]

export function LandingPage() {
  const { navigate, theme } = useApp()
  const heroRef = useRef(null)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [heroQuery, setHeroQuery] = useState('')

  useEffect(() => {
    const onScroll = () => {
      if (!heroRef.current) return
      const rect = heroRef.current.getBoundingClientRect()
      const total = Math.max(1, rect.height * 0.85)
      const progress = Math.max(0, Math.min(1, -rect.top / total))
      setScrollProgress(progress)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleQuickSmartSearch = (e) => {
    e.preventDefault()
    if (!heroQuery.trim()) {
      navigate('explore')
      return
    }
    navigate('explore', { smartQuery: heroQuery.trim() })
  }

  const parsedPreview = heroQuery.trim() ? parseSmartSearchQuery(heroQuery) : null

  return (
    <div className="relative overflow-x-clip">
      {/* SECTION 1 — FULL-SCREEN HERO */}
      <section
        ref={heroRef}
        className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-center overflow-hidden"
      >
        {/* Subtle left warm & right cool atmospheric aura (70% neutral maintained) */}
        <div className="pointer-events-none absolute -left-24 top-16 w-[380px] h-[380px] rounded-full bg-fire/12 dark:bg-fire/18 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-20 w-[400px] h-[400px] rounded-full bg-cyan/14 dark:bg-ocean/22 blur-3xl" />
        <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-0 w-[620px] h-[220px] rounded-full bg-lavender/10 blur-3xl" />

        {/* Subtle orange sparks (left) & blue bubbles (right) */}
        <div className="pointer-events-none hidden sm:block absolute inset-y-0 left-4 w-24 overflow-hidden" aria-hidden="true">
          {[18, 42, 68, 84].map((topPct, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-gold/70"
              style={{
                width: 6 + (i % 2) * 4,
                height: 6 + (i % 2) * 4,
                left: 10 + i * 16,
                top: `${topPct}%`,
                animation: `sparkRise ${5 + i * 1.1}s ease-in-out ${i * 0.8}s infinite`,
              }}
            />
          ))}
        </div>
        <div className="pointer-events-none hidden sm:block absolute inset-y-0 right-4 w-24 overflow-hidden" aria-hidden="true">
          {[22, 48, 70, 86].map((topPct, i) => (
            <span
              key={i}
              className="absolute rounded-full border border-cyan/55 bg-cyan/15"
              style={{
                width: 9 + (i % 3) * 5,
                height: 9 + (i % 3) * 5,
                right: 10 + i * 14,
                top: `${topPct}%`,
                animation: `bubbleRise ${5.5 + i * 1.2}s ease-in-out ${i * 0.7}s infinite`,
              }}
            />
          ))}
        </div>

        <div className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 pt-8 pb-12 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="lg:col-span-5 space-y-6 text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-navy-card border border-slate-200/80 dark:border-slate-700/80 shadow-sm text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Flame className="w-3.5 h-3.5 text-fire" />
              <span>Energy meets calm</span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <Waves className="w-3.5 h-3.5 text-ocean dark:text-cyan" />
              <span>KTR · Potheri · SRM</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.75rem] font-extrabold tracking-tight leading-[1.06] text-slate-900 dark:text-white">
              Different vibes.
              <br />
              <span className="balance-text">One perfect space.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-lg mx-auto lg:mx-0 leading-relaxed">
              Find roommates who match your lifestyle, budget and daily routine.
              Compare habits honestly, explore verified-style student flats, and manage shared living without friction.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
              <button
                type="button"
                onClick={() => navigate('explore')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base btn-fire cursor-pointer"
              >
                Find My Roommate
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('rooms')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm sm:text-base bg-white dark:bg-navy-card text-ocean dark:text-cyan border-2 border-ocean/20 dark:border-cyan/25 hover:border-ocean/50 dark:hover:border-cyan/60 transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                Explore Rooms
              </button>
            </div>

            {/* Natural Language Quick Search */}
            <form onSubmit={handleQuickSmartSearch} className="max-w-lg mx-auto lg:mx-0 pt-1">
              <div className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700/80 shadow-md focus-within:ring-2 focus-within:ring-ocean/30">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder='Try "quiet roommate near SRM under ₹7000"'
                  aria-label="Quick smart search"
                  className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold btn-water shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>
              {parsedPreview?.chips?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 justify-center lg:justify-start">
                  {parsedPreview.chips.map((c) => (
                    <span
                      key={c.key}
                      className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-ocean/10 text-ocean dark:bg-cyan/15 dark:text-cyan"
                    >
                      {c.label}
                    </span>
                  ))}
                </div>
              )}
            </form>

            {/* Trust cue */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-aqua" />
                No public addresses or phone numbers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-ocean dark:text-cyan" />
                Explainable 5-core match engine
              </span>
            </div>
          </motion.div>

          {/* 3D Interactive Apartment + Flame & Water Mascots Column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: 'easeOut', delay: 0.1 }}
            className="lg:col-span-7 relative"
          >
            <HeroScene3D scrollProgress={scrollProgress} theme={theme} />

            {/* Subtle floating compatibility preview card */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
              className="hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-2xl surface-card absolute top-4 left-2 lg:left-6"
            >
              <CompatibilityRing percentage={80} size={46} strokeWidth={4.5} />
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                  Same score, different trade-offs
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Guests vs Cleanliness explained
                </p>
              </div>
            </motion.div>

            {/* Scroll closeness indicator */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 dark:bg-navy-card/85 border border-slate-200/70 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 absolute bottom-4 left-4 lg:left-8">
              <span className="w-2 h-2 rounded-full bg-fire" />
              <span>{scrollProgress > 0.35 ? 'Finding harmony together!' : 'Move cursor or scroll closer'}</span>
              <span className="w-2 h-2 rounded-full bg-cyan" />
            </div>
          </motion.div>
        </div>

        {/* Minimal scroll indicator */}
        <button
          type="button"
          onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
          className="mx-auto mb-4 inline-flex flex-col items-center gap-1 text-xs font-semibold text-slate-400 hover:text-ocean dark:hover:text-cyan transition-colors cursor-pointer"
          aria-label="Scroll to How It Works"
        >
          <span>How it works</span>
          <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.8, repeat: Infinity }}>
            <ArrowDown className="w-4 h-4" />
          </motion.span>
        </button>
      </section>

      {/* Flowing divider curve */}
      <div className="w-full overflow-hidden leading-none" aria-hidden="true">
        <svg viewBox="0 0 1440 60" className="w-full h-8 sm:h-12" preserveAspectRatio="none">
          <defs>
            <linearGradient id="div-fw" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF642E" stopOpacity="0.16" />
              <stop offset="50%" stopColor="#A78BFA" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.18" />
            </linearGradient>
          </defs>
          <path d="M0,30 C320,68 720,-8 1080,36 C1260,55 1380,22 1440,30 L1440,60 L0,60 Z" fill="url(#div-fw)" />
        </svg>
      </div>

      {/* SECTION 2 — HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-ocean dark:text-cyan mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            How RoomSync Works
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Four calm steps from solo hunt to balanced home
          </h2>
          <p className="text-slate-600 dark:text-slate-300 mt-3 text-sm sm:text-base">
            Built for students who want honesty upfront — no blind leases, no awkward surprises during exam week.
          </p>
        </motion.div>

        <div className="relative">
          {/* Connecting flowing orange-to-blue SVG line (desktop) */}
          <svg
            viewBox="0 0 1100 120"
            className="hidden lg:block absolute top-14 left-6 right-6 w-[calc(100%-3rem)] h-28 pointer-events-none"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="journey-line" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FF642E" />
                <stop offset="35%" stopColor="#FFB347" />
                <stop offset="65%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#22D3EE" />
              </linearGradient>
            </defs>
            <motion.path
              d="M60 60 C220 5, 340 115, 550 60 C760 5, 880 115, 1040 60"
              stroke="url(#journey-line)"
              strokeWidth="4"
              strokeDasharray="10 10"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.3 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
            />
          </svg>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            {HOW_IT_WORKS_STEPS.map((item, idx) => {
              const Icon = item.icon
              const iconBg =
                item.accent === 'fire'
                  ? 'bg-fire/12 text-fire'
                  : item.accent === 'gold'
                    ? 'bg-gold/20 text-amber-600 dark:text-gold'
                    : item.accent === 'ocean'
                      ? 'bg-ocean/12 text-ocean dark:text-cyan'
                      : 'bg-aqua/18 text-teal-600 dark:text-aqua'

              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  whileHover={{ y: -5 }}
                  className="surface-card rounded-3xl p-6 flex flex-col items-start gap-4 relative"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${iconBg}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="font-display text-2xl font-extrabold text-slate-200 dark:text-slate-700">
                      {item.step}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                  <span className="mt-auto text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.chip}
                  </span>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* INTERACTIVE FEATURE HUB */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="surface-card rounded-[2rem] p-6 sm:p-10 lg:p-12 overflow-hidden relative">
          <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-cyan/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-fire/10 blur-3xl" />

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-widest text-fire">Jump straight in</span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-2">
                Every tool you need for student shared living
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mt-2 text-sm sm:text-base">
                No endless scrolling required — open any workspace directly with realistic demo data already loaded.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <FlameMascot2D size={56} className="animate-float-slow" />
              <WaterMascot2D size={56} className="animate-float-alt" />
            </div>
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { id: 'quiz', title: '13-Step Lifestyle Quiz', desc: 'Set Flexible, Important or Must-have on every habit.', icon: Sparkles, tone: 'text-fire bg-fire/10' },
              { id: 'explore', title: 'Smart Roommate Discovery', desc: '14 profiles, natural language filters & grid/list views.', icon: Compass, tone: 'text-ocean dark:text-cyan bg-ocean/10' },
              { id: 'compare', title: 'Compare & Group Match', desc: 'Spot same-score conflicts, timeline overlaps & matrices.', icon: Users, tone: 'text-lavender bg-lavender/15' },
              { id: 'rooms', title: 'Rooms & PG Listings', desc: '8 flats & PGs with carousels, post/edit & vacancy tracking.', icon: Building2, tone: 'text-teal-600 dark:text-aqua bg-aqua/15' },
              { id: 'calculator', title: 'INR Expense Calculator', desc: 'Split rent, EB, Wi-Fi & deposit with a live donut chart.', icon: Calculator, tone: 'text-amber-600 dark:text-gold bg-gold/20' },
              { id: 'living', title: 'Living Together Suite', desc: 'Agreements, chore rotation, expense split & house rules.', icon: Home, tone: 'text-ocean dark:text-cyan bg-cyan/15' },
            ].map((card) => {
              const Icon = card.icon
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => navigate(card.id)}
                  className="group text-left p-5 rounded-2xl bg-slate-50/90 dark:bg-navy-card/80 border border-slate-200/70 dark:border-slate-700/70 hover:border-ocean/40 dark:hover:border-cyan/40 transition-all hover:-translate-y-1 cursor-pointer flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.tone}`}>
                      <Icon className="w-5 h-5" />
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 group-hover:text-ocean dark:group-hover:text-cyan transition-transform" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}

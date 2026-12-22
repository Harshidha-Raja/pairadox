import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, RotateCcw } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { IMPORTANCE_LEVELS, QUIZ_QUESTIONS } from '../data/quizQuestions'
import { FlameMascot2D, WaterMascot2D } from '../components/visuals/Mascots2D'

export function QuizPage() {
  const { currentUser, updateQuizAnswer, navigate, showToast } = useApp()
  const [index, setIndex] = useState(0)

  const question = QUIZ_QUESTIONS[index]
  const total = QUIZ_QUESTIONS.length
  const progress = ((index + 1) / total) * 100
  const currentValue = currentUser?.lifestyle?.[question.id]
  const currentImportance = currentUser?.importance?.[question.id] || 'flexible'

  // Animate mascots sliding gently closer together as quiz progresses
  const mascotGapOffset = Math.round((progress / 100) * 18)
  const selectedOpt = question.options.find((o) => o.value === currentValue)
  const flameMood = selectedOpt?.vibe === 'fire' ? 'excited' : selectedOpt?.vibe === 'water' ? 'curious' : 'happy'
  const waterMood = selectedOpt?.vibe === 'water' ? 'excited' : selectedOpt?.vibe === 'fire' ? 'curious' : 'happy'

  const handleFinish = () => {
    showToast('Lifestyle preferences updated! Compatibility scores recalculated dynamically.', 'success')
    navigate('explore')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Header + Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-ocean dark:text-cyan">
              Lifestyle Compatibility Quiz
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
              Question {index + 1} of {total}
            </h1>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-card text-slate-700 dark:text-slate-200">
            {Math.round(progress)}% complete
          </span>
        </div>

        {/* Gradient bar */}
        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #FF642E 0%, #FFB347 35%, #2563EB 75%, #22D3EE 100%)' }}
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>

        {/* Quick jump dots for editable answers */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {QUIZ_QUESTIONS.map((q, i) => {
            const answered = Boolean(currentUser?.lifestyle?.[q.id])
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setIndex(i)}
                title={`${i + 1}. ${q.category}`}
                className={`shrink-0 h-7 px-2.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  i === index
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-navy'
                    : q.isCore
                      ? 'bg-fire/12 text-fire'
                      : answered
                        ? 'bg-ocean/10 text-ocean dark:text-cyan'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Mascots Reacting to Quiz Progress */}
      <div className="surface-card rounded-3xl px-6 py-4 flex items-center justify-between gap-3 bg-gradient-to-r from-orange-50/70 via-white to-sky-50/70 dark:from-[#1f1926] dark:via-navy-soft dark:to-[#102444]">
        <div style={{ transform: `translateX(${mascotGapOffset}px)`, transition: 'transform 0.45s ease-out' }}>
          <FlameMascot2D size={64} mood={flameMood} />
        </div>
        <div className="text-center">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {question.isCore ? '⭐ Core Scoring Category (20 pts)' : 'Detailed Comparison Preference'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {question.helper}
          </p>
        </div>
        <div style={{ transform: `translateX(-${mascotGapOffset}px)`, transition: 'transform 0.45s ease-out' }}>
          <WaterMascot2D size={64} mood={waterMood} />
        </div>
      </div>

      {/* One Main Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={question.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.24 }}
          className="surface-card rounded-3xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <span className="inline-block text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mb-3">
              {question.category}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug">
              {question.prompt}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {question.options.map((opt) => {
              const selected = currentValue === opt.value
              const borderStyle = selected
                ? opt.vibe === 'fire'
                  ? 'border-fire bg-fire/10 ring-2 ring-fire/30'
                  : opt.vibe === 'water'
                    ? 'border-ocean dark:border-cyan bg-ocean/10 dark:bg-cyan/10 ring-2 ring-ocean/25'
                    : 'border-lavender bg-lavender/12 ring-2 ring-lavender/30'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-navy-card hover:border-slate-300 dark:hover:border-slate-600'

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateQuizAnswer(question.id, opt.value, undefined)}
                  className={`relative text-left p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-2 ${borderStyle}`}
                >
                  {selected && (
                    <CheckCircle2 className="w-5 h-5 text-ocean dark:text-cyan absolute top-3 right-3" />
                  )}
                  <span className="text-3xl" aria-hidden="true">{opt.emoji}</span>
                  <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                    {opt.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {opt.sub}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Importance Selector */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              How important is this to you?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {IMPORTANCE_LEVELS.map((lvl) => {
                const active = currentImportance === lvl.id
                const activeClass =
                  lvl.id === 'must-have'
                    ? 'bg-sunset text-white border-sunset'
                    : lvl.id === 'important'
                      ? 'bg-ocean text-white border-ocean'
                      : 'bg-aqua text-navy border-aqua'
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => updateQuizAnswer(question.id, undefined, lvl.id)}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? activeClass
                        : 'bg-slate-50 dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold">{lvl.label}</p>
                    <p className={`text-[10px] mt-0.5 ${active ? 'opacity-90' : 'text-slate-400'}`}>
                      {lvl.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            <button
              type="button"
              onClick={() => setIndex(0)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Jump to start
            </button>

            {index < total - 1 ? (
              <button
                type="button"
                onClick={() => setIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold btn-fire cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold btn-water cursor-pointer"
              >
                See My Matches
                <Compass className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

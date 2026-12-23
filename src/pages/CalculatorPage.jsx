import { useLanguage } from '../i18n/useLanguage'
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Calculator, RotateCcw, Users } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatINR } from '../services/format'

const PRESETS = [
  { label: 'Budget Triple PG', rent: 13800, electricity: 600, internet: 700, groceries: 4500, maintenance: 300, other: 500, deposit: 24000, roommates: 3 },
  { label: 'Balanced Twin Flat', rent: 14400, electricity: 1600, internet: 943, groceries: 5200, maintenance: 1200, other: 800, deposit: 30000, roommates: 2 },
  { label: '3BHK Friends Share', rent: 21000, electricity: 2400, internet: 1199, groceries: 8000, maintenance: 1800, other: 1200, deposit: 45000, roommates: 3 },
]

const SEGMENTS = [
  { key: 'rent', label: 'Monthly Rent', color: 'var(--pink)' },
  { key: 'groceries', label: 'Groceries', color: 'var(--yellow)' },
  { key: 'electricity', label: 'Electricity', color: 'var(--pink-deep)' },
  { key: 'internet', label: 'Internet / Wi-Fi', color: 'color-mix(in srgb, var(--yellow) 60%, var(--cream))' },
  { key: 'maintenance', label: 'Maintenance', color: 'color-mix(in srgb, var(--pink) 50%, var(--cream))' },
  { key: 'other', label: 'Other Shared', color: 'var(--text-muted)' },
]

export function CalculatorPage() {
  const { tr } = useLanguage()
  const { calcPrefill, clearCalcPrefill } = useApp()
  const [values, setValues] = useState(() =>
    calcPrefill
      ? {
          ...PRESETS[1],
          rent: Number(calcPrefill.rent ?? PRESETS[1].rent),
          deposit: Number(calcPrefill.deposit ?? PRESETS[1].deposit),
          roommates: Math.max(1, Number(calcPrefill.roommates ?? PRESETS[1].roommates)),
        }
      : PRESETS[1]
  )
  const [hoveredKey, setHoveredKey] = useState(null)

  useEffect(() => {
    if (calcPrefill) clearCalcPrefill?.()
  }, [calcPrefill, clearCalcPrefill])

  const stats = useMemo(() => {
    const monthlyTotal =
      Number(values.rent) +
      Number(values.electricity) +
      Number(values.internet) +
      Number(values.groceries) +
      Number(values.maintenance) +
      Number(values.other)
    const count = Math.max(1, Number(values.roommates) || 1)
    const perPersonMonthly = monthlyTotal / count
    const perPersonDeposit = Number(values.deposit) / count
    const moveInTotal = perPersonMonthly + perPersonDeposit
    return {
      monthlyTotal,
      perPersonMonthly,
      perPersonDeposit,
      moveInTotal,
      refundableTotal: Number(values.deposit),
    }
  }, [values])

  // Interactive SVG donut math
  const radius = 84
  const circumference = 2 * Math.PI * radius
  const slices = useMemo(() => {
    const safeTotal = stats.monthlyTotal || 1
    let cumulative = 0
    return SEGMENTS.map((seg) => {
      const amount = Number(values[seg.key]) || 0
      const pct = amount / safeTotal
      const dashLen = pct * circumference
      const dashOffset = -cumulative * circumference
      cumulative += pct
      return { ...seg, amount, pct, dashLen, dashOffset }
    })
  }, [values, stats.monthlyTotal, circumference])

  const activeSlice = hoveredKey ? slices.find((s) => s.key === hoveredKey) : null

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl sm:text-5xl mt-1 flex items-center gap-2.5" style={{ color: 'var(--text)' }}>
            <Calculator className="w-8 h-8" style={{ color: 'var(--pink)' }} />
            <span>{tr("Split your")} <span className="hl">{tr("bills")}</span></span>
          </h1>
          <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{tr("See what each person pays monthly and on move-in day.")}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setValues(p)}
              className="chip py-1.5 px-3 text-xs cursor-pointer"
            >
              {tr(p.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-7 paper-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-extrabold text-lg flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <Users className="w-5 h-5" style={{ color: 'var(--pink)' }} />
              {tr("Split between how many roommates?")}
            </h2>
            <button
              type="button"
              onClick={() => setValues(PRESETS[1])}
              className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--pink)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> {tr("Reset")}
            </button>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setValues({ ...values, roommates: n })}
                className={`py-2.5 text-sm font-display font-extrabold cursor-pointer ${
                  values.roommates === n ? 'btn-seal' : 'btn-outline'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {[
              { key: 'rent', label: 'Total Monthly Rent (₹)' },
              { key: 'electricity', label: 'Electricity / EB (₹)' },
              { key: 'internet', label: 'Internet / Wi-Fi (₹)' },
              { key: 'groceries', label: 'Shared Groceries (₹)' },
              { key: 'maintenance', label: 'Maintenance Charges (₹)' },
              { key: 'other', label: 'Other Expenses (₹)' },
              { key: 'deposit', label: 'Refundable Security Deposit (₹)' },
            ].map((field) => (
              <div key={field.key} className={field.key === 'deposit' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>
                  {tr(field.label)}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm" style={{ color: 'var(--text-muted)' }}>₹</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={values[field.key]}
                    onChange={(e) => setValues({ ...values, [field.key]: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border-2 text-sm font-semibold"
                    style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Results & Donut Chart */}
        <div className="lg:col-span-5 space-y-4">
          <div className="paper-card p-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl border-2" style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)' }}>
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--pink)' }}>{tr("Your Monthly Share")}</p>
                <p className="font-display text-2xl font-extrabold mt-1" style={{ color: 'var(--text)' }}>
                  {formatINR(stats.perPersonMonthly)}
                </p>
              </div>
              <div className="p-4 rounded-2xl border-2" style={{ background: 'var(--yellow-soft)', borderColor: 'var(--yellow)' }}>
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--yellow)' }}>{tr("Initial Move-In")}</p>
                <p className="font-display text-2xl font-extrabold mt-1" style={{ color: 'var(--text)' }}>
                  {formatINR(stats.moveInTotal)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
              <span style={{ color: 'var(--text-muted)' }}>{tr("Total monthly (all")} {values.roommates})</span>
              <span className="font-bold" style={{ color: 'var(--text)' }}>{formatINR(stats.monthlyTotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
              <span style={{ color: 'var(--text-muted)' }}>{tr("Refundable deposit (your share / total)")}</span>
              <span className="font-bold" style={{ color: 'var(--pink)' }}>
                {formatINR(stats.perPersonDeposit)} / {formatINR(stats.refundableTotal)}
              </span>
            </div>

            {/* Interactive SVG Donut Chart */}
            <div className="flex flex-col items-center pt-2">
              <div className="relative w-52 h-52">
                <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90" role="img" aria-label={tr("Monthly expense breakdown donut chart")}>
                  <circle cx="110" cy="110" r={radius} stroke="var(--surface-2)" strokeWidth="26" fill="none" />
                  {slices.map((slice) => (
                    <motion.circle
                      key={slice.key}
                      cx="110"
                      cy="110"
                      r={radius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={hoveredKey === slice.key ? 32 : 26}
                      strokeDasharray={`${slice.dashLen} ${circumference}`}
                      strokeDashoffset={slice.dashOffset}
                      initial={false}
                      animate={{ strokeDasharray: `${slice.dashLen} ${circumference}`, strokeDashoffset: slice.dashOffset }}
                      transition={{ duration: 0.35 }}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredKey(slice.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {tr(activeSlice ? activeSlice.label : 'Monthly Total')}
                  </span>
                  <span className="font-display text-xl font-extrabold mt-0.5" style={{ color: 'var(--text)' }}>
                    {activeSlice ? formatINR(activeSlice.amount) : formatINR(stats.monthlyTotal)}
                  </span>
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--pink)' }}>
                    {tr(activeSlice ? `${Math.round(activeSlice.pct * 100)}% of total` : `÷ ${values.roommates} roommates`)}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 w-full mt-4 text-xs">
                {slices.map((slice) => (
                  <div
                    key={slice.key}
                    onMouseEnter={() => setHoveredKey(slice.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors"
                    style={hoveredKey === slice.key ? { background: 'var(--surface-2)' } : undefined}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: slice.color }} />
                      <span className="truncate" style={{ color: 'var(--text-muted)' }}>{tr(slice.label)}</span>
                    </span>
                    <span className="font-bold shrink-0" style={{ color: 'var(--text)' }}>
                      {Math.round(slice.pct * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

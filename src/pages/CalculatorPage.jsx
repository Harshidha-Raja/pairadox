import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Calculator, RotateCcw, Users } from 'lucide-react'
import { formatINR } from '../services/format'

const PRESETS = [
  { label: 'Budget Triple PG', rent: 13800, electricity: 600, internet: 700, groceries: 4500, maintenance: 300, other: 500, deposit: 24000, roommates: 3 },
  { label: 'Balanced Twin Flat', rent: 14400, electricity: 1600, internet: 943, groceries: 5200, maintenance: 1200, other: 800, deposit: 30000, roommates: 2 },
  { label: '3BHK Friends Share', rent: 21000, electricity: 2400, internet: 1199, groceries: 8000, maintenance: 1800, other: 1200, deposit: 45000, roommates: 3 },
]

const SEGMENTS = [
  { key: 'rent', label: 'Monthly Rent', color: '#2563EB' },
  { key: 'groceries', label: 'Groceries', color: '#FF642E' },
  { key: 'electricity', label: 'Electricity', color: '#FFB347' },
  { key: 'internet', label: 'Internet / Wi-Fi', color: '#22D3EE' },
  { key: 'maintenance', label: 'Maintenance', color: '#2DD4BF' },
  { key: 'other', label: 'Other Shared', color: '#A78BFA' },
]

export function CalculatorPage() {
  const [values, setValues] = useState(PRESETS[1])
  const [hoveredKey, setHoveredKey] = useState(null)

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
          <span className="text-xs font-bold uppercase tracking-widest text-fire">
            Shared Living Cost Calculator
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1 flex items-center gap-2.5">
            <Calculator className="w-8 h-8 text-ocean dark:text-cyan" />
            Plan your exact INR budget
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Adjust bills below to see instant monthly contributions, move-in total, and refundable deposit split.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setValues(p)}
              className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-navy-card text-slate-700 dark:text-slate-200 hover:bg-ocean/10 hover:text-ocean dark:hover:text-cyan transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Inputs */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-ocean dark:text-cyan" />
              Split between how many roommates?
            </h2>
            <button
              type="button"
              onClick={() => setValues(PRESETS[1])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-fire cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-6 gap-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setValues({ ...values, roommates: n })}
                className={`py-2.5 rounded-xl font-display font-bold text-sm border transition-all cursor-pointer ${
                  values.roommates === n
                    ? 'btn-fire border-transparent'
                    : 'bg-slate-50 dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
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
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {field.label}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={values[field.key]}
                    onChange={(e) => setValues({ ...values, [field.key]: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Results & Donut Chart */}
        <div className="lg:col-span-5 space-y-4">
          <div className="surface-card rounded-3xl p-6 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-fire/12 to-sunset/10 border border-fire/20">
                <p className="text-[11px] font-bold uppercase tracking-wider text-fire">Your Monthly Share</p>
                <p className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {formatINR(stats.perPersonMonthly)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-ocean/12 to-cyan/10 border border-ocean/20">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ocean dark:text-cyan">Initial Move-In</p>
                <p className="font-display text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {formatINR(stats.moveInTotal)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-card">
              <span className="text-slate-500">Total monthly (all {values.roommates})</span>
              <span className="font-bold text-slate-900 dark:text-white">{formatINR(stats.monthlyTotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-navy-card">
              <span className="text-slate-500">Refundable deposit (your share / total)</span>
              <span className="font-bold text-teal-600 dark:text-aqua">
                {formatINR(stats.perPersonDeposit)} / {formatINR(stats.refundableTotal)}
              </span>
            </div>

            {/* Interactive SVG Donut Chart */}
            <div className="flex flex-col items-center pt-2">
              <div className="relative w-52 h-52">
                <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90" role="img" aria-label="Monthly expense breakdown donut chart">
                  <circle cx="110" cy="110" r={radius} stroke="currentColor" strokeWidth="26" fill="none" className="text-slate-100 dark:text-slate-800" />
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
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    {activeSlice ? activeSlice.label : 'Monthly Total'}
                  </span>
                  <span className="font-display text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {activeSlice ? formatINR(activeSlice.amount) : formatINR(stats.monthlyTotal)}
                  </span>
                  <span className="text-[11px] font-semibold text-ocean dark:text-cyan">
                    {activeSlice ? `${Math.round(activeSlice.pct * 100)}% of total` : `÷ ${values.roommates} roommates`}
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
                    className={`flex items-center justify-between gap-2 px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                      hoveredKey === slice.key ? 'bg-slate-100 dark:bg-slate-800' : ''
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: slice.color }} />
                      <span className="truncate text-slate-600 dark:text-slate-300">{slice.label}</span>
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white shrink-0">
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

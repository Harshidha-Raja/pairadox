import { motion } from 'framer-motion'

export function CompatibilityRing({
  percentage = 0,
  size = 68,
  strokeWidth = 6,
  label = '',
  sublabel = '',
}) {
  const safePct = Math.max(0, Math.min(100, Number(percentage) || 0))
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (safePct / 100) * circumference
  const gradId = `ring-grad-${size}-${safePct}`

  const colors =
    safePct >= 80
      ? ['#22D3EE', '#2563EB', '#2DD4BF']
      : safePct >= 60
        ? ['#2563EB', '#A78BFA', '#FF642E']
        : ['#FFB347', '#FF642E', '#FF4757']

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors[0]} />
              <stop offset="55%" stopColor={colors[1]} />
              <stop offset="100%" stopColor={colors[2]} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="none"
            className="text-slate-200 dark:text-slate-700/70"
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span
            className="font-display font-bold text-slate-900 dark:text-white"
            style={{ fontSize: size >= 96 ? 24 : size >= 64 ? 15 : 12 }}
          >
            {safePct}%
          </span>
          {label && (
            <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
              {label}
            </span>
          )}
        </div>
      </div>
      {sublabel && (
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{sublabel}</span>
      )}
    </div>
  )
}

export function RoomSyncLogo({ size = 34, showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="rs-fire" x1="4" y1="6" x2="22" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFB347" />
            <stop offset="0.55" stopColor="#FF642E" />
            <stop offset="1" stopColor="#FF4757" />
          </linearGradient>
          <linearGradient id="rs-water" x1="36" y1="8" x2="18" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22D3EE" />
            <stop offset="0.6" stopColor="#2563EB" />
            <stop offset="1" stopColor="#1D4ED8" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="#0B1224" fillOpacity="0.06" className="dark:fill-white/10" />
        {/* Flame teardrop left */}
        <path
          d="M17.2 7.5C17.2 7.5 23.6 13.8 23.6 21.2C23.6 26.2 20.1 29.8 15.8 29.8C11.5 29.8 8.4 26.5 8.4 22.1C8.4 16.5 14.3 12.1 17.2 7.5Z"
          fill="url(#rs-fire)"
        />
        {/* Water droplet right */}
        <path
          d="M25.2 11.4C25.2 11.4 31.8 18.8 31.8 24.4C31.8 29 28.4 32.5 24 32.5C19.6 32.5 16.6 29.1 16.6 24.8C16.6 19.6 22.4 15.2 25.2 11.4Z"
          fill="url(#rs-water)"
          fillOpacity="0.93"
        />
        {/* Minimal harmony roof spark */}
        <circle cx="20" cy="24" r="2.6" fill="#FFFFFF" fillOpacity="0.9" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
          Room<span className="text-fire">S</span><span className="text-ocean dark:text-cyan">ync</span>
        </span>
      )}
    </span>
  )
}

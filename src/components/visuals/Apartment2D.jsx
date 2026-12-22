import { FlameMascot2D, WaterMascot2D } from './Mascots2D'

/**
 * Illustrated 2D isometric miniature shared apartment featuring:
 * - Warm orange lighting & bed on the left
 * - Cool blue lighting & bed on the right
 * - Study desks, lamps, plants, books, sunlit windows
 * - Optional both mascots sitting happily together inside (used for Footer & WebGL fallback)
 */
export function Apartment2D({ showMascots = true, scrollClose = 0, className = '', compact = false }) {
  const offset = Math.max(0, Math.min(1, scrollClose)) * 22

  return (
    <div className={`relative w-full max-w-[560px] mx-auto select-none ${className}`}>
      <svg
        viewBox="0 0 560 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto drop-shadow-xl"
        role="img"
        aria-label="Miniature isometric shared apartment with warm orange left side and cool blue right side"
      >
        <defs>
          <linearGradient id="apt-warm-light" x1="80" y1="60" x2="280" y2="270" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFB347" stopOpacity="0.34" />
            <stop offset="1" stopColor="#FF642E" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="apt-cool-light" x1="480" y1="60" x2="280" y2="270" gradientUnits="userSpaceOnUse">
            <stop stopColor="#22D3EE" stopOpacity="0.34" />
            <stop offset="1" stopColor="#2563EB" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="apt-rug" x1="185" y1="220" x2="375" y2="265" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF642E" stopOpacity="0.45" />
            <stop offset="0.5" stopColor="#F8FAFC" stopOpacity="0.7" />
            <stop offset="1" stopColor="#2563EB" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Ground glow shadow */}
        <ellipse cx="280" cy="308" rx="210" ry="30" fill="#0B1224" fillOpacity="0.14" />

        {/* Platform side depth */}
        <path d="M72 222L280 318L280 336L72 240Z" fill="#CBD5E1" className="dark:fill-slate-700" />
        <path d="M488 222L280 318L280 336L488 240Z" fill="#94A3B8" className="dark:fill-slate-800" />

        {/* Isometric Floor */}
        <path d="M280 126L488 222L280 318L72 222Z" fill="#F8FAFC" className="dark:fill-slate-800/95" />
        <path d="M280 126L280 318L72 222Z" fill="url(#apt-warm-light)" />
        <path d="M280 126L488 222L280 318Z" fill="url(#apt-cool-light)" />

        {/* Left Wall (Warm Orange tint) */}
        <path d="M72 222L280 126V30L72 126Z" fill="#FFF7ED" stroke="#FED7AA" strokeWidth="1.5" className="dark:fill-[#1D253B] dark:stroke-slate-700" />
        {/* Right Wall (Cool Blue tint) */}
        <path d="M488 222L280 126V30L488 126Z" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="1.5" className="dark:fill-[#13223D] dark:stroke-slate-700" />

        {/* Left Window (Warm Sunlit) */}
        <path d="M126 112L198 78V140L126 174Z" fill="#FEF3C7" stroke="#FDBA74" strokeWidth="4" />
        <line x1="162" y1="95" x2="162" y2="157" stroke="#FDBA74" strokeWidth="2.5" />
        <line x1="126" y1="143" x2="198" y2="109" stroke="#FDBA74" strokeWidth="2.5" />

        {/* Right Window (Cool Sky) */}
        <path d="M362 78L434 112V174L362 140Z" fill="#CFFAFE" stroke="#60A5FA" strokeWidth="4" />
        <line x1="398" y1="95" x2="398" y2="157" stroke="#60A5FA" strokeWidth="2.5" />
        <line x1="362" y1="109" x2="434" y2="143" stroke="#60A5FA" strokeWidth="2.5" />

        {/* Center Bookshelf on corner */}
        <path d="M254 88L280 76L306 88V154L280 166L254 154Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="261" y="98" width="6" height="14" rx="1.5" fill="#FF642E" />
        <rect x="268" y="100" width="5" height="12" rx="1.5" fill="#FFB347" />
        <rect x="275" y="97" width="6" height="15" rx="1.5" fill="#2563EB" />
        <rect x="284" y="100" width="5" height="12" rx="1.5" fill="#22D3EE" />
        <rect x="291" y="98" width="6" height="14" rx="1.5" fill="#A78BFA" />
        <rect x="261" y="124" width="12" height="6" rx="1.5" fill="#FF4757" />
        <rect x="283" y="121" width="6" height="12" rx="1.5" fill="#2DD4BF" />
        <rect x="290" y="122" width="6" height="11" rx="1.5" fill="#2563EB" />

        {/* Center Blended Rug */}
        <path d="M280 198L374 242L280 286L186 242Z" fill="url(#apt-rug)" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2" />

        {/* Left Bed (Fire Orange) */}
        <g transform="translate(105, 192)">
          <path d="M0 32L76 -4L126 20L50 56Z" fill="#FFEDD5" />
          <path d="M0 32L50 56V70L0 46Z" fill="#9A3412" />
          <path d="M126 20L50 56V70L126 34Z" fill="#7C2D12" />
          {/* Duvet */}
          <path d="M16 24L76 -4L124 19L64 47Z" fill="#FF642E" />
          <path d="M64 47L124 19V28L64 56Z" fill="#EA580C" />
          {/* Pillow */}
          <path d="M8 22L36 8L54 17L26 31Z" fill="#FFFFFF" />
          <path d="M14 25L36 14L47 20L25 31Z" fill="#FFB347" fillOpacity="0.35" />
        </g>

        {/* Right Bed (Water Blue) */}
        <g transform="translate(329, 192)">
          <path d="M0 20L50 -4L126 32L76 56Z" fill="#DBEAFE" />
          <path d="M0 20L76 56V70L0 34Z" fill="#1E3A8A" />
          <path d="M126 32L76 56V70L126 46Z" fill="#1E40AF" />
          {/* Duvet */}
          <path d="M2 19L50 -4L110 24L62 47Z" fill="#2563EB" />
          <path d="M2 19L62 47V56L2 28Z" fill="#1D4ED8" />
          {/* Pillow */}
          <path d="M72 17L90 8L118 22L100 31Z" fill="#FFFFFF" />
          <path d="M79 20L90 14L112 25L101 31Z" fill="#22D3EE" fillOpacity="0.38" />
        </g>

        {/* Left Study Desk + Warm Lamp */}
        <g transform="translate(182, 134)">
          <path d="M0 18L44 -3L72 10L28 31Z" fill="#FDBA74" />
          <path d="M2 20V46M28 32V58M70 12V38" stroke="#9A3412" strokeWidth="3" />
          {/* Warm Lamp */}
          <ellipse cx="20" cy="14" rx="5" ry="3" fill="#FF642E" />
          <line x1="20" y1="12" x2="20" y2="2" stroke="#78350F" strokeWidth="2" />
          <path d="M13 3H27L24 -5H16Z" fill="#FFB347" />
          <circle cx="20" cy="3" r="14" fill="#FFB347" fillOpacity="0.28" />
          {/* Laptop */}
          <path d="M36 12L50 5L60 10L46 17Z" fill="#334155" />
        </g>

        {/* Right Study Desk + Cool Lamp */}
        <g transform="translate(306, 134)">
          <path d="M0 10L28 -3L72 18L44 31Z" fill="#93C5FD" />
          <path d="M2 12V38M44 32V58M70 20V46" stroke="#1E3A8A" strokeWidth="3" />
          {/* Cool Lamp */}
          <ellipse cx="52" cy="14" rx="5" ry="3" fill="#2563EB" />
          <line x1="52" y1="12" x2="52" y2="2" stroke="#1E293B" strokeWidth="2" />
          <path d="M45 3H59L56 -5H48Z" fill="#22D3EE" />
          <circle cx="52" cy="3" r="14" fill="#22D3EE" fillOpacity="0.32" />
          {/* Laptop */}
          <path d="M12 10L22 5L36 12L26 17Z" fill="#334155" />
        </g>

        {/* Potted Plants */}
        <g transform="translate(226, 265)">
          <path d="M-8 0H8L6 14H-6Z" fill="#EA580C" />
          <circle cx="-4" cy="-6" r="7" fill="#2DD4BF" />
          <circle cx="5" cy="-8" r="6" fill="#10B981" />
          <circle cx="0" cy="-14" r="5" fill="#34D399" />
        </g>
        <g transform="translate(334, 265)">
          <path d="M-8 0H8L6 14H-6Z" fill="#0284C7" />
          <circle cx="-4" cy="-7" r="6.5" fill="#14B8A6" />
          <circle cx="4" cy="-6" r="7" fill="#2DD4BF" />
          <circle cx="0" cy="-14" r="5" fill="#5EEAD4" />
        </g>

        {/* Hanging harmony sparkle */}
        <circle cx="280" cy="48" r="4" fill="#A78BFA" fillOpacity="0.65" />
        <circle cx="280" cy="48" r="10" stroke="#A78BFA" strokeOpacity="0.28" strokeWidth="1.5" />
      </svg>

      {showMascots && (
        <>
          <div
            className="absolute bottom-[18%] transition-transform duration-500 ease-out animate-float-slow"
            style={{
              left: compact ? `calc(24% + ${offset}px)` : `calc(18% + ${offset}px)`,
            }}
          >
            <FlameMascot2D size={compact ? 84 : 112} mood="happy" />
          </div>
          <div
            className="absolute bottom-[18%] transition-transform duration-500 ease-out animate-float-alt"
            style={{
              right: compact ? `calc(24% + ${offset}px)` : `calc(18% + ${offset}px)`,
            }}
          >
            <WaterMascot2D size={compact ? 84 : 112} mood="happy" />
          </div>
        </>
      )}
    </div>
  )
}

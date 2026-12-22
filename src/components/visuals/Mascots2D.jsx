export function FlameMascot2D({ size = 120, mood = 'happy', className = '' }) {
  const isExcited = mood === 'excited'
  const isCurious = mood === 'curious'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Ember the flame mascot"
    >
      <defs>
        <radialGradient id="fl-body" cx="42%" cy="62%" r="60%">
          <stop offset="0%" stopColor="#FFE082" />
          <stop offset="38%" stopColor="#FFB347" />
          <stop offset="72%" stopColor="#FF642E" />
          <stop offset="100%" stopColor="#FF4757" />
        </radialGradient>
        <radialGradient id="fl-glow" cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#FF642E" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FF642E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fl-inner" x1="50%" y1="30%" x2="50%" y2="100%">
          <stop stopColor="#FFF5CC" stopOpacity="0.92" />
          <stop offset="1" stopColor="#FFB347" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {/* Soft aura */}
      <circle cx="70" cy="78" r="56" fill="url(#fl-glow)" />

      {/* Ground shadow */}
      <ellipse cx="70" cy="122" rx="28" ry="6" fill="#0B1224" fillOpacity="0.12" />

      {/* Floating spark accent */}
      <circle cx="32" cy="48" r="4" fill="#FFB347" opacity="0.9" />
      <circle cx="108" cy="42" r="3" fill="#FF642E" opacity="0.85" />
      <circle cx="96" cy="24" r="2.2" fill="#FFB347" opacity="0.8" />

      {/* Outer stylized flame silhouette */}
      <path
        d="M70 15C75 29 90 36 94 53C99 47 104 42 103 34C116 49 116 74 109 92C102 109 87 116 70 116C51 116 35 107 30 88C25 69 32 50 42 40C41 49 44 54 48 56C47 38 61 28 70 15Z"
        fill="url(#fl-body)"
      />

      {/* Inner warm belly highlight */}
      <path
        d="M70 48C76 58 88 68 88 85C88 99 80 107 70 107C59 107 52 99 52 85C52 69 64 59 70 48Z"
        fill="url(#fl-inner)"
      />

      {/* Specular glossy streak */}
      <path
        d="M46 66C44 74 44 82 47 89"
        stroke="#FFFFFF"
        strokeOpacity="0.48"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Rosy cheeks */}
      <ellipse cx="48" cy="83" rx="6.5" ry="3.8" fill="#FF4757" fillOpacity="0.45" />
      <ellipse cx="92" cy="83" rx="6.5" ry="3.8" fill="#FF4757" fillOpacity="0.45" />

      {/* Eyes */}
      <g>
        <ellipse cx="56" cy="74" rx="7.2" ry={isCurious ? 8.2 : 7.8} fill="#0F172A" />
        <ellipse cx="84" cy="74" rx="7.2" ry={isExcited ? 8.5 : 7.8} fill="#0F172A" />
        <circle cx="53.6" cy="70.8" r="2.7" fill="#FFFFFF" />
        <circle cx="81.6" cy="70.8" r="2.7" fill="#FFFFFF" />
        <circle cx="58.2" cy="76.5" r="1.3" fill="#FFFFFF" fillOpacity="0.8" />
        <circle cx="86.2" cy="76.5" r="1.3" fill="#FFFFFF" fillOpacity="0.8" />
      </g>

      {/* Cute expressive mouth */}
      {isExcited ? (
        <path d="M62 84C64 91 76 91 78 84Z" fill="#9A3412" />
      ) : (
        <path
          d="M62 84C65 89 75 89 78 84"
          stroke="#7C2D12"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Little cozy rounded arms */}
      <path d="M31 82C22 80 19 88 26 93" stroke="#FF642E" strokeWidth="6" strokeLinecap="round" />
      <path d="M109 82C118 79 122 86 115 92" stroke="#FF5838" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

export function WaterMascot2D({ size = 120, mood = 'happy', className = '' }) {
  const isExcited = mood === 'excited'
  const isCurious = mood === 'curious'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Ripple the water droplet mascot"
    >
      <defs>
        <radialGradient id="wt-body" cx="38%" cy="40%" r="68%">
          <stop offset="0%" stopColor="#A5F3FC" />
          <stop offset="35%" stopColor="#22D3EE" />
          <stop offset="72%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </radialGradient>
        <radialGradient id="wt-glow" cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="wt-shine" x1="32%" y1="22%" x2="72%" y2="85%">
          <stop stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="1" stopColor="#22D3EE" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Soft aura */}
      <circle cx="70" cy="78" r="56" fill="url(#wt-glow)" />

      {/* Ground shadow */}
      <ellipse cx="70" cy="122" rx="28" ry="6" fill="#0B1224" fillOpacity="0.12" />

      {/* Floating bubble accents */}
      <circle cx="106" cy="48" r="5" fill="#22D3EE" fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="34" cy="42" r="3.6" fill="#2DD4BF" fillOpacity="0.5" stroke="#FFFFFF" strokeWidth="1" />
      <circle cx="48" cy="24" r="2.6" fill="#22D3EE" fillOpacity="0.6" />

      {/* Soft rounded water droplet body with gentle tip curl */}
      <path
        d="M70 16C74 28 108 55 109 82C109 104 92 117 70 117C48 117 31 104 31 82C31 55 66 28 70 16Z"
        fill="url(#wt-body)"
      />

      {/* Glossy top-left highlight */}
      <ellipse cx="52" cy="61" rx="9" ry="18" transform="rotate(24 52 61)" fill="url(#wt-shine)" />
      <circle cx="62" cy="39" r="3.4" fill="#FFFFFF" fillOpacity="0.78" />

      {/* Subtle aqua belly tint */}
      <ellipse cx="70" cy="96" rx="24" ry="14" fill="#2DD4BF" fillOpacity="0.22" />

      {/* Rosy aqua cheeks */}
      <ellipse cx="48" cy="84" rx="6.5" ry="3.8" fill="#A5F3FC" fillOpacity="0.55" />
      <ellipse cx="92" cy="84" rx="6.5" ry="3.8" fill="#A5F3FC" fillOpacity="0.55" />

      {/* Eyes */}
      <g>
        <ellipse cx="56" cy="75" rx="7.2" ry={isExcited ? 8.4 : 7.8} fill="#0B1224" />
        <ellipse cx="84" cy="75" rx="7.2" ry={isCurious ? 8.2 : 7.8} fill="#0B1224" />
        <circle cx="53.6" cy="71.8" r="2.7" fill="#FFFFFF" />
        <circle cx="81.6" cy="71.8" r="2.7" fill="#FFFFFF" />
        <circle cx="58.2" cy="77.4" r="1.3" fill="#22D3EE" fillOpacity="0.9" />
        <circle cx="86.2" cy="77.4" r="1.3" fill="#22D3EE" fillOpacity="0.9" />
      </g>

      {/* Cute mouth */}
      {isExcited ? (
        <path d="M62 85C64 92 76 92 78 85Z" fill="#0F172A" />
      ) : (
        <path
          d="M62 85C65 90 75 90 78 85"
          stroke="#0B1224"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Little rounded arms */}
      <path d="M31 82C22 79 19 86 25 92" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" />
      <path d="M109 82C118 80 121 87 115 93" stroke="#1D4ED8" strokeWidth="6" strokeLinecap="round" />
    </svg>
  )
}

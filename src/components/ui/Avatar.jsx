export function Avatar({ profile, size = 48, className = '', showRing = true }) {
  const a = profile?.avatar || {
    bg: '#E0F2FE',
    ring: '#2563EB',
    skin: '#D49A6A',
    hair: '#1E293B',
    hairStyle: 'short-wave',
    shirt: '#2563EB',
    accessory: 'none',
  }

  const initials = (profile?.name || 'RS')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  // If user uploaded a custom photo data URL, display it
  if (profile?.photoUrl) {
    return (
      <div
        className={`relative shrink-0 rounded-full overflow-hidden ${className}`}
        style={{
          width: size,
          height: size,
          boxShadow: showRing ? `0 0 0 2.5px ${a.ring}` : undefined,
        }}
      >
        <img
          src={profile.photoUrl}
          alt={profile.name || 'Student avatar'}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    )
  }

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: a.bg,
        boxShadow: showRing ? `0 0 0 2.5px ${a.ring}` : undefined,
      }}
      role="img"
      aria-label={profile?.name || initials}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        {/* Background subtle glow */}
        <circle cx="64" cy="18" r="18" fill={a.ring} fillOpacity="0.16" />
        {/* Shoulders / Shirt */}
        <path d="M12 80C12 61 25 54 40 54C55 54 68 61 68 80Z" fill={a.shirt} />
        {/* Neck */}
        <rect x="34" y="45" width="12" height="14" rx="5" fill={a.skin} />
        {/* Long hair behind head */}
        {(a.hairStyle === 'long-wave' || a.hairStyle === 'long-straight') && (
          <path d="M21 32C21 17 59 17 59 32V56C59 60 54 61 52 57L49 48H31L28 57C26 61 21 60 21 56V32Z" fill={a.hair} />
        )}
        {a.hairStyle === 'ponytail' && (
          <ellipse cx="56" cy="36" rx="8" ry="15" transform="rotate(-12 56 36)" fill={a.hair} />
        )}
        {/* Face */}
        <ellipse cx="40" cy="36" rx="16" ry="17" fill={a.skin} />
        {/* Hair front */}
        {a.hairStyle === 'curly' && (
          <g fill={a.hair}>
            <circle cx="28" cy="24" r="8" />
            <circle cx="38" cy="19" r="9" />
            <circle cx="49" cy="21" r="8.5" />
            <circle cx="55" cy="29" r="6" />
            <circle cx="24" cy="30" r="5.5" />
          </g>
        )}
        {a.hairStyle === 'spiky' && (
          <path d="M23 32C22 21 29 14 40 14C51 14 58 21 57 32L52 24L45 27L40 20L34 27L28 24Z" fill={a.hair} />
        )}
        {(a.hairStyle === 'short-wave' || a.hairStyle === 'short-fade' || a.hairStyle === 'parted') && (
          <path d="M23 34C22 21 29 15 41 15C52 15 58 22 57 34C54 27 49 24 41 25C34 26 28 24 23 34Z" fill={a.hair} />
        )}
        {a.hairStyle === 'bob' && (
          <path d="M21 36C21 19 30 14 40 14C50 14 59 19 59 36C59 44 55 46 53 45L53 31C50 26 30 26 27 31L27 45C25 46 21 44 21 36Z" fill={a.hair} />
        )}
        {(a.hairStyle === 'long-wave' || a.hairStyle === 'long-straight' || a.hairStyle === 'ponytail') && (
          <path d="M23 33C23 20 31 15 40 15C49 15 57 20 57 33C51 26 45 23 36 25C31 26 26 28 23 33Z" fill={a.hair} />
        )}
        {/* Eyes & Smile */}
        <circle cx="34" cy="36" r="2.1" fill="#0F172A" />
        <circle cx="46" cy="36" r="2.1" fill="#0F172A" />
        <path d="M35 43.5C37 46 43 46 45 43.5" stroke="#7C2D12" strokeWidth="1.9" strokeLinecap="round" fill="none" />
        {/* Blush */}
        <ellipse cx="29.5" cy="40.5" rx="2.8" ry="1.5" fill="#FF4757" fillOpacity="0.22" />
        <ellipse cx="50.5" cy="40.5" rx="2.8" ry="1.5" fill="#FF4757" fillOpacity="0.22" />
        {/* Glasses */}
        {a.accessory === 'glasses' && (
          <g stroke="#0F172A" strokeWidth="1.8" fill="none">
            <rect x="28" y="32.2" width="10.2" height="7.4" rx="2.8" />
            <rect x="41.8" y="32.2" width="10.2" height="7.4" rx="2.8" />
            <line x1="38.2" y1="35.6" x2="41.8" y2="35.6" />
          </g>
        )}
        {/* Headphones */}
        {a.accessory === 'headphones' && (
          <g>
            <path d="M22 36C22 20 58 20 58 36" stroke="#0F172A" strokeWidth="3" fill="none" />
            <rect x="19" y="32" width="6" height="12" rx="3" fill="#FF642E" />
            <rect x="55" y="32" width="6" height="12" rx="3" fill="#22D3EE" />
          </g>
        )}
      </svg>
    </div>
  )
}

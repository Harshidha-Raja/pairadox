import { useState } from 'react'
import { Check } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { getStickerArt, getStickerTilt } from '../../data/stickerArt'

function SingleSticker({ item }) {
  const [broken, setBroken] = useState(false)
  const art = item.art || getStickerArt(item.questionId, item.value)
  const tilt = getStickerTilt(`${item.questionId}:${item.value}`)

  // Fall back to a plain text chip if no artwork exists or loading fails.
  if (!art || broken) {
    return (
      <span
        className={`chip text-[11px] py-0.5 px-2.5 ${item.shared ? 'is-on' : ''}`}
      >
        {item.shared && <Check className="w-3 h-3 shrink-0" />}
        {item.label}
      </span>
    )
  }

  return (
    <span
      tabIndex={0}
      aria-label={item.label}
      className="group/stk relative inline-flex items-center justify-center shrink-0 p-1 rounded-2xl focus:outline-none"
      style={{
        width: 52,
        height: 52,
        transform: `rotate(${tilt})`,
        background: item.shared ? 'var(--pink-soft)' : 'var(--surface-2)',
        border: item.shared ? '2.5px solid var(--pink)' : '2.5px solid var(--cream)',
        boxShadow: '0 3px 0 rgba(0, 0, 0, 0.45)',
      }}
    >
      <img
        src={`/stickers/${art}.webp`}
        alt={item.label}
        onError={() => setBroken(true)}
        className="h-11 w-11 object-contain select-none"
        draggable="false"
      />
      {item.shared && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center border"
          style={{
            background: 'var(--pink)',
            color: 'var(--ink)',
            borderColor: 'var(--cream)',
          }}
        >
          <Check className="w-2.5 h-2.5" strokeWidth={3} />
        </span>
      )}
      {/* Instant hover/focus label (replaces slow native browser title tooltip) */}
      <span
        role="tooltip"
        className="pointer-events-none invisible opacity-0 group-hover/stk:visible group-hover/stk:opacity-100 group-focus-visible/stk:visible group-focus-visible/stk:opacity-100 absolute bottom-full left-1/2 mb-2 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap z-30 border-2"
        style={{
          transform: `translateX(-50%) rotate(calc(${tilt} * -1))`,
          background: 'var(--ink)',
          color: 'var(--cream)',
          borderColor: 'var(--cream)',
          boxShadow: '0 2px 0 rgba(0, 0, 0, 0.5)',
          transition: 'opacity 60ms ease-out',
        }}
      >
        {item.label}
        {item.shared ? ' · Match' : ''}
      </span>
    </span>
  )
}

/**
 * Displays up to `max` actual sticker images (44px tall, die-cut cream outline,
 * deterministic tilt), with shared stickers ringed in pink + check mark.
 */
export function StickerStrip({ items = [], max = 5, showSharedCount = true }) {
  const { tr } = useLanguage()
  if (!items.length) return null

  // Show shared stickers first so common matches are immediately visible.
  const ordered = [
    ...items.filter((it) => it.shared),
    ...items.filter((it) => !it.shared),
  ]
  const sharedCount = ordered.filter((it) => it.shared).length
  const visible = ordered.slice(0, max)
  const extra = Math.max(0, ordered.length - max)

  return (
    <div className="space-y-1.5">
      {showSharedCount && sharedCount > 0 && (
        <p className="text-[11px] font-bold" style={{ color: 'var(--pink)' }}>
          {sharedCount} {tr(sharedCount === 1 ? 'sticker in common' : 'stickers in common')}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 py-0.5">
        {visible.map((item) => (
          <SingleSticker key={`${item.questionId}:${item.value}`} item={item} />
        ))}
        {extra > 0 && (
          <span
            className="sticker-badge text-xs px-2.5 py-1"
            style={{
              '--tilt': '2deg',
              background: 'var(--surface-2)',
              color: 'var(--text)',
            }}
          >
            +{extra}
          </span>
        )}
      </div>
    </div>
  )
}

export default StickerStrip

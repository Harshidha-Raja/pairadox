import { UserRound } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { StickerStrip } from '../ui/StickerStrip'
import { buildPosterCompatibility } from './listingUtils'

export function RoomPosterCard({ room, posterProfile, viewerProfile, onViewProfile }) {
  const { tr } = useLanguage()

  if (!room.ownerId || !posterProfile) {
    return (
      <section className="paper-card p-5 space-y-2">
        <h3 className="display-title text-xl" style={{ color: 'var(--text)' }}>
          {tr("Who you’d live with")}
        </h3>
        <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
          {room.isDemo
            ? tr('Demo listing — no student host is attached to this sample room.')
            : tr('Student host details are available after signing in.')}
        </p>
      </section>
    )
  }

  const { score, stickerItems } = buildPosterCompatibility(viewerProfile, posterProfile)

  return (
    <section className="paper-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="display-title text-xl" style={{ color: 'var(--text)' }}>
          {tr("Who you’d live with")}
        </h3>
        {score !== null && (
          <span className="score-badge text-sm px-3 py-1" style={{ '--tilt': '-4deg' }}>
            {score}%
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {posterProfile.avatar_url ? (
          <img
            src={posterProfile.avatar_url}
            alt={posterProfile.display_name || tr('Student')}
            className="w-12 h-12 rounded-full object-cover border-2 shrink-0"
            style={{ borderColor: 'var(--cream)' }}
          />
        ) : (
          <span
            className="w-12 h-12 rounded-full flex items-center justify-center border-2 shrink-0"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--cream)', color: 'var(--text)' }}
          >
            <UserRound size={22} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-display font-extrabold text-base truncate" style={{ color: 'var(--text)' }}>
            {posterProfile.display_name || tr('SRM Student')}
          </p>
          {(room.houseRules?.flatmateNote || posterProfile.note) && (
            <p className="text-[13px] leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
              “{room.houseRules?.flatmateNote || posterProfile.note}”
            </p>
          )}
        </div>
      </div>

      {stickerItems.length > 0 && (
        <StickerStrip items={stickerItems} max={5} showSharedCount />
      )}

      {onViewProfile && (
        <button
          type="button"
          onClick={() => onViewProfile(posterProfile)}
          className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
        >
          {tr('View profile')}
        </button>
      )}
    </section>
  )
}

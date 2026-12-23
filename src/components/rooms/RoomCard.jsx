import { Bookmark, Clock, MapPin, UserRound } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { useRoomPhotos } from '../../hooks/useRoomPhotos'
import {
  buildPosterCompatibility,
  formatListingRent,
  getAvailabilityLabel,
  getCardMetaLine,
  getFirstName,
  getPrimaryCardBadge,
  getSharingTypeLabel,
} from './listingUtils'

export function RoomCardSkeleton() {
  return (
    <div className="paper-card overflow-hidden flex flex-col">
      <div className="room-skeleton aspect-[4/3] w-full !rounded-none" />
      <div className="p-4 space-y-2.5">
        <div className="room-skeleton h-6 w-2/3" />
        <div className="room-skeleton h-4 w-5/6" />
        <div className="room-skeleton h-4 w-3/4" />
        <div className="room-skeleton h-4 w-1/2" />
      </div>
    </div>
  )
}

export function RoomCard({
  room,
  isSaved = false,
  onToggleSave,
  onOpenDetail,
  posterProfile = null,
  viewerProfile = null,
}) {
  const { tr } = useLanguage()
  const { photos, source } = useRoomPhotos(room)
  const cover = photos[0]
  const rent = formatListingRent(room, tr)
  const badgeLabel = getPrimaryCardBadge(room, tr)
  const sharingLabel = getSharingTypeLabel(room.sharingType, tr)
  const metaLine = sharingLabel
    ? [sharingLabel, room.availableBeds > 0 ? `${room.availableBeds} ${tr(room.availableBeds === 1 ? 'vacancy' : 'vacancies')}` : '']
        .filter(Boolean)
        .join(' · ')
    : getCardMetaLine(room, tr)
  const availableLabel = getAvailabilityLabel(room, tr)
  const headingText = room.buildingName || room.title

  const isRoom = room.listingKind === 'room'
  const compat = isRoom && posterProfile
    ? buildPosterCompatibility(viewerProfile, posterProfile)
    : { score: null }

  const providerLabel = room.providerType === 'broker'
    ? tr('Listed by broker')
    : room.providerType === 'manager'
      ? tr('Listed by manager')
      : tr('Listed by owner')

  return (
    <article
      className="room-card-compact group"
      onClick={(e) => {
        if (!e.target.closest('button, a')) onOpenDetail?.(room)
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpenDetail?.(room)
        }
      }}
      aria-label={room.title}
    >
      {/* 4:3 Photo with max ONE sticker-badge + bookmark */}
      <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
        <img
          src={cover.src}
          alt={room.title}
          className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${room.isFilled ? 'grayscale opacity-75' : ''}`}
          loading="lazy"
        />

        {badgeLabel && (
          <span
            className="sticker-badge absolute top-3 left-3 text-[13px] px-3 py-1"
            style={{
              '--tilt': '-2deg',
              background: room.isFilled ? 'var(--ink)' : 'var(--yellow)',
              color: room.isFilled ? 'var(--cream)' : 'var(--ink)',
            }}
          >
            {badgeLabel}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleSave?.(room)
          }}
          className="room-card-bookmark absolute top-3 right-3"
          style={
            isSaved
              ? { background: 'var(--pink)', color: 'var(--ink)' }
              : { background: 'var(--cream)', color: 'var(--ink)' }
          }
          aria-label={tr(isSaved ? 'Remove saved listing' : 'Save listing')}
          aria-pressed={isSaved}
        >
          <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
        </button>

        {source === 'google' && cover.attribution && (
          <a
            href={cover.attributionUrl || cover.googleMapsUrl || room.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full text-[11px] font-bold"
            style={{ background: 'var(--ink)', color: 'var(--cream)', border: '1px solid var(--cream)' }}
          >
            {cover.attribution} · Google
          </a>
        )}
      </div>

      {/* Strict max 4 text lines */}
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        {/* Line 1: Rent */}
        <p className="font-display font-extrabold text-xl leading-tight truncate" style={{ color: 'var(--pink)' }}>
          {rent.main}
          {rent.unit && (
            <span className="font-sans text-[13px] font-semibold ml-1" style={{ color: 'var(--text-muted)' }}>
              {rent.unit}
            </span>
          )}
        </p>

        {/* Line 2: Building name / Title (1 line truncated) */}
        <h3 className="font-display font-extrabold text-base leading-snug truncate" style={{ color: 'var(--text)' }}>
          {headingText}
        </h3>

        {/* Line 3: Muted meta */}
        <p className="text-[13px] truncate" style={{ color: 'var(--text-muted)' }}>
          {metaLine || tr(room.propertyType)}
        </p>

        {/* Line 4: Locality + minutes + available from */}
        <p className="text-[13px] flex items-center gap-1.5 truncate" style={{ color: 'var(--text-muted)' }}>
          <MapPin size={14} className="shrink-0" style={{ color: 'var(--pink)' }} />
          <span className="truncate">
            {tr(room.locality)}
            {room.googleMapsUrl?.trim() && room.commuteMins != null ? ` · ${room.commuteMins} min` : ''}
            {availableLabel ? ` · ${availableLabel}` : ''}
          </span>
        </p>

        {/* Footer row: Rooms poster + compatibility OR Flats listed-by */}
        <div
          className="mt-auto pt-2.5 flex items-center justify-between gap-2 border-t"
          style={{ borderColor: 'var(--line)' }}
        >
          {isRoom ? (
            posterProfile ? (
              <>
                <span className="inline-flex items-center gap-2 min-w-0 text-[13px] font-bold" style={{ color: 'var(--text)' }}>
                  {posterProfile.avatar_url ? (
                    <img
                      src={posterProfile.avatar_url}
                      alt=""
                      className="w-7 h-7 rounded-full object-cover border shrink-0"
                      style={{ borderColor: 'var(--cream)' }}
                    />
                  ) : (
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}
                    >
                      <UserRound size={14} />
                    </span>
                  )}
                  <span className="truncate">{getFirstName(posterProfile.display_name)}</span>
                </span>
                {compat.score !== null && (
                  <span className="score-badge text-[13px] px-2.5 py-0.5 shrink-0" style={{ '--tilt': '-4deg' }}>
                    {compat.score}%
                  </span>
                )}
              </>
            ) : (
              <span className="text-[13px] inline-flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                <Clock size={14} />
                {room.isDemo ? tr('Sample room listing') : tr('Student room')}
              </span>
            )
          ) : (
            <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              {providerLabel}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

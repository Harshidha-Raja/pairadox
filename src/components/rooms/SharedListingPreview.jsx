import { useEffect, useState } from 'react'
import { Calendar, LogIn, MapPin, Users } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { useApp } from '../../context/AppContext'
import { resolveRoomPhoto } from '../../assets/rooms'
import { fetchListingById } from '../../lib/listings'
import {
  formatListingRent,
  getAvailabilityLabel,
  getSharingTypeLabel,
  normalizeListingRow,
  readRoomsQueryParams,
} from './listingUtils'
import './rooms.css'

/**
 * Short public preview shown when a signed-out visitor opens a shared #/rooms?room=<id> link.
 * Never displays phone numbers or poster identity.
 */
export function SharedListingPreview() {
  const { tr } = useLanguage()
  const { navigate } = useApp()
  const [roomId] = useState(() => readRoomsQueryParams().get('room') || '')
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(roomId))

  useEffect(() => {
    if (!roomId) return
    let active = true
    fetchListingById(roomId)
      .then(({ data }) => {
        if (active && data) setRoom(normalizeListingRow(data))
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [roomId])

  if (loading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
        {tr('Loading listing preview…')}
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-10 space-y-5">
      {room ? (
        <article className="paper-card overflow-hidden">
          <img
            src={resolveRoomPhoto(room.imageSlots?.[0])}
            alt={room.title}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="sticker-badge text-[13px] px-3 py-0.5"
                style={{ '--tilt': '-1.5deg', background: 'var(--yellow)', color: 'var(--ink)' }}
              >
                {room.isDemo
                  ? tr('Demo')
                  : getSharingTypeLabel(room.sharingType, tr) || tr(room.listingKind === 'flat' ? 'Flat' : 'Room')}
              </span>
              {room.listingKind === 'room' && room.availableBeds > 0 && (
                <span className="text-[13px] font-bold" style={{ color: 'var(--pink)' }}>
                  {room.availableBeds} {tr(room.availableBeds === 1 ? 'vacancy' : 'vacancies')}
                </span>
              )}
            </div>

            <h1 className="display-title text-2xl sm:text-3xl" style={{ color: 'var(--text)' }}>
              {room.buildingName || room.title}
            </h1>
            {room.buildingName && room.buildingName !== room.title && (
              <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>{room.title}</p>
            )}

            <p className="font-display font-extrabold text-2xl" style={{ color: 'var(--pink)' }}>
              {formatListingRent(room, tr).main}{' '}
              <span className="font-sans text-[13px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {formatListingRent(room, tr).unit}
              </span>
            </p>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px]" style={{ color: 'var(--text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} style={{ color: 'var(--pink)' }} />
                {tr(room.locality)}
              </span>
              {getAvailabilityLabel(room, tr) && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} />
                  {getAvailabilityLabel(room, tr)}
                </span>
              )}
              {room.preferredYear && (
                <span className="inline-flex items-center gap-1.5">
                  <Users size={14} />
                  {tr(room.preferredYear)}
                </span>
              )}
            </div>
          </div>
        </article>
      ) : (
        <div className="paper-card p-8 text-center space-y-2">
          <h1 className="display-title text-2xl" style={{ color: 'var(--text)' }}>
            {tr('Sign in to view this listing')}
          </h1>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Use your @srmist.edu.in account to explore full details, photos, and contact options.')}
          </p>
        </div>
      )}

      <div className="paper-card p-5 text-center space-y-3">
        <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
          {tr('Sign in with your SRM email to see full details, compatibility, and connect safely.')}
        </p>
        <button
          type="button"
          onClick={() => navigate('auth')}
          className="btn-seal w-full min-h-[44px] text-[14px] cursor-pointer"
        >
          <LogIn size={17} />
          {tr('Sign in with SRM email')}
        </button>
      </div>
    </div>
  )
}

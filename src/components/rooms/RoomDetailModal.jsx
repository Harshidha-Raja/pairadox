import { roomDescription } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  Bath,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Flag,
  Lock,
  MapPin,
  ShieldCheck,
  Snowflake,
  Utensils,
  Wifi,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useRoomPhotos } from '../../hooks/useRoomPhotos'
import { formatDateShort, formatINR } from '../../services/format'
import { Modal } from '../ui/Modal'
import { Neighbourhood } from './Neighbourhood'
import { RoomFeedback } from './RoomFeedback'
import './rooms.css'

export function RoomDetailModal({ room, onClose, onEdit }) {
  const { tr, locale } = useLanguage()
  const {
    savedRoomIds,
    toggleSaveRoom,
    toggleRoomFilled,
    submitReport,
    profiles,
    sendMatchRequest,
    navigate,
  } = useApp()

  const [slide, setSlide] = useState(0)
  const [showReport, setShowReport] = useState(false)
  const [reason, setReason] = useState('Inaccurate rent or deposit')
  const [details, setDetails] = useState('')
  const [mapView, setMapView] = useState(null)
  const returnTo = useRef(null)
  const body = useRef(null)

  function openMap(event) {
    returnTo.current = { trigger: event.currentTarget, scroll: body.current.parentElement.scrollTop }
    setMapView('map')
  }

  useLayoutEffect(() => {
    if (mapView) {
      body.current.parentElement.scrollTop = 0
      body.current.querySelector('.map-back')?.focus({ preventScroll: true })
    } else if (returnTo.current) {
      body.current.parentElement.scrollTop = returnTo.current.scroll
      returnTo.current.trigger.focus({ preventScroll: true })
      returnTo.current = null
    }
  }, [mapView])

  const { photos, source } = useRoomPhotos(room)

  if (!room) return null

  const currentPhoto = photos[slide % photos.length]
  const isSaved = savedRoomIds.includes(room.id)
  const poster = profiles.find((p) => p.id === room.postedById)
  const jump = id => document.getElementById(id)?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })

  const handleReport = (e) => {
    e.preventDefault()
    submitReport({
      targetType: 'listing',
      targetId: room.id,
      targetTitle: room.title,
      reason,
      details,
    })
    setShowReport(false)
    setDetails('')
  }

  return (
    <Modal
      isOpen={Boolean(room)}
      onClose={mapView ? () => setMapView(null) : onClose}
      title={mapView ? tr('Map around ' + room.locality) : room.title}
      fullScreen={!!mapView}
      subtitle={[room.propertyType, room.locality, room.roomType].map(tr).join(' · ')}
      maxWidth="max-w-3xl"
    >
      <div ref={body} className={mapView ? 'room-details map-expanded' : 'space-y-5 room-details'}>
        <nav aria-label={tr("Flat details")} className="room-jumps">
          <button onClick={() => jump('room-info')}><img src="/stickers/chair.webp" alt="" />{tr("Room")}</button>
          <button onClick={event => window.matchMedia('(max-width: 790px)').matches ? openMap(event) : jump('room-map')}><img src="/stickers/library.webp" alt="" />{tr("Map & commute")}</button>
          <button onClick={() => jump('room-reviews')}><img src="/stickers/friends.webp" alt="" />{tr("Reviews")}</button>
        </nav>
        {/* Carousel */}
        <div id="room-info" className="relative aspect-[16/8] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800">
          <img
            src={currentPhoto.src}
            alt={room.title}
            className="w-full h-full object-cover"
          />
          {source === 'google' && currentPhoto.attribution && (
            <a
              href={currentPhoto.attributionUrl || currentPhoto.googleMapsUrl || room.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-3 right-3 z-10 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'var(--ink)', color: 'var(--cream)', border: '1px solid var(--cream)' }}
            >
              {tr('Photo:')} {currentPhoto.attribution} · Google
            </a>
          )}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlide((s) => (s - 1 + photos.length) % photos.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-navy/60 text-white cursor-pointer"
                aria-label={tr("Previous image")}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlide((s) => (s + 1) % photos.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-navy/60 text-white cursor-pointer"
                aria-label={tr("Next image")}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
            <span
              className="sticker-badge text-xs"
              style={{
                '--tilt': '-1.5deg',
                background: room.isFilled ? 'var(--ink)' : 'var(--yellow)',
                color: room.isFilled ? 'var(--cream)' : 'var(--ink)',
              }}
            >
              {tr(room.isFilled ? 'Currently Filled' : `${room.availableBeds} of ${room.totalBeds} bed(s) available`)}
            </span>
            {room.guardianApproved && (
              <span
                className="sticker-badge text-xs"
                style={{ '--tilt': '1.5deg', background: 'var(--pink)', color: 'var(--ink)' }}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> {tr("Guardian-Approved")}
              </span>
            )}
          </div>
        </div>

        {/* Privacy note */}
        <div
          className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border-2 text-xs"
          style={{ background: 'var(--pink-soft)', borderColor: 'var(--line)', color: 'var(--text)' }}
        >
          <Lock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pink)' }} />
          <span>
            <strong>{tr("General area only.")}</strong> {tr(room.areaNote || room.locality)}{tr(". Directions start at a public landmark.")}
          </span>
        </div>

        {/* Cost Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl border-2" style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)' }}>
            <p style={{ color: 'var(--text-muted)' }}>{tr("Rent / person")}</p>
            <p className="font-display text-lg font-extrabold" style={{ color: 'var(--pink)' }}>{formatINR(room.monthlyRent)}</p>
          </div>
          <div className="p-3 rounded-2xl border-2" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
            <p style={{ color: 'var(--text-muted)' }}>{tr("Security deposit")}</p>
            <p className="font-display text-lg font-extrabold" style={{ color: 'var(--text)' }}>{formatINR(room.deposit)}</p>
          </div>
          <div className="p-3 rounded-2xl border-2" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
            <p style={{ color: 'var(--text-muted)' }}>{tr("Maintenance")}</p>
            <p className="font-display text-lg font-extrabold" style={{ color: 'var(--text)' }}>
              {tr(room.maintenance > 0 ? formatINR(room.maintenance) : 'Included')}
            </p>
          </div>
          <div className="p-3 rounded-2xl border-2" style={{ background: 'var(--yellow-soft)', borderColor: 'var(--yellow)' }}>
            <p style={{ color: 'var(--text-muted)' }}>{tr("Lister’s estimate")}</p>
            <p className="font-display text-lg font-extrabold" style={{ color: 'var(--yellow)' }}>{room.commuteMins} {tr("min")}</p>
          </div>
        </div>

        {/* Amenities & Specs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
          <div
            className={`flex items-center gap-2 p-2.5 rounded-xl border-2 ${room.wifi ? '' : 'opacity-50'}`}
            style={room.wifi ? { borderColor: 'var(--pink)', background: 'var(--pink-soft)', color: 'var(--text)' } : { borderColor: 'var(--line)' }}
          >
            <Wifi className="w-4 h-4" /> {tr("Wi-Fi")} {tr(room.wifi ? 'Yes' : 'No')}
          </div>
          <div
            className={`flex items-center gap-2 p-2.5 rounded-xl border-2 ${room.ac ? '' : 'opacity-50'}`}
            style={room.ac ? { borderColor: 'var(--yellow)', background: 'var(--yellow-soft)', color: 'var(--text)' } : { borderColor: 'var(--line)' }}
          >
            <Snowflake className="w-4 h-4" /> {tr("AC")} {tr(room.ac ? 'Yes' : 'No')}
          </div>
          <div
            className={`flex items-center gap-2 p-2.5 rounded-xl border-2 ${room.kitchen ? '' : 'opacity-50'}`}
            style={room.kitchen ? { borderColor: 'var(--pink)', background: 'var(--pink-soft)', color: 'var(--text)' } : { borderColor: 'var(--line)' }}
          >
            <Utensils className="w-4 h-4" /> {tr("Kitchen")} {tr(room.kitchen ? 'Yes' : 'No')}
          </div>
          <div
            className={`flex items-center gap-2 p-2.5 rounded-xl border-2 ${room.attachedBath ? '' : 'opacity-50'}`}
            style={room.attachedBath ? { borderColor: 'var(--cream)', background: 'var(--surface-2)', color: 'var(--text)' } : { borderColor: 'var(--line)' }}
          >
            <Bath className="w-4 h-4" /> {tr("Attached Bath")} {tr(room.attachedBath ? 'Yes' : 'No')}
          </div>
        </div>

        <div className="text-sm space-y-2 leading-relaxed" style={{ color: 'var(--text)' }}>
          <p>{roomDescription(room, tr)}</p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            <strong>{tr("Furnishing:")}</strong> {tr(room.furnishing)}
            {room.configuration ? <> · <strong>{tr("Config:")}</strong> {tr(room.configuration)}{room.areaSqft ? ` (${room.areaSqft} sqft)` : ''}</> : null}
            {' · '}<strong>{tr("Electricity:")}</strong> {tr(room.electricity)}
            {room.waterBilling ? <> · <strong>{tr("Water:")}</strong> {tr(room.waterBilling)}</> : null}
            {' · '}<strong>{tr("Policy:")}</strong> {tr(room.genderPolicy)}
            {' · '}<strong>{tr("Available from:")}</strong> {formatDateShort(room.moveInAvailable, locale)}
          </p>
          {(room.totalRent > room.monthlyRent || room.brokerage === 0 || room.mealsProvided?.length || room.houseRules) && (
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold pt-1">
              {room.totalRent > room.monthlyRent && (
                <span className="chip text-[11px] py-0.5 px-2.5">
                  {tr("Total rent:")} {formatINR(room.totalRent)}/mo
                </span>
              )}
              {room.brokerage === 0 && (
                <span className="chip text-[11px] py-0.5 px-2.5">
                  {tr("Zero brokerage")}
                </span>
              )}
              {room.mealsProvided?.length > 0 && (
                <span className="chip text-[11px] py-0.5 px-2.5">
                  {tr("Meals:")} {room.mealsProvided.map(tr).join(', ')}
                </span>
              )}
              {room.houseRules && (
                <>
                  <span className="chip text-[11px] py-0.5 px-2.5">
                    {tr("Curfew:")} {tr(room.houseRules.curfew || 'None')}
                  </span>
                  <span className="chip text-[11px] py-0.5 px-2.5">
                    {tr(room.houseRules.guestsAllowed ? 'Guests allowed' : 'No guests')}
                  </span>
                  <span className="chip text-[11px] py-0.5 px-2.5">
                    {tr(room.houseRules.petsAllowed ? 'Pets allowed' : 'No pets')}
                  </span>
                </>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
              {tr(room.locality)}{room.distanceKm != null ? ` · ${room.distanceKm} km ${tr("to SRM gate")}` : ''}
            </span>
            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {tr("Listed by")} {poster?.name || tr('Student member')}</span>
            {room.googleMapsUrl && (
              <a
                href={room.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline"
                style={{ color: 'var(--pink)' }}
              >
                {tr("Open in Google Maps")}
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--line)' }}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReport((r) => !r)}
              className="btn-outline px-3 py-2 text-xs cursor-pointer"
              style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
            >
              <Flag className="w-3.5 h-3.5" /> {tr("Report suspicious listing")}
            </button>
            <button
              type="button"
              onClick={() => toggleRoomFilled(room.id)}
              className="btn-outline px-3 py-2 text-xs cursor-pointer"
            >
              {tr(room.isFilled ? 'Mark Available' : 'Mark Filled')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(room)}
              className="btn-outline px-3.5 py-2 text-xs cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> {tr("Edit")}
            </button>
            <button
              type="button"
              onClick={() => toggleSaveRoom(room.id)}
              className={`px-3.5 py-2 text-xs cursor-pointer ${isSaved ? 'btn-seal' : 'btn-outline'}`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              {tr(isSaved ? 'Saved' : 'Save')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (poster) {
                  sendMatchRequest(poster.id, `Interested in ${room.title} in ${room.locality}!`)
                }
                onClose?.()
                navigate('messages')
              }}
              className="btn-seal px-5 py-2 text-xs cursor-pointer"
            >
              {tr("Request to Connect")}
            </button>
          </div>
        </div>

        {showReport && (
          <form
            onSubmit={handleReport}
            className="p-4 rounded-2xl border-2 space-y-2.5"
            style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)' }}
          >
            <p className="text-xs font-bold" style={{ color: 'var(--pink-deep)' }}>{tr("Report suspicious listing")}</p>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 text-xs"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
            >
              <option value="Inaccurate rent or deposit">{tr("Inaccurate rent or deposit")}</option>
              <option value="Broker posing as student">{tr("Broker posing as student")}</option>
              <option value="Already filled / unresponsive">{tr("Already filled / unresponsive")}</option>
              <option value="Safety or misleading photos">{tr("Safety or misleading photos")}</option>
              <option value="Ragging or harassment">{tr("Ragging or harassment")}</option>
            </select>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={tr("Optional note for moderation review...")}
              className="w-full px-3 py-2 rounded-xl border-2 text-xs resize-none"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
            />
            <button
              type="submit"
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {tr("Flag locally in demo")}
            </button>
          </form>
        )}
        <Neighbourhood room={room} mapView={mapView} setMapView={setMapView} openMap={openMap} />
        <RoomFeedback room={room} />
      </div>
    </Modal>
  )
}

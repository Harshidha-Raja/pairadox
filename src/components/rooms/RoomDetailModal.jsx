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
import { resolveRoomPhoto } from '../../assets/rooms'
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

  if (!room) return null

  const photos = (room.imageSlots?.length ? room.imageSlots : ['twin']).map(resolveRoomPhoto)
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
            src={photos[slide % photos.length]}
            alt={room.title}
            className="w-full h-full object-cover"
          />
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
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${room.isFilled ? 'bg-slate-900/85 text-white' : 'bg-white/95 text-teal-700'}`}>
              {tr(room.isFilled ? 'Currently Filled' : `${room.availableBeds} of ${room.totalBeds} bed(s) available`)}
            </span>
            {room.guardianApproved && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-lavender text-white">
                <ShieldCheck className="w-3.5 h-3.5" /> {tr("Guardian-Approved")}
              </span>
            )}
          </div>
        </div>

        {/* Privacy note */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-ocean/[0.07] dark:bg-cyan/[0.08] text-xs text-slate-700 dark:text-slate-200">
          <Lock className="w-4 h-4 text-ocean dark:text-cyan shrink-0 mt-0.5" />
          <span>
            <strong>{tr("General area only.")}</strong> {tr(room.areaNote || room.locality)}{tr(". Directions start at a public landmark.")}
          </span>
        </div>

        {/* Cost Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-fire/10 border border-fire/20">
            <p className="text-slate-500 dark:text-slate-400">{tr("Rent / person")}</p>
            <p className="font-display text-lg font-extrabold text-fire">{formatINR(room.monthlyRent)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-card border border-slate-200/70 dark:border-slate-700">
            <p className="text-slate-500 dark:text-slate-400">{tr("Security deposit")}</p>
            <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">{formatINR(room.deposit)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-navy-card border border-slate-200/70 dark:border-slate-700">
            <p className="text-slate-500 dark:text-slate-400">{tr("Maintenance")}</p>
            <p className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
              {tr(room.maintenance > 0 ? formatINR(room.maintenance) : 'Included')}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-ocean/10 border border-ocean/20">
            <p className="text-slate-500 dark:text-slate-400">{tr("Lister’s estimate")}</p>
            <p className="font-display text-lg font-extrabold text-ocean dark:text-cyan">{room.commuteMins} {tr("min")}</p>
          </div>
        </div>

        {/* Amenities & Specs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-semibold">
          <div className={`flex items-center gap-2 p-2.5 rounded-xl border ${room.wifi ? 'border-aqua/30 bg-aqua/10 text-teal-800 dark:text-aqua' : 'border-slate-200 dark:border-slate-700 opacity-50'}`}>
            <Wifi className="w-4 h-4" /> {tr("Wi-Fi")} {tr(room.wifi ? 'Yes' : 'No')}
          </div>
          <div className={`flex items-center gap-2 p-2.5 rounded-xl border ${room.ac ? 'border-cyan/40 bg-cyan/10 text-sky-700 dark:text-cyan' : 'border-slate-200 dark:border-slate-700 opacity-50'}`}>
            <Snowflake className="w-4 h-4" /> {tr("AC")} {tr(room.ac ? 'Yes' : 'No')}
          </div>
          <div className={`flex items-center gap-2 p-2.5 rounded-xl border ${room.kitchen ? 'border-fire/30 bg-fire/10 text-fire' : 'border-slate-200 dark:border-slate-700 opacity-50'}`}>
            <Utensils className="w-4 h-4" /> {tr("Kitchen")} {tr(room.kitchen ? 'Yes' : 'No')}
          </div>
          <div className={`flex items-center gap-2 p-2.5 rounded-xl border ${room.attachedBath ? 'border-ocean/30 bg-ocean/10 text-ocean dark:text-cyan' : 'border-slate-200 dark:border-slate-700 opacity-50'}`}>
            <Bath className="w-4 h-4" /> {tr("Attached Bath")} {tr(room.attachedBath ? 'Yes' : 'No')}
          </div>
        </div>

        <div className="text-sm text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
          <p>{roomDescription(room, tr)}</p>
          <p className="text-xs text-slate-500">
            <strong>{tr("Furnishing:")}</strong> {tr(room.furnishing)} · <strong>{tr("Electricity:")}</strong> {tr(room.electricity)} · <strong>{tr("Policy:")}</strong> {tr(room.genderPolicy)} · <strong>{tr("Available from:")}</strong> {formatDateShort(room.moveInAvailable, locale)}
          </p>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-ocean" /> {tr(room.locality)}</span>
            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {tr("Listed by")} {poster?.name || tr('Student member')}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReport((r) => !r)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-sunset hover:bg-sunset/10 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" /> {tr("Report suspicious listing")}
            </button>
            <button
              type="button"
              onClick={() => toggleRoomFilled(room.id)}
              className="px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              {tr(room.isFilled ? 'Mark Available' : 'Mark Filled')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit?.(room)}
              className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> {tr("Edit")}
            </button>
            <button
              type="button"
              onClick={() => toggleSaveRoom(room.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                isSaved ? 'border-fire/40 bg-fire/10 text-fire' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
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
              className="px-5 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer"
            >
              {tr("Request to Connect")}
            </button>
          </div>
        </div>

        {showReport && (
          <form onSubmit={handleReport} className="p-4 rounded-2xl bg-sunset/10 border border-sunset/25 space-y-2.5">
            <p className="text-xs font-bold text-sunset">{tr("Report suspicious listing")}</p>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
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
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs resize-none"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-sunset text-white text-xs font-bold cursor-pointer">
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

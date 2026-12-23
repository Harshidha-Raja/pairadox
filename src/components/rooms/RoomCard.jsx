import { roomDescription } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bath,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  ShieldCheck,
  Snowflake,
  Utensils,
  Wifi,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useRoomPhotos } from '../../hooks/useRoomPhotos'
import { formatINR } from '../../services/format'
import { RoomSummary } from './RoomFeedback'

export function RoomCard({ room, onOpenDetail, onEdit }) {
  const { tr } = useLanguage()
  const { savedRoomIds, toggleSaveRoom, currentUser, toggleRoomFilled } = useApp()
  const [slide, setSlide] = useState(0)

  const { photos, source } = useRoomPhotos(room)
  const activeSlide = slide % photos.length
  const currentPhoto = photos[activeSlide]
  const isSaved = savedRoomIds.includes(room.id)
  const isOwner = room.postedById === currentUser?.id

  const nextSlide = (e) => {
    e.stopPropagation()
    setSlide((s) => (s + 1) % photos.length)
  }
  const prevSlide = (e) => {
    e.stopPropagation()
    setSlide((s) => (s - 1 + photos.length) % photos.length)
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="paper-card overflow-hidden flex flex-col h-full group cursor-pointer"
      onClick={e => { if (!e.target.closest('button, a')) onOpenDetail?.(room) }}
    >
      {/* Image Carousel */}
      <div className="relative aspect-[16/10] w-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
        <img
          src={currentPhoto.src}
          alt={tr(`${room.title} photo ${activeSlide + 1}`)}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${room.isFilled ? 'grayscale opacity-75' : ''}`}
          loading="lazy"
        />
        {source === 'google' && currentPhoto.attribution && (
          <a
            href={currentPhoto.attributionUrl || currentPhoto.googleMapsUrl || room.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-full text-[9px] font-bold"
            style={{ background: 'var(--ink)', color: 'var(--cream)', border: '1px solid var(--cream)' }}
          >
            {tr('Photo:')} {currentPhoto.attribution} · Google
          </a>
        )}

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span
              className="sticker-badge text-[11px]"
              style={{
                '--tilt': '-2deg',
                background: room.isFilled ? 'var(--ink)' : 'var(--yellow)',
                color: room.isFilled ? 'var(--cream)' : 'var(--ink)',
              }}
            >
              {tr(room.isFilled
                ? 'Filled'
                : `${room.availableBeds} bed${room.availableBeds > 1 ? 's' : ''} open`)}
            </span>
            {room.guardianApproved && (
              <span
                className="sticker-badge text-[10px]"
                style={{ '--tilt': '1.5deg', background: 'var(--pink)', color: 'var(--ink)' }}
              >
                <ShieldCheck className="w-3 h-3" /> {tr("Guardian-Approved")}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              toggleSaveRoom(room.id)
            }}
            className="p-2 rounded-full border-2 cursor-pointer"
            style={
              isSaved
                ? { background: 'var(--pink)', color: 'var(--ink)', borderColor: 'var(--cream)' }
                : { background: 'var(--cream)', color: 'var(--ink)', borderColor: 'var(--ink)' }
            }
            aria-label={tr(isSaved ? 'Remove saved room' : 'Save room')}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Carousel arrows */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'var(--ink)', color: 'var(--cream)' }}
              aria-label={tr("Previous photo")}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
              style={{ background: 'var(--ink)', color: 'var(--cream)' }}
              aria-label={tr("Next photo")}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
              {photos.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${idx === activeSlide ? 'w-5' : 'w-1.5 opacity-60'}`}
                  style={{ background: 'var(--cream)' }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--pink)' }}>
              {tr(room.propertyType)} · {tr(room.roomType)}
            </p>
            <h3 className="font-display font-extrabold text-lg leading-snug truncate mt-0.5" style={{ color: 'var(--text)' }}>
              {room.title}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display font-extrabold text-lg leading-none" style={{ color: 'var(--pink)' }}>
              {formatINR(room.monthlyRent)}
            </p>
            <p className="text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>{tr("per person/mo")}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
            {tr(room.locality)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            ~{room.commuteMins} {tr("min to campus")}
          </span>
        </div>

        <p className="text-xs line-clamp-2 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {roomDescription(room, tr)}
        </p>

        {/* Amenity pills */}
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          {room.wifi && (
            <span className="chip text-[11px] py-0.5 px-2.5">
              <Wifi className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr("Wi-Fi")}
            </span>
          )}
          {room.ac && (
            <span className="chip text-[11px] py-0.5 px-2.5">
              <Snowflake className="w-3 h-3" style={{ color: 'var(--yellow)' }} /> {tr("AC")}
            </span>
          )}
          {room.kitchen && (
            <span className="chip text-[11px] py-0.5 px-2.5">
              <Utensils className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr("Kitchen")}
            </span>
          )}
          {room.attachedBath && (
            <span className="chip text-[11px] py-0.5 px-2.5">
              <Bath className="w-3 h-3" style={{ color: 'var(--text-muted)' }} /> {tr("Attached Bath")}
            </span>
          )}
        </div>

        <RoomSummary room={room} />
        {/* Footer actions */}
        <div className="mt-auto pt-3 border-t flex items-center gap-2" style={{ borderColor: 'var(--line)' }}>
          <button
            type="button"
            onClick={() => onOpenDetail?.(room)}
            className="btn-seal flex-1 py-2 text-xs cursor-pointer"
          >
            {tr("Details, map & reviews")}
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => onEdit?.(room)}
              className="btn-outline p-2 cursor-pointer"
              aria-label={tr("Edit listing")}
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleRoomFilled(room.id)}
            className="btn-outline px-3 py-2 text-[11px] cursor-pointer"
            title={tr("Vacancy tracking toggle")}
          >
            {tr(room.isFilled ? 'Reopen' : 'Mark Filled')}
          </button>
        </div>
      </div>
    </motion.article>
  )
}

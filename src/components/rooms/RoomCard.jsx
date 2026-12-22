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
import { resolveRoomPhoto } from '../../assets/rooms'
import { formatINR } from '../../services/format'
import { RoomSummary } from './RoomFeedback'

export function RoomCard({ room, onOpenDetail, onEdit }) {
  const { tr } = useLanguage()
  const { savedRoomIds, toggleSaveRoom, currentUser, toggleRoomFilled } = useApp()
  const [slide, setSlide] = useState(0)

  const photos = (room.imageSlots?.length ? room.imageSlots : ['twin']).map(resolveRoomPhoto)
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
      className="surface-card rounded-3xl overflow-hidden flex flex-col h-full group cursor-pointer"
      onClick={e => { if (!e.target.closest('button, a')) onOpenDetail?.(room) }}
    >
      {/* Image Carousel */}
      <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <img
          src={photos[slide]}
          alt={tr(`${room.title} photo ${slide + 1}`)}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${room.isFilled ? 'grayscale opacity-75' : ''}`}
          loading="lazy"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full backdrop-blur-md shadow-sm ${
                room.isFilled
                  ? 'bg-slate-900/85 text-white'
                  : 'bg-white/90 text-teal-700'
              }`}
            >
              {tr(room.isFilled
                ? 'Filled'
                : `${room.availableBeds} bed${room.availableBeds > 1 ? 's' : ''} open`)}
            </span>
            {room.guardianApproved && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-lavender/90 text-white backdrop-blur-md">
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
            className={`p-2 rounded-full backdrop-blur-md shadow-sm transition-colors cursor-pointer ${
              isSaved ? 'bg-fire text-white' : 'bg-white/85 text-slate-700 hover:text-fire'
            }`}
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
              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-navy/55 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
              aria-label={tr("Previous photo")}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-navy/55 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
              aria-label={tr("Next photo")}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5">
              {photos.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${idx === slide ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`}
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
            <p className="text-[11px] font-bold uppercase tracking-wider text-ocean dark:text-cyan">
              {tr(room.propertyType)} · {tr(room.roomType)}
            </p>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white leading-snug truncate mt-0.5">
              {room.title}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display font-extrabold text-lg text-fire leading-none">
              {formatINR(room.monthlyRent)}
            </p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">{tr("per person/mo")}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-ocean dark:text-cyan" />
            {tr(room.locality)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            ~{room.commuteMins} {tr("min to campus")}
          </span>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {roomDescription(room, tr)}
        </p>

        {/* Amenity pills */}
        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          {room.wifi && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ocean/10 text-ocean dark:bg-cyan/15 dark:text-cyan">
              <Wifi className="w-3 h-3" /> {tr("Wi-Fi")}
            </span>
          )}
          {room.ac && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan/15 text-sky-700 dark:text-cyan">
              <Snowflake className="w-3 h-3" /> {tr("AC")}
            </span>
          )}
          {room.kitchen && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fire/10 text-fire">
              <Utensils className="w-3 h-3" /> {tr("Kitchen")}
            </span>
          )}
          {room.attachedBath && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Bath className="w-3 h-3" /> {tr("Attached Bath")}
            </span>
          )}
        </div>

        <RoomSummary room={room} />
        {/* Footer actions */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDetail?.(room)}
            className="flex-1 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer"
          >
            {tr("Details, map & reviews")}
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={() => onEdit?.(room)}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label={tr("Edit listing")}
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleRoomFilled(room.id)}
            className="px-3 py-2.5 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-fire/40 hover:text-fire cursor-pointer"
            title={tr("Vacancy tracking toggle")}
          >
            {tr(room.isFilled ? 'Reopen' : 'Mark Filled')}
          </button>
        </div>
      </div>
    </motion.article>
  )
}

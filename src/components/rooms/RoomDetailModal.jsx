import { useEffect, useRef, useState } from 'react'
import {
  Bath,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  ExternalLink,
  Flag,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Share2,
  ShieldCheck,
  Snowflake,
  Trash2,
  Utensils,
  Wifi,
} from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { useRoomFeedbackContext } from '../../context/RoomFeedbackContext'
import { useRoomPhotos } from '../../hooks/useRoomPhotos'
import { formatINR } from '../../services/format'
import { fetchContact, submitListingReport, getFriendlyListingError } from '../../lib/listings'
import { fetchMyConnections, getFriendlyConnectionError, sendConnectionRequest } from '../../lib/connections'
import { stickersToQuizState } from '../../lib/stickerSync'
import { Modal } from '../ui/Modal'
import { ProfileDetailModal } from '../discovery/ProfileDetailModal'
import { Neighbourhood } from './Neighbourhood'
import { RoomFeedback, RoomSummary } from './RoomFeedback'
import { RoomPosterCard } from './RoomPosterCard'
import {
  buildPosterCompatibility,
  buildShareListingUrl,
  buildShareWhatsAppUrl,
  formatListingRent,
  formatShortDate,
  getAvailabilityLabel,
  getSharingTypeLabel,
} from './listingUtils'
import './rooms.css'

export function RoomDetailModal({
  room,
  onClose,
  onEdit,
  onToggleFilled,
  onDelete,
  isSaved = false,
  onToggleSave,
  posterProfile = null,
  viewerProfile = null,
  isAdmin = false,
}) {
  const { tr } = useLanguage()
  const { user } = useAuth()
  const { navigate, showToast } = useApp()
  const feedbackCtx = useRoomFeedbackContext()

  const [slide, setSlide] = useState(0)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [reason, setReason] = useState('Inaccurate rent or deposit')
  const [details, setDetails] = useState('')
  const [submittingReport, setSubmittingReport] = useState(false)
  const [mapView, setMapView] = useState(null)
  const [contact, setContact] = useState(null)
  const [connection, setConnection] = useState(null)
  const [loadingConnection, setLoadingConnection] = useState(() =>
    Boolean(room && !room.isDemo && user?.id && room.listingKind !== 'flat' && room.ownerId && room.ownerId !== user.id)
  )
  const [connecting, setConnecting] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showPosterProfile, setShowPosterProfile] = useState(false)
  const touchStartX = useRef(null)
  const menuWrapRef = useRef(null)

  // Load private flat contact (RLS: authenticated only) or student connection state.
  useEffect(() => {
    if (!room || room.isDemo || !user?.id) return
    let active = true
    if (room.listingKind === 'flat') {
      fetchContact(room.id).then(({ data }) => {
        if (active) setContact(data || null)
      }).catch(() => {})
    } else if (room.ownerId && room.ownerId !== user.id) {
      fetchMyConnections(user.id).then(({ data }) => {
        if (!active) return
        const found = (data || []).find(
          (c) =>
            (c.requester === user.id && c.receiver === room.ownerId) ||
            (c.requester === room.ownerId && c.receiver === user.id)
        )
        setConnection(found || null)
        setLoadingConnection(false)
      }).catch(() => {
        if (active) setLoadingConnection(false)
      })
    }
    return () => { active = false }
  }, [room, user?.id])

  const { photos, source } = useRoomPhotos(room)
  const activeSlide = photos.length > 0 ? slide % photos.length : 0

  useEffect(() => {
    if (!room) return
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setSlide((s) => (s - 1 + photos.length) % photos.length)
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setSlide((s) => (s + 1) % photos.length)
      } else if (e.key === 'Escape' && menuOpen) {
        e.stopPropagation()
        setMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [room, photos.length, menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => {
      if (!menuWrapRef.current?.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [menuOpen])

  if (!room) return null

  const currentPhoto = photos[activeSlide] || photos[0]
  const rentInfo = formatListingRent(room, tr)
  const isOwner = Boolean(user?.id && room.ownerId && room.ownerId === user.id)
  const canManage = isOwner || isAdmin
  const isFlat = room.listingKind === 'flat'
  const showReviewedBadge = room.status === 'active' && !room.isDemo

  const roomCommentsCount = (feedbackCtx?.comments || []).filter((c) => c.room_id === room.id).length
  const hasAnyRating = (feedbackCtx?.ratings || []).some((r) => r.room_id === room.id)

  const monthlyRentNum = Number(room.monthlyRent) || 0
  const depositNum = Number(room.deposit) || 0
  const brokerageNum = Number(room.brokeragePerPerson ?? room.brokerage) || 0
  const moveInParts = [
    monthlyRentNum > 0 && `${formatINR(monthlyRentNum)} ${tr('rent')}`,
    depositNum > 0 && `${formatINR(depositNum)} ${tr('deposit')}`,
    brokerageNum > 0 && `${formatINR(brokerageNum)} ${tr('brokerage')}`,
  ].filter(Boolean)
  const hasMoveInCalc = room.rentType !== 'contact' && moveInParts.length > 0
  const dayOneTotal = monthlyRentNum + depositNum + brokerageNum
  const shareUrl = buildShareListingUrl(room)
  const shareWaUrl = buildShareWhatsAppUrl(room, tr)
  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      showToast('Listing link copied!', 'success')
    } catch {
      showToast('Could not copy automatically.', 'info')
    }
  }

  const keyFacts = isFlat
    ? [
        { label: tr('Rent'), value: rentInfo.main },
        { label: tr('Deposit'), value: room.deposit != null ? formatINR(room.deposit) : tr('Ask owner') },
        { label: tr('Bedrooms'), value: room.configuration || tr(room.roomType || 'Flat') },
        { label: tr('Furnishing'), value: tr(room.furnishing || 'Not listed') },
      ]
    : [
        { label: tr('Rent / person'), value: rentInfo.main },
        { label: tr('Deposit'), value: room.deposit != null ? formatINR(room.deposit) : tr('Not listed') },
        {
          label: tr('Vacancies'),
          value: room.isFilled ? tr('Filled') : `${room.availableBeds} / ${room.totalBeds}`,
        },
        { label: tr('Available from'), value: getAvailabilityLabel(room, tr) || formatShortDate(room.moveInAvailable) || tr('Now') },
      ]

  const amenityItems = [
    room.wifi && { label: tr('Wi-Fi'), Icon: Wifi },
    room.ac && { label: tr('AC'), Icon: Snowflake },
    room.kitchen && { label: tr('Kitchen'), Icon: Utensils },
    room.attachedBath && { label: tr('Attached Bath'), Icon: Bath },
    ...(room.amenities || []).map((label) => ({ label: tr(label), Icon: Check })),
  ].filter(Boolean)

  const handleReportSubmit = async (e) => {
    e.preventDefault()
    if (!user?.id) {
      showToast('Please sign in to report a listing.', 'warning')
      return
    }
    setSubmittingReport(true)
    const { error } = await submitListingReport({
      targetType: 'listing',
      targetId: room.id,
      listingId: room.id,
      reporterId: user.id,
      reason,
      details,
    })
    setSubmittingReport(false)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    setShowReport(false)
    setDetails('')
    showToast('Report submitted for review.', 'success')
  }

  const handleConnect = async () => {
    if (!user?.id || !room.ownerId) {
      showToast('Please sign in to connect with this student.', 'warning')
      return
    }
    if (room.ownerId === user.id) {
      showToast('You cannot message your own listing.', 'info')
      return
    }
    if (connection?.status === 'accepted') {
      onClose?.()
      navigate('messages', { thread: connection.id })
      return
    }
    if (connection) {
      showToast('A connect request already exists with this student.', 'info')
      return
    }
    setConnecting(true)
    const { data, error, alreadyExists } = await sendConnectionRequest({
      requesterId: user.id,
      receiverId: room.ownerId,
    })
    setConnecting(false)
    if (error) {
      if (error.code === '23505') {
        fetchMyConnections(user.id).then(({ data: rows }) => {
          const found = (rows || []).find(
            (c) =>
              (c.requester === user.id && c.receiver === room.ownerId) ||
              (c.requester === room.ownerId && c.receiver === user.id)
          )
          if (found) setConnection(found)
        }).catch(() => {})
      }
      showToast(getFriendlyConnectionError(error), 'warning')
      return
    }
    setConnection(data)
    if (alreadyExists) {
      if (data?.status === 'accepted') {
        onClose?.()
        navigate('messages', { thread: data.id })
      } else {
        showToast('You already have a connection request with this student.', 'info')
      }
      return
    }
    showToast('Connect request sent!', 'success')
  }

  const rawWaDigits = (contact?.whatsapp || contact?.phone || '').replace(/\D/g, '')
  const whatsappDigits = rawWaDigits.length === 10 ? `91${rawWaDigits}` : rawWaDigits
  const waText = encodeURIComponent(
    "Hi! I found your property on Pairadox and I'm interested in knowing more about its availability. Could you share some additional details?"
  )
  const waHref = whatsappDigits ? `https://wa.me/${whatsappDigits}?text=${waText}` : ''
  const telHref = contact?.phone ? `tel:${contact.phone}` : ''

  const renderPrimaryFooterAction = () => {
    if (room.isDemo) {
      return (
        <button
          type="button"
          disabled
          className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-60 cursor-not-allowed"
        >
          {tr('Demo listing')}
        </button>
      )
    }

    if (isFlat) {
      if (!waHref && !telHref) {
        return (
          <button
            type="button"
            disabled
            className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-60 cursor-not-allowed"
          >
            {tr('Contact unavailable')}
          </button>
        )
      }
      return (
        <div className="flex flex-1 flex-wrap gap-2 min-w-0">
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-seal flex-1 min-h-[44px] px-3 sm:px-4 text-[13px] whitespace-nowrap"
            >
              <MessageCircle size={17} className="shrink-0" />
              {tr('Message on WhatsApp')}
            </a>
          )}
          {telHref && (
            <a
              href={telHref}
              className="btn-outline min-h-[44px] px-3 sm:px-4 text-[13px] whitespace-nowrap"
            >
              <Phone size={17} className="shrink-0" />
              {tr('Call')}
            </a>
          )}
        </div>
      )
    }

    // Student-posted room vacancy
    if (isOwner) {
      return (
        <button
          type="button"
          disabled
          className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-70 cursor-not-allowed"
        >
          {tr('Your listing')}
        </button>
      )
    }
    if (!room.ownerId) {
      return (
        <button
          type="button"
          disabled
          className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-60 cursor-not-allowed"
        >
          {tr('Demo listing')}
        </button>
      )
    }
    if (connection?.status === 'accepted') {
      return (
        <button
          type="button"
          onClick={() => {
            onClose?.()
            navigate('messages', { thread: connection.id })
          }}
          className="btn-seal flex-1 min-h-[44px] px-5 text-[14px] cursor-pointer"
        >
          <MessageCircle size={17} />
          {tr('Open chat')}
        </button>
      )
    }
    if (connection?.status === 'pending' && connection.requester === user?.id) {
      return (
        <button
          type="button"
          disabled
          className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-75 cursor-not-allowed"
        >
          {tr('Request sent')}
        </button>
      )
    }
    if (connection?.status === 'pending' && connection.receiver === user?.id) {
      return (
        <button
          type="button"
          onClick={() => {
            onClose?.()
            navigate('requests')
          }}
          className="btn-seal flex-1 min-h-[44px] px-5 text-[14px] cursor-pointer"
        >
          {tr('View request')}
        </button>
      )
    }
    if (loadingConnection) {
      return (
        <button
          type="button"
          disabled
          className="btn-outline flex-1 min-h-[44px] px-4 text-[13px] opacity-70 cursor-not-allowed"
        >
          {tr('Checking…')}
        </button>
      )
    }
    return (
      <button
        type="button"
        disabled={connecting}
        onClick={handleConnect}
        className="btn-seal flex-1 min-h-[44px] px-5 text-[14px] cursor-pointer"
      >
        {connecting ? tr('Sending…') : tr('Request to connect')}
      </button>
    )
  }

  const footer = (
    <div className="flex flex-wrap items-center gap-2 w-full">
      {renderPrimaryFooterAction()}

      <button
        type="button"
        onClick={() => onToggleSave?.(room)}
        className={`min-w-[44px] min-h-[44px] px-3 rounded-full border-2 flex items-center justify-center cursor-pointer ${
          isSaved ? 'btn-seal' : 'btn-outline'
        }`}
        aria-label={tr(isSaved ? 'Remove saved listing' : 'Save listing')}
        aria-pressed={isSaved}
      >
        <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
      </button>

      <div ref={menuWrapRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          className="room-icon-btn cursor-pointer"
          aria-expanded={menuOpen}
          aria-label={tr('More listing actions')}
        >
          <MoreHorizontal size={20} />
        </button>
        {menuOpen && (
          <div className="room-menu" role="menu">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                setShowReport(true)
              }}
              style={{ color: 'var(--pink-deep)' }}
            >
              <Flag size={16} />
              {tr('Report listing')}
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onEdit?.(room)
                  }}
                >
                  <Edit3 size={16} />
                  {tr('Edit listing')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onToggleFilled?.(room)
                  }}
                >
                  <Check size={16} />
                  {tr(room.isFilled ? 'Mark active' : 'Mark filled')}
                </button>
                {onDelete && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false)
                      setConfirmDeleteOpen(true)
                    }}
                    style={{ color: 'var(--pink-deep)' }}
                  >
                    <Trash2 size={16} />
                    {tr('Delete listing')}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
    <Modal
      isOpen={Boolean(room)}
      onClose={mapView ? () => setMapView(null) : onClose}
      title={mapView ? tr('Map around ' + room.locality) : room.title}
      subtitle={`${tr(room.locality)}${room.commuteMins != null ? ` · ${room.commuteMins} min` : ''}`}
      fullScreen={Boolean(mapView)}
      bottomSheet
      maxWidth="max-w-3xl"
      footer={!mapView ? footer : null}
    >
      <div className={mapView ? 'room-details map-expanded' : 'room-details space-y-5'}>
        {/* Photo gallery with thumbnails, arrows & mobile swipe */}
        <section id="room-info" className="space-y-2.5">
          <div
            className="relative aspect-[4/3] sm:aspect-[16/10] rounded-2xl overflow-hidden border-2"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current == null || photos.length < 2) return
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current
              if (delta > 45) setSlide((s) => (s - 1 + photos.length) % photos.length)
              if (delta < -45) setSlide((s) => (s + 1) % photos.length)
              touchStartX.current = null
            }}
          >
            <img
              src={currentPhoto?.src}
              alt={`${room.title} photo ${activeSlide + 1}`}
              className="w-full h-full object-cover"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s - 1 + photos.length) % photos.length)}
                  className="room-icon-btn absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label={tr('Previous photo')}
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s + 1) % photos.length)}
                  className="room-icon-btn absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label={tr('Next photo')}
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}
            <div className="absolute bottom-3 left-3 flex flex-wrap gap-2">
              {room.isDemo && (
                <span
                  className="sticker-badge text-[13px] px-3 py-1"
                  style={{ '--tilt': '-2deg', background: 'var(--yellow)', color: 'var(--ink)' }}
                >
                  {tr('Demo')}
                </span>
              )}
              {room.isFilled && (
                <span
                  className="sticker-badge text-[13px] px-3 py-1"
                  style={{ '--tilt': '1.5deg', background: 'var(--ink)', color: 'var(--cream)' }}
                >
                  {tr('Filled')}
                </span>
              )}
              {showReviewedBadge && (
                <span
                  className="sticker-badge text-[13px] px-3 py-1"
                  style={{ '--tilt': '-1deg', background: 'var(--pink)', color: 'var(--ink)' }}
                >
                  <ShieldCheck size={15} /> {tr('Reviewed by Pairadox')}
                </span>
              )}
            </div>
            {source === 'google' && currentPhoto?.attribution && (
              <a
                href={currentPhoto.attributionUrl || currentPhoto.googleMapsUrl || room.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold"
                style={{ background: 'var(--ink)', color: 'var(--cream)', border: '1px solid var(--cream)' }}
              >
                {currentPhoto.attribution} · Google
              </a>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {photos.map((photo, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlide(idx)}
                  aria-label={tr(`View photo ${idx + 1}`)}
                  className="shrink-0 w-20 h-14 rounded-xl overflow-hidden border-2 cursor-pointer"
                  style={{
                    borderColor: idx === activeSlide ? 'var(--pink)' : 'var(--line)',
                    opacity: idx === activeSlide ? 1 : 0.7,
                  }}
                >
                  <img src={photo.src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Inline Report form */}
        {showReport && (
          <form
            onSubmit={handleReportSubmit}
            className="paper-card p-4 space-y-3"
            style={{ borderColor: 'var(--pink-deep)', background: 'var(--pink-soft)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-extrabold" style={{ color: 'var(--text)' }}>
                {tr('Report this listing')}
              </p>
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="text-[13px] font-bold underline cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                {tr('Cancel')}
              </button>
            </div>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="room-input w-full"
            >
              <option value="Inaccurate rent or deposit">{tr('Inaccurate rent or deposit')}</option>
              <option value="Broker posing as student">{tr('Broker posing as student')}</option>
              <option value="Already filled / unresponsive">{tr('Already filled / unresponsive')}</option>
              <option value="Safety or misleading photos">{tr('Safety or misleading photos')}</option>
            </select>
            <textarea
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={tr('Add a short note for review (optional)...')}
              className="room-input w-full py-2.5 resize-none"
            />
            <button
              type="submit"
              disabled={submittingReport}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
            >
              {submittingReport ? tr('Submitting…') : tr('Submit report')}
            </button>
          </form>
        )}

        {/* 4 Key-fact tiles */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {keyFacts.map((fact) => (
            <div key={fact.label} className="room-tile">
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>{fact.label}</p>
              <p className="font-display font-extrabold text-lg mt-0.5 leading-tight" style={{ color: 'var(--text)' }}>
                {fact.value}
              </p>
            </div>
          ))}
        </section>

        {/* Share row (never includes phone numbers) */}
        <section className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            <Share2 size={16} />
            {tr('Share link')}
          </button>
          <a
            href={shareWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline min-h-[44px] px-4 text-[13px]"
          >
            <MessageCircle size={16} style={{ color: 'var(--pink)' }} />
            {tr('Share on WhatsApp')}
          </a>
          {room.sharingType && (
            <span className="chip text-[13px] py-1 px-3 ml-auto">
              {getSharingTypeLabel(room.sharingType, tr)}
              {room.preferredYear ? ` · ${tr(room.preferredYear)}` : ''}
            </span>
          )}
        </section>

        {/* Move-in cost on day one box */}
        {hasMoveInCalc && (
          <section className="paper-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[13px] font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
                {tr('Move-in cost on day one')}
              </p>
              <p className="font-display font-extrabold text-2xl" style={{ color: 'var(--text)' }}>
                {formatINR(dayOneTotal)}{' '}
                <span className="font-sans text-[13px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  ({moveInParts.join(' + ')})
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose?.()
                navigate('calculator', {
                  calcPrefill: {
                    rent: isFlat ? monthlyRentNum : monthlyRentNum * Math.max(1, room.totalBeds || 2),
                    deposit: depositNum,
                    roommates: Math.max(2, room.totalBeds || 2),
                  },
                })
              }}
              className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer shrink-0"
            >
              {tr('Split this with a roommate')}
            </button>
          </section>
        )}

        {/* About */}
        <section className="space-y-2">
          <h3 className="display-title text-xl" style={{ color: 'var(--text)' }}>
            {tr('About')}
          </h3>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text)' }}>
            {room.description || tr('No description added yet.')}
          </p>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Policy:')} {tr(room.genderPolicy || 'Not specified')}
            {room.maintenance > 0 ? ` · ${tr('Maintenance:')} ${formatINR(room.maintenance)}/mo` : ''}
            {room.electricity ? ` · ${tr('Electricity:')} ${tr(room.electricity)}` : ''}
          </p>
        </section>

        {/* Amenities (available only, pink check) */}
        {amenityItems.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="display-title text-xl" style={{ color: 'var(--text)' }}>
              {tr('Amenities')}
            </h3>
            <div className="flex flex-wrap gap-2">
              {amenityItems.map(({ label, Icon }, idx) => (
                <span key={`${label}-${idx}`} className="chip text-[13px] py-1.5 px-3.5">
                  <Icon size={15} style={{ color: 'var(--pink)' }} />
                  {label}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Flats only: provider contact phone shown strictly inside detail view to signed-in users */}
        {isFlat && !room.isDemo && user?.id && (contact?.phone || contact?.whatsapp) && (
          <section className="paper-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[13px] font-bold" style={{ color: 'var(--text-muted)' }}>
                {room.providerName ? `${room.providerName} · ` : ''}
                {tr(
                  room.providerType === 'broker'
                    ? 'Broker'
                    : room.providerType === 'manager'
                      ? 'Property manager'
                      : 'Owner'
                )}
              </p>
              <p className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
                {contact.phone || contact.whatsapp}
              </p>
            </div>
            <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              {tr('Visible to signed-in students only')}
            </span>
          </section>
        )}

        {/* Rooms only: Who you'd live with */}
        {!isFlat && (
          <RoomPosterCard
            room={room}
            posterProfile={posterProfile}
            viewerProfile={viewerProfile}
            onViewProfile={() => setShowPosterProfile(true)}
          />
        )}

        {/* Location & Map */}
        <section className={mapView ? 'room-map-section' : 'space-y-2'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] inline-flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
              <MapPin size={15} style={{ color: 'var(--pink)' }} />
              {room.areaNote || tr(room.locality)}
            </p>
            {room.googleMapsUrl && (
              <a
                href={room.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] font-bold inline-flex items-center gap-1 underline"
                style={{ color: 'var(--pink)' }}
              >
                {tr('Open in Google Maps')} <ExternalLink size={14} />
              </a>
            )}
          </div>
          <Neighbourhood
            room={room}
            mapView={mapView}
            setMapView={setMapView}
            openMap={() => setMapView('map')}
          />
        </section>

        {/* Ratings (only when data exists) + Collapsed Comments */}
        <section className="space-y-3 pt-2 border-t-2" style={{ borderColor: 'var(--line)' }}>
          {hasAnyRating && <RoomSummary room={room} />}
          <button
            type="button"
            onClick={() => setCommentsOpen((o) => !o)}
            aria-expanded={commentsOpen}
            className="btn-outline w-full min-h-[44px] justify-between px-4 text-[14px] cursor-pointer"
          >
            <span>{tr(`Comments (${roomCommentsCount})`)}</span>
            {commentsOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          {commentsOpen && <RoomFeedback room={room} />}
        </section>
      </div>
    </Modal>

    {confirmDeleteOpen && (
      <Modal
        isOpen={confirmDeleteOpen}
        onClose={() => !deleting && setConfirmDeleteOpen(false)}
        title={tr('Delete this listing?')}
        subtitle={tr('This permanently removes your listing from Pairadox.')}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text)' }}>{room.title}</strong> ({tr(room.locality)})
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirmDeleteOpen(false)}
              className="btn-outline min-h-[44px] px-4 text-sm cursor-pointer"
            >
              {tr('Cancel')}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={async () => {
                setDeleting(true)
                await onDelete?.(room)
                setDeleting(false)
                setConfirmDeleteOpen(false)
              }}
              className="btn-seal min-h-[44px] px-5 text-sm cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              <Trash2 size={16} />
              {tr(deleting ? 'Deleting…' : 'Delete listing')}
            </button>
          </div>
        </div>
      </Modal>
    )}

    {showPosterProfile && posterProfile && (() => {
      const posterQuiz = stickersToQuizState(posterProfile.stickers || [])
      const viewerQuiz = stickersToQuizState(viewerProfile?.stickers || [])
      const compat = buildPosterCompatibility(viewerProfile, posterProfile)
      const modalProfile = {
        id: posterProfile.id,
        name: posterProfile.display_name || tr('SRM Student'),
        course: 'SRM IST Kattankulathur',
        locality: room.locality,
        commuteMins: room.commuteMins || 10,
        bio: room.houseRules?.flatmateNote || posterProfile.note || '',
        avatarUrl: posterProfile.avatar_url || null,
        lifestyle: posterQuiz.lifestyle,
        importance: posterQuiz.importance,
        interests: [],
      }
      const modalViewer = viewerProfile
        ? {
            id: viewerProfile.id,
            name: viewerProfile.display_name || tr('You'),
            lifestyle: viewerQuiz.lifestyle,
            importance: viewerQuiz.importance,
          }
        : null
      const connOverride = connection
        ? {
            status: connection.status,
            fromId: connection.requester,
            toId: connection.receiver,
            id: connection.id,
          }
        : null
      return (
        <ProfileDetailModal
          profile={modalProfile}
          onClose={() => setShowPosterProfile(false)}
          viewerOverride={modalViewer}
          connectionOverride={connOverride}
          onConnectOverride={handleConnect}
          scoreOverride={compat.score}
        />
      )
    })()}
    </>
  )
}

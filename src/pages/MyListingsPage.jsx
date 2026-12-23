import { useCallback, useEffect, useState } from 'react'
import { Check, Edit3, ExternalLink, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { resolveRoomPhoto } from '../assets/rooms'
import {
  confirmListingAvailability,
  deleteListing,
  fetchListings,
  getFriendlyListingError,
  setListingStatus,
} from '../lib/listings'
import { Modal } from '../components/ui/Modal'
import { PostListingModal } from '../components/rooms/PostListingModal'
import { formatListingRent, isListingStale, normalizeListingRow } from '../components/rooms/listingUtils'
import '../components/rooms/rooms.css'

const STATUS_BADGE = {
  active: { label: 'Active', bg: 'var(--yellow)', color: 'var(--ink)' },
  filled: { label: 'Filled', bg: 'var(--ink)', color: 'var(--cream)' },
  pending: { label: 'Pending review', bg: 'var(--pink-soft)', color: 'var(--text)' },
  hidden: { label: 'Hidden', bg: 'var(--pink-deep)', color: 'var(--cream)' },
  rejected: { label: 'Rejected', bg: 'var(--pink-deep)', color: 'var(--cream)' },
}

export function MyListingsPage() {
  const { tr } = useLanguage()
  const { user } = useAuth()
  const { navigate, showToast } = useApp()
  const userId = user?.id ?? null

  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [postOpen, setPostOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [busy, setBusy] = useState(false)

  const loadOwn = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    const { data, error: fetchErr } = await fetchListings({
      ownerId: userId,
      includeAllStatuses: true,
    })
    if (fetchErr) {
      setError(getFriendlyListingError(fetchErr))
      setLoading(false)
      return
    }
    setListings((data || []).map(normalizeListingRow))
    setLoading(false)
  }, [userId])

  useEffect(() => {
    let active = true
    ;(async () => {
      if (active) await loadOwn()
    })()
    return () => { active = false }
  }, [loadOwn])

  const handleConfirmStatus = async () => {
    if (!statusTarget || busy) return
    const nextStatus = statusTarget.isFilled ? 'active' : 'filled'
    setBusy(true)
    const { error: err } = await setListingStatus(statusTarget.id, nextStatus)
    setBusy(false)
    if (err) {
      showToast(getFriendlyListingError(err), 'warning')
      return
    }
    showToast(
      nextStatus === 'filled'
        ? 'Marked as filled. It is now hidden from the public feed.'
        : 'Marked as active and visible again.',
      'success'
    )
    setStatusTarget(null)
    loadOwn()
  }

  const handleConfirmStillAvailable = async (room) => {
    if (busy) return
    setBusy(true)
    const { error: err } = await confirmListingAvailability(room.id)
    setBusy(false)
    if (err) {
      showToast(getFriendlyListingError(err), 'warning')
      return
    }
    showToast('Thanks! Availability confirmed for the next 30 days.', 'success')
    loadOwn()
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget || busy) return
    setBusy(true)
    const { error: err } = await deleteListing(deleteTarget.id)
    setBusy(false)
    if (err) {
      showToast(getFriendlyListingError(err), 'warning')
      return
    }
    showToast('Listing deleted.', 'success')
    setDeleteTarget(null)
    loadOwn()
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
            {tr('My')} <span className="hl">{tr('listings')}</span>
          </h1>
          <p className="text-[14px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
            {tr('Manage the rooms you have posted for SRM students.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingRoom(null)
            setPostOpen(true)
          }}
          className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer self-start sm:self-auto"
        >
          <Plus size={18} />
          {tr('Post a room')}
        </button>
      </div>

      {error ? (
        <div className="paper-card p-8 text-center space-y-3" role="alert">
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>{tr(error)}</p>
          <button
            type="button"
            onClick={loadOwn}
            className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            <RotateCcw size={16} />
            {tr('Try again')}
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[0, 1].map((idx) => (
            <div key={idx} className="paper-card p-4 flex gap-4">
              <div className="room-skeleton w-28 h-24 shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="room-skeleton h-5 w-2/3" />
                <div className="room-skeleton h-4 w-1/2" />
                <div className="room-skeleton h-10 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-4">
          <h2 className="display-title text-2xl" style={{ color: 'var(--text)' }}>
            {tr('You have not posted any rooms yet')}
          </h2>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Have a spare bed in your flat? Share it with verified SRM students.')}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingRoom(null)
              setPostOpen(true)
            }}
            className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
          >
            <Plus size={18} />
            {tr('Post your first room')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {listings.map((room) => {
            const rent = formatListingRent(room, tr)
            const badge = STATUS_BADGE[room.status] || STATUS_BADGE.active
            const canOwnerEdit = room.status === 'active' || room.status === 'filled'
            const stale = isListingStale(room, 14)

            return (
              <article key={room.id} className="paper-card overflow-hidden flex flex-col">
                {stale && (
                  <div
                    className="px-4 py-2.5 border-b-2 flex flex-wrap items-center justify-between gap-2 text-[13px] font-bold"
                    style={{
                      background: 'color-mix(in srgb, var(--yellow) 26%, var(--cream))',
                      borderColor: 'var(--yellow)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span>{tr('Still available? Over 14 days since last confirmation.')}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleConfirmStillAvailable(room)}
                        className="btn-seal min-h-[36px] px-3 text-[13px] cursor-pointer"
                      >
                        {tr('Confirm')}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatusTarget(room)}
                        className="btn-outline min-h-[36px] px-3 text-[13px] cursor-pointer"
                        style={{ color: 'var(--ink)', borderColor: 'var(--ink)' }}
                      >
                        {tr('Mark filled')}
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex gap-4 p-4">
                  <img
                    src={resolveRoomPhoto(room.imageSlots?.[0])}
                    alt={room.title}
                    className="w-28 h-24 rounded-xl object-cover shrink-0 border-2"
                    style={{ borderColor: 'var(--line)' }}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-display font-extrabold text-base leading-snug truncate" style={{ color: 'var(--text)' }}>
                        {room.title}
                      </h2>
                      <span
                        className="sticker-badge text-[12px] px-2.5 py-0.5 shrink-0"
                        style={{ '--tilt': '-1.5deg', background: badge.bg, color: badge.color }}
                      >
                        {tr(badge.label)}
                      </span>
                    </div>
                    <p className="font-display font-extrabold text-base" style={{ color: 'var(--pink)' }}>
                      {rent.main}
                    </p>
                    <p className="text-[13px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {tr(room.locality)} · {tr(room.roomType || room.configuration || room.propertyType)}
                    </p>
                  </div>
                </div>

                <div
                  className="mt-auto px-4 py-3 border-t-2 flex flex-wrap items-center gap-2"
                  style={{ borderColor: 'var(--line)' }}
                >
                  <button
                    type="button"
                    onClick={() => navigate('rooms', { roomId: room.id, roomKind: room.listingKind })}
                    className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                  >
                    <ExternalLink size={15} />
                    {tr('View')}
                  </button>

                  {canOwnerEdit ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoom(room)
                          setPostOpen(true)
                        }}
                        className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                      >
                        <Edit3 size={15} />
                        {tr('Edit')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatusTarget(room)}
                        className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                      >
                        <Check size={15} />
                        {tr(room.isFilled ? 'Mark active' : 'Mark filled')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(room)}
                        className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer ml-auto"
                        style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
                      >
                        <Trash2 size={15} />
                        {tr('Delete')}
                      </button>
                    </>
                  ) : (
                    <span className="text-[13px] ml-auto" style={{ color: 'var(--text-muted)' }}>
                      {tr('Managed by admin')}
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <PostListingModal
        isOpen={postOpen}
        onClose={() => {
          setPostOpen(false)
          setEditingRoom(null)
        }}
        editingRoom={editingRoom}
        onSaved={loadOwn}
      />

      <Modal
        isOpen={Boolean(statusTarget)}
        onClose={() => !busy && setStatusTarget(null)}
        title={tr(statusTarget?.isFilled ? 'Reopen listing?' : 'Mark listing as filled?')}
        subtitle={statusTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[14px]" style={{ color: 'var(--text)' }}>
            {tr(
              statusTarget?.isFilled
                ? 'This room will reappear in the public Rooms feed.'
                : 'Filled listings are hidden from the public Rooms feed until you reopen them.'
            )}
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setStatusTarget(null)}
              className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
            >
              {tr('Cancel')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmStatus}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {tr(statusTarget?.isFilled ? 'Mark active' : 'Mark filled')}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !busy && setDeleteTarget(null)}
        title={tr('Delete listing?')}
        subtitle={deleteTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[14px]" style={{ color: 'var(--text)' }}>
            {tr('This permanently removes your listing from Pairadox. You cannot undo this.')}
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => setDeleteTarget(null)}
              className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
            >
              {tr('Keep listing')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmDelete}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {busy ? tr('Deleting…') : tr('Delete listing')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

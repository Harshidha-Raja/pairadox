import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  EyeOff,
  Flag,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { resolveRoomPhoto } from '../assets/rooms'
import { formatRelativeTime } from '../services/format'
import {
  checkIsAdmin,
  createSubmissionInvite,
  deleteListing,
  fetchContact,
  fetchListingReports,
  fetchListings,
  fetchSubmissionInvites,
  getFriendlyListingError,
  setListingStatus,
  updateListingReportStatus,
} from '../lib/listings'
import { Modal } from '../components/ui/Modal'
import { formatListingRent, normalizeListingRow } from '../components/rooms/listingUtils'
import '../components/rooms/rooms.css'

const STATUS_BADGE = {
  pending: { label: 'Pending', bg: 'var(--yellow)', color: 'var(--ink)' },
  active: { label: 'Approved', bg: 'var(--pink)', color: 'var(--ink)' },
  filled: { label: 'Rented', bg: 'var(--ink)', color: 'var(--cream)' },
  hidden: { label: 'Inactive', bg: 'var(--surface-2)', color: 'var(--text-muted)' },
  rejected: { label: 'Rejected', bg: 'var(--pink-deep)', color: 'var(--cream)' },
}

export function AdminListingsPage() {
  const { tr, locale } = useLanguage()
  const { user } = useAuth()
  const { navigate, showToast } = useApp()

  const [checking, setChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab, setTab] = useState('pending') // 'pending' | 'approved' | 'rejected' | 'reports' | 'invites'
  const [listings, setListings] = useState([])
  const [reports, setReports] = useState([])
  const [invites, setInvites] = useState([])
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)

  const [previewRoom, setPreviewRoom] = useState(null)
  const [previewContact, setPreviewContact] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  const [inviteLabel, setInviteLabel] = useState('')
  const [inviteDays, setInviteDays] = useState(14)
  const [creatingInvite, setCreatingInvite] = useState(false)

  useEffect(() => {
    let active = true
    checkIsAdmin().then(({ isAdmin: ok }) => {
      if (!active) return
      setIsAdmin(Boolean(ok))
      setChecking(false)
    })
    return () => { active = false }
  }, [user?.id])

  const loadAll = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    const [listRes, repRes, invRes] = await Promise.all([
      fetchListings({ includeAllStatuses: true }),
      fetchListingReports(),
      fetchSubmissionInvites(),
    ])
    if (!listRes.error) setListings((listRes.data || []).map(normalizeListingRow))
    if (!repRes.error) setReports(repRes.data || [])
    if (!invRes.error) setInvites(invRes.data || [])
    setLoading(false)
  }, [isAdmin])

  useEffect(() => {
    if (!isAdmin) return
    let active = true
    ;(async () => {
      if (active) await loadAll()
    })()
    return () => { active = false }
  }, [isAdmin, loadAll])

  // Load private provider contact whenever admin opens a listing preview.
  useEffect(() => {
    if (!previewRoom) {
      return
    }
    let active = true
    fetchContact(previewRoom.id).then(({ data }) => {
      if (active) setPreviewContact(data || null)
    }).catch(() => {
      if (active) setPreviewContact(null)
    })
    return () => { active = false }
  }, [previewRoom])

  const buildInviteUrl = (code) => {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    const base = isLocal
      ? 'https://pairadox-lake.vercel.app/'
      : `${window.location.origin}${window.location.pathname}`
    return `${base}#/list-property?code=${code}`
  }

  const buildWhatsAppInviteText = (code, label) => {
    const link = buildInviteUrl(code)
    const greeting = label ? `Hi (${label}),` : 'Hi,'
    return `${greeting} here is your one-time link to list your flat on Pairadox for SRM KTR students:\n${link}`
  }

  const handleStatusChange = async (listingId, nextStatus, reason = undefined) => {
    if (busy) return
    setBusy(true)
    const { error } = await setListingStatus(listingId, nextStatus, reason)
    setBusy(false)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    const label = STATUS_BADGE[nextStatus]?.label || nextStatus
    showToast(`Listing marked as ${label}.`, 'success')
    setRejectTarget(null)
    setRejectReason('')
    setPreviewRoom(null)
    loadAll()
  }

  const handleDelete = async () => {
    if (!deleteTarget || busy) return
    setBusy(true)
    const { error } = await deleteListing(deleteTarget.id)
    setBusy(false)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    showToast('Listing deleted.', 'success')
    setDeleteTarget(null)
    setPreviewRoom(null)
    loadAll()
  }

  const handleReportStatus = async (reportId, nextStatus) => {
    const { error } = await updateListingReportStatus(reportId, nextStatus)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    showToast(`Report marked as ${nextStatus}.`, 'success')
    loadAll()
  }

  const handleCreateInvite = async (e) => {
    e.preventDefault()
    if (!user?.id || creatingInvite) return
    setCreatingInvite(true)
    const expiresAt = new Date(Date.now() + Number(inviteDays) * 24 * 60 * 60 * 1000).toISOString()
    const { data, error } = await createSubmissionInvite({
      label: inviteLabel,
      expiresAt,
      createdBy: user.id,
    })
    setCreatingInvite(false)
    if (error || !data) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    const msg = buildWhatsAppInviteText(data.code, inviteLabel.trim())
    setInviteLabel('')
    try {
      await navigator.clipboard.writeText(msg)
      showToast('Invite created and WhatsApp message copied!', 'success')
    } catch {
      showToast('Invite link created!', 'success')
    }
    loadAll()
  }

  const copyWhatsAppInvite = async (inv) => {
    const msg = buildWhatsAppInviteText(inv.code, inv.label || '')
    try {
      await navigator.clipboard.writeText(msg)
      showToast('WhatsApp message copied!', 'success')
    } catch {
      showToast('Could not copy automatically. Select the link manually.', 'info')
    }
  }

  if (checking) {
    return (
      <p className="p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
        {tr('Checking access…')}
      </p>
    )
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-3" role="alert">
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>
            {tr('Admin access only')}
          </h1>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('You do not have permission to view this page.')}
          </p>
        </div>
      </div>
    )
  }

  const pendingList = listings.filter((l) => l.status === 'pending')
  const approvedList = listings.filter((l) => l.status === 'active' || l.status === 'filled' || l.status === 'hidden')
  const rejectedList = listings.filter((l) => l.status === 'rejected')
  const openReportsCount = reports.filter((r) => r.status === 'open').length

  const tabListings = tab === 'pending' ? pendingList : tab === 'approved' ? approvedList : rejectedList

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl sm:text-5xl flex items-center gap-2.5" style={{ color: 'var(--text)' }}>
            <ShieldCheck className="w-9 h-9" style={{ color: 'var(--pink)' }} />
            <span>{tr('Admin')} <span className="hl">{tr('listings')}</span></span>
          </h1>
          <p className="text-[14px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
            {tr('Review submitted flats, manage reports, and create one-time invite links.')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('invites')}
            className="btn-seal min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            <Plus size={16} />
            {tr('Create invite link')}
          </button>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
          >
            <RotateCcw size={16} />
            {tr('Refresh')}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'pending', label: `Pending (${pendingList.length})` },
          { id: 'approved', label: `Approved (${approvedList.length})` },
          { id: 'rejected', label: `Rejected (${rejectedList.length})` },
          { id: 'reports', label: `Reports (${openReportsCount})`, Icon: Flag },
          { id: 'invites', label: `Invite links (${invites.length})`, Icon: Link2 },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${tab === id ? 'is-on' : ''}`}
          >
            {Icon && <Icon size={15} />}
            {tr(label)}
          </button>
        ))}
      </div>

      {/* Pending / Approved / Rejected list */}
      {(tab === 'pending' || tab === 'approved' || tab === 'rejected') && (
        tabListings.length === 0 ? (
          <div className="paper-card p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('No listings in this tab.')}
          </div>
        ) : (
          <div className="space-y-3">
            {tabListings.map((room) => {
              const rent = formatListingRent(room, tr)
              const badge = STATUS_BADGE[room.status] || STATUS_BADGE.active
              return (
                <article
                  key={room.id}
                  onClick={(e) => {
                    if (!e.target.closest('button')) {
                      setPreviewContact(null)
                      setPreviewRoom(room)
                    }
                  }}
                  className="paper-card p-4 flex flex-col md:flex-row gap-4 cursor-pointer"
                >
                  <img
                    src={resolveRoomPhoto(room.imageSlots?.[0])}
                    alt={room.title}
                    className="w-full md:w-36 h-28 rounded-xl object-cover shrink-0 border-2"
                    style={{ borderColor: 'var(--line)' }}
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="sticker-badge text-[12px] px-2.5 py-0.5 uppercase"
                        style={{ '--tilt': '-1.5deg', background: badge.bg, color: badge.color }}
                      >
                        {tr(badge.label)}
                      </span>
                      <span className="chip text-[12px] py-0.5 px-2.5">{tr(room.listingKind)}</span>
                      {room.isDemo && <span className="chip text-[12px] py-0.5 px-2.5">{tr('Demo')}</span>}
                    </div>
                    <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
                      {room.title}
                    </h2>
                    <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                      {rent.main} {rent.unit} · {tr(room.locality)}
                      {room.providerName ? ` · ${room.providerName} (${tr(room.providerType)})` : ''}
                    </p>
                    {room.rejectionReason && (
                      <p className="text-[13px] font-bold" style={{ color: 'var(--pink-deep)' }}>
                        {tr('Rejected reason:')} {room.rejectionReason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewContact(null)
                        setPreviewRoom(room)
                      }}
                      className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
                    >
                      {tr('Preview')}
                    </button>
                    {room.status !== 'active' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(room.id, 'active')}
                        className="btn-seal min-h-[44px] px-4 text-[13px] cursor-pointer"
                      >
                        <CheckCircle2 size={15} />
                        {tr('Approve')}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      {/* Reports tab */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="paper-card p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
              {tr('No listing reports yet.')}
            </div>
          ) : (
            reports.map((rep) => (
              <article key={rep.id} className="paper-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="sticker-badge text-[12px] px-2.5 py-0.5 uppercase"
                      style={{
                        '--tilt': '-1deg',
                        background: rep.status === 'open' ? 'var(--pink-deep)' : 'var(--yellow)',
                        color: rep.status === 'open' ? 'var(--cream)' : 'var(--ink)',
                      }}
                    >
                      {tr(rep.status)}
                    </span>
                    <span className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                      {tr(formatRelativeTime(rep.created_at, locale))}
                    </span>
                  </div>
                  <p className="text-[14px] font-bold" style={{ color: 'var(--text)' }}>{rep.reason}</p>
                  {rep.details && <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>{rep.details}</p>}
                  {rep.listing_id && (
                    <button
                      type="button"
                      onClick={() => navigate('rooms', { roomId: rep.listing_id })}
                      className="text-[13px] font-bold underline cursor-pointer"
                      style={{ color: 'var(--pink)' }}
                    >
                      {tr('Open listing')}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button type="button" onClick={() => handleReportStatus(rep.id, 'reviewed')} className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer">
                    {tr('Reviewed')}
                  </button>
                  <button type="button" onClick={() => handleReportStatus(rep.id, 'resolved')} className="btn-seal min-h-[44px] px-3.5 text-[13px] cursor-pointer">
                    {tr('Resolve')}
                  </button>
                  <button type="button" onClick={() => handleReportStatus(rep.id, 'dismissed')} className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer">
                    {tr('Dismiss')}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Invite links tab */}
      {tab === 'invites' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateInvite} className="paper-card p-5 grid grid-cols-1 sm:grid-cols-[1.5fr_0.7fr_auto] gap-3 items-end">
            <div>
              <label htmlFor="inv-label" className="block text-[13px] font-bold mb-1">
                {tr('Owner / broker label')}
              </label>
              <input
                id="inv-label"
                value={inviteLabel}
                onChange={(e) => setInviteLabel(e.target.value)}
                placeholder={tr('e.g. Mr. Kumar — Potheri 2BHK')}
                className="room-input w-full"
              />
            </div>
            <div>
              <label htmlFor="inv-days" className="block text-[13px] font-bold mb-1">
                {tr('Expires in (days)')}
              </label>
              <input
                id="inv-days"
                type="number"
                min={1}
                max={60}
                value={inviteDays}
                onChange={(e) => setInviteDays(e.target.value)}
                className="room-input w-full"
              />
            </div>
            <button
              type="submit"
              disabled={creatingInvite}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer whitespace-nowrap"
            >
              {creatingInvite ? <Loader2 size={15} className="animate-spin" /> : <Plus size={16} />}
              {creatingInvite ? tr('Creating…') : tr('Create invite link')}
            </button>
          </form>

          <div className="space-y-3">
            {invites.length === 0 ? (
              <div className="paper-card p-8 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
                {tr('No invite links created yet.')}
              </div>
            ) : (
              invites.map((inv) => {
                const expired = new Date(inv.expires_at) <= new Date()
                const state = inv.used_at ? 'Used' : expired ? 'Expired' : 'Active'
                return (
                  <article key={inv.id} className="paper-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="sticker-badge text-[12px] px-2.5 py-0.5"
                          style={{
                            '--tilt': '-1deg',
                            background: state === 'Active' ? 'var(--yellow)' : 'var(--surface-2)',
                            color: state === 'Active' ? 'var(--ink)' : 'var(--text-muted)',
                          }}
                        >
                          {tr(state)}
                        </span>
                        <strong className="text-[14px]" style={{ color: 'var(--text)' }}>
                          {inv.label || tr('Untitled invite')}
                        </strong>
                      </div>
                      <p className="text-[13px] truncate font-mono" style={{ color: 'var(--text-muted)' }}>
                        #/list-property?code={inv.code}
                      </p>
                    </div>
                    {state === 'Active' && (
                      <button
                        type="button"
                        onClick={() => copyWhatsAppInvite(inv)}
                        className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer shrink-0"
                      >
                        <Copy size={15} />
                        {tr('Copy WhatsApp message')}
                      </button>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Full Preview Modal */}
      <Modal
        isOpen={Boolean(previewRoom)}
        onClose={() => setPreviewRoom(null)}
        title={previewRoom?.title || ''}
        subtitle={previewRoom ? `${tr(previewRoom.locality)} · ${formatListingRent(previewRoom, tr).main}` : ''}
        maxWidth="max-w-3xl"
        bottomSheet
        footer={
          previewRoom ? (
            <div className="flex flex-wrap gap-2 w-full">
              {previewRoom.status !== 'active' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(previewRoom.id, 'active')}
                  className="btn-seal min-h-[44px] px-4 text-[13px] cursor-pointer"
                >
                  <CheckCircle2 size={15} />
                  {tr('Approve')}
                </button>
              )}
              {previewRoom.status !== 'rejected' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setRejectTarget(previewRoom)
                    setRejectReason(previewRoom.rejectionReason || '')
                  }}
                  className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
                >
                  <XCircle size={15} />
                  {tr('Reject')}
                </button>
              )}
              {previewRoom.status !== 'filled' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(previewRoom.id, 'filled')}
                  className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
                >
                  {tr('Mark rented')}
                </button>
              )}
              {previewRoom.status !== 'hidden' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleStatusChange(previewRoom.id, 'hidden')}
                  className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
                >
                  <EyeOff size={15} />
                  {tr('Mark inactive')}
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => setDeleteTarget(previewRoom)}
                className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer ml-auto"
                style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
              >
                <Trash2 size={15} />
                {tr('Delete')}
              </button>
            </div>
          ) : null
        }
      >
        {previewRoom && (
          <div className="space-y-5">
            {/* All photos */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(previewRoom.imageSlots || []).map((slot, idx) => (
                <img
                  key={`${slot}-${idx}`}
                  src={resolveRoomPhoto(slot)}
                  alt={`${previewRoom.title} photo ${idx + 1}`}
                  className="w-full aspect-[4/3] rounded-xl object-cover border-2"
                  style={{ borderColor: 'var(--line)' }}
                />
              ))}
            </div>

            {/* Provider details */}
            <div className="room-tile space-y-1.5 text-[13px]">
              <p className="font-bold" style={{ color: 'var(--text)' }}>
                {tr('Provider details')}
              </p>
              <p style={{ color: 'var(--text-muted)' }}>
                {previewRoom.providerName || tr('Student / Sample listing')}
                {previewRoom.providerType ? ` (${tr(previewRoom.providerType)})` : ''}
              </p>
              {previewContact && (
                <div className="flex flex-wrap gap-4 pt-1">
                  {previewContact.phone && (
                    <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                      <Phone size={14} style={{ color: 'var(--pink)' }} /> {previewContact.phone}
                    </span>
                  )}
                  {previewContact.whatsapp && (
                    <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                      <MessageCircle size={14} style={{ color: 'var(--pink)' }} /> {previewContact.whatsapp}
                    </span>
                  )}
                  {previewContact.email && (
                    <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--text)' }}>
                      <Mail size={14} style={{ color: 'var(--pink)' }} /> {previewContact.email}
                    </span>
                  )}
                </div>
              )}
            </div>

            {previewRoom.areaNote && (
              <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                <strong>{tr('Address / note:')}</strong> {previewRoom.areaNote}
              </p>
            )}
            {previewRoom.description && (
              <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text)' }}>
                {previewRoom.description}
              </p>
            )}
            {previewRoom.amenities?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {previewRoom.amenities.map((item) => (
                  <span key={item} className="chip text-[13px] py-1 px-3">{tr(item)}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => !busy && setRejectTarget(null)}
        title={tr('Reject listing')}
        subtitle={rejectTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="reject-reason" className="block text-[13px] font-bold mb-1">
              {tr('Reason for rejection')}
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={tr('e.g. Blurry photos or incomplete pricing details')}
              className="room-input w-full py-2.5 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button type="button" disabled={busy} onClick={() => setRejectTarget(null)} className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
              {tr('Cancel')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStatusChange(rejectTarget.id, 'rejected', rejectReason)}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {tr('Reject listing')}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !busy && setDeleteTarget(null)}
        title={tr('Delete listing?')}
        subtitle={deleteTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[14px]" style={{ color: 'var(--text)' }}>
            {tr('This permanently removes the listing from Pairadox.')}
          </p>
          <div className="flex justify-end gap-2.5">
            <button type="button" disabled={busy} onClick={() => setDeleteTarget(null)} className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
              {tr('Cancel')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {tr('Delete')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

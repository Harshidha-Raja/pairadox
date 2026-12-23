import { useCallback, useEffect, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  EyeOff,
  Flag,
  Link2,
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

const STATUS_STYLE = {
  pending: { bg: 'var(--yellow)', color: 'var(--ink)' },
  active: { bg: 'var(--pink)', color: 'var(--ink)' },
  filled: { bg: 'var(--ink)', color: 'var(--cream)' },
  hidden: { bg: 'var(--pink-deep)', color: 'var(--cream)' },
  rejected: { bg: 'var(--pink-deep)', color: 'var(--cream)' },
}

export function AdminListingsPage() {
  const { tr, locale } = useLanguage()
  const { user } = useAuth()
  const { navigate, showToast } = useApp()

  const [checking, setChecking] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [tab, setTab] = useState('listings')
  const [statusFilter, setStatusFilter] = useState('pending')
  const [listings, setListings] = useState([])
  const [reports, setReports] = useState([])
  const [invites, setInvites] = useState([])
  const [loading, setLoading] = useState(false)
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

  const handleStatusChange = async (listingId, nextStatus) => {
    const { error } = await setListingStatus(listingId, nextStatus)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    showToast(`Listing marked as ${nextStatus}.`, 'success')
    loadAll()
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    const { error } = await deleteListing(deleteTarget.id)
    if (error) {
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    showToast('Listing deleted.', 'success')
    setDeleteTarget(null)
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
    if (!user?.id) return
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
    setInviteLabel('')
    const url = `${window.location.origin}${window.location.pathname}#/submit?code=${data.code}`
    try {
      await navigator.clipboard.writeText(url)
      showToast('Invite link created and copied!', 'success')
    } catch {
      showToast('Invite link created!', 'success')
    }
    loadAll()
  }

  const copyInviteUrl = async (code) => {
    const url = `${window.location.origin}${window.location.pathname}#/submit?code=${code}`
    try {
      await navigator.clipboard.writeText(url)
      showToast('Invite link copied!', 'success')
    } catch {
      showToast('Could not copy automatically. Select the link manually.', 'info')
    }
  }

  if (checking) {
    return <p className="p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>{tr('Checking access…')}</p>
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="paper-card p-8 text-center space-y-3" role="alert">
          <h1 className="display-title text-3xl" style={{ color: 'var(--text)' }}>{tr('Admin access only')}</h1>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('You do not have permission to view this page.')}
          </p>
        </div>
      </div>
    )
  }

  const filteredListings = statusFilter === 'all'
    ? listings
    : listings.filter((l) => l.status === statusFilter)
  const pendingCount = listings.filter((l) => l.status === 'pending').length
  const openReportsCount = reports.filter((r) => r.status === 'open').length

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl sm:text-5xl flex items-center gap-2.5" style={{ color: 'var(--text)' }}>
            <ShieldCheck className="w-9 h-9" style={{ color: 'var(--pink)' }} />
            <span>{tr('Admin')} <span className="hl">{tr('panel')}</span></span>
          </h1>
          <p className="text-[14px] mt-1.5" style={{ color: 'var(--text-muted)' }}>
            {tr('Approve flats, handle listing reports, and generate one-time invite links.')}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw size={16} />
          {tr('Refresh')}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('listings')}
          className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${tab === 'listings' ? 'is-on' : ''}`}
        >
          {tr(`Listings (${pendingCount} pending)`)}
        </button>
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${tab === 'reports' ? 'is-on' : ''}`}
        >
          <Flag size={15} />
          {tr(`Reports (${openReportsCount} open)`)}
        </button>
        <button
          type="button"
          onClick={() => setTab('invites')}
          className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${tab === 'invites' ? 'is-on' : ''}`}
        >
          <Link2 size={15} />
          {tr(`Invite links (${invites.length})`)}
        </button>
      </div>

      {/* Listings tab */}
      {tab === 'listings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['pending', 'active', 'filled', 'hidden', 'rejected', 'all'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`chip min-h-[40px] px-3.5 text-[13px] capitalize cursor-pointer ${statusFilter === st ? 'is-on' : ''}`}
              >
                {tr(st)}
              </button>
            ))}
          </div>

          {filteredListings.length === 0 ? (
            <div className="paper-card p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
              {tr('No listings in this status.')}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredListings.map((room) => {
                const rent = formatListingRent(room, tr)
                const badgeStyle = STATUS_STYLE[room.status] || STATUS_STYLE.active
                return (
                  <article key={room.id} className="paper-card p-4 flex flex-col md:flex-row gap-4">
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
                          style={{ '--tilt': '-1.5deg', background: badgeStyle.bg, color: badgeStyle.color }}
                        >
                          {tr(room.status)}
                        </span>
                        <span className="chip text-[12px] py-0.5 px-2.5">
                          {tr(room.listingKind)}
                        </span>
                        {room.isDemo && (
                          <span className="chip text-[12px] py-0.5 px-2.5">{tr('Demo')}</span>
                        )}
                      </div>
                      <h2 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
                        {room.title}
                      </h2>
                      <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                        {rent.main} {rent.unit} · {tr(room.locality)}
                        {room.providerName ? ` · ${room.providerName} (${room.providerType})` : ''}
                      </p>
                      {room.description && (
                        <p className="text-[13px] line-clamp-2" style={{ color: 'var(--text)' }}>
                          {room.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
                      {room.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(room.id, 'active')}
                          className="btn-seal min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                        >
                          <CheckCircle2 size={15} />
                          {tr('Approve')}
                        </button>
                      )}
                      {room.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(room.id, 'rejected')}
                          className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                        >
                          <XCircle size={15} />
                          {tr('Reject')}
                        </button>
                      )}
                      {room.status !== 'hidden' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(room.id, 'hidden')}
                          className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                        >
                          <EyeOff size={15} />
                          {tr('Hide')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(room)}
                        className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                        style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
                      >
                        <Trash2 size={15} />
                        {tr('Delete')}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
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
                    <span className="sticker-badge text-[12px] px-2.5 py-0.5 uppercase" style={{ '--tilt': '-1deg', background: rep.status === 'open' ? 'var(--pink-deep)' : 'var(--yellow)', color: rep.status === 'open' ? 'var(--cream)' : 'var(--ink)' }}>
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
                  <button
                    type="button"
                    onClick={() => handleReportStatus(rep.id, 'reviewed')}
                    className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                  >
                    {tr('Reviewed')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReportStatus(rep.id, 'resolved')}
                    className="btn-seal min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                  >
                    {tr('Resolve')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReportStatus(rep.id, 'dismissed')}
                    className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                  >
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
              <Plus size={16} />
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
                        #/submit?code={inv.code}
                      </p>
                    </div>
                    {state === 'Active' && (
                      <button
                        type="button"
                        onClick={() => copyInviteUrl(inv.code)}
                        className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer shrink-0"
                      >
                        <Copy size={15} />
                        {tr('Copy link')}
                      </button>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={tr('Delete listing?')}
        subtitle={deleteTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[14px]" style={{ color: 'var(--text)' }}>
            {tr('This permanently removes the listing from Pairadox.')}
          </p>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setDeleteTarget(null)} className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer">
              {tr('Cancel')}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="btn-seal min-h-[44px] px-5 text-[13px] cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {tr('Delete')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

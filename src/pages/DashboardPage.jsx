import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import {
  ArrowRight,
  Bell,
  Bookmark,
  Building2,
  Clock,
  GitCompareArrows,
  HeartHandshake,
  ShieldAlert,
  Sparkles,
  UserCog,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useLiveStudents } from '../hooks/useLiveStudents'
import { resolveRoomPhoto } from '../assets/rooms'
import { calculateProfileCompletion, formatINR, formatRelativeTime } from '../services/format'
import { CompatibilityRing } from '../components/ui/CompatibilityRing'
import { ProfileCard } from '../components/discovery/ProfileCard'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'
import { Avatar } from '../components/ui/Avatar'

export function DashboardPage() {
  const { tr, locale } = useLanguage()
  const {
    currentUser,
    rooms,
    savedProfileIds,
    recentlyViewedIds,
    notifications,
    recordProfileView,
    navigate,
    showToast,
  } = useApp()

  const {
    userId,
    viewerProfile,
    studentItems,
    connections,
    contactsByUser,
    sendingTo,
    loading: studentsLoading,
    getConnectionWith,
    handleConnect,
  } = useLiveStudents({ showToast })

  const [selectedProfile, setSelectedProfile] = useState(null)

  const completion = calculateProfileCompletion(currentUser)

  // Prioritize highest compatibility live students first
  const recommendedRoommates = [...studentItems]
    .sort((a, b) => b.compatibility.percentage - a.compatibility.percentage)
    .slice(0, 3)

  const recommendedRooms = rooms
    .filter((r) => !r.isFilled)
    .filter((r) => !currentUser?.isMinor || r.guardianApproved)
    .slice(0, 3)

  const pendingRequests = connections.filter(
    (c) => c.status === 'pending' && (c.receiver === userId || c.requester === userId)
  )

  const savedProfiles = studentItems.filter((item) => savedProfileIds.includes(item.profile.id))
  const recentProfiles = recentlyViewedIds
    .map((id) => studentItems.find((item) => item.profile.id === id))
    .filter(Boolean)
    .slice(0, 4)

  const newMatchNotifs = notifications.filter((n) => !n.read).slice(0, 3)

  const handleOpenProfile = (profile) => {
    recordProfileView(profile.id)
    setSelectedProfile(profile)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Personalized Welcome Banner */}
      <div
        className="paper-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        style={{ background: 'var(--surface)' }}
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="sticker-badge text-[11px] uppercase tracking-wider" style={{ '--tilt': '-1.5deg', background: 'var(--yellow)', color: 'var(--ink)' }}>
              {tr("Personalised Dashboard")}
            </span>
            {currentUser?.isMinor && (
              <span className="sticker-badge text-[11px]" style={{ '--tilt': '1deg', background: 'var(--pink-soft)', color: 'var(--text)' }}>
                <ShieldAlert className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} /> {tr("Under-18 Guardian-Managed View")}
              </span>
            )}
          </div>
          <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
            {tr("Welcome back,")} <span className="hl">{currentUser?.name?.split(' ')[0] || tr('Student')}</span>
          </h1>
          <p className="text-sm max-w-xl" style={{ color: 'var(--text-muted)' }}>
            {[
              currentUser?.locality ? `${tr('Looking around')} ${tr(currentUser.locality)}` : tr('SRM KTR student dashboard'),
              Number.isFinite(currentUser?.budgetMax) ? `${tr('Budget up to')} ${formatINR(currentUser.budgetMax)}${tr('/mo')}` : null,
              currentUser?.roomType ? tr(currentUser.roomType) : null,
            ].filter(Boolean).join(' · ')}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('quiz')}
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {tr("Edit Lifestyle Quiz")}
            </button>
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="btn-outline px-4 py-2 text-xs cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5" />
              {tr("Edit Preferences")}
            </button>
            <button
              type="button"
              onClick={() => navigate('compare')}
              className="chip py-2 px-4 text-xs cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
              {tr("Same-Score Tie Demo")}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <CompatibilityRing percentage={completion} size={88} strokeWidth={7} label={tr("Profile")} />
          <div className="space-y-1.5 text-xs">
            <p className="font-bold" style={{ color: 'var(--text)' }}>{tr("Profile Completion")}</p>
            <p style={{ color: 'var(--text-muted)' }}>
              {pendingRequests.length} {tr("pending request")}{tr(pendingRequests.length === 1 ? '' : 's')}
            </p>
            <p style={{ color: 'var(--text-muted)' }}>
              {savedProfiles.length} {tr("saved roommate")}{tr(savedProfiles.length === 1 ? '' : 's')}
            </p>
          </div>
        </div>
      </div>

      {/* PRIORITY 1 — RECOMMENDED ROOMMATES */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="display-title text-2xl sm:text-3xl" style={{ color: 'var(--text)' }}>
              {tr("Recommended Roommates")}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              {tr("Ranked dynamically from 5 core lifestyle categories (20 pts each).")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold hover:underline cursor-pointer shrink-0"
            style={{ color: 'var(--pink)' }}
          >
            {tr("Explore all")} {studentItems.length}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {studentsLoading ? (
          <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {tr("Loading real SRM students…")}
          </div>
        ) : recommendedRoommates.length === 0 ? (
          <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {tr("No other SRM students yet. Real classmates who sign up will appear here automatically.")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommendedRoommates.map(({ profile, compatibility }) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                compatibility={compatibility}
                onViewProfile={handleOpenProfile}
                viewerOverride={viewerProfile}
                connectionOverride={getConnectionWith(profile.id)}
                onConnectOverride={handleConnect}
                showCompare={false}
                sending={sendingTo === profile.id}
              />
            ))}
          </div>
        )}
      </section>

      {/* SECONDARY GRID — ROOMS, REQUESTS, NOTIFICATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recommended Rooms */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="display-title text-2xl flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <Building2 className="w-5 h-5" style={{ color: 'var(--pink)' }} />
              {tr(currentUser?.isMinor ? 'Guardian-Approved Rooms' : 'Recommended Rooms')}
            </h2>
            <button
              type="button"
              onClick={() => navigate('rooms')}
              className="text-xs font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--pink)' }}
            >
              {tr("View all rooms")}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recommendedRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => navigate('rooms')}
                className="paper-card overflow-hidden text-left cursor-pointer flex flex-col"
              >
                <div className="aspect-[16/10] w-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                  <img
                    src={resolveRoomPhoto(room.imageSlots?.[0])}
                    alt={room.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="font-display font-extrabold text-sm truncate" style={{ color: 'var(--text)' }}>
                    {room.title}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {tr(room.locality)} · {room.availableBeds} {tr("bed")}{tr(room.availableBeds > 1 ? 's' : '')} {tr("open")}
                  </p>
                  <p className="text-xs font-extrabold" style={{ color: 'var(--pink)' }}>
                    {formatINR(room.monthlyRent)}<span className="font-medium" style={{ color: 'var(--text-muted)' }}>{tr("/mo")}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Pending Requests & Notifications */}
        <section className="lg:col-span-5 space-y-4">
          <div className="paper-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-base flex items-center gap-2" style={{ color: 'var(--text)' }}>
                <HeartHandshake className="w-4 h-4" style={{ color: 'var(--pink)' }} />
                {tr("Pending Requests (")}{pendingRequests.length})
              </h3>
              <button
                type="button"
                onClick={() => navigate('messages')}
                className="text-xs font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--pink)' }}
              >
                {tr("Manage")}
              </button>
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("No pending requests right now.")}</p>
            ) : (
              pendingRequests.slice(0, 3).map((req) => {
                const isIncoming = req.receiver === userId
                const other = studentItems.find(
                  (p) => p.profile.id === (isIncoming ? req.requester : req.receiver)
                )
                if (!other) return null
                return (
                  <div key={req.id} className="flex items-center gap-3 p-2.5 rounded-2xl border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
                    <Avatar profile={other.profile} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate" style={{ color: 'var(--text)' }}>
                        {other.profile.name}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {tr(isIncoming ? 'Incoming request' : 'Sent by you')} · {other.compatibility.percentage}{tr("% match")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('requests')}
                      className="btn-outline text-[11px] px-2.5 py-1 cursor-pointer"
                    >
                      {tr("Open")}
                    </button>
                  </div>
                )
              })
            )}
          </div>

          <div className="paper-card p-5 space-y-3">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <Bell className="w-4 h-4" style={{ color: 'var(--pink)' }} />
              {tr("New Match Notifications")}
            </h3>
            {newMatchNotifs.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("You're all caught up on notifications.")}</p>
            ) : (
              newMatchNotifs.map((n) => (
                <div key={n.id} className="text-xs p-2.5 rounded-xl border" style={{ background: 'var(--pink-soft)', borderColor: 'var(--line)' }}>
                  <p className="font-bold" style={{ color: 'var(--text)' }}>{tr(n.title)}</p>
                  <p className="mt-0.5" style={{ color: 'var(--text-muted)' }}>{tr(n.body)}</p>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>{tr(formatRelativeTime(n.timestamp, locale))}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* RECENTLY VIEWED & SAVED */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="paper-card p-5 space-y-3">
          <h3 className="font-display font-extrabold text-base flex items-center gap-2" style={{ color: 'var(--text)' }}>
            <Clock className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            {tr("Recently Viewed Profiles")}
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {recentProfiles.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Open any student profile in Explore to see it here.")}</p>
            ) : (
              recentProfiles.map(({ profile, compatibility }) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleOpenProfile(profile)}
                  className="chip py-2 px-3 cursor-pointer"
                >
                  <Avatar profile={profile} size={32} />
                  <div className="text-left">
                    <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>{profile.name.split(' ')[0]}</p>
                    <p className="text-[10px] font-semibold" style={{ color: 'var(--pink)' }}>{compatibility.percentage}{tr("% match")}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="paper-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-extrabold text-base flex items-center gap-2" style={{ color: 'var(--text)' }}>
              <Bookmark className="w-4 h-4" style={{ color: 'var(--pink)' }} />
              {tr("Saved Profiles (")}{savedProfiles.length})
            </h3>
            <button
              type="button"
              onClick={() => navigate('saved')}
              className="text-xs font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--pink)' }}
            >
              {tr("View Saved")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {savedProfiles.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Bookmark roommates to keep them handy here.")}</p>
            ) : (
              savedProfiles.slice(0, 4).map(({ profile, compatibility }) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleOpenProfile(profile)}
                  className="chip py-2 px-3 cursor-pointer"
                >
                  <Avatar profile={profile} size={32} />
                  <div className="text-left">
                    <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>{profile.name.split(' ')[0]}</p>
                    <p className="text-[10px] font-semibold" style={{ color: 'var(--pink)' }}>{compatibility.percentage}{tr("% match")}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <ProfileDetailModal
        profile={selectedProfile}
        onClose={() => setSelectedProfile(null)}
        viewerOverride={viewerProfile}
        connectionOverride={selectedProfile ? getConnectionWith(selectedProfile.id) : null}
        onConnectOverride={handleConnect}
        unlockedPhone={selectedProfile ? contactsByUser[selectedProfile.id] || null : null}
      />
    </div>
  )
}

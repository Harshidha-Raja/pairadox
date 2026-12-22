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
    otherProfiles,
    rooms,
    requests,
    savedProfileIds,
    recentlyViewedIds,
    notifications,
    recordProfileView,
    navigate,
  } = useApp()

  const [selectedProfile, setSelectedProfile] = useState(null)

  const completion = calculateProfileCompletion(currentUser)

  // Prioritize compatible roommates that pass hard requirements first
  const recommendedRoommates = [...otherProfiles]
    .sort((a, b) => {
      if (a.compatibility.preChecks.passesHardFilters !== b.compatibility.preChecks.passesHardFilters) {
        return a.compatibility.preChecks.passesHardFilters ? -1 : 1
      }
      return b.compatibility.percentage - a.compatibility.percentage
    })
    .slice(0, 3)

  const recommendedRooms = rooms
    .filter((r) => !r.isFilled)
    .filter((r) => !currentUser?.isMinor || r.guardianApproved)
    .slice(0, 3)

  const pendingRequests = requests.filter(
    (r) => r.status === 'pending' && (r.toId === currentUser?.id || r.fromId === currentUser?.id)
  )

  const savedProfiles = otherProfiles.filter((item) => savedProfileIds.includes(item.profile.id))
  const recentProfiles = recentlyViewedIds
    .map((id) => otherProfiles.find((item) => item.profile.id === id))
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
      <div className="surface-card rounded-[2rem] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-gradient-to-br from-orange-50/70 via-white to-sky-50/70 dark:from-[#1d192b] dark:via-navy-soft dark:to-[#0f2442]">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-ocean dark:text-cyan">
              {tr("Personalised Dashboard")}
            </span>
            {currentUser?.isMinor && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-lavender/20 text-lavender">
                <ShieldAlert className="w-3.5 h-3.5" /> {tr("Under-18 Guardian-Managed View")}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {tr("Welcome back,")} {currentUser?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
            {tr("Looking around")} <strong>{tr(currentUser?.locality)}</strong> {tr("· Budget up to")}{' '}
            <strong>{formatINR(currentUser?.budgetMax)}{tr("/mo")}</strong> · {tr(currentUser?.roomType)}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('quiz')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-fire cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {tr("Edit Lifestyle Quiz")}
            </button>
            <button
              type="button"
              onClick={() => navigate('profile')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5" />
              {tr("Edit Preferences")}
            </button>
            <button
              type="button"
              onClick={() => navigate('compare')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-ocean/10 text-ocean dark:bg-cyan/15 dark:text-cyan cursor-pointer"
            >
              <GitCompareArrows className="w-3.5 h-3.5" />
              {tr("Same-Score Tie Demo")}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <CompatibilityRing percentage={completion} size={88} strokeWidth={7} label={tr("Profile")} />
          <div className="space-y-1.5 text-xs">
            <p className="font-bold text-slate-900 dark:text-white">{tr("Profile Completion")}</p>
            <p className="text-slate-500 dark:text-slate-400">
              {pendingRequests.length} {tr("pending request")}{tr(pendingRequests.length === 1 ? '' : 's')}
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              {savedProfiles.length} {tr("saved roommate")}{tr(savedProfiles.length === 1 ? '' : 's')}
            </p>
          </div>
        </div>
      </div>

      {/* PRIORITY 1 — RECOMMENDED ROOMMATES */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {tr("Recommended Roommates")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {tr("Ranked dynamically from 5 core lifestyle categories (20 pts each).")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-ocean dark:text-cyan hover:underline cursor-pointer shrink-0"
          >
            {tr("Explore all")} {otherProfiles.length}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {recommendedRoommates.map(({ profile, compatibility }) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              compatibility={compatibility}
              onViewProfile={handleOpenProfile}
            />
          ))}
        </div>
      </section>

      {/* SECONDARY GRID — ROOMS, REQUESTS, NOTIFICATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recommended Rooms */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-aqua" />
              {tr(currentUser?.isMinor ? 'Guardian-Approved Rooms' : 'Recommended Rooms')}
            </h2>
            <button
              type="button"
              onClick={() => navigate('rooms')}
              className="text-xs font-bold text-ocean dark:text-cyan hover:underline cursor-pointer"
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
                className="surface-card rounded-2xl overflow-hidden text-left hover:-translate-y-1 transition-transform cursor-pointer flex flex-col"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={resolveRoomPhoto(room.imageSlots?.[0])}
                    alt={room.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">
                    {room.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tr(room.locality)} · {room.availableBeds} {tr("bed")}{tr(room.availableBeds > 1 ? 's' : '')} {tr("open")}
                  </p>
                  <p className="text-xs font-extrabold text-fire">
                    {formatINR(room.monthlyRent)}<span className="font-medium text-slate-400">{tr("/mo")}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Pending Requests & Notifications */}
        <section className="lg:col-span-5 space-y-4">
          <div className="surface-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-fire" />
                {tr("Pending Requests (")}{pendingRequests.length})
              </h3>
              <button
                type="button"
                onClick={() => navigate('messages')}
                className="text-xs font-bold text-ocean dark:text-cyan hover:underline cursor-pointer"
              >
                {tr("Manage")}
              </button>
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-500">{tr("No pending requests right now.")}</p>
            ) : (
              pendingRequests.slice(0, 3).map((req) => {
                const isIncoming = req.toId === currentUser?.id
                const other = otherProfiles.find(
                  (p) => p.profile.id === (isIncoming ? req.fromId : req.toId)
                )
                if (!other) return null
                return (
                  <div key={req.id} className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-navy-card">
                    <Avatar profile={other.profile} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {other.profile.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {tr(isIncoming ? 'Incoming request' : 'Sent by you')} · {other.compatibility.percentage}{tr("% match")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('messages')}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-ocean/10 text-ocean dark:text-cyan cursor-pointer"
                    >
                      {tr("Open")}
                    </button>
                  </div>
                )
              })
            )}
          </div>

          <div className="surface-card rounded-3xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-ocean dark:text-cyan" />
              {tr("New Match Notifications")}
            </h3>
            {newMatchNotifs.length === 0 ? (
              <p className="text-xs text-slate-500">{tr("You're all caught up on notifications.")}</p>
            ) : (
              newMatchNotifs.map((n) => (
                <div key={n.id} className="text-xs p-2.5 rounded-xl bg-ocean/[0.05] dark:bg-cyan/[0.07]">
                  <p className="font-bold text-slate-800 dark:text-white">{tr(n.title)}</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">{tr(n.body)}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{tr(formatRelativeTime(n.timestamp, locale))}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* RECENTLY VIEWED & SAVED */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="surface-card rounded-3xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            {tr("Recently Viewed Profiles")}
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {recentProfiles.length === 0 ? (
              <p className="text-xs text-slate-500">{tr("Open any student profile in Explore to see it here.")}</p>
            ) : (
              recentProfiles.map(({ profile, compatibility }) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleOpenProfile(profile)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-50 dark:bg-navy-card hover:bg-ocean/10 transition-colors cursor-pointer"
                >
                  <Avatar profile={profile} size={32} />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{profile.name.split(' ')[0]}</p>
                    <p className="text-[10px] font-semibold text-ocean dark:text-cyan">{compatibility.percentage}{tr("% match")}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="surface-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-fire" />
              {tr("Saved Profiles (")}{savedProfiles.length})
            </h3>
            <button
              type="button"
              onClick={() => navigate('saved')}
              className="text-xs font-bold text-ocean dark:text-cyan hover:underline cursor-pointer"
            >
              {tr("View Saved")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {savedProfiles.length === 0 ? (
              <p className="text-xs text-slate-500">{tr("Bookmark roommates to keep them handy here.")}</p>
            ) : (
              savedProfiles.slice(0, 4).map(({ profile, compatibility }) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => handleOpenProfile(profile)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-50 dark:bg-navy-card hover:bg-fire/10 transition-colors cursor-pointer"
                >
                  <Avatar profile={profile} size={32} />
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{profile.name.split(' ')[0]}</p>
                    <p className="text-[10px] font-semibold text-fire">{compatibility.percentage}{tr("% match")}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <ProfileDetailModal profile={selectedProfile} onClose={() => setSelectedProfile(null)} />
    </div>
  )
}

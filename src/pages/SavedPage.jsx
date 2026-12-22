import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import { Bookmark, Building2, Clock, Search, Trash2, Users } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { resolveRoomPhoto } from '../assets/rooms'
import { formatINR, formatRelativeTime } from '../services/format'
import { ProfileCard } from '../components/discovery/ProfileCard'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'

export function SavedPage() {
  const { tr, locale } = useLanguage()
  const {
    otherProfiles,
    rooms,
    savedProfileIds,
    savedRoomIds,
    recentlyViewedIds,
    savedSearches,
    removeSavedSearch,
    toggleSaveRoom,
    recordProfileView,
    navigate,
  } = useApp()

  const [tab, setTab] = useState('roommates')
  const [selectedProfile, setSelectedProfile] = useState(null)

  const savedProfiles = otherProfiles.filter((o) => savedProfileIds.includes(o.profile.id))
  const savedRooms = rooms.filter((r) => savedRoomIds.includes(r.id))
  const recentProfiles = recentlyViewedIds
    .map((id) => otherProfiles.find((o) => o.profile.id === id))
    .filter(Boolean)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">{tr("Saved")}</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'roommates', label: `Saved Roommates (${savedProfiles.length})`, icon: Users },
          { id: 'rooms', label: `Saved Rooms (${savedRooms.length})`, icon: Building2 },
          { id: 'recent', label: `Recently Viewed (${recentProfiles.length})`, icon: Clock },
          { id: 'searches', label: `Saved Searches (${savedSearches.length})`, icon: Search },
        ].map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                tab === t.id
                  ? 'btn-water border-transparent'
                  : 'bg-white dark:bg-navy-card border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tr(t.label)}
            </button>
          )
        })}
      </div>

      {tab === 'roommates' && (
        savedProfiles.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
            {tr("No saved roommates yet. Bookmark profiles in Explore to compare them later.")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedProfiles.map(({ profile, compatibility }) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                compatibility={compatibility}
                onViewProfile={(p) => {
                  recordProfileView(p.id)
                  setSelectedProfile(p)
                }}
              />
            ))}
          </div>
        )
      )}

      {tab === 'rooms' && (
        savedRooms.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
            {tr("No saved rooms yet. Explore Find Rooms to shortlist your favorites.")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedRooms.map((room) => (
              <div key={room.id} className="surface-card rounded-3xl overflow-hidden flex flex-col">
                <img
                  src={resolveRoomPhoto(room.imageSlots?.[0])}
                  alt={room.title}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">{room.title}</h3>
                    <p className="text-xs text-slate-500">{tr(room.locality)} · {formatINR(room.monthlyRent)}{tr("/mo")}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate('rooms')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-ocean/10 text-ocean dark:text-cyan cursor-pointer"
                    >
                      {tr("Open")}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSaveRoom(room.id)}
                      className="p-1.5 rounded-xl text-fire hover:bg-fire/10 cursor-pointer"
                      aria-label={tr("Remove saved room")}
                    >
                      <Bookmark className="w-4 h-4" fill="currentColor" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'recent' && (
        recentProfiles.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
            {tr("You haven't viewed any student profiles yet.")}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentProfiles.map(({ profile, compatibility }) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                compatibility={compatibility}
                onViewProfile={(p) => setSelectedProfile(p)}
              />
            ))}
          </div>
        )
      )}

      {tab === 'searches' && (
        <div className="space-y-3">
          {savedSearches.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
              {tr("No saved searches yet. Click Save inside the Smart Search bar!")}
            </div>
          ) : (
            savedSearches.map((s) => (
              <div key={s.id} className="surface-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm text-slate-900 dark:text-white">&ldquo;{s.query}&rdquo;</p>
                  <p className="text-[11px] text-slate-400">{tr("Saved")} {tr(formatRelativeTime(s.createdAt, locale))}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('explore', { smartQuery: s.query })}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold btn-water cursor-pointer"
                  >
                    {tr("Run Search")}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedSearch(s.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-sunset cursor-pointer"
                    aria-label={tr("Delete saved search")}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ProfileDetailModal profile={selectedProfile} onClose={() => setSelectedProfile(null)} />
    </div>
  )
}

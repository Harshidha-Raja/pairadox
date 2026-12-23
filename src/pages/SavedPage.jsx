import { useEffect, useState } from 'react'
import { Bookmark, Building2, Clock, Search, Trash2, Users } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { useLiveStudents } from '../hooks/useLiveStudents'
import { resolveRoomPhoto } from '../assets/rooms'
import { formatRelativeTime } from '../services/format'
import { fetchListings, fetchSavedListingIds, toggleSavedListing, getFriendlyListingError } from '../lib/listings'
import { formatListingRent, normalizeListingRow } from '../components/rooms/listingUtils'
import { ProfileCard } from '../components/discovery/ProfileCard'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'

export function SavedPage() {
  const { tr, locale } = useLanguage()
  const { user } = useAuth()
  const userId = user?.id ?? null
  const {
    recentlyViewedIds,
    savedProfileIds,
    savedSearches,
    removeSavedSearch,
    recordProfileView,
    navigate,
    showToast,
  } = useApp()

  const {
    viewerProfile,
    studentItems,
    contactsByUser,
    sendingTo,
    getConnectionWith,
    handleConnect,
  } = useLiveStudents({ showToast })

  const [tab, setTab] = useState('roommates')
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [savedRooms, setSavedRooms] = useState([])
  const [loadingRooms, setLoadingRooms] = useState(false)

  useEffect(() => {
    if (!userId) return
    let active = true
    ;(async () => {
      setLoadingRooms(true)
      const [idsRes, listingsRes] = await Promise.all([
        fetchSavedListingIds(userId),
        fetchListings({ includeFilled: true }),
      ])
      if (!active) return
      if (!idsRes.error && !listingsRes.error) {
        const idSet = new Set(idsRes.data || [])
        const matched = (listingsRes.data || [])
          .filter((row) => idSet.has(row.id))
          .map(normalizeListingRow)
        setSavedRooms(matched)
      }
      setLoadingRooms(false)
    })()
    return () => { active = false }
  }, [userId])

  const handleUnsaveRoom = async (roomId) => {
    if (!userId) return
    const prev = savedRooms
    setSavedRooms((curr) => curr.filter((r) => r.id !== roomId))
    const { error } = await toggleSavedListing({ userId, listingId: roomId, shouldSave: false })
    if (error) {
      setSavedRooms(prev)
      showToast(getFriendlyListingError(error), 'warning')
      return
    }
    showToast('Removed from saved listings.', 'info')
  }

  const savedProfiles = studentItems.filter((o) => savedProfileIds.includes(o.profile.id))
  const recentProfiles = recentlyViewedIds
    .map((id) => studentItems.find((o) => o.profile.id === id))
    .filter(Boolean)

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-14 pb-10 space-y-6">
      <div>
        <h1 className="display-title text-4xl sm:text-5xl pt-1" style={{ color: 'var(--text)' }}>
          <span className="hl">{tr('Saved')}</span>
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'roommates', label: `Saved Roommates (${savedProfiles.length})`, icon: Users },
          { id: 'rooms', label: `Saved Rooms (${savedRooms.length})`, icon: Building2 },
          { id: 'recent', label: `Recently Viewed (${recentProfiles.length})`, icon: Clock },
          { id: 'searches', label: `Saved Searches (${savedSearches.length})`, icon: Search },
        ].map((t) => {
          const Icon = t.icon
          const isActive = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${isActive ? 'is-on' : ''}`}
            >
              <Icon className="w-4 h-4" />
              {tr(t.label)}
            </button>
          )
        })}
      </div>

      {tab === 'roommates' && (
        savedProfiles.length === 0 ? (
          <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {tr('No saved roommates yet. Bookmark profiles in Explore to compare them later.')}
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
                viewerOverride={viewerProfile}
                connectionOverride={getConnectionWith(profile.id)}
                onConnectOverride={handleConnect}
                showCompare={false}
                sending={sendingTo === profile.id}
              />
            ))}
          </div>
        )
      )}

      {tab === 'rooms' && (
        loadingRooms ? (
          <div className="paper-card p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('Loading saved places…')}
          </div>
        ) : savedRooms.length === 0 ? (
          <div className="paper-card p-10 text-center text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {tr('No saved rooms yet. Bookmark listings in Find a place to shortlist your favorites.')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedRooms.map((room) => {
              const rent = formatListingRent(room, tr)
              return (
                <div key={room.id} className="paper-card overflow-hidden flex flex-col">
                  <img
                    src={resolveRoomPhoto(room.imageSlots?.[0])}
                    alt={room.title}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-extrabold text-base truncate" style={{ color: 'var(--text)' }}>
                        {room.title}
                      </h3>
                      <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                        {tr(room.locality)} · {rent.main}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate('rooms', { roomId: room.id, roomKind: room.listingKind })}
                        className="btn-outline min-h-[44px] px-3.5 text-[13px] cursor-pointer"
                      >
                        {tr('Open')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUnsaveRoom(room.id)}
                        className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer"
                        style={{ color: 'var(--pink)', background: 'var(--pink-soft)' }}
                        aria-label={tr('Remove saved room')}
                      >
                        <Bookmark className="w-4 h-4" fill="currentColor" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      )}

      {tab === 'recent' && (
        recentProfiles.length === 0 ? (
          <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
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
            <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              {tr('No saved searches yet. Click Save inside the Smart Search bar!')}
            </div>
          ) : (
            savedSearches.map((s) => (
              <div key={s.id} className="paper-card p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>&ldquo;{s.query}&rdquo;</p>
                  <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
                    {tr('Saved')} {tr(formatRelativeTime(s.createdAt, locale))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('explore', { smartQuery: s.query })}
                    className="btn-seal min-h-[44px] px-4 text-[13px] cursor-pointer"
                  >
                    {tr('Run Search')}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedSearch(s.id)}
                    className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center cursor-pointer"
                    style={{ color: 'var(--pink-deep)' }}
                    aria-label={tr('Delete saved search')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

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

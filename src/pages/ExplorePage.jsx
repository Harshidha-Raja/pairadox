import { GenderFilter } from '../components/discovery/GenderFilter'
import { useLanguage } from '../i18n/useLanguage'
import { MatchDeck } from '../components/discovery/MatchDeck'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Layers,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Share2,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import {
  fetchContactsForUsers,
  fetchMyConnections,
  fetchOtherProfiles,
  getFriendlyConnectionError,
  sendConnectionRequest,
  toPublicStudentProfile,
} from '../lib/connections'
import { getDetails, profileIssue } from '../lib/profileDetails'
import { stickersToQuizState } from '../lib/stickerSync'
import { calculateCompatibility } from '../services/compatibility'
import { ProfileCard } from '../components/discovery/ProfileCard'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'

const DEFAULT_FILTERS = {
  cleanliness: '',
  sleep: '',
  study: '',
  food: '',
  noise: '',
  minScore: 0,
  hideMustHaveConflicts: false,
}

export function ExplorePage() {
  const { tr } = useLanguage()
  const { navigate, recordProfileView, showToast } = useApp()
  const { user, profile: myDbProfile, profileLoading } = useAuth()
  const userId = user?.id

  const [candidates, setCandidates] = useState([])
  const [connections, setConnections] = useState([])
  const [contactsByUser, setContactsByUser] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connectionsNotice, setConnectionsNotice] = useState('')
  const [sendingTo, setSendingTo] = useState(null)

  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [tools, setTools] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [view, setView] = useState('deck')
  const [gender, setGender] = useState('mixed')
  const [sortBy, setSortBy] = useState('compatibility')
  const [selectedProfile, setSelectedProfile] = useState(null)

  const loadData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    setConnectionsNotice('')

    const profilesRes = await fetchOtherProfiles(userId)
    if (profilesRes.error) {
      setError(getFriendlyConnectionError(profilesRes.error))
      setLoading(false)
      return
    }
    setCandidates(profilesRes.data || [])

    const connRes = await fetchMyConnections(userId)
    if (connRes.error) {
      setConnectionsNotice(getFriendlyConnectionError(connRes.error))
      setConnections([])
      setContactsByUser({})
      setLoading(false)
      return
    }

    const connList = connRes.data || []
    setConnections(connList)

    const acceptedPeerIds = connList
      .filter((c) => c.status === 'accepted')
      .map((c) => (c.requester === userId ? c.receiver : c.requester))

    if (acceptedPeerIds.length > 0) {
      const contactsRes = await fetchContactsForUsers(acceptedPeerIds)
      if (!contactsRes.error && contactsRes.data) {
        const map = {}
        for (const row of contactsRes.data) {
          map[row.user_id] = row.phone
        }
        setContactsByUser(map)
      }
    } else {
      setContactsByUser({})
    }

    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let active = true
    ;(async () => {
      if (active) await loadData()
    })()
    return () => { active = false }
  }, [userId, loadData])

  const myDetails = useMemo(() => getDetails(user), [user])
  const myProfileIssue = useMemo(() => (user ? profileIssue(myDetails) : null), [user, myDetails])
  const myQuiz = useMemo(() => stickersToQuizState(myDbProfile?.stickers), [myDbProfile?.stickers])
  const myStickerCount = useMemo(
    () => Object.values(myQuiz.lifestyle).filter(Boolean).length,
    [myQuiz.lifestyle]
  )

  const viewerProfile = useMemo(() => ({
    id: userId,
    name: myDbProfile?.display_name || myDetails.name || 'You',
    gender: myDbProfile?.gender || myDetails.gender || '',
    languages: myDbProfile?.languages || myDetails.languages || [],
    lifestyle: myQuiz.lifestyle,
    importance: myQuiz.importance,
    budgetMin: myDetails.budgetMin,
    budgetMax: myDetails.budgetMax,
    locality: myDetails.locality,
    moveInDate: myDetails.moveInDate,
  }), [userId, myDbProfile, myDetails, myQuiz])

  // Real Supabase students only — zero demo/mock profiles.
  const studentItems = useMemo(() => {
    return candidates
      .map((row) => {
        const student = toPublicStudentProfile(row)
        const compatibility = calculateCompatibility(viewerProfile, student)
        return { profile: student, compatibility }
      })
      .filter((item) => item.profile && item.compatibility)
  }, [candidates, viewerProfile])

  const getConnectionWith = useCallback(
    (otherId) =>
      connections.find(
        (c) =>
          (c.requester === userId && c.receiver === otherId) ||
          (c.receiver === userId && c.requester === otherId)
      ) || null,
    [connections, userId]
  )

  const handleConnect = useCallback(async (receiverId, name) => {
    if (!userId) return
    setSendingTo(receiverId)
    const { data, error: reqError } = await sendConnectionRequest({
      requesterId: userId,
      receiverId,
    })
    setSendingTo(null)

    if (reqError) {
      showToast(getFriendlyConnectionError(reqError), 'warning')
      return
    }
    setConnections((prev) => [data, ...prev])
    showToast(`Connect request sent to ${name}!`, 'success')
  }, [userId, showToast])

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      showToast('Pairadox link copied! Share it with your SRM classmates.', 'success')
    } catch {
      showToast(shareUrl, 'info')
    }
  }

  const resetAll = () => {
    setQuery('')
    setFilters(DEFAULT_FILTERS)
    setSortBy('compatibility')
    setGender('mixed')
    setTools(false)
  }

  const hasActiveFilters =
    Boolean(query.trim()) ||
    gender !== 'mixed' ||
    Object.keys(filters).some((k) => filters[k] !== DEFAULT_FILTERS[k])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return studentItems
      .filter(({ profile, compatibility }) => {
        if (gender !== 'mixed' && profile.gender !== gender) return false
        if (needle) {
          const haystack = [
            profile.name,
            profile.bio,
            ...(profile.languages || []),
          ].filter(Boolean).join(' ').toLowerCase()
          if (!haystack.includes(needle)) return false
        }
        if (filters.cleanliness && profile.lifestyle?.cleanliness !== filters.cleanliness) return false
        if (filters.sleep && profile.lifestyle?.sleep !== filters.sleep) return false
        if (filters.study && profile.lifestyle?.study !== filters.study) return false
        if (filters.food && profile.lifestyle?.food !== filters.food) return false
        if (filters.noise && profile.lifestyle?.noise !== filters.noise) return false
        if (compatibility.percentage < filters.minScore) return false
        if (filters.hideMustHaveConflicts && compatibility.mustHaveConflicts.length > 0) return false
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'stickers') return (b.profile.stickerCount || 0) - (a.profile.stickerCount || 0)
        if (sortBy === 'recent') return new Date(b.profile.createdAt) - new Date(a.profile.createdAt)
        return b.compatibility.percentage - a.compatibility.percentage
      })
  }, [studentItems, query, filters, sortBy, gender])

  const handleOpenProfile = (profile) => {
    recordProfileView(profile.id)
    setSelectedProfile(profile)
  }

  return (
    <div className="discover-page max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      <div className="discover-title">
        <h1 className="display-title text-3xl sm:text-5xl">
          {tr("Discover")} <span className="hl">{tr("roommates")}</span>
        </h1>
        <button
          className="filter-toggle"
          aria-label={tr("Search, filters and view")}
          aria-expanded={tools}
          data-filtered={hasActiveFilters}
          onClick={() => setTools(!tools)}
        >
          <SlidersHorizontal size={17} />
        </button>
        <button type="button" onClick={loadData} aria-label={tr("Refresh students")}>
          <RefreshCw size={16} />
          <span className="hidden sm:inline">{tr("Refresh")}</span>
        </button>
      </div>

      {/* Onboarding prompts so new SRM students smoothly finish their profile & stickers */}
      {!profileLoading && myProfileIssue && (
        <div
          className="rounded-2xl p-4 border-2 flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ background: 'var(--yellow-soft)', borderColor: 'var(--yellow)', color: 'var(--text)' }}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <UserCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--pink)' }} />
            {tr("Finish setting up your profile so classmates can recognize and connect with you.")}
          </span>
          <button
            type="button"
            onClick={() => navigate('profile')}
            className="btn-seal px-3.5 py-2 text-xs cursor-pointer"
          >
            {tr("Complete profile")}
          </button>
        </div>
      )}
      {!profileLoading && !myProfileIssue && myStickerCount === 0 && (
        <div
          className="rounded-2xl p-4 border-2 flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }}
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: 'var(--pink)' }} />
            {tr("Add your lifestyle stickers to unlock accurate compatibility scores.")}
          </span>
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="btn-seal px-3.5 py-2 text-xs cursor-pointer"
          >
            {tr("Open sticker board")}
          </button>
        </div>
      )}

      <div className="discovery-filters">
        <GenderFilter value={gender} onChange={setGender} />
      </div>

      <div className={tools ? 'search-tools expanded' : 'search-tools'}>
        {/* Real-student search bar (name, languages, fridge note) */}
        <div
          className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl border-2"
          style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr("Search by name, language, or fridge note…")}
            aria-label={tr("Search students")}
            className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none py-2"
            style={{ color: 'var(--text)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1.5 rounded-lg cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label={tr("Clear search")}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Toolbar: Filters Toggle, Sort, View Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((s) => !s)}
              className={`chip py-2 px-4 text-xs cursor-pointer ${showFilters ? 'is-on' : ''}`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {tr(showFilters ? 'Hide Filters' : 'More Filters')}
            </button>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              {tr("Showing")} <strong style={{ color: 'var(--text)' }}>{filtered.length}</strong> {tr("of")} {studentItems.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label={tr("Sort roommates")}
              className="px-3 py-2 rounded-xl text-xs font-semibold border-2"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
            >
              <option value="compatibility">{tr("Sort: Highest compatibility")}</option>
              <option value="stickers">{tr("Sort: Most stickers")}</option>
              <option value="recent">{tr("Sort: Recently joined")}</option>
            </select>

            <div
              className="inline-flex p-1 rounded-xl border-2"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
            >
              <button className="swipe-view p-1.5 rounded-lg" aria-pressed={view === 'deck'} onClick={() => setView('deck')} aria-label={tr("Swipe view")}><Layers size={16} /></button>
              <button
                type="button"
                onClick={() => setView('grid')}
                className="p-1.5 rounded-lg cursor-pointer"
                style={view === 'grid' ? { background: 'var(--pink)', color: 'var(--ink)' } : { color: 'var(--text-muted)' }}
                aria-label={tr("Grid view")}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className="p-1.5 rounded-lg cursor-pointer"
                style={view === 'list' ? { background: 'var(--pink)', color: 'var(--ink)' } : { color: 'var(--text-muted)' }}
                aria-label={tr("List view")}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Expandable Lifestyle Filter Panel */}
        {showFilters && (
          <div className="paper-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Cleanliness")}</label>
              <select
                value={filters.cleanliness}
                onChange={(e) => setFilters({ ...filters, cleanliness: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                <option value="">{tr("Any")}</option>
                <option value="spotless">{tr("Spotless")}</option>
                <option value="tidy">{tr("Mostly Tidy")}</option>
                <option value="relaxed">{tr("Relaxed")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Sleep Schedule")}</label>
              <select
                value={filters.sleep}
                onChange={(e) => setFilters({ ...filters, sleep: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                <option value="">{tr("Any")}</option>
                <option value="early-bird">{tr("Early Bird")}</option>
                <option value="balanced">{tr("Balanced")}</option>
                <option value="night-owl">{tr("Night Owl")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Study Habit")}</label>
              <select
                value={filters.study}
                onChange={(e) => setFilters({ ...filters, study: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                <option value="">{tr("Any")}</option>
                <option value="silent-room">{tr("Quiet in Room")}</option>
                <option value="library-cafe">{tr("Library / Labs")}</option>
                <option value="group-music">{tr("Music & Collab")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Food Preference")}</label>
              <select
                value={filters.food}
                onChange={(e) => setFilters({ ...filters, food: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                <option value="">{tr("Any")}</option>
                <option value="veg">{tr("Pure Veg")}</option>
                <option value="eggetarian">{tr("Eggetarian / Flex")}</option>
                <option value="non-veg">{tr("Non-Veg Friendly")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--text)' }}>{tr("Noise Tolerance")}</label>
              <select
                value={filters.noise}
                onChange={(e) => setFilters({ ...filters, noise: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                <option value="">{tr("Any")}</option>
                <option value="quiet">{tr("Quiet Sanctuary")}</option>
                <option value="moderate">{tr("Moderate Buzz")}</option>
                <option value="lively">{tr("Lively Energy")}</option>
              </select>
            </div>

            <div>
              <label className="flex justify-between text-xs font-bold mb-1.5" style={{ color: 'var(--text)' }}>
                <span>{tr("Min Compatibility")}</span>
                <span style={{ color: 'var(--pink)' }}>{filters.minScore}%</span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={20}
                value={filters.minScore}
                onChange={(e) => setFilters({ ...filters, minScore: Number(e.target.value) })}
                className="w-full roomsync-slider"
              />
            </div>

            <div className="flex items-end sm:col-span-2 justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" style={{ color: 'var(--text)' }}>
                <input
                  type="checkbox"
                  checked={filters.hideMustHaveConflicts}
                  onChange={(e) => setFilters({ ...filters, hideMustHaveConflicts: e.target.checked })}
                  className="rounded w-4 h-4"
                  style={{ accentColor: 'var(--pink)' }}
                />
                {tr("Hide profiles with Must-have conflicts")}
              </label>
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 text-xs font-bold hover:underline cursor-pointer"
                style={{ color: 'var(--pink)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tr("Reset all filters")}
              </button>
            </div>
          </div>
        )}

        <button className="btn-seal apply-tools" onClick={() => setTools(false)}>
          {tr("Show results (")}{filtered.length})
        </button>
      </div>

      {connectionsNotice && (
        <div
          role="alert"
          className="rounded-2xl p-4 border-2 text-xs font-semibold flex items-start gap-2.5"
          style={{ background: 'var(--yellow-soft)', borderColor: 'var(--yellow)', color: 'var(--text)' }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--yellow)' }} />
          <span>{tr(connectionsNotice)}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="paper-card p-6 text-center space-y-3"
          style={{ borderColor: 'var(--pink-deep)' }}
        >
          <AlertCircle className="w-8 h-8 mx-auto" style={{ color: 'var(--pink-deep)' }} />
          <p className="text-sm font-semibold" style={{ color: 'var(--pink-deep)' }}>{tr(error)}</p>
          <button type="button" onClick={loadData} className="btn-seal px-4 py-2 text-xs cursor-pointer">
            <RefreshCw className="w-3.5 h-3.5" />
            {tr("Try again")}
          </button>
        </div>
      )}

      {/* Results or Empty State */}
      {loading || profileLoading ? (
        <div className="paper-card p-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          {tr("Loading real SRM student profiles…")}
        </div>
      ) : error ? null : studentItems.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-3">
          <Users className="w-12 h-12 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("No other SRM students yet")}
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {tr("Real SRM students who sign up will appear here automatically. Share Pairadox with your classmates to start matching!")}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button type="button" onClick={handleShareLink} className="btn-seal px-5 py-2.5 text-xs cursor-pointer">
              <Share2 className="w-4 h-4" />
              {tr("Copy invite link")}
            </button>
            <button type="button" onClick={() => navigate('quiz')} className="btn-outline px-5 py-2.5 text-xs cursor-pointer">
              <Sparkles className="w-4 h-4" />
              {tr("Edit my stickers")}
            </button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-3">
          <SearchX className="w-12 h-12 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("No matching roommates found")}
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {tr("Try clearing a search term, switching gender to Mixed, or relaxing your lifestyle filters.")}
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="btn-seal px-5 py-2.5 text-xs cursor-pointer mt-2"
          >
            <RotateCcw className="w-4 h-4" />
            {tr("Reset Filters")}
          </button>
        </div>
      ) : view === 'deck' ? (
        <MatchDeck
          key={JSON.stringify([query, filters, gender, sortBy, userId])}
          matches={filtered}
          open={handleOpenProfile}
          viewerOverride={viewerProfile}
          getConnectionOverride={getConnectionWith}
          onConnectOverride={handleConnect}
          sendingTo={sendingTo}
        />
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ profile, compatibility }) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              compatibility={compatibility}
              view="grid"
              onViewProfile={handleOpenProfile}
              viewerOverride={viewerProfile}
              connectionOverride={getConnectionWith(profile.id)}
              onConnectOverride={handleConnect}
              showCompare={false}
              sending={sendingTo === profile.id}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ profile, compatibility }) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              compatibility={compatibility}
              view="list"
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

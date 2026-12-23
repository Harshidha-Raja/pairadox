import { useCallback, useEffect, useMemo, useState } from 'react'
import { Building2, Plus, RotateCcw, Search, SearchX, SlidersHorizontal, Users, X } from 'lucide-react'
import { useLanguage } from '../i18n/useLanguage'
import { useAuth } from '../context/AuthContext'
import { useApp } from '../context/AppContext'
import { RoomFeedbackProvider } from '../context/RoomFeedbackContext'
import { LOCALITIES } from '../data/quizQuestions'
import { formatINR } from '../services/format'
import {
  checkIsAdmin,
  deleteListing,
  fetchListingById,
  fetchListings,
  fetchSavedListingIds,
  getFriendlyListingError,
  setListingStatus,
  toggleSavedListing,
} from '../lib/listings'
import { fetchOtherProfiles } from '../lib/connections'
import { RoomCard, RoomCardSkeleton } from '../components/rooms/RoomCard'
import { RoomDetailModal } from '../components/rooms/RoomDetailModal'
import { RoomFilterDrawer } from '../components/rooms/RoomFilterDrawer'
import { PostListingModal } from '../components/rooms/PostListingModal'
import {
  AMENITY_OPTIONS,
  AVAILABILITY_OPTIONS,
  FLAT_BHK_OPTIONS,
  getSharingTypeLabel,
  normalizeListingRow,
  readRoomsQueryParams,
  ROOM_VACANCY_OPTIONS,
  writeRoomsQueryParams,
} from '../components/rooms/listingUtils'
import '../components/rooms/rooms.css'

const EMPTY_FILTERS = {
  kind: 'room',
  search: '',
  locality: '',
  maxBudget: '',
  roomType: '',
  sharingType: '',
  availabilityLabel: '',
  minRent: 0,
  furnishing: '',
  gender: '',
  availableFrom: '',
  amenities: [],
  showFilled: false,
  sort: 'newest',
}

function readInitialFilters() {
  const params = readRoomsQueryParams()
  const rawType = params.get('type')
  const amenities = (params.get('amenities') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  return {
    kind: rawType === 'flats' ? 'flat' : 'room',
    search: params.get('q') || '',
    locality: params.get('area') || '',
    maxBudget: params.get('max') || '',
    roomType: params.get('roomType') || '',
    sharingType: params.get('sharing') || '',
    availabilityLabel: params.get('avail') || '',
    minRent: Number(params.get('min') || 0),
    furnishing: params.get('furnishing') || '',
    gender: params.get('gender') || '',
    availableFrom: params.get('from') || '',
    amenities,
    showFilled: params.get('filled') === '1',
    sort: params.get('sort') || 'newest',
  }
}

export function RoomsPage() {
  const { tr } = useLanguage()
  const { user, profile: viewerProfile } = useAuth()
  const { showToast } = useApp()
  const userId = user?.id ?? null

  const [filters, setFilters] = useState(readInitialFilters)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savedIds, setSavedIds] = useState([])
  const [profilesById, setProfilesById] = useState({})
  const [isAdmin, setIsAdmin] = useState(false)
  const [selectedRoomId, setSelectedRoomId] = useState(() => readRoomsQueryParams().get('room') || null)
  const [linkedRoom, setLinkedRoom] = useState(null)
  const [postOpen, setPostOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)

  // Sync URL hash query parameters so filters & tab survive refresh.
  useEffect(() => {
    writeRoomsQueryParams({
      type: filters.kind === 'flat' ? 'flats' : 'rooms',
      q: filters.search.trim(),
      area: filters.locality,
      max: filters.maxBudget,
      roomType: filters.roomType,
      sharing: filters.sharingType,
      avail: filters.availabilityLabel,
      min: filters.minRent > 0 ? filters.minRent : '',
      furnishing: filters.furnishing,
      gender: filters.gender,
      from: filters.availableFrom,
      amenities: filters.amenities,
      filled: filters.showFilled ? '1' : '',
      sort: filters.sort !== 'newest' ? filters.sort : '',
      room: selectedRoomId || '',
    })
  }, [filters, selectedRoomId])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    const res = await fetchListings({
      kind: filters.kind,
      locality: filters.locality || undefined,
      rentMin: filters.minRent > 0 ? filters.minRent : undefined,
      rentMax: filters.maxBudget ? Number(filters.maxBudget) : undefined,
      roomType: filters.roomType || undefined,
      sharingType: filters.sharingType || undefined,
      availabilityLabel: filters.availabilityLabel || undefined,
      gender: filters.gender || undefined,
      availableFrom: filters.availableFrom || undefined,
      includeFilled: filters.showFilled,
      wifiOnly: filters.amenities.includes('wifi'),
      acOnly: filters.amenities.includes('ac'),
      kitchenOnly: filters.amenities.includes('kitchen'),
      attachedBathOnly: filters.amenities.includes('attachedBath'),
      guardianOnly: filters.amenities.includes('guardianApproved'),
    })
    if (res.error) {
      setError(getFriendlyListingError(res.error))
      setListings([])
      setLoading(false)
      return
    }
    setListings((res.data || []).map(normalizeListingRow))
    setLoading(false)
  }, [
    filters.kind,
    filters.locality,
    filters.minRent,
    filters.maxBudget,
    filters.roomType,
    filters.sharingType,
    filters.availabilityLabel,
    filters.gender,
    filters.availableFrom,
    filters.showFilled,
    filters.amenities,
  ])

  useEffect(() => {
    let active = true
    ;(async () => {
      if (active) await loadData()
    })()
    return () => { active = false }
  }, [loadData])

  // Load saved listings, admin flag, and student profiles for room compatibility badges.
  useEffect(() => {
    if (!userId) return
    let active = true
    Promise.all([
      fetchSavedListingIds(userId),
      checkIsAdmin(),
      fetchOtherProfiles(userId),
    ]).then(([savedRes, adminRes, profRes]) => {
      if (!active) return
      if (!savedRes.error) setSavedIds(savedRes.data || [])
      if (!adminRes.error) setIsAdmin(Boolean(adminRes.isAdmin))
      const map = {}
      if (viewerProfile) map[userId] = viewerProfile
      for (const p of profRes?.data || []) {
        map[p.id] = p
      }
      setProfilesById(map)
    }).catch(() => {})
    return () => { active = false }
  }, [userId, viewerProfile])

  // Client-side search, furnishing check, and sort.
  const visibleListings = useMemo(() => {
    const term = filters.search.trim().toLowerCase()
    const filtered = listings.filter((item) => {
      if (filters.furnishing && item.furnishing !== filters.furnishing) return false
      if (!term) return true
      const haystack = `${item.buildingName} ${item.title} ${item.locality} ${item.areaNote} ${item.description} ${item.configuration} ${item.roomType}`.toLowerCase()
      return haystack.includes(term)
    })

    const sorted = [...filtered]
    if (filters.sort === 'rent_asc') {
      sorted.sort((a, b) => (a.monthlyRent ?? Number.MAX_SAFE_INTEGER) - (b.monthlyRent ?? Number.MAX_SAFE_INTEGER))
    } else if (filters.sort === 'closest') {
      sorted.sort((a, b) => (a.commuteMins ?? 999) - (b.commuteMins ?? 999))
    }
    return sorted
  }, [listings, filters.search, filters.furnishing, filters.sort])

  // If a deep-linked ?room=<id> isn't in the current filtered list, fetch it directly.
  useEffect(() => {
    if (!selectedRoomId || listings.some((r) => r.id === selectedRoomId)) return
    let active = true
    fetchListingById(selectedRoomId).then(({ data }) => {
      if (active && data) setLinkedRoom(normalizeListingRow(data))
    }).catch(() => {})
    return () => { active = false }
  }, [selectedRoomId, listings])

  const selectedRoom = useMemo(
    () =>
      listings.find((r) => r.id === selectedRoomId) ||
      (linkedRoom?.id === selectedRoomId ? linkedRoom : null),
    [listings, selectedRoomId, linkedRoom]
  )

  const handleToggleSave = async (room) => {
    if (!userId) {
      showToast('Please sign in to save listings.', 'warning')
      return
    }
    const currentlySaved = savedIds.includes(room.id)
    setSavedIds((prev) => (currentlySaved ? prev.filter((id) => id !== room.id) : [room.id, ...prev]))
    const { error: saveErr } = await toggleSavedListing({
      userId,
      listingId: room.id,
      shouldSave: !currentlySaved,
    })
    if (saveErr) {
      setSavedIds((prev) => (currentlySaved ? [room.id, ...prev] : prev.filter((id) => id !== room.id)))
      showToast(getFriendlyListingError(saveErr), 'warning')
      return
    }
    showToast(currentlySaved ? 'Removed from saved listings.' : 'Saved listing!', currentlySaved ? 'info' : 'success')
  }

  const handleToggleFilled = async (room) => {
    const nextStatus = room.isFilled ? 'active' : 'filled'
    const { data, error: statusErr } = await setListingStatus(room.id, nextStatus)
    if (statusErr || !data) {
      showToast(getFriendlyListingError(statusErr), 'warning')
      return
    }
    showToast(nextStatus === 'filled' ? 'Marked as filled.' : 'Marked as active.', 'success')
    loadData()
  }

  const handleDeleteListing = async (room) => {
    const { error: delErr } = await deleteListing(room.id)
    if (delErr) {
      showToast(getFriendlyListingError(delErr), 'warning')
      return
    }
    setSelectedRoomId(null)
    showToast('Listing deleted.', 'info')
    loadData()
  }

  const clearAllFilters = () => {
    setFilters((prev) => ({ ...EMPTY_FILTERS, kind: prev.kind }))
  }

  // Active removable filter chips
  const activeChips = []
  if (filters.locality) activeChips.push({ key: 'locality', label: filters.locality, clear: () => setFilters({ ...filters, locality: '' }) })
  if (filters.maxBudget) activeChips.push({ key: 'maxBudget', label: `≤ ${formatINR(Number(filters.maxBudget))}`, clear: () => setFilters({ ...filters, maxBudget: '' }) })
  if (filters.roomType) activeChips.push({ key: 'roomType', label: filters.roomType, clear: () => setFilters({ ...filters, roomType: '' }) })
  if (filters.sharingType) activeChips.push({ key: 'sharingType', label: getSharingTypeLabel(filters.sharingType, tr), clear: () => setFilters({ ...filters, sharingType: '' }) })
  if (filters.availabilityLabel) {
    const availLbl = AVAILABILITY_OPTIONS.find((a) => a.value === filters.availabilityLabel)?.label || filters.availabilityLabel
    activeChips.push({ key: 'availabilityLabel', label: availLbl, clear: () => setFilters({ ...filters, availabilityLabel: '' }) })
  }
  if (filters.minRent > 0) activeChips.push({ key: 'minRent', label: `≥ ${formatINR(filters.minRent)}`, clear: () => setFilters({ ...filters, minRent: 0 }) })
  if (filters.furnishing) activeChips.push({ key: 'furnishing', label: filters.furnishing, clear: () => setFilters({ ...filters, furnishing: '' }) })
  if (filters.gender) activeChips.push({ key: 'gender', label: filters.gender === 'Female' ? 'Girls only' : filters.gender === 'Male' ? 'Boys only' : filters.gender, clear: () => setFilters({ ...filters, gender: '' }) })
  if (filters.availableFrom) activeChips.push({ key: 'availableFrom', label: `By ${filters.availableFrom}`, clear: () => setFilters({ ...filters, availableFrom: '' }) })
  if (filters.showFilled) activeChips.push({ key: 'showFilled', label: 'Including filled', clear: () => setFilters({ ...filters, showFilled: false }) })
  for (const key of filters.amenities) {
    const label = AMENITY_OPTIONS.find((a) => a.key === key)?.label || key
    activeChips.push({
      key: `amenity-${key}`,
      label,
      clear: () => setFilters({ ...filters, amenities: filters.amenities.filter((item) => item !== key) }),
    })
  }

  const typeOptions = filters.kind === 'flat' ? FLAT_BHK_OPTIONS : ROOM_VACANCY_OPTIONS
  const noun = filters.kind === 'flat'
    ? visibleListings.length === 1 ? 'flat' : 'flats'
    : visibleListings.length === 1 ? 'room' : 'rooms'

  return (
    <RoomFeedbackProvider>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* 1. Title + Post a room button */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
            {tr('Find a')} <span className="hl">{tr('place')}</span>
          </h1>
          <button
            type="button"
            onClick={() => {
              setEditingRoom(null)
              setPostOpen(true)
            }}
            className="btn-outline min-h-[44px] px-5 text-[14px] cursor-pointer self-start sm:self-auto"
          >
            <Plus size={18} />
            {tr('Post a room')}
          </button>
        </div>

        {/* 2. Flats / Rooms segmented control */}
        <div className="space-y-2">
          <div className="room-segmented" role="group" aria-label={tr('Listing type')}>
            <button
              type="button"
              aria-pressed={filters.kind === 'flat'}
              onClick={() => setFilters((prev) => ({ ...prev, kind: 'flat', roomType: '' }))}
            >
              <Building2 size={18} />
              {tr('Flats')}
            </button>
            <button
              type="button"
              aria-pressed={filters.kind === 'room'}
              onClick={() => setFilters((prev) => ({ ...prev, kind: 'room', roomType: '' }))}
            >
              <Users size={18} />
              {tr('Rooms')}
            </button>
          </div>
          <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
            {filters.kind === 'flat'
              ? tr('Whole homes for rent, listed by owners and brokers.')
              : tr('A free bed in a flat where an SRM student already lives.')}
          </p>
        </div>

        {/* 3. Sticky filter bar */}
        <div className="room-filter-bar space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] gap-2.5">
            <div className="relative">
              <Search
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: 'var(--text-muted)' }}
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder={tr('Search building, area, or landmark')}
                className="room-input w-full pl-10"
              />
            </div>

            <select
              aria-label={tr('Area')}
              value={filters.locality}
              onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
              className="room-input w-full"
            >
              <option value="">{tr('All areas')}</option>
              {LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>{tr(loc)}</option>
              ))}
            </select>

            <select
              aria-label={tr('Max budget')}
              value={filters.maxBudget}
              onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
              className="room-input w-full"
            >
              <option value="">{tr('Any budget')}</option>
              {(filters.kind === 'flat' ? [12000, 16000, 20000, 25000, 35000] : [5000, 7000, 9000, 12000, 15000]).map((amt) => (
                <option key={amt} value={amt}>≤ {formatINR(amt)}</option>
              ))}
            </select>

            <select
              aria-label={filters.kind === 'flat' ? tr('BHK') : tr('Vacancy type')}
              value={filters.roomType}
              onChange={(e) => setFilters({ ...filters, roomType: e.target.value })}
              className="room-input w-full"
            >
              <option value="">{filters.kind === 'flat' ? tr('Any BHK') : tr('Any type')}</option>
              {typeOptions.map((opt) => (
                <option key={opt} value={opt}>{tr(opt)}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal size={17} />
              {tr('More filters')}
            </button>
          </div>

          {/* Active chips + count + sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-bold" style={{ color: 'var(--text)' }}>
                {loading ? tr('Loading…') : `${visibleListings.length} ${tr(noun)}`}
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="chip is-on min-h-[36px] px-3 text-[13px] cursor-pointer"
                >
                  {tr(chip.label)}
                  <X size={14} />
                </button>
              ))}
              {activeChips.length > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-[13px] font-bold underline min-h-[36px] px-1 cursor-pointer"
                  style={{ color: 'var(--pink)' }}
                >
                  {tr('Clear all')}
                </button>
              )}
            </div>

            <select
              aria-label={tr('Sort listings')}
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className="room-input text-[13px]"
            >
              <option value="newest">{tr('Sort: Newest')}</option>
              <option value="rent_asc">{tr('Sort: Rent low to high')}</option>
              <option value="closest">{tr('Sort: Closest to SRM')}</option>
            </select>
          </div>
        </div>

        {/* 4. Grid / Loading skeletons / Error / Empty state */}
        {error ? (
          <div className="paper-card p-10 text-center space-y-3" role="alert">
            <p className="font-display font-extrabold text-xl" style={{ color: 'var(--text)' }}>
              {tr('Could not load listings')}
            </p>
            <p className="text-[14px]" style={{ color: 'var(--text-muted)' }}>
              {tr(error)}
            </p>
            <button
              type="button"
              onClick={loadData}
              className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
            >
              <RotateCcw size={16} />
              {tr('Try again')}
            </button>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <RoomCardSkeleton key={idx} />
            ))}
          </div>
        ) : visibleListings.length === 0 ? (
          <div className="paper-card p-12 text-center space-y-4">
            <SearchX size={44} className="mx-auto" style={{ color: 'var(--text-muted)' }} />
            <h2 className="display-title text-2xl" style={{ color: 'var(--text)' }}>
              {tr(
                filters.kind === 'flat'
                  ? 'No flats match. Clear a filter or check back soon.'
                  : 'No rooms match. Clear a filter or check back soon.'
              )}
            </h2>
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn-seal min-h-[44px] px-5 text-[14px] cursor-pointer"
            >
              <RotateCcw size={16} />
              {tr('Clear filters')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleListings.map((room) => (
              <RoomCard
                key={room.id}
                room={room}
                isSaved={savedIds.includes(room.id)}
                onToggleSave={handleToggleSave}
                onOpenDetail={(r) => setSelectedRoomId(r.id)}
                posterProfile={room.ownerId ? profilesById[room.ownerId] || null : null}
                viewerProfile={viewerProfile}
              />
            ))}
          </div>
        )}

        <RoomFilterDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          filters={filters}
          onChange={setFilters}
          onClearAll={clearAllFilters}
        />

        <RoomDetailModal
          key={selectedRoom?.id}
          room={selectedRoom}
          onClose={() => setSelectedRoomId(null)}
          onEdit={(r) => {
            setSelectedRoomId(null)
            setEditingRoom(r)
            setPostOpen(true)
          }}
          onToggleFilled={handleToggleFilled}
          onDelete={handleDeleteListing}
          isSaved={selectedRoom ? savedIds.includes(selectedRoom.id) : false}
          onToggleSave={handleToggleSave}
          posterProfile={selectedRoom?.ownerId ? profilesById[selectedRoom.ownerId] || null : null}
          viewerProfile={viewerProfile}
          isAdmin={isAdmin}
        />

        <PostListingModal
          isOpen={postOpen}
          onClose={() => {
            setPostOpen(false)
            setEditingRoom(null)
          }}
          editingRoom={editingRoom}
          onSaved={loadData}
        />
      </div>
    </RoomFeedbackProvider>
  )
}

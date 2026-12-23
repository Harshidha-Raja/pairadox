import { GenderFilter } from '../components/discovery/GenderFilter'
import { useLanguage } from '../i18n/useLanguage'
import { MatchDeck } from '../components/discovery/MatchDeck'
import { useEffect, useMemo, useState } from 'react'
import {
  GitCompareArrows,
  LayoutGrid,
  List,
  RotateCcw,
  SearchX,
  SlidersHorizontal,
  Layers,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { LOCALITIES, ROOM_TYPES } from '../data/quizQuestions'
import { parseSmartSearchQuery } from '../services/smartSearch'
import { formatINR } from '../services/format'
import { SmartSearchBar } from '../components/discovery/SmartSearchBar'
import { ProfileCard } from '../components/discovery/ProfileCard'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'

const DEFAULT_FILTERS = {
  maxBudget: 15000,
  locality: '',
  moveInBefore: '',
  roomType: '',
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
  const {
    currentUser,
    otherProfiles,
    compareIds,
    pendingSmartQuery,
    setPendingSmartQuery,
    saveSearch,
    recordProfileView,
    navigate,
  } = useApp()

  const initialParsed = useMemo(
    () => (pendingSmartQuery ? parseSmartSearchQuery(pendingSmartQuery) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const [query, setQuery] = useState(() => pendingSmartQuery || '')
  const [filters, setFilters] = useState(() =>
    initialParsed ? { ...DEFAULT_FILTERS, ...initialParsed.filters } : DEFAULT_FILTERS
  )
  const [activeChips, setActiveChips] = useState(() => (initialParsed ? initialParsed.chips : []))
  const [tools,setTools]=useState(Boolean(pendingSmartQuery))
  const [showFilters, setShowFilters] = useState(false)
  const [view, setView] = useState('deck')
  const [gender, setGender] = useState('mixed')
  const [group,setGroup] = useState(() => pendingSmartQuery ? '' : ({room:'roommate',roommate:'room'})[currentUser.searchIntent] || '')
  const [sortBy, setSortBy] = useState('compatibility')
  const [selectedProfile, setSelectedProfile] = useState(null)

  const applyParsedResult = (parsed) => {
    setFilters({ ...DEFAULT_FILTERS, ...parsed.filters })
    setActiveChips(parsed.chips)
    if(parsed.chips.length) setTools(false)
  }

  // Clear handoff query after mount
  useEffect(() => {
    if (pendingSmartQuery) {
      setPendingSmartQuery('')
    }
  }, [pendingSmartQuery, setPendingSmartQuery])

  const removeChip = (chipKey) => {
    setActiveChips((prev) => prev.filter((c) => c.key !== chipKey))
    setFilters((prev) => ({ ...prev, [chipKey]: DEFAULT_FILTERS[chipKey] }))
  }

  const resetAll = () => {
    setQuery('')
    setFilters(DEFAULT_FILTERS)
    setActiveChips([])
    setSortBy('compatibility')
    setGroup('')
    setGender('mixed')
    setTools(false)
  }

  const filtered = useMemo(() => {
    return otherProfiles
      .filter(({ profile, compatibility }) => {
        if (gender !== 'mixed' && profile.gender !== gender) return false
        if (group && profile.lookingFor !== group) return false
        if (filters.maxBudget < 15000 && profile.budgetMin > filters.maxBudget) return false
        if (filters.locality) {
          const locs = profile.localities?.length ? profile.localities : [profile.locality]
          if (!locs.includes(filters.locality)) return false
        }
        if (filters.roomType) {
          const types = profile.roomTypes?.length ? profile.roomTypes : [profile.roomType]
          if (!types.includes(filters.roomType)) return false
        }
        if (filters.moveInBefore && profile.moveInDate > filters.moveInBefore) return false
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
        if (sortBy === 'rent') return a.profile.budgetMin - b.profile.budgetMin
        if (sortBy === 'recent') return new Date(b.profile.createdAt) - new Date(a.profile.createdAt)
        if (sortBy === 'commute') return (a.profile.commuteMins || 99) - (b.profile.commuteMins || 99)
        return b.compatibility.percentage - a.compatibility.percentage
      })
  }, [otherProfiles, filters, sortBy, group, gender])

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
        <button className="filter-toggle" aria-label={tr("Search, filters and view")} aria-expanded={tools} data-filtered={Object.keys(filters).some(k=>filters[k]!==DEFAULT_FILTERS[k])} onClick={()=>setTools(!tools)}><SlidersHorizontal size={17}/></button>
        <button onClick={()=>navigate('compare')}><GitCompareArrows size={18}/> {tr("Compare (")}{compareIds.length})</button>
      </div>
      <div className="discovery-filters">
        <div className="chips intent">
          {[['','Everyone'],['roommate','Has a room'],['room','Needs a room'],['both','Flexible']].map(([value,label])=>
            <button key={value} aria-pressed={group===value} onClick={()=>setGroup(value)}>{tr(label)}</button>)}
        </div>
        <GenderFilter value={gender} onChange={setGender} />
      </div>
      <div className={tools?'search-tools expanded':'search-tools'}>
      <SmartSearchBar
        query={query}
        onQueryChange={setQuery}
        onApplyParsed={applyParsedResult}
        activeChips={activeChips}
        onRemoveChip={removeChip}
        onSaveSearch={saveSearch}
      />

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
            {tr("Showing")} <strong style={{ color: 'var(--text)' }}>{filtered.length}</strong> {tr("of")} {otherProfiles.length}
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
            <option value="rent">{tr("Sort: Lowest budget")}</option>
            <option value="recent">{tr("Sort: Recently added")}</option>
            <option value="commute">{tr("Sort: Estimated commute")}</option>
          </select>

          <div
            className="inline-flex p-1 rounded-xl border-2"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
          >
            <button className="swipe-view p-1.5 rounded-lg" aria-pressed={view==='deck'} onClick={()=>setView('deck')} aria-label={tr("Swipe view")}><Layers size={16}/></button>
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

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="paper-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="flex justify-between text-xs font-bold mb-1.5" style={{ color: 'var(--text)' }}>
              <span>{tr("Max Budget")}</span>
              <span style={{ color: 'var(--pink)' }}>{tr(filters.maxBudget >= 15000 ? 'Any' : formatINR(filters.maxBudget))}</span>
            </label>
            <input
              type="range"
              min={4500}
              max={15000}
              step={500}
              value={filters.maxBudget}
              onChange={(e) => setFilters({ ...filters, maxBudget: Number(e.target.value) })}
              className="w-full roomsync-slider"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Locality")}</label>
            <select
              value={filters.locality}
              onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("All localities")}</option>
              {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Room Type")}</label>
            <select
              value={filters.roomType}
              onChange={(e) => setFilters({ ...filters, roomType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("Any room type")}</option>
              {ROOM_TYPES.map((rt) => <option key={rt} value={rt}>{tr(rt)}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Move-In Before")}</label>
            <input
              type="date"
              value={filters.moveInBefore}
              onChange={(e) => setFilters({ ...filters, moveInBefore: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Cleanliness")}</label>
            <select
              value={filters.cleanliness}
              onChange={(e) => setFilters({ ...filters, cleanliness: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("Any")}</option>
              <option value="spotless">{tr("Spotless")}</option>
              <option value="tidy">{tr("Mostly Tidy")}</option>
              <option value="relaxed">{tr("Relaxed")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Sleep Schedule")}</label>
            <select
              value={filters.sleep}
              onChange={(e) => setFilters({ ...filters, sleep: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("Any")}</option>
              <option value="early-bird">{tr("Early Bird")}</option>
              <option value="balanced">{tr("Balanced")}</option>
              <option value="night-owl">{tr("Night Owl")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Study Habit")}</label>
            <select
              value={filters.study}
              onChange={(e) => setFilters({ ...filters, study: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("Any")}</option>
              <option value="silent-room">{tr("Quiet in Room")}</option>
              <option value="library-cafe">{tr("Library / Labs")}</option>
              <option value="group-music">{tr("Music & Collab")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">{tr("Food Preference")}</label>
            <select
              value={filters.food}
              onChange={(e) => setFilters({ ...filters, food: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="">{tr("Any")}</option>
              <option value="veg">{tr("Pure Veg")}</option>
              <option value="eggetarian">{tr("Eggetarian / Flex")}</option>
              <option value="non-veg">{tr("Non-Veg Friendly")}</option>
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

          <div className="flex items-end sm:col-span-2 lg:col-span-3 justify-between gap-4">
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

      <button className="btn-seal apply-tools" onClick={()=>setTools(false)}>{tr("Show results (")}{filtered.length})</button>
      </div>
      {/* Results or Empty State */}
      {filtered.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-3">
          <SearchX className="w-12 h-12 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("No matching roommates found")}
          </h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {tr("Try raising your budget slider, clearing a lifestyle chip, or removing a must-have filter to discover more balanced options.")}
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
        <MatchDeck key={JSON.stringify([filters,group,gender,sortBy,currentUser.id])} matches={filtered} open={handleOpenProfile}/>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ profile, compatibility }) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              compatibility={compatibility}
              view="grid"
              onViewProfile={handleOpenProfile}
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
            />
          ))}
        </div>
      )}

      {/* Floating Comparison Bar */}
      {view !== 'deck' && compareIds.length >= 1 && (
        <div className="sticky bottom-20 lg:bottom-4 z-30 flex justify-center pointer-events-none">
          <div
            className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-full border-2"
            style={{
              background: 'var(--ink)',
              color: 'var(--cream)',
              borderColor: 'var(--cream)',
              boxShadow: '0 4px 0 rgba(0, 0, 0, 0.5)',
            }}
          >
            <GitCompareArrows className="w-4 h-4" style={{ color: 'var(--yellow)' }} />
            <span className="text-xs font-bold">
              {compareIds.length}{tr("/3 selected for comparison")}
            </span>
            <button
              type="button"
              onClick={() => navigate('compare')}
              className="btn-seal px-3.5 py-1.5 text-xs cursor-pointer"
            >
              {tr("Compare Now")}
            </button>
          </div>
        </div>
      )}

      <ProfileDetailModal profile={selectedProfile} onClose={() => setSelectedProfile(null)} />
    </div>
  )
}

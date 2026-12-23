import { useLanguage } from '../i18n/useLanguage'
import { useMemo, useState } from 'react'
import { Plus, RotateCcw, SearchX, ShieldAlert } from 'lucide-react'
import { RoomFeedbackProvider } from '../context/RoomFeedbackContext'
import { useApp } from '../context/AppContext'
import { LOCALITIES, ROOM_TYPES } from '../data/quizQuestions'
import { formatINR } from '../services/format'
import { SmartSearchBar } from '../components/discovery/SmartSearchBar'
import { RoomCard } from '../components/rooms/RoomCard'
import { RoomDetailModal } from '../components/rooms/RoomDetailModal'
import { PostListingModal } from '../components/rooms/PostListingModal'

const DEFAULT_FILTERS = {
  locality: '',
  roomType: '',
  maxBudget: 15000,
  acOnly: false,
  wifiOnly: false,
  kitchenOnly: false,
  guardianOnly: false,
  showFilled: false,
}

export function RoomsPage() {
  const { tr } = useLanguage()
  const { rooms, currentUser, saveSearch } = useApp()
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [activeChips, setActiveChips] = useState([])
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [postOpen, setPostOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)

  const handleApplyParsed = (parsed) => {
    activeChips.forEach(({ key }) => removeChip(key))
    setFilters((prev) => ({
      ...prev,
      ...(parsed.filters.locality ? { locality: parsed.filters.locality } : {}),
      ...(parsed.filters.roomType ? { roomType: parsed.filters.roomType } : {}),
      ...(parsed.filters.maxBudget ? { maxBudget: parsed.filters.maxBudget } : {}),
      ...(parsed.filters.acOnly ? { acOnly: true } : {}),
      ...(parsed.filters.wifiOnly ? { wifiOnly: true } : {}),
      ...(parsed.filters.kitchenOnly ? { kitchenOnly: true } : {}),
    }))
    setActiveChips(parsed.chips)
  }

  const removeChip = (key) => {
    setActiveChips((prev) => prev.filter((c) => c.key !== key))
    setFilters((prev) => ({ ...prev, [key]: DEFAULT_FILTERS[key] }))
  }

  const resetAll = () => {
    setQuery('')
    setFilters(DEFAULT_FILTERS)
    setActiveChips([])
  }

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (!filters.showFilled && r.isFilled) return false
      if (currentUser?.isMinor && !r.guardianApproved) return false
      if (filters.guardianOnly && !r.guardianApproved) return false
      if (filters.locality && r.locality !== filters.locality) return false
      if (filters.roomType && r.roomType !== filters.roomType) return false
      if (filters.maxBudget < 15000 && r.monthlyRent > filters.maxBudget) return false
      if (filters.acOnly && !r.ac) return false
      if (filters.wifiOnly && !r.wifi) return false
      if (filters.kitchenOnly && !r.kitchen) return false
      return true
    })
  }, [rooms, filters, currentUser])

  const filledHiddenCount = rooms.filter((r) => r.isFilled).length

  return (
    <RoomFeedbackProvider>
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="display-title text-4xl sm:text-5xl mt-1" style={{ color: 'var(--text)' }}>
            {tr("Rooms &")} <span className="hl">{tr("PGs")}</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingRoom(null)
            setPostOpen(true)
          }}
          className="btn-seal px-5 py-3 text-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          {tr("Post a Listing")}
        </button>
      </div>

      {currentUser?.isMinor && (
        <div
          className="rounded-2xl p-4 border-2 flex items-start gap-3 text-xs"
          style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }}
        >
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--pink)' }} />
          <p className="leading-relaxed">
            <strong>{tr("Under-18 Guardian-Managed View Active:")}</strong> {tr("Showing only institution- or guardian-approved PGs and rooms for your safety.")}
          </p>
        </div>
      )}

      <SmartSearchBar
        query={query}
        onQueryChange={setQuery}
        onApplyParsed={handleApplyParsed}
        activeChips={activeChips}
        onRemoveChip={removeChip}
        onSaveSearch={saveSearch}
        placeholder={tr("Potheri, AC, under ₹7,000")}
        sampleQueries={[
          'Twin sharing Potheri AC under ₹7000',
          'Single private Kattankulathur kitchen',
          'Guduvanchery wifi under 5k',
        ]}
      />

      {/* Filter Bar */}
      <div className="paper-card p-4 flex flex-wrap items-center gap-3">
        <select
          value={filters.locality}
          onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
          className="px-3 py-2 rounded-xl border-2 text-xs font-semibold"
          style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
        >
          <option value="">{tr("All localities")}</option>
          {LOCALITIES.map((l) => <option key={l} value={l}>{tr(l)}</option>)}
        </select>

        <select
          value={filters.roomType}
          onChange={(e) => setFilters({ ...filters, roomType: e.target.value })}
          className="px-3 py-2 rounded-xl border-2 text-xs font-semibold"
          style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
        >
          <option value="">{tr("All room types")}</option>
          {ROOM_TYPES.map((rt) => <option key={rt} value={rt}>{tr(rt)}</option>)}
        </select>

        <div className="flex items-center gap-2 min-w-[180px] flex-1 max-w-[240px]">
          <span className="text-xs font-bold shrink-0" style={{ color: 'var(--text)' }}>
            ≤ {formatINR(filters.maxBudget)}
          </span>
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

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {[
            { key: 'acOnly', label: 'AC' },
            { key: 'wifiOnly', label: 'Wi-Fi' },
            { key: 'kitchenOnly', label: 'Kitchen' },
            { key: 'guardianOnly', label: 'Guardian-Approved' },
            { key: 'showFilled', label: `Show filled (${filledHiddenCount})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, [t.key]: !prev[t.key] }))}
              className={`chip py-1.5 px-3 text-xs cursor-pointer ${filters[t.key] ? 'is-on' : ''}`}
            >
              {tr(t.label)}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {filteredRooms.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-3">
          <SearchX className="w-12 h-12 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h3 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("No available rooms match your filters")}
          </h3>
          <button
            type="button"
            onClick={resetAll}
            className="btn-seal px-5 py-2.5 text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {tr("Reset Filters")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              onOpenDetail={(r) => setSelectedRoom(r)}
              onEdit={(r) => {
                setEditingRoom(r)
                setPostOpen(true)
              }}
            />
          ))}
        </div>
      )}

      <RoomDetailModal
        key={selectedRoom?.id}
        room={rooms.find(room => room.id === selectedRoom?.id)}
        onClose={() => setSelectedRoom(null)}
        onEdit={(r) => {
          setSelectedRoom(null)
          setEditingRoom(r)
          setPostOpen(true)
        }}
      />
      <PostListingModal
        isOpen={postOpen}
        onClose={() => {
          setPostOpen(false)
          setEditingRoom(null)
        }}
        editingRoom={editingRoom}
      />
    </div>
    </RoomFeedbackProvider>
  )
}

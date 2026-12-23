import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { formatINR } from '../../services/format'
import {
  AMENITY_OPTIONS,
  AVAILABILITY_OPTIONS,
  FURNISHING_OPTIONS,
  GENDER_OPTIONS,
  SHARING_TYPE_OPTIONS,
} from './listingUtils'

export function RoomFilterDrawer({ isOpen, onClose, filters, onChange, onClearAll }) {
  const { tr } = useLanguage()

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [isOpen, onClose])

  const toggleAmenity = (key) => {
    const exists = filters.amenities.includes(key)
    onChange({
      ...filters,
      amenities: exists
        ? filters.amenities.filter((item) => item !== key)
        : [...filters.amenities, key],
    })
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={tr('More filters')}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0"
            style={{ background: 'rgba(15, 11, 13, 0.72)' }}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="room-drawer relative z-10 w-full max-w-sm h-full flex flex-col border-l-2"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--line)',
              color: 'var(--text)',
            }}
          >
            <div
              className="flex items-center justify-between px-5 py-4 border-b-2 shrink-0"
              style={{ borderColor: 'var(--line)' }}
            >
              <h2 className="display-title text-2xl">{tr('More filters')}</h2>
              <button
                type="button"
                onClick={onClose}
                className="room-icon-btn cursor-pointer"
                aria-label={tr('Close filters')}
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Minimum rent */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px] font-bold">
                  <label htmlFor="drawer-min-rent">{tr('Min monthly rent')}</label>
                  <span style={{ color: 'var(--pink)' }}>
                    {filters.minRent > 0 ? formatINR(filters.minRent) : tr('Any')}
                  </span>
                </div>
                <input
                  id="drawer-min-rent"
                  type="range"
                  min={0}
                  max={25000}
                  step={500}
                  value={filters.minRent}
                  onChange={(e) => onChange({ ...filters, minRent: Number(e.target.value) })}
                  className="w-full roomsync-slider min-h-[44px]"
                />
              </div>

              {/* Sharing type (Rooms) */}
              {filters.kind === 'room' && (
                <div className="space-y-2">
                  <p className="text-[13px] font-bold">{tr('Sharing type')}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onChange({ ...filters, sharingType: '' })}
                      className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${!filters.sharingType ? 'is-on' : ''}`}
                    >
                      {tr('Any')}
                    </button>
                    {SHARING_TYPE_OPTIONS.map((opt) => {
                      const active = filters.sharingType === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onChange({ ...filters, sharingType: active ? '' : opt.value })}
                          className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${active ? 'is-on' : ''}`}
                        >
                          {active && <Check size={16} />}
                          {tr(opt.label)}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Availability label */}
              <div className="space-y-2">
                <p className="text-[13px] font-bold">{tr('Shifting / availability')}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ ...filters, availabilityLabel: '' })}
                    className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${!filters.availabilityLabel ? 'is-on' : ''}`}
                  >
                    {tr('Any')}
                  </button>
                  {AVAILABILITY_OPTIONS.map((opt) => {
                    const active = filters.availabilityLabel === opt.value
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChange({ ...filters, availabilityLabel: active ? '' : opt.value })}
                        className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${active ? 'is-on' : ''}`}
                      >
                        {active && <Check size={16} />}
                        {tr(opt.label)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Furnishing */}
              <div className="space-y-2">
                <p className="text-[13px] font-bold">{tr('Furnishing')}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChange({ ...filters, furnishing: '' })}
                    className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${!filters.furnishing ? 'is-on' : ''}`}
                  >
                    {tr('Any')}
                  </button>
                  {FURNISHING_OPTIONS.map((opt) => {
                    const active = filters.furnishing === opt
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onChange({ ...filters, furnishing: active ? '' : opt })}
                        className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${active ? 'is-on' : ''}`}
                      >
                        {active && <Check size={16} />}
                        {tr(opt)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Gender */}
              <div className="space-y-2">
                <p className="text-[13px] font-bold">{tr('Who can stay')}</p>
                <div className="flex flex-wrap gap-2">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = filters.gender === opt.value
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onChange({ ...filters, gender: opt.value })}
                        className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${active ? 'is-on' : ''}`}
                      >
                        {active && <Check size={16} />}
                        {tr(opt.label)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Available from */}
              <div className="space-y-2">
                <label htmlFor="drawer-available-from" className="block text-[13px] font-bold">
                  {tr('Available on or before')}
                </label>
                <input
                  id="drawer-available-from"
                  type="date"
                  value={filters.availableFrom}
                  onChange={(e) => onChange({ ...filters, availableFrom: e.target.value })}
                  className="room-input w-full"
                />
              </div>

              {/* Amenities */}
              <div className="space-y-2">
                <p className="text-[13px] font-bold">{tr('Amenities')}</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITY_OPTIONS.map((item) => {
                    const active = filters.amenities.includes(item.key)
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleAmenity(item.key)}
                        className={`chip min-h-[44px] px-4 text-[13px] cursor-pointer ${active ? 'is-on' : ''}`}
                      >
                        {active && <Check size={16} />}
                        {tr(item.label)}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Show filled */}
              <label className="flex items-center gap-3 min-h-[44px] text-[13px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.showFilled}
                  onChange={(e) => onChange({ ...filters, showFilled: e.target.checked })}
                  className="w-5 h-5"
                  style={{ accentColor: 'var(--pink)' }}
                />
                {tr('Include filled listings')}
              </label>
            </div>

            <div
              className="flex items-center gap-2.5 px-5 py-4 border-t-2 shrink-0"
              style={{ borderColor: 'var(--line)' }}
            >
              <button
                type="button"
                onClick={onClearAll}
                className="btn-outline min-h-[44px] px-4 text-[13px] cursor-pointer"
              >
                {tr('Clear all')}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-seal flex-1 min-h-[44px] px-5 text-[13px] cursor-pointer"
              >
                {tr('Show results')}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

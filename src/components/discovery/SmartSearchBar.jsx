import { useLanguage } from '../../i18n/useLanguage'
import { BookmarkPlus, Search, Sparkles, X } from 'lucide-react'
import { parseSmartSearchQuery } from '../../services/smartSearch'

export function SmartSearchBar({
  query,
  onQueryChange,
  onApplyParsed,
  activeChips = [],
  onRemoveChip,
  onSaveSearch,
  placeholder = 'Quiet near SRM under ₹7,000',
  sampleQueries = [
    'Quiet roommate near SRM under ₹7000',
    'Night owl clean Potheri under 8k',
    'Pure veg early bird Guduvanchery',
  ],
}) {
  const { tr } = useLanguage()
  const preview = parseSmartSearchQuery(query)

  const updateQuery = (value) => {
    onQueryChange(value)
    if (!value.trim()) activeChips.forEach(({ key }) => onRemoveChip?.(key))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onApplyParsed?.(preview)
  }

  return (
    <div className="space-y-2.5">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl border-2"
        style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
      >
        <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        <input
          type="text"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder={tr(placeholder)}
          aria-label={tr("Natural language smart search")}
          className="flex-1 min-w-0 bg-transparent text-sm focus:outline-none py-2"
          style={{ color: 'var(--text)' }}
        />
        {query && (
          <button
            type="button"
            onClick={() => updateQuery('')}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label={tr("Clear search")}
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {onSaveSearch && query.trim() && (
          <button
            type="button"
            onClick={() => onSaveSearch(query)}
            className="btn-outline hidden sm:inline-flex px-3 py-1.5 text-xs shrink-0 cursor-pointer"
            title={tr("Save this search")}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {tr("Save")}
          </button>
        )}
        <button
          type="submit"
          className="btn-seal px-4 py-2 text-xs shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {tr("Search")}
        </button>
      </form>

      {/* Editable recognized filter chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            {tr("Recognized filters:")}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onRemoveChip?.(chip.key)}
              className="chip is-on py-1 px-3 text-xs cursor-pointer"
              title={tr("Click to remove filter")}
            >
              {tr(chip.label)}
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>
      )}

      {/* One-click demo example prompts */}
      <div className="sample-search flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>{tr("Try:")}</span>
        {sampleQueries.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              onQueryChange(tr(sample))
              onApplyParsed?.(parseSmartSearchQuery(tr(sample)))
            }}
            className="chip py-1 px-2.5 text-[11px] cursor-pointer"
          >
            &ldquo;{tr(sample)}&rdquo;
          </button>
        ))}
      </div>
    </div>
  )
}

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
        className="flex items-center gap-2 p-1.5 pl-4 rounded-2xl bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700/80 shadow-sm focus-within:ring-2 focus-within:ring-ocean/30"
      >
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          placeholder={tr(placeholder)}
          aria-label={tr("Natural language smart search")}
          className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none py-2"
        />
        {query && (
          <button
            type="button"
            onClick={() => updateQuery('')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label={tr("Clear search")}
          >
            <X className="w-4 h-4" />
          </button>
        )}
        {onSaveSearch && query.trim() && (
          <button
            type="button"
            onClick={() => onSaveSearch(query)}
            className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-ocean dark:text-cyan bg-ocean/10 dark:bg-cyan/10 hover:bg-ocean/20 transition-colors cursor-pointer shrink-0"
            title={tr("Save this search")}
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {tr("Save")}
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-water shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {tr("Search")}
        </button>
      </form>

      {/* Editable recognized filter chips */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {tr("Recognized filters:")}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onRemoveChip?.(chip.key)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-ocean/10 text-ocean dark:bg-cyan/15 dark:text-cyan border border-ocean/20 dark:border-cyan/25 hover:bg-sunset/15 hover:text-sunset hover:border-sunset/30 transition-colors cursor-pointer"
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
        <span className="text-[11px] font-medium text-slate-400">{tr("Try:")}</span>
        {sampleQueries.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              onQueryChange(tr(sample))
              onApplyParsed?.(parseSmartSearchQuery(tr(sample)))
            }}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-fire/10 hover:text-fire transition-colors cursor-pointer"
          >
            &ldquo;{tr(sample)}&rdquo;
          </button>
        ))}
      </div>
    </div>
  )
}

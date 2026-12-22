import { useLanguage } from '../i18n/useLanguage'
import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Plus, Users, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { getOptionLabel } from '../data/quizQuestions'
import { calculateCompatibility, calculateGroupCompatibility } from '../services/compatibility'
import { formatINR } from '../services/format'
import { Avatar } from '../components/ui/Avatar'
import { CompatibilityRing } from '../components/ui/CompatibilityRing'

const BLOCK_COLORS = {
  sleep: 'bg-ocean/70 text-white',
  class: 'bg-slate-400/75 text-white',
  study: 'bg-lavender/80 text-white',
  active: 'bg-aqua/80 text-navy',
  chill: 'bg-fire/75 text-white',
}

function ScheduleTrack({ schedule = [] }) {
  const { tr } = useLanguage()
  // Convert 0..24 hour blocks into percentages (supports wrap-around past midnight!)
  const segments = []
  for (const item of schedule) {
    if (item.start <= item.end) {
      segments.push({ ...item, left: (item.start / 24) * 100, width: ((item.end - item.start) / 24) * 100 })
    } else {
      segments.push({ ...item, left: (item.start / 24) * 100, width: ((24 - item.start) / 24) * 100 })
      segments.push({ ...item, left: 0, width: (item.end / 24) * 100 })
    }
  }
  return (
    <div className="relative h-8 rounded-xl bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
      {segments.map((seg, i) => (
        <div
          key={i}
          title={tr(`${seg.label}: ${seg.start}:00 – ${seg.end}:00`)}
          style={{ left: `${seg.left}%`, width: `${Math.max(seg.width, 2)}%` }}
          className={`absolute top-1 bottom-1 rounded-lg px-1.5 flex items-center text-[10px] font-bold truncate ${BLOCK_COLORS[seg.type] || 'bg-slate-400 text-white'}`}
        >
          {tr(seg.width > 12 ? seg.label : '')}
        </div>
      ))}
    </div>
  )
}

export function ComparePage() {
  const { tr } = useLanguage()
  const { currentUser, otherProfiles, compareIds, toggleCompareProfile } = useApp()

  const selectedProfiles = useMemo(() => {
    const matched = compareIds
      .map((id) => otherProfiles.find((p) => p.profile.id === id)?.profile)
      .filter(Boolean)
    return matched
  }, [compareIds, otherProfiles])

  const groupAnalysis = useMemo(() => {
    const groupMembers = [currentUser, ...selectedProfiles].filter(Boolean)
    return calculateGroupCompatibility(groupMembers)
  }, [currentUser, selectedProfiles])

  const attributes = [
    { label: 'Monthly Budget', render: (p) => `${formatINR(p.budgetMin)} – ${formatINR(p.budgetMax)}` },
    { label: 'Est. Rent Share (Twin)', render: (p) => `${formatINR(Math.round((p.budgetMin + p.budgetMax) / 2))}/mo` },
    { label: 'Locality & Commute', render: (p) => `${p.locality} (~${p.commuteMins} min)` },
    { label: 'Sleep Schedule', key: 'sleep', render: (p) => getOptionLabel('sleep', p.lifestyle?.sleep) },
    { label: 'Cleanliness', key: 'cleanliness', render: (p) => getOptionLabel('cleanliness', p.lifestyle?.cleanliness) },
    { label: 'Noise Tolerance', key: 'noise', render: (p) => getOptionLabel('noise', p.lifestyle?.noise) },
    { label: 'Study Routine', key: 'study', render: (p) => getOptionLabel('study', p.lifestyle?.study) },
    { label: 'Guest Preference', key: 'guests', render: (p) => getOptionLabel('guests', p.lifestyle?.guests) },
    { label: 'Grocery Sharing', key: 'groceries', render: (p) => getOptionLabel('groceries', p.lifestyle?.groceries) },
    { label: 'Food Preference', key: 'food', render: (p) => getOptionLabel('food', p.lifestyle?.food) },
    { label: 'AC Climate', key: 'ac', render: (p) => getOptionLabel('ac', p.lifestyle?.ac) },
  ]

  const candidatesNotSelected = otherProfiles.filter((o) => !compareIds.includes(o.profile.id))

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">{tr("Compare roommates")}</h1><p className="text-sm text-slate-500 mt-2">{tr("Choose up to three people to see where your routines differ.")}</p>
        </div>

        {/* Quick add selector */}
        {selectedProfiles.length < 3 && (
          <div className="flex items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  toggleCompareProfile(e.target.value)
                  e.target.value = ''
                }
              }}
              aria-label={tr("Add roommate to compare")}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              <option value="">{tr("+ Add student (")}{selectedProfiles.length}/3)</option>
              {candidatesNotSelected.map(({ profile, compatibility }) => (
                <option key={profile.id} value={profile.id}>
                  {profile.name} ({compatibility.percentage}%)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Selected Profile Header Cards */}
      {selectedProfiles.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
            {tr("Select up to 3 profiles to compare")}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {otherProfiles.slice(0, 4).map(({ profile }) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => toggleCompareProfile(profile.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-ocean/10 text-ocean dark:text-cyan cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {profile.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="surface-card rounded-3xl overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4 w-48 text-xs font-bold uppercase tracking-wider text-slate-400">
                    {tr("Dimension")}
                  </th>
                  {selectedProfiles.map((p) => {
                    const comp = calculateCompatibility(currentUser, p)
                    return (
                      <th key={p.id} className="p-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <Avatar profile={p} size={44} />
                            <div>
                              <p className="font-display font-bold text-base text-slate-900 dark:text-white">
                                {p.name}
                              </p>
                              <p className="text-[11px] font-medium text-slate-500">
                                {p.course}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompareProfile(p.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-sunset hover:bg-sunset/10 cursor-pointer"
                            aria-label={tr(`Remove ${p.name}`)}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-3 mt-3">
                          <CompatibilityRing percentage={comp.percentage} size={48} strokeWidth={4.5} />
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            <p className="font-bold text-slate-700 dark:text-slate-200">
                              {comp.coreMatchesCount}{tr("/5 core matched")}
                            </p>
                            <p>
                              {comp.differences.length} {tr("diff")}{tr(comp.differences.length === 1 ? '' : 's')}
                            </p>
                          </div>
                        </div>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {attributes.map((attr) => {
                  const vals = selectedProfiles.map((p) => attr.render(p))
                  const allSame = new Set(vals).size <= 1
                  return (
                    <tr key={attr.label} className={allSame ? '' : 'bg-fire/[0.04] dark:bg-fire/[0.06]'}>
                      <td className="p-4 font-bold text-slate-700 dark:text-slate-200">
                        {tr(attr.label)}
                        {!allSame && (
                          <span className="ml-2 text-[10px] font-bold text-fire px-1.5 py-0.5 rounded bg-fire/12">
                            {tr("Differs")}
                          </span>
                        )}
                      </td>
                      {selectedProfiles.map((p) => {
                        const val = attr.render(p)
                        const differsFromUser =
                          attr.key && currentUser?.lifestyle?.[attr.key] !== p.lifestyle?.[attr.key]
                        return (
                          <td
                            key={p.id}
                            className={`p-4 font-semibold ${
                              differsFromUser
                                ? 'text-fire'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {tr(val)}
                            {differsFromUser && (
                              <span className="block text-[10px] font-medium text-slate-400 mt-0.5">
                                {tr("You:")} {tr(getOptionLabel(attr.key, currentUser?.lifestyle?.[attr.key]))}
                              </span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Interactive Daily Schedule Timeline */}
          <section className="surface-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-5 h-5 text-ocean dark:text-cyan" />
                  {tr("Daily Schedule Overlap Timeline (24 Hours)")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {tr("Spot overlapping sleep windows, quiet study hours, and potential late-night disturbances.")}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-ocean/70" /> {tr("Sleep")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-400/75" /> {tr("Classes")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-lavender/80" /> {tr("Study")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-aqua/80" /> {tr("Active")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-fire/75" /> {tr("Hangout")}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                <span className="sm:col-span-2 text-xs font-bold text-slate-900 dark:text-white">
                  {tr("You (")}{currentUser?.name?.split(' ')[0]})
                </span>
                <div className="sm:col-span-10">
                  <ScheduleTrack schedule={currentUser?.dailySchedule} />
                </div>
              </div>
              {selectedProfiles.map((p) => (
                <div key={p.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                  <span className="sm:col-span-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {p.name.split(' ')[0]}
                  </span>
                  <div className="sm:col-span-10">
                    <ScheduleTrack schedule={p.dailySchedule} />
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-2" />
                <div className="sm:col-span-10 flex justify-between text-[10px] font-semibold text-slate-400 pt-1">
                  <span>{tr("12 AM")}</span><span>{tr("4 AM")}</span><span>{tr("8 AM")}</span><span>{tr("12 PM")}</span><span>{tr("4 PM")}</span><span>{tr("8 PM")}</span><span>{tr("12 AM")}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Group Compatibility Matrix */}
          <section className="surface-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-fire" />
                  {tr("Group Compatibility Matrix")}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {tr("Every pair inside your potential flatshare evaluated together.")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <CompatibilityRing percentage={groupAnalysis.averageScore} size={58} strokeWidth={5} />
                <div className="text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">{tr("Group Average")}</p>
                  <p className={groupAnalysis.totalMustHaveConflicts > 0 ? 'text-sunset font-semibold' : 'text-teal-600 dark:text-aqua font-semibold'}>
                    {tr(groupAnalysis.totalMustHaveConflicts > 0
                      ? `${groupAnalysis.totalMustHaveConflicts} must-have conflict(s)`
                      : 'Zero must-have conflicts')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {groupAnalysis.pairs.map((pair, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {pair.a.name.split(' ')[0]} &amp; {pair.b.name.split(' ')[0]}
                    </p>
                    <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                      pair.result.percentage >= 80
                        ? 'bg-aqua/15 text-teal-700 dark:text-aqua'
                        : pair.result.percentage >= 60
                          ? 'bg-ocean/12 text-ocean dark:text-cyan'
                          : 'bg-fire/12 text-fire'
                    }`}>
                      {pair.result.percentage}%
                    </span>
                  </div>
                  {pair.result.mustHaveConflicts.length > 0 ? (
                    <p className="text-[11px] font-semibold text-sunset flex items-start gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      {tr("Must-have clash:")} {pair.result.mustHaveConflicts.map((m) => tr(m.category)).join(', ')}
                    </p>
                  ) : (
                    <p className="text-[11px] text-teal-700 dark:text-aqua flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tr("No must-have clashes")}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    {pair.result.differences.slice(0, 2).map((d) => tr(d.category)).join(' · ') || tr('Aligned across key areas')}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}

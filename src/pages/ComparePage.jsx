import { useLanguage } from '../i18n/useLanguage'
import { useMemo } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Plus, Users, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useLiveStudents } from '../hooks/useLiveStudents'
import { getOptionLabel } from '../data/quizQuestions'
import { calculateCompatibility, calculateGroupCompatibility } from '../services/compatibility'
import { formatINR } from '../services/format'
import { Avatar } from '../components/ui/Avatar'

const BLOCK_STYLES = {
  sleep: { background: 'var(--ink)', color: 'var(--cream)' },
  class: { background: 'var(--text-muted)', color: 'var(--cream)' },
  study: { background: 'var(--yellow)', color: 'var(--ink)' },
  active: { background: 'var(--pink)', color: 'var(--ink)' },
  chill: { background: 'var(--pink-deep)', color: 'var(--cream)' },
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
    <div className="relative h-8 rounded-xl overflow-hidden border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
      {segments.map((seg, i) => (
        <div
          key={i}
          title={tr(`${seg.label}: ${seg.start}:00 – ${seg.end}:00`)}
          style={{
            left: `${seg.left}%`,
            width: `${Math.max(seg.width, 2)}%`,
            ...(BLOCK_STYLES[seg.type] || { background: 'var(--text-muted)', color: 'var(--cream)' }),
          }}
          className="absolute top-1 bottom-1 rounded-lg px-1.5 flex items-center text-[10px] font-bold truncate"
        >
          {tr(seg.width > 12 ? seg.label : '')}
        </div>
      ))}
    </div>
  )
}

export function ComparePage() {
  const { tr } = useLanguage()
  const { compareIds, toggleCompareProfile, showToast } = useApp()
  const { viewerProfile: currentUser, studentItems: otherProfiles } = useLiveStudents({ showToast })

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
    { label: 'Monthly Budget', render: (p) => Number.isFinite(p.budgetMin) && Number.isFinite(p.budgetMax) ? `${formatINR(p.budgetMin)} – ${formatINR(p.budgetMax)}` : 'Private' },
    { label: 'Locality', render: (p) => p.locality || p.course || 'SRM KTR' },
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
          <h1 className="display-title text-4xl sm:text-5xl mt-1" style={{ color: 'var(--text)' }}>
            {tr("Compare")} <span className="hl">{tr("roommates")}</span>
          </h1>
          <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{tr("Choose up to three people to see where your routines differ.")}</p>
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
        <div className="paper-card p-10 text-center space-y-3">
          <Users className="w-10 h-10 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <p className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
            {tr("Select up to 3 profiles to compare")}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {otherProfiles.slice(0, 4).map(({ profile }) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => toggleCompareProfile(profile.id)}
                className="chip py-1.5 px-3 text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
                {profile.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="paper-card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--line)' }}>
                  <th className="p-4 w-48 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    {tr("Dimension")}
                  </th>
                  {selectedProfiles.map((p, idx) => {
                    const comp = calculateCompatibility(currentUser, p)
                    return (
                      <th key={p.id} className="p-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <Avatar profile={p} size={44} />
                            <div>
                              <p className="font-display font-extrabold text-base" style={{ color: 'var(--text)' }}>
                                {p.name}
                              </p>
                              <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                                {p.course}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompareProfile(p.id)}
                            className="p-1 rounded-lg cursor-pointer"
                            style={{ color: 'var(--pink-deep)' }}
                            aria-label={tr(`Remove ${p.name}`)}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-3 mt-3">
                          <span className="score-badge shrink-0" style={{ '--tilt': `${((idx % 3) - 1) * 2 - 2}deg`, minWidth: 48, minHeight: 48, fontSize: 18 }}>
                            {comp.percentage}%
                          </span>
                          <div className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
                            <p className="font-bold" style={{ color: 'var(--text)' }}>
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
              <tbody className="divide-y text-xs" style={{ borderColor: 'var(--line)' }}>
                {attributes.map((attr) => {
                  const vals = selectedProfiles.map((p) => attr.render(p))
                  const allSame = new Set(vals).size <= 1
                  return (
                    <tr key={attr.label} style={allSame ? undefined : { background: 'var(--pink-soft)' }}>
                      <td className="p-4 font-bold" style={{ color: 'var(--text)' }}>
                        {tr(attr.label)}
                        {!allSame && (
                          <span
                            className="sticker-badge ml-2 text-[10px]"
                            style={{ '--tilt': '-1.5deg', background: 'var(--yellow)', color: 'var(--ink)' }}
                          >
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
                            className="p-4 font-semibold"
                            style={{ color: differsFromUser ? 'var(--pink)' : 'var(--text)' }}
                          >
                            {tr(val)}
                            {differsFromUser && (
                              <span className="block text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-muted)' }}>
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
          <section className="paper-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text)' }}>
                  <Clock className="w-5 h-5" style={{ color: 'var(--pink)' }} />
                  {tr("Daily Schedule Overlap Timeline (24 Hours)")}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr("Spot overlapping sleep windows, quiet study hours, and potential late-night disturbances.")}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded border" style={{ background: 'var(--ink)', borderColor: 'var(--line)' }} /> {tr("Sleep")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'var(--text-muted)' }} /> {tr("Classes")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'var(--yellow)' }} /> {tr("Study")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'var(--pink)' }} /> {tr("Active")}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: 'var(--pink-deep)' }} /> {tr("Hangout")}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                <span className="sm:col-span-2 text-xs font-bold" style={{ color: 'var(--text)' }}>
                  {tr("You (")}{currentUser?.name?.split(' ')[0]})
                </span>
                <div className="sm:col-span-10">
                  <ScheduleTrack schedule={currentUser?.dailySchedule} />
                </div>
              </div>
              {selectedProfiles.map((p) => (
                <div key={p.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                  <span className="sm:col-span-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {p.name.split(' ')[0]}
                  </span>
                  <div className="sm:col-span-10">
                    <ScheduleTrack schedule={p.dailySchedule} />
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-2" />
                <div className="sm:col-span-10 flex justify-between text-[10px] font-semibold pt-1" style={{ color: 'var(--text-muted)' }}>
                  <span>{tr("12 AM")}</span><span>{tr("4 AM")}</span><span>{tr("8 AM")}</span><span>{tr("12 PM")}</span><span>{tr("4 PM")}</span><span>{tr("8 PM")}</span><span>{tr("12 AM")}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Group Compatibility Matrix */}
          <section className="paper-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-extrabold flex items-center gap-2" style={{ color: 'var(--text)' }}>
                  <Users className="w-5 h-5" style={{ color: 'var(--pink)' }} />
                  {tr("Group Compatibility Matrix")}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {tr("Every pair inside your potential flatshare evaluated together.")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="score-badge shrink-0" style={{ minWidth: 56, minHeight: 56, fontSize: 20 }}>
                  {groupAnalysis.averageScore}%
                </span>
                <div className="text-xs">
                  <p className="font-bold" style={{ color: 'var(--text)' }}>{tr("Group Average")}</p>
                  <p
                    className="font-semibold"
                    style={{ color: groupAnalysis.totalMustHaveConflicts > 0 ? 'var(--pink-deep)' : 'var(--pink)' }}
                  >
                    {tr(groupAnalysis.totalMustHaveConflicts > 0
                      ? `${groupAnalysis.totalMustHaveConflicts} must-have conflict(s)`
                      : 'Zero must-have conflicts')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {groupAnalysis.pairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border-2 space-y-2"
                  style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                      {pair.a.name.split(' ')[0]} &amp; {pair.b.name.split(' ')[0]}
                    </p>
                    <span
                      className="sticker-badge text-xs"
                      style={{
                        '--tilt': `${((idx % 3) - 1) * 1.5}deg`,
                        background: pair.result.percentage >= 80 ? 'var(--yellow)' : pair.result.percentage >= 60 ? 'var(--pink)' : 'var(--pink-deep)',
                        color: pair.result.percentage >= 60 ? 'var(--ink)' : 'var(--cream)',
                      }}
                    >
                      {pair.result.percentage}%
                    </span>
                  </div>
                  {pair.result.mustHaveConflicts.length > 0 ? (
                    <p className="text-[11px] font-semibold flex items-start gap-1" style={{ color: 'var(--pink-deep)' }}>
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      {tr("Must-have clash:")} {pair.result.mustHaveConflicts.map((m) => tr(m.category)).join(', ')}
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold flex items-center gap-1" style={{ color: 'var(--pink)' }}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tr("No must-have clashes")}
                    </p>
                  )}
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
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

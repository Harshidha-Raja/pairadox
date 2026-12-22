import { useLanguage } from '../i18n/useLanguage'
import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Plus,
  RotateCw,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { calculateGroupCompatibility } from '../services/compatibility'
import { formatINR } from '../services/format'
import { CompatibilityRing } from '../components/ui/CompatibilityRing'

const TABS = [
  { id: 'agreement', label: 'Agreement', icon: ClipboardCheck },
  { id: 'chores', label: 'Chore Rotation', icon: RotateCw },
  { id: 'expenses', label: 'Expense Tracker', icon: Wallet },
  { id: 'rules', label: 'House Rules', icon: ShieldCheck },
  { id: 'schedule', label: 'Schedule Overlap', icon: CalendarClock },
  { id: 'group', label: 'Group Match', icon: Users },
]

export function LivingPage() {
  const { tr } = useLanguage()
  const { living, updateLiving, currentUser, otherProfiles, showToast } = useApp()
  const [tab, setTab] = useState('agreement')
  const [newClause, setNewClause] = useState('')
  const [newRule, setNewRule] = useState('')
  const [newExpense, setNewExpense] = useState({ title: '', amount: '', paidBy: 'Aarav' })
  const [candidateId, setCandidateId] = useState(otherProfiles[0]?.profile?.id || '')

  const members = useMemo(() => living.choreMembers || ['Aarav', 'Kabir', 'Meera'], [living.choreMembers])

  // Balance settlement math for Expense Tracker
  const balances = useMemo(() => {
    const net = Object.fromEntries(members.map((m) => [m, 0]))
    for (const ex of living.expenses || []) {
      const splitCount = ex.splitAmong?.length || members.length
      const share = (Number(ex.amount) || 0) / Math.max(1, splitCount)
      if (net[ex.paidBy] !== undefined) net[ex.paidBy] += Number(ex.amount) || 0
      for (const m of ex.splitAmong || members) {
        if (net[m] !== undefined) net[m] -= share
      }
    }
    return net
  }, [living.expenses, members])

  const totalSpent = useMemo(
    () => (living.expenses || []).reduce((acc, e) => acc + (Number(e.amount) || 0), 0),
    [living.expenses]
  )

  const handleCopyAgreement = () => {
    const lines = (living.agreement || [])
      .filter((a) => a.checked)
      .map((a) => `• [${tr(a.section)}] ${a.section === 'Custom' ? a.text : tr(a.text)}`)
      .join('\n')
    navigator.clipboard?.writeText(`${tr('Pairadox Roommate Agreement')}\n\n${lines}`)
    showToast('Agreed clauses copied to clipboard!', 'success')
  }

  const handleAddClause = (e) => {
    e.preventDefault()
    if (!newClause.trim()) return
    updateLiving((prev) => ({
      ...prev,
      agreement: [
        ...prev.agreement,
        { id: `ag-${Date.now()}`, section: 'Custom', text: newClause.trim(), checked: true },
      ],
    }))
    setNewClause('')
  }

  const handleAddExpense = (e) => {
    e.preventDefault()
    const amt = Number(newExpense.amount)
    if (!newExpense.title.trim() || !amt || amt <= 0) return
    updateLiving((prev) => ({
      ...prev,
      expenses: [
        {
          id: `ex-${Date.now()}`,
          title: newExpense.title.trim(),
          amount: amt,
          paidBy: newExpense.paidBy,
          date: new Date().toISOString().slice(0, 10),
          splitAmong: members,
        },
        ...prev.expenses,
      ],
    }))
    setNewExpense({ title: '', amount: '', paidBy: members[0] })
    showToast('Shared expense logged!', 'success')
  }

  const handleAddRule = (e) => {
    e.preventDefault()
    if (!newRule.trim()) return
    updateLiving((prev) => ({
      ...prev,
      houseRules: [
        ...prev.houseRules,
        {
          id: `hr-${Date.now()}`,
          rule: newRule.trim(),
          votes: Object.fromEntries(members.map((m) => [m, m === members[0]])),
        },
      ],
    }))
    setNewRule('')
  }

  // Group Matching evaluation: Current user + Kabir + Meera + selected candidate
  const existingGroup = useMemo(() => {
    const base = [currentUser]
    ;['u-kabir', 'u-meera'].forEach((id) => {
      const found = otherProfiles.find((p) => p.profile.id === id)?.profile
      if (found) base.push(found)
    })
    return base.filter(Boolean)
  }, [currentUser, otherProfiles])

  const candidateProfile = otherProfiles.find((p) => p.profile.id === candidateId)?.profile
  const groupResult = useMemo(() => {
    const full = candidateProfile && !existingGroup.some((m) => m.id === candidateProfile.id)
      ? [...existingGroup, candidateProfile]
      : existingGroup
    return calculateGroupCompatibility(full)
  }, [existingGroup, candidateProfile])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">{tr("Living together")}</h1><p className="text-sm text-slate-500 mt-2">{tr("Plan chores, bills and house rules with your flatmates.")}</p>
      </div>

      {/* 6 Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                active
                  ? 'btn-fire border-transparent'
                  : 'bg-white dark:bg-navy-card border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tr(t.label)}
            </button>
          )
        })}
      </div>

      {/* 1. Agreement Generator */}
      {tab === 'agreement' && (
        <div className="surface-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {tr("Roommate Agreement Generator")}
              </h2>
              <p className="text-xs text-slate-500">{tr("Toggle clauses to customize your shared house charter.")}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyAgreement}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-water cursor-pointer"
            >
              <Copy className="w-4 h-4" /> {tr("Copy Summary")}
            </button>
          </div>

          <div className="space-y-2.5">
            {living.agreement.map((item) => (
              <label
                key={item.id}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                  item.checked
                    ? 'bg-ocean/[0.05] dark:bg-cyan/[0.07] border-ocean/25'
                    : 'bg-slate-50 dark:bg-navy-card border-slate-200 dark:border-slate-700 opacity-75'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() =>
                    updateLiving((prev) => ({
                      ...prev,
                      agreement: prev.agreement.map((a) =>
                        a.id === item.id ? { ...a, checked: !a.checked } : a
                      ),
                    }))
                  }
                  className="mt-0.5 accent-ocean w-4 h-4"
                />
                <div className="flex-1 text-sm">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 text-ocean dark:text-cyan mr-2">
                    {tr(item.section)}
                  </span>
                  <span className="text-slate-800 dark:text-slate-100">{item.section === 'Custom' ? item.text : tr(item.text)}</span>
                </div>
              </label>
            ))}
          </div>

          <form onSubmit={handleAddClause} className="flex gap-2 pt-2">
            <input
              type="text"
              value={newClause}
              onChange={(e) => setNewClause(e.target.value)}
              placeholder={tr("Add custom agreement clause...")}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer">
              <Plus className="w-4 h-4" /> {tr("Add")}
            </button>
          </form>
        </div>
      )}

      {/* 2. Chore Rotation */}
      {tab === 'chores' && (
        <div className="surface-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {tr("Weekly Chore Rotation (Week")} {living.choreRotationOffset + 1})
              </h2>
              <p className="text-xs text-slate-500">{tr("Click Rotate Week to automatically reassign every task fairly.")}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateLiving((prev) => ({
                  ...prev,
                  choreRotationOffset: prev.choreRotationOffset + 1,
                  chores: prev.chores.map((c) => ({ ...c, done: false })),
                }))
                showToast('Chores rotated for the next week!', 'success')
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold btn-water cursor-pointer"
            >
              <RotateCw className="w-4 h-4" /> {tr("Rotate Week")}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {living.chores.map((chore, idx) => {
              const assignee = members[(idx + living.choreRotationOffset) % members.length]
              return (
                <button
                  key={chore.id}
                  type="button"
                  onClick={() =>
                    updateLiving((prev) => ({
                      ...prev,
                      chores: prev.chores.map((c) =>
                        c.id === chore.id ? { ...c, done: !c.done } : c
                      ),
                    }))
                  }
                  className={`text-left p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                    chore.done
                      ? 'bg-aqua/12 border-aqua/40'
                      : 'bg-slate-50 dark:bg-navy-card border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 text-fire">
                      {assignee}
                    </span>
                    <CheckCircle2 className={`w-5 h-5 ${chore.done ? 'text-teal-600 dark:text-aqua' : 'text-slate-300'}`} />
                  </div>
                  <p className={`font-display font-bold text-sm ${chore.done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'}`}>
                    {tr(chore.task)}
                  </p>
                  <p className="text-[11px] text-slate-500">{tr(chore.day)}</p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 3. Shared Expense Tracker */}
      {tab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {tr("Recorded Expenses (")}{formatINR(totalSpent)})
              </h2>
            </div>

            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder={tr("Item (e.g. Water cans)")}
                value={newExpense.title}
                onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                className="sm:col-span-5 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                min={1}
                placeholder={tr("₹ Amount")}
                value={newExpense.amount}
                onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                className="sm:col-span-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
              />
              <select
                value={newExpense.paidBy}
                onChange={(e) => setNewExpense({ ...newExpense, paidBy: e.target.value })}
                className="sm:col-span-2 px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
              >
                {members.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer">
                {tr("Add")}
              </button>
            </form>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {living.expenses.map((ex) => (
                <div key={ex.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{/^ex-\d$/.test(ex.id) ? tr(ex.title) : ex.title}</p>
                    <p className="text-xs text-slate-500">{tr("Paid by")} {ex.paidBy} · {ex.date} {tr("· Split equally")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-slate-900 dark:text-white">{formatINR(ex.amount)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLiving((prev) => ({
                          ...prev,
                          expenses: prev.expenses.filter((item) => item.id !== ex.id),
                        }))
                      }
                      className="p-1.5 text-slate-400 hover:text-sunset cursor-pointer"
                      aria-label={tr(`Delete ${ex.title}`)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              {tr("Live Split Balances")}
            </h3>
            <p className="text-xs text-slate-500">{tr("Equal split per person:")} <strong>{formatINR(totalSpent / members.length)}</strong></p>
            <div className="space-y-2.5">
              {members.map((m) => {
                const net = Math.round(balances[m] || 0)
                return (
                  <div key={m} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-navy-card">
                    <span className="font-bold text-sm text-slate-800 dark:text-white">{m}</span>
                    <span className={`text-xs font-extrabold ${net >= 0 ? 'text-teal-600 dark:text-aqua' : 'text-fire'}`}>
                      {tr(net >= 0 ? `Gets back ${formatINR(net)}` : `Owes ${formatINR(Math.abs(net))}`)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. House Rules Checklist */}
      {tab === 'rules' && (
        <div className="surface-card rounded-3xl p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {tr("House Rules Consensus")}
          </h2>
          <div className="space-y-3">
            {living.houseRules.map((hr) => {
              const agreedCount = members.filter((m) => hr.votes?.[m]).length
              const pct = Math.round((agreedCount / members.length) * 100)
              return (
                <div key={hr.id} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{/^hr-\d$/.test(hr.id) ? tr(hr.rule) : hr.rule}</p>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${pct === 100 ? 'bg-aqua/15 text-teal-700 dark:text-aqua' : 'bg-gold/20 text-amber-800 dark:text-gold'}`}>
                      {pct}{tr("% agree (")}{agreedCount}/{members.length})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {members.map((m) => {
                      const yes = Boolean(hr.votes?.[m])
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updateLiving((prev) => ({
                              ...prev,
                              houseRules: prev.houseRules.map((r) =>
                                r.id === hr.id
                                  ? { ...r, votes: { ...r.votes, [m]: !yes } }
                                  : r
                              ),
                            }))
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                            yes
                              ? 'bg-ocean text-white border-ocean'
                              : 'bg-slate-50 dark:bg-navy border-slate-200 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          {yes ? '✓ ' : '○ '}{m}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <form onSubmit={handleAddRule} className="flex gap-2">
            <input
              type="text"
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              placeholder={tr("Propose a new house rule...")}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button type="submit" className="px-4 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer">
              {tr("Add Rule")}
            </button>
          </form>
        </div>
      )}

      {/* 5. Schedule Overlap */}
      {tab === 'schedule' && (
        <div className="surface-card rounded-3xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {tr("Flatmate Daily Schedule Overlap")}
            </h2>
            <p className="text-xs text-slate-500">{tr("Visual overlap across")} {existingGroup.map((m) => m.name.split(' ')[0]).join(', ')}.</p>
          </div>
          <div className="space-y-3">
            {existingGroup.map((member) => (
              <div key={member.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                <span className="sm:col-span-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                  {member.name.split(' ')[0]}
                </span>
                <div className="sm:col-span-10 relative h-9 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {(member.dailySchedule || []).map((block, i) => {
                    const color =
                      block.type === 'sleep' ? 'bg-ocean/70 text-white' : block.type === 'study' ? 'bg-lavender/80 text-white' : block.type === 'active' ? 'bg-aqua/85 text-navy' : block.type === 'chill' ? 'bg-fire/80 text-white' : 'bg-slate-400/75 text-white'
                    const segments = block.start <= block.end
                      ? [{ left: (block.start / 24) * 100, width: ((block.end - block.start) / 24) * 100 }]
                      : [
                          { left: (block.start / 24) * 100, width: ((24 - block.start) / 24) * 100 },
                          { left: 0, width: (block.end / 24) * 100 },
                        ]
                    return segments.map((s, si) => (
                      <div
                        key={`${i}-${si}`}
                        style={{ left: `${s.left}%`, width: `${Math.max(s.width, 2)}%` }}
                        title={tr(`${block.label}: ${block.start}:00–${block.end}:00`)}
                        className={`absolute top-1 bottom-1 rounded-lg px-2 flex items-center text-[10px] font-bold truncate ${color}`}
                      >
                        {tr(s.width > 12 ? block.label : '')}
                      </div>
                    ))
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-ocean/[0.06] dark:bg-cyan/[0.08] p-3.5 rounded-2xl">
            {tr("Tip: Look for moments where one roommate's")} <strong>{tr("Sleep")}</strong> {tr("window overlaps with another's")} <strong>{tr("Study")}</strong> {tr("or")} <strong>{tr("Hangout")}</strong> {tr("block — agree on desk lamps & headphones early!")}
          </p>
        </div>
      )}

      {/* 6. Group Matching */}
      {tab === 'group' && (
        <div className="surface-card rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {tr("Evaluate a 4th Roommate Candidate")}
              </h2>
              <p className="text-xs text-slate-500">
                {tr("Existing group:")} {existingGroup.map((m) => m.name.split(' ')[0]).join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={candidateId}
                onChange={(e) => setCandidateId(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                {otherProfiles
                  .filter((p) => !existingGroup.some((m) => m.id === p.profile.id))
                  .map(({ profile }) => (
                    <option key={profile.id} value={profile.id}>
                      {tr("Add candidate:")} {profile.name}
                    </option>
                  ))}
              </select>
              <CompatibilityRing percentage={groupResult.averageScore} size={56} strokeWidth={5} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupResult.pairs.map((pair, idx) => (
              <div key={idx} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {pair.a.name.split(' ')[0]} + {pair.b.name.split(' ')[0]}
                  </span>
                  <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                    pair.result.percentage >= 80 ? 'bg-aqua/15 text-teal-700 dark:text-aqua' : pair.result.percentage >= 60 ? 'bg-ocean/12 text-ocean dark:text-cyan' : 'bg-fire/12 text-fire'
                  }`}>
                    {pair.result.percentage}%
                  </span>
                </div>
                {pair.result.mustHaveConflicts.length > 0 ? (
                  <p className="text-[11px] font-semibold text-sunset flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {tr("Clash:")} {pair.result.mustHaveConflicts.map((c) => tr(c.category)).join(', ')}
                  </p>
                ) : (
                  <p className="text-[11px] text-teal-600 dark:text-aqua">{tr("No must-have conflicts")}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

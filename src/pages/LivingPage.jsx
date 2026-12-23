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
import { useLiveStudents } from '../hooks/useLiveStudents'
import { calculateGroupCompatibility } from '../services/compatibility'
import { formatINR } from '../services/format'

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
  const { living, updateLiving, showToast } = useApp()
  const { viewerProfile: currentUser, studentItems: otherProfiles } = useLiveStudents({ showToast })
  const [tab, setTab] = useState('agreement')
  const [newClause, setNewClause] = useState('')
  const [newRule, setNewRule] = useState('')
  const [newExpense, setNewExpense] = useState({ title: '', amount: '', paidBy: currentUser?.name?.split(' ')[0] || 'You' })
  const [candidateId, setCandidateId] = useState('')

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

  // Group Matching evaluation: current user + selected live student candidate
  const existingGroup = useMemo(() => [currentUser].filter(Boolean), [currentUser])

  const activeCandidateId = candidateId || otherProfiles[0]?.profile?.id || ''
  const candidateProfile = otherProfiles.find((p) => p.profile.id === activeCandidateId)?.profile
  const groupResult = useMemo(() => {
    const full = candidateProfile && !existingGroup.some((m) => m.id === candidateProfile.id)
      ? [...existingGroup, candidateProfile]
      : existingGroup
    return calculateGroupCompatibility(full)
  }, [existingGroup, candidateProfile])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="display-title text-4xl sm:text-5xl mt-1" style={{ color: 'var(--text)' }}>
          {tr("Living")} <span className="hl">{tr("together")}</span>
        </h1>
        <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{tr("Plan chores, bills and house rules with your flatmates.")}</p>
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
              className={`chip shrink-0 py-2.5 px-4 text-xs cursor-pointer ${active ? 'is-on' : ''}`}
            >
              <Icon className="w-4 h-4" />
              {tr(t.label)}
            </button>
          )
        })}
      </div>

      {/* 1. Agreement Generator */}
      {tab === 'agreement' && (
        <div className="paper-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                {tr("Roommate Agreement Generator")}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Toggle clauses to customize your shared house charter.")}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyAgreement}
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
            >
              <Copy className="w-4 h-4" /> {tr("Copy Summary")}
            </button>
          </div>

          <div className="space-y-2.5">
            {living.agreement.map((item) => (
              <label
                key={item.id}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer ${item.checked ? '' : 'opacity-70'}`}
                style={
                  item.checked
                    ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)' }
                    : { background: 'var(--surface-2)', borderColor: 'var(--line)' }
                }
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
                  className="mt-0.5 w-4 h-4"
                  style={{ accentColor: 'var(--pink)' }}
                />
                <div className="flex-1 text-sm">
                  <span
                    className="sticker-badge text-[10px] uppercase tracking-wider mr-2"
                    style={{ '--tilt': '-1deg', background: 'var(--yellow)', color: 'var(--ink)' }}
                  >
                    {tr(item.section)}
                  </span>
                  <span style={{ color: 'var(--text)' }}>{item.section === 'Custom' ? item.text : tr(item.text)}</span>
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
              className="flex-1 px-4 py-2.5 rounded-xl border-2 text-sm"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
            />
            <button type="submit" className="btn-seal px-4 py-2.5 text-xs cursor-pointer">
              <Plus className="w-4 h-4" /> {tr("Add")}
            </button>
          </form>
        </div>
      )}

      {/* 2. Chore Rotation */}
      {tab === 'chores' && (
        <div className="paper-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                {tr("Weekly Chore Rotation (Week")} {living.choreRotationOffset + 1})
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Click Rotate Week to automatically reassign every task fairly.")}</p>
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
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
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
                  className="text-left p-4 rounded-2xl border-2 cursor-pointer space-y-2"
                  style={
                    chore.done
                      ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)' }
                      : { background: 'var(--surface-2)', borderColor: 'var(--line)' }
                  }
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="sticker-badge text-[11px]"
                      style={{ '--tilt': `${((idx % 3) - 1) * 1.5}deg`, background: 'var(--yellow)', color: 'var(--ink)' }}
                    >
                      {assignee}
                    </span>
                    <CheckCircle2 className="w-5 h-5" style={{ color: chore.done ? 'var(--pink)' : 'var(--text-muted)' }} />
                  </div>
                  <p className={`font-display font-extrabold text-sm ${chore.done ? 'line-through opacity-70' : ''}`} style={{ color: 'var(--text)' }}>
                    {tr(chore.task)}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{tr(chore.day)}</p>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 3. Shared Expense Tracker */}
      {tab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 paper-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                {tr("Recorded Expenses (")}{formatINR(totalSpent)})
              </h2>
            </div>

            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder={tr("Item (e.g. Water cans)")}
                value={newExpense.title}
                onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                className="sm:col-span-5 px-3.5 py-2.5 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              />
              <input
                type="number"
                min={1}
                placeholder={tr("₹ Amount")}
                value={newExpense.amount}
                onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                className="sm:col-span-3 px-3.5 py-2.5 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              />
              <select
                value={newExpense.paidBy}
                onChange={(e) => setNewExpense({ ...newExpense, paidBy: e.target.value })}
                className="sm:col-span-2 px-2.5 py-2.5 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                {members.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <button type="submit" className="btn-seal sm:col-span-2 py-2.5 text-xs cursor-pointer">
                {tr("Add")}
              </button>
            </form>

            <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
              {living.expenses.map((ex) => (
                <div key={ex.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold" style={{ color: 'var(--text)' }}>{/^ex-\d$/.test(ex.id) ? tr(ex.title) : ex.title}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Paid by")} {ex.paidBy} · {ex.date} {tr("· Split equally")}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-extrabold" style={{ color: 'var(--text)' }}>{formatINR(ex.amount)}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateLiving((prev) => ({
                          ...prev,
                          expenses: prev.expenses.filter((item) => item.id !== ex.id),
                        }))
                      }
                      className="p-1.5 cursor-pointer"
                      style={{ color: 'var(--pink-deep)' }}
                      aria-label={tr(`Delete ${ex.title}`)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 paper-card p-6 space-y-4">
            <h3 className="font-display font-extrabold text-lg" style={{ color: 'var(--text)' }}>
              {tr("Live Split Balances")}
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Equal split per person:")} <strong style={{ color: 'var(--text)' }}>{formatINR(totalSpent / members.length)}</strong></p>
            <div className="space-y-2.5">
              {members.map((m) => {
                const net = Math.round(balances[m] || 0)
                return (
                  <div key={m} className="flex items-center justify-between p-3.5 rounded-2xl border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
                    <span className="font-bold text-sm" style={{ color: 'var(--text)' }}>{m}</span>
                    <span className="text-xs font-extrabold" style={{ color: net >= 0 ? 'var(--pink)' : 'var(--yellow)' }}>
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
        <div className="paper-card p-6 space-y-5">
          <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("House Rules Consensus")}
          </h2>
          <div className="space-y-3">
            {living.houseRules.map((hr, idx) => {
              const agreedCount = members.filter((m) => hr.votes?.[m]).length
              const pct = Math.round((agreedCount / members.length) * 100)
              return (
                <div key={hr.id} className="p-4 rounded-2xl border-2 space-y-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{/^hr-\d$/.test(hr.id) ? tr(hr.rule) : hr.rule}</p>
                    <span
                      className="sticker-badge text-xs"
                      style={{
                        '--tilt': `${((idx % 3) - 1) * 1.2}deg`,
                        background: pct === 100 ? 'var(--pink)' : 'var(--yellow)',
                        color: 'var(--ink)',
                      }}
                    >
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
                          className={`chip py-1.5 px-3 text-xs cursor-pointer ${yes ? 'is-on' : ''}`}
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
              className="flex-1 px-4 py-2.5 rounded-xl border-2 text-sm"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
            />
            <button type="submit" className="btn-seal px-4 py-2.5 text-xs cursor-pointer">
              {tr("Add Rule")}
            </button>
          </form>
        </div>
      )}

      {/* 5. Schedule Overlap */}
      {tab === 'schedule' && (
        <div className="paper-card p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
              {tr("Flatmate Daily Schedule Overlap")}
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Visual overlap across")} {existingGroup.map((m) => m.name.split(' ')[0]).join(', ')}.</p>
          </div>
          <div className="space-y-3">
            {existingGroup.map((member) => (
              <div key={member.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2">
                <span className="sm:col-span-2 text-xs font-bold" style={{ color: 'var(--text)' }}>
                  {member.name.split(' ')[0]}
                </span>
                <div className="sm:col-span-10 relative h-9 rounded-xl overflow-hidden border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
                  {(member.dailySchedule || []).map((block, i) => {
                    const blockStyle =
                      block.type === 'sleep'
                        ? { background: 'var(--ink)', color: 'var(--cream)' }
                        : block.type === 'study'
                          ? { background: 'var(--yellow)', color: 'var(--ink)' }
                          : block.type === 'active'
                            ? { background: 'var(--pink)', color: 'var(--ink)' }
                            : block.type === 'chill'
                              ? { background: 'var(--pink-deep)', color: 'var(--cream)' }
                              : { background: 'var(--text-muted)', color: 'var(--cream)' }
                    const segments = block.start <= block.end
                      ? [{ left: (block.start / 24) * 100, width: ((block.end - block.start) / 24) * 100 }]
                      : [
                          { left: (block.start / 24) * 100, width: ((24 - block.start) / 24) * 100 },
                          { left: 0, width: (block.end / 24) * 100 },
                        ]
                    return segments.map((s, si) => (
                      <div
                        key={`${i}-${si}`}
                        style={{ left: `${s.left}%`, width: `${Math.max(s.width, 2)}%`, ...blockStyle }}
                        title={tr(`${block.label}: ${block.start}:00–${block.end}:00`)}
                        className="absolute top-1 bottom-1 rounded-lg px-2 flex items-center text-[10px] font-bold truncate"
                      >
                        {tr(s.width > 12 ? block.label : '')}
                      </div>
                    ))
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs p-3.5 rounded-2xl border" style={{ background: 'var(--pink-soft)', borderColor: 'var(--line)', color: 'var(--text)' }}>
            {tr("Tip: Look for moments where one roommate's")} <strong>{tr("Sleep")}</strong> {tr("window overlaps with another's")} <strong>{tr("Study")}</strong> {tr("or")} <strong>{tr("Hangout")}</strong> {tr("block — agree on desk lamps & headphones early!")}
          </p>
        </div>
      )}

      {/* 6. Group Matching */}
      {tab === 'group' && (
        <div className="paper-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
                {tr("Evaluate a 4th Roommate Candidate")}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {tr("Existing group:")} {existingGroup.map((m) => m.name.split(' ')[0]).join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={activeCandidateId}
                onChange={(e) => setCandidateId(e.target.value)}
                disabled={otherProfiles.length === 0}
                className="px-3.5 py-2.5 rounded-xl border-2 text-xs font-bold"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              >
                {otherProfiles.length === 0 ? (
                  <option value="">{tr("No other students yet")}</option>
                ) : (
                  otherProfiles
                    .filter((p) => !existingGroup.some((m) => m.id === p.profile.id))
                    .map(({ profile }) => (
                      <option key={profile.id} value={profile.id}>
                        {tr("Add candidate:")} {profile.name}
                      </option>
                    ))
                )}
              </select>
              <span className="score-badge shrink-0">{groupResult.averageScore}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groupResult.pairs.map((pair, idx) => (
              <div key={idx} className="p-4 rounded-2xl border-2 space-y-1.5" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                    {pair.a.name.split(' ')[0]} + {pair.b.name.split(' ')[0]}
                  </span>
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
                  <p className="text-[11px] font-semibold flex items-center gap-1" style={{ color: 'var(--pink-deep)' }}>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {tr("Clash:")} {pair.result.mustHaveConflicts.map((c) => tr(c.category)).join(', ')}
                  </p>
                ) : (
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--pink)' }}>{tr("No must-have conflicts")}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

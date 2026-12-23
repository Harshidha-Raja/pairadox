import { profileBio } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import {
  AlertTriangle,
  Ban,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  GitCompareArrows,
  Info,
  MapPin,
  MessageCircle,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { calculateCompatibility } from '../../services/compatibility'
import { formatDateShort, formatINR } from '../../services/format'
import { Avatar } from '../ui/Avatar'
import { Modal } from '../ui/Modal'
import { StickerStrip } from '../ui/StickerStrip'
import { QUIZ_QUESTIONS, getOptionLabel } from '../../data/quizQuestions'

export function ProfileDetailModal({ profile, onClose }) {
  const { tr, locale } = useLanguage()
  const {
    currentUser,
    savedProfileIds,
    toggleSaveProfile,
    compareIds,
    toggleCompareProfile,
    getRequestWithUser,
    sendMatchRequest,
    blockUser,
    submitReport,
    navigate,
  } = useApp()

  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Suspicious profile details')

  if (!profile) return null

  const comp = calculateCompatibility(currentUser, profile)
  const firstName = profile.name?.split(' ')[0] || tr('Them')
  const isSaved = savedProfileIds.includes(profile.id)
  const isCompared = compareIds.includes(profile.id)
  const req = getRequestWithUser(profile.id)

  // Compute display-only summary across ALL 15 questions (does NOT alter comp.percentage).
  const allRows = QUIZ_QUESTIONS.map((q) => {
    const valA = currentUser?.lifestyle?.[q.id]
    const valB = profile.lifestyle?.[q.id]
    const isMatch = Boolean(valA && valB && valA === valB)
    return {
      id: q.id,
      category: q.category,
      isCore: q.isCore,
      valA,
      valB,
      labelA: getOptionLabel(q.id, valA),
      labelB: getOptionLabel(q.id, valB),
      isMatch,
    }
  })
  const agreeCount = allRows.filter((r) => r.isMatch).length
  const matchingRows = allRows.filter((r) => r.isMatch)
  const nonMatchingRows = allRows.filter((r) => !r.isMatch)
  const differingRows = nonMatchingRows.filter((r) => r.valA && r.valB)
  const differingCoreFirst = [
    ...differingRows.filter((r) => r.isCore),
    ...differingRows.filter((r) => !r.isCore),
  ]
  const talkAbout = differingCoreFirst.slice(0, 3).map((r) => tr(r.category))
  const otherDiffs = differingRows.filter((r) => !r.isCore)

  // Keep existing percentage score thresholds for the verdict tier.
  const score = comp?.percentage ?? 0
  const fitLabel = score >= 80 ? 'Great' : score >= 60 ? 'Good' : score >= 40 ? 'Mixed' : 'Low'
  const firstMustHave = comp?.mustHaveConflicts?.[0]?.category

  // Build sticker arrays for the side-by-side fridge view (shared ones ringed in pink).
  const myStickers = QUIZ_QUESTIONS
    .filter((q) => Boolean(currentUser?.lifestyle?.[q.id]))
    .map((q) => {
      const value = currentUser.lifestyle[q.id]
      return {
        questionId: q.id,
        value,
        label: `${tr(q.category)}: ${tr(getOptionLabel(q.id, value))}`,
        shared: profile.lifestyle?.[q.id] === value,
      }
    })
  const theirStickers = QUIZ_QUESTIONS
    .filter((q) => Boolean(profile.lifestyle?.[q.id]))
    .map((q) => {
      const value = profile.lifestyle[q.id]
      return {
        questionId: q.id,
        value,
        label: `${tr(q.category)}: ${tr(getOptionLabel(q.id, value))}`,
        shared: currentUser?.lifestyle?.[q.id] === value,
      }
    })

  const handleBlock = () => {
    blockUser(profile.id)
    onClose?.()
  }

  const handleReport = (e) => {
    e.preventDefault()
    submitReport({
      targetType: 'profile',
      targetId: profile.id,
      targetTitle: profile.name,
      reason: reportReason,
      details: 'Flagged from profile compatibility report.',
    })
    setReportOpen(false)
  }

  return (
    <Modal
      isOpen={Boolean(profile)}
      onClose={onClose}
      title={profile.name}
      subtitle={`${profile.college} · ${profile.course}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-6">
        {profile.photos?.length>0&&<div className="photo-preview">{profile.photos.map((src,i)=><img key={i} src={src} alt={profile.name+' photo '+(i+1)}/>)}</div>}
        {/* Header Summary */}
        <div
          className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-2xl border-2"
          style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
        >
          <Avatar profile={profile} size={76} />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip text-xs py-0.5 px-2.5">
                <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
                {tr(profile.locality)} (~{profile.commuteMins} {tr("min)")}
              </span>
              <span className="chip text-xs py-0.5 px-2.5">
                {formatINR(profile.budgetMin)} – {formatINR(profile.budgetMax)}{tr("/mo")}
              </span>
              <span
                className="sticker-badge text-xs"
                style={{
                  '--tilt': '-1deg',
                  background: 'color-mix(in srgb, var(--yellow) 28%, var(--cream))',
                  color: 'var(--ink)',
                  borderColor: 'var(--cream)',
                }}
              >
                <Clock className="w-3 h-3" style={{ color: 'var(--ink)' }} /> {tr("Email unverified (demo)")}
              </span>
              {profile.isMinor && (
                <span
                  className="sticker-badge text-xs"
                  style={{ '--tilt': '1deg', background: 'var(--pink-soft)', color: 'var(--text)' }}
                >
                  <ShieldAlert className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr("Guardian-Managed")}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>{profileBio(profile, tr)}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {tr("Room:")} {tr(profile.roomType)} {tr("· Target move-in:")} {formatDateShort(profile.moveInDate, locale)} {tr("· Email hidden (")}{profile.emailHint})
            </p>
          </div>
          <span className="score-badge shrink-0" style={{ minWidth: 72, minHeight: 72, fontSize: 26 }}>
            {comp?.percentage || 0}%
          </span>
        </div>

        {/* Verdict Bar (agreement across all 15 questions; must-have warning first) */}
        <div
          className="rounded-2xl p-4 border-2 space-y-1.5"
          style={{
            background: firstMustHave ? 'var(--yellow-soft)' : 'var(--pink-soft)',
            borderColor: firstMustHave ? 'var(--pink-deep)' : 'var(--pink)',
          }}
        >
          {firstMustHave && (
            <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: 'var(--pink-deep)' }}>
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {tr('Heads up:')} {tr(firstMustHave)} {tr('is a must-have for one of you.')}
            </p>
          )}
          <p className="text-sm font-semibold leading-relaxed" style={{ color: 'var(--text)' }}>
            <strong>{tr(fitLabel)} {tr('fit.')}</strong>{' '}
            {tr('You agree on')} <strong>{agreeCount}</strong> {tr('of')} <strong>{allRows.length}</strong>.
            {talkAbout.length > 0 && (
              <> {tr('Talk about')} <strong>{talkAbout.join(', ')}</strong>.</>
            )}
          </p>
        </div>

        {/* Pre-filters Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { label: 'Budget Overlap', ok: comp.preChecks.budgetOverlap, sub: comp.preChecks.budgetOverlap ? 'Compatible range' : 'No overlap' },
            { label: 'Move-In Window', ok: comp.preChecks.moveInCompatible, sub: `${comp.preChecks.moveInDiffDays} days apart` },
            { label: 'Locality', ok: comp.preChecks.localityAdjacent, sub: comp.preChecks.localityMatch ? 'Same area' : comp.preChecks.localityAdjacent ? 'Nearby area' : 'Different area' },
            { label: 'Must-Haves', ok: comp.preChecks.passesMustHaves, sub: comp.mustHaveConflicts.length ? `${comp.mustHaveConflicts.length} conflict(s)` : 'No deal-breakers' },
          ].map((chk) => (
            <div
              key={chk.label}
              className="rounded-xl p-2.5 border-2"
              style={
                chk.ok
                  ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--text)' }
                  : { background: 'var(--yellow-soft)', borderColor: 'var(--pink-deep)', color: 'var(--pink-deep)' }
              }
            >
              <p className="font-bold flex items-center gap-1">
                {chk.ok ? <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} /> : <AlertTriangle className="w-3.5 h-3.5" />}
                {tr(chk.label)}
              </p>
              <p className="opacity-85 mt-0.5">{tr(chk.sub)}</p>
            </div>
          ))}
        </div>

        {/* 5 Core Category Breakdown (20 pts each) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-extrabold text-base" style={{ color: 'var(--text)' }}>
              {tr("Daily habits (")}{comp.coreMatchesCount}{tr("/5 matched)")}
            </h4>
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{tr("20 pts per match")}</span>
          </div>
          <div className="space-y-2">
            {comp.coreBreakdown.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl border-2"
                style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}
              >
                <div>
                  <p className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text)' }}>
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: item.isMatch ? 'var(--pink)' : 'var(--yellow)' }}
                    />
                    {tr(item.category)}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {tr("You:")} <strong>{tr(item.labelA)}</strong> · {profile.name.split(' ')[0]}: <strong>{tr(item.labelB)}</strong>
                  </p>
                </div>
                <span
                  className="sticker-badge self-start sm:self-center text-xs"
                  style={{
                    '--tilt': item.isMatch ? '-1deg' : '1deg',
                    background: item.isMatch
                      ? 'var(--pink)'
                      : 'color-mix(in srgb, var(--yellow) 28%, var(--cream))',
                    color: 'var(--ink)',
                    borderColor: 'var(--cream)',
                  }}
                >
                  {tr(item.isMatch ? '+20 pts' : '0 pts · Discuss')}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs pt-0.5" style={{ color: 'var(--text-muted)' }}>
            {otherDiffs.length > 0
              ? `${tr('Also different:')} ${otherDiffs.slice(0, 4).map((r) => tr(r.category)).join(', ')}`
              : tr('Everything else matches')}
          </p>
        </div>

        {/* More details (collapsed) */}
        <details className="rounded-2xl border-2 p-4 space-y-5" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
          <summary className="text-xs font-extrabold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text)' }}>
            {tr('More details')}
          </summary>

          {/* 1. Show all 15 questions: differences first, matches collapsed under "N matching" */}
          <details className="rounded-xl border-2 p-3 mt-4" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
            <summary className="text-xs font-bold cursor-pointer" style={{ color: 'var(--pink)' }}>
              {tr('Show all')} {allRows.length}
            </summary>
            <div className="space-y-2 mt-3">
              {nonMatchingRows.map((item) => (
                <div
                  key={item.id}
                  className="text-xs p-2.5 rounded-xl flex items-center justify-between gap-2 border"
                  style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}
                >
                  <div className="min-w-0">
                    <p className="font-bold" style={{ color: 'var(--text)' }}>
                      {tr(item.category)}
                      {item.isCore && <span className="ml-1.5 text-[10px] font-semibold" style={{ color: 'var(--pink)' }}>({tr('Core')})</span>}
                    </p>
                    <p style={{ color: 'var(--text-muted)' }}>
                      {tr('You:')} {tr(item.labelA)} · {firstName}: {tr(item.labelB)}
                    </p>
                  </div>
                  <span
                    className="sticker-badge shrink-0 text-[10px]"
                    style={{
                      '--tilt': '0deg',
                      background: 'color-mix(in srgb, var(--yellow) 28%, var(--cream))',
                      color: 'var(--ink)',
                      borderColor: 'var(--cream)',
                    }}
                  >
                    {tr(item.valA && item.valB ? 'Diff' : 'Open')}
                  </span>
                </div>
              ))}

              {matchingRows.length > 0 && (
                <details className="pt-1">
                  <summary className="text-xs font-bold cursor-pointer" style={{ color: 'var(--pink)' }}>
                    {matchingRows.length} {tr('matching')}
                  </summary>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {matchingRows.map((item) => (
                      <div
                        key={item.id}
                        className="text-xs p-2.5 rounded-xl flex items-center justify-between gap-2 border"
                        style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink)' }}
                      >
                        <div className="min-w-0">
                          <p className="font-bold" style={{ color: 'var(--text)' }}>{tr(item.category)}</p>
                          <p style={{ color: 'var(--text-muted)' }}>{tr(item.labelA)}</p>
                        </div>
                        <span className="text-[10px] font-extrabold shrink-0" style={{ color: 'var(--pink)' }}>
                          {tr('Match')}
                        </span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </details>

          {/* 2. Side-by-side fridge sticker view */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
            <div className="p-3 rounded-xl border-2 space-y-2" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {tr('Your fridge')}
              </p>
              <StickerStrip items={myStickers} max={15} showSharedCount={false} />
            </div>
            <div className="p-3 rounded-xl border-2 space-y-2" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {firstName}{tr('’s fridge')}
              </p>
              <StickerStrip items={theirStickers} max={15} showSharedCount={false} />
            </div>
          </div>

          {/* 3. Interests */}
          {profile.interests?.length > 0 && (
            <div className="space-y-2 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                {tr('Interests')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profile.interests.map((tag) => (
                  <span key={tag} className="chip text-xs py-1 px-2.5">{tr(tag)}</span>
                ))}
              </div>
            </div>
          )}

          {/* 4. Suggested Discussion Questions (max 3) */}
          {comp.suggestedQuestions.length > 0 && (
            <div className="space-y-2 pt-4">
              <h4 className="font-display font-extrabold text-sm flex items-center gap-2" style={{ color: 'var(--text)' }}>
                <MessageCircle className="w-4 h-4" style={{ color: 'var(--pink)' }} />
                {tr("Suggested discussion questions")}
              </h4>
              <ul className="space-y-1.5">
                {comp.suggestedQuestions.slice(0, 3).map((q) => (
                  <li
                    key={q.category}
                    className="text-xs px-3.5 py-2 rounded-xl border"
                    style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
                  >
                    <strong style={{ color: 'var(--pink)' }}>{tr(q.category)}:</strong> {tr(q.question)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 5. Score explanation */}
          <p
            className="flex items-start gap-2 text-[11px] p-3 rounded-xl border mt-4"
            style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text-muted)' }}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pink)' }} />
            <span>{tr(comp.disclaimer)}</span>
          </p>
        </details>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--line)' }}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBlock}
              className="btn-outline px-3 py-2 text-xs cursor-pointer"
              style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
            >
              <Ban className="w-3.5 h-3.5" />
              {tr("Block")}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen((o) => !o)}
              className="btn-outline px-3 py-2 text-xs cursor-pointer"
              style={{ color: 'var(--pink-deep)', borderColor: 'var(--pink-deep)' }}
            >
              <Flag className="w-3.5 h-3.5" />
              {tr("Report")}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSaveProfile(profile.id)}
              className={`px-3.5 py-2 text-xs cursor-pointer ${isSaved ? 'btn-seal' : 'btn-outline'}`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              {tr(isSaved ? 'Saved' : 'Save')}
            </button>
            <button
              type="button"
              onClick={() => {
                toggleCompareProfile(profile.id)
                onClose?.()
                navigate('compare')
              }}
              className="btn-outline px-3.5 py-2 text-xs cursor-pointer"
            >
              <GitCompareArrows className="w-4 h-4" />
              {tr(isCompared ? 'View Compare' : 'Compare')}
            </button>
            <button
              type="button"
              onClick={() => {
                if (req?.status === 'accepted') {
                  onClose?.()
                  navigate('messages')
                } else {
                  sendMatchRequest(profile.id)
                }
              }}
              disabled={req?.status === 'pending' || req?.status === 'declined'}
              className="btn-seal px-5 py-2 text-xs cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {tr(req?.status === 'accepted' ? 'Open Chat' : req?.status === 'pending' ? 'Request Pending' : 'Send Request')}
            </button>
          </div>
        </div>

        {reportOpen && (
          <form
            onSubmit={handleReport}
            className="p-4 rounded-2xl border-2 space-y-2.5"
            style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)' }}
          >
            <p className="text-xs font-bold" style={{ color: 'var(--pink-deep)' }}>{tr("Report")} {profile.name} {tr("to Moderation")}</p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 text-xs"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
            >
              <option value="Suspicious profile details">{tr("Suspicious profile details")}</option>
              <option value="Inappropriate messages or conduct">{tr("Inappropriate messages or conduct")}</option>
              <option value="Spam / commercial broker">{tr("Spam / commercial broker")}</option>
              <option value="Under-18 safety concern">{tr("Under-18 safety concern")}</option>
            </select>
            <button
              type="submit"
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {tr("Submit Report")}
            </button>
          </form>
        )}
      </div>
    </Modal>
  )
}

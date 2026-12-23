import { profileBio } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeftRight,
  Ban,
  Bookmark,
  Check,
  CheckCircle2,
  Flag,
  GitCompareArrows,
  Info,
  MessageCircle,
  MoreHorizontal,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { calculateCompatibility } from '../../services/compatibility'
import { Avatar } from '../ui/Avatar'
import { Modal } from '../ui/Modal'
import { StickerStrip } from '../ui/StickerStrip'
import { QUIZ_QUESTIONS, getOptionLabel } from '../../data/quizQuestions'

export function ProfileDetailModal({
  profile,
  onClose,
  viewerOverride = null,
  connectionOverride = undefined,
  onConnectOverride = null,
  scoreOverride = null,
  unlockedPhone = null,
}) {
  const { tr } = useLanguage()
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

  const viewer = viewerOverride || currentUser

  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Suspicious profile details')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const reportRef = useRef(null)

  useEffect(() => {
    if (!menuOpen) return
    const handlePointer = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [menuOpen])

  if (!profile) return null

  const comp = calculateCompatibility(viewer, profile)
  const firstName = profile.name?.split(' ')[0] || tr('Them')
  const isSaved = savedProfileIds.includes(profile.id)
  const isCompared = compareIds.includes(profile.id)
  const req = connectionOverride !== undefined ? connectionOverride : getRequestWithUser(profile.id)

  // Compute display-only summary across ALL 15 questions (does NOT alter comp.percentage).
  const allRows = QUIZ_QUESTIONS.map((q) => {
    const valA = viewer?.lifestyle?.[q.id]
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
  const score = scoreOverride !== null ? scoreOverride : (comp?.percentage ?? 0)
  const fitLabel = score >= 80 ? 'Great' : score >= 60 ? 'Good' : score >= 40 ? 'Mixed' : 'Low'
  const firstMustHave = comp?.mustHaveConflicts?.[0]?.category

  // Build sticker arrays for the side-by-side fridge view (shared ones ringed in pink).
  const myStickers = QUIZ_QUESTIONS
    .filter((q) => Boolean(viewer?.lifestyle?.[q.id]))
    .map((q) => {
      const value = viewer.lifestyle[q.id]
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
        shared: viewer?.lifestyle?.[q.id] === value,
      }
    })

  const handleBlock = () => {
    setMenuOpen(false)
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

  const fitChips = [
    { label: 'Budget', ok: comp.preChecks.budgetOverlap },
    { label: 'Area', ok: comp.preChecks.localityAdjacent },
    { label: 'Move-in', ok: comp.preChecks.moveInCompatible },
  ]

  const isIncomingPending = Boolean(
    req?.status === 'pending' &&
    ((viewer?.id && req.receiver === viewer.id) || (req.fromId && req.fromId === profile.id))
  )

  const primaryActionLabel =
    req?.status === 'accepted'
      ? 'Open Chat'
      : isIncomingPending
        ? 'Review request'
        : req?.status === 'pending'
          ? 'Request Pending'
          : req?.status === 'declined'
            ? 'Declined'
            : 'Request to connect'

  const footerActions = (
    <div className="flex items-center gap-2.5">
      <button
        type="button"
        onClick={() => {
          if (req?.status === 'accepted') {
            onClose?.()
            navigate('messages', req.id ? { thread: req.id } : undefined)
          } else if (isIncomingPending) {
            onClose?.()
            navigate('requests')
          } else if (onConnectOverride) {
            onConnectOverride(profile.id, profile.name)
          } else {
            sendMatchRequest(profile.id)
          }
        }}
        disabled={(req?.status === 'pending' && !isIncomingPending) || req?.status === 'declined'}
        className="btn-seal flex-1 py-2.5 text-sm cursor-pointer"
      >
        <Send className="w-4 h-4" />
        {tr(primaryActionLabel)}
      </button>

      <button
        type="button"
        onClick={() => toggleSaveProfile(profile.id)}
        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 border-2 cursor-pointer"
        style={
          isSaved
            ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--pink)' }
            : { background: 'transparent', borderColor: 'var(--outline-ring)', color: 'var(--text)' }
        }
        aria-label={tr(isSaved ? 'Remove from saved' : 'Save profile')}
      >
        <Bookmark className="w-5 h-5" fill={isSaved ? 'currentColor' : 'none'} />
      </button>

      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label={tr('More actions')}
          className="w-11 h-11 rounded-full flex items-center justify-center border-2 cursor-pointer"
          style={{ background: 'transparent', borderColor: 'var(--outline-ring)', color: 'var(--text)' }}
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>

        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 bottom-full mb-2 w-44 rounded-2xl border-2 p-1.5 space-y-0.5 z-30"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--line)',
              boxShadow: '0 6px 0 rgba(0, 0, 0, 0.45)',
            }}
          >
            {!profile.isLiveProfile && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  toggleCompareProfile(profile.id)
                  onClose?.()
                  navigate('compare')
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer hover:opacity-85"
                style={{ color: 'var(--text)' }}
              >
                <GitCompareArrows className="w-4 h-4" style={{ color: 'var(--pink)' }} />
                {tr(isCompared ? 'View Compare' : 'Compare')}
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={handleBlock}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer hover:opacity-85"
              style={{ color: 'var(--pink-deep)' }}
            >
              <Ban className="w-4 h-4" />
              {tr('Block')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                setReportOpen(true)
                requestAnimationFrame(() => reportRef.current?.scrollIntoView({ block: 'nearest' }))
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left cursor-pointer hover:opacity-85"
              style={{ color: 'var(--pink-deep)' }}
            >
              <Flag className="w-4 h-4" />
              {tr('Report')}
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <Modal
      isOpen={Boolean(profile)}
      onClose={onClose}
      title={profile.name}
      maxWidth="max-w-2xl"
      bottomSheet
      hideHeader
      footer={footerActions}
    >
      <div className="space-y-3">
        {/* (a) Compact header row: avatar, name, single muted line, score badge, close */}
        <div className="flex items-center gap-3">
          <Avatar profile={profile} size={56} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="display-title text-2xl sm:text-3xl truncate" style={{ color: 'var(--text)' }}>
                {profile.name}
              </h3>
              {profile.isMinor && (
                <span
                  className="sticker-badge shrink-0 text-[10px]"
                  style={{ '--tilt': '1deg', background: 'var(--pink-soft)', color: 'var(--text)' }}
                >
                  <ShieldAlert className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr('Guardian')}
                </span>
              )}
            </div>
            <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {[
                profile.course,
                profile.locality ? tr(profile.locality) : null,
                profile.commuteMins ? `${profile.commuteMins} ${tr('min from you')}` : null,
              ].filter(Boolean).join(' · ')}
            </p>
            {unlockedPhone && (
              <p className="text-xs font-bold mt-0.5" style={{ color: 'var(--pink)' }}>
                {unlockedPhone}
              </p>
            )}
          </div>
          <span className="score-badge shrink-0" style={{ minWidth: 52, minHeight: 52, fontSize: 20 }}>
            {score}%
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-outline w-9 h-9 p-0 shrink-0 cursor-pointer"
            aria-label={tr('Close modal')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* (b) Three fit chips: budget, area, move-in (hidden for live Supabase matches lacking public budget/date) */}
        {!viewerOverride && (
          <div className="flex flex-wrap items-center gap-2">
            {fitChips.map((chip) => (
              <span
                key={chip.label}
                className="chip py-1 px-3 text-xs"
                style={
                  chip.ok
                    ? { borderColor: 'var(--pink)', color: 'var(--pink)', background: 'var(--pink-soft)' }
                    : { borderColor: 'var(--line)', color: 'var(--text-muted)', background: 'transparent' }
                }
              >
                {chip.ok && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />}
                {tr(chip.label)}
              </span>
            ))}
          </div>
        )}

        {/* (c) Bio capped to two lines */}
        <p className="text-sm leading-snug line-clamp-2" style={{ color: 'var(--text)' }}>
          {profileBio(profile, tr) || tr('No fridge note yet.')}
        </p>

        {/* Verdict Bar (agreement across all 15 questions; must-have warning first) */}
        <div
          className="rounded-2xl px-3.5 py-2.5 border-2 space-y-1"
          style={{
            background: firstMustHave ? 'var(--yellow-soft)' : 'var(--pink-soft)',
            borderColor: firstMustHave ? 'var(--pink-deep)' : 'var(--pink)',
          }}
        >
          {firstMustHave && (
            <p className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: 'var(--pink-deep)' }}>
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {tr('Heads up:')} {tr(firstMustHave)} {tr('is a must-have for one of you.')}
            </p>
          )}
          <p className="text-xs sm:text-sm font-semibold leading-snug" style={{ color: 'var(--text)' }}>
            <strong>{tr(fitLabel)} {tr('fit.')}</strong>{' '}
            {tr('You agree on')} <strong>{agreeCount}</strong> {tr('of')} <strong>{allRows.length}</strong>.
            {talkAbout.length > 0 && (
              <> {tr('Talk about')} <strong>{talkAbout.join(', ')}</strong>.</>
            )}
          </p>
        </div>

        {/* (e) 5 Core Category Habit Table — pink check / yellow arrows-diff icons (points preserved in code) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-extrabold text-sm uppercase tracking-wide" style={{ color: 'var(--text)' }}>
              {tr('Daily habits (')}{comp.coreMatchesCount}{tr('/5 matched)')}
            </h4>
            <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              {tr('20 pts per match')}
            </span>
          </div>
          <div className="rounded-2xl border-2 divide-y overflow-hidden" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
            {comp.coreBreakdown.map((item) => (
              <div
                key={item.id}
                data-points={item.points}
                className="flex items-center justify-between gap-3 px-3.5 py-2"
                style={{ borderColor: 'var(--line)' }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight" style={{ color: 'var(--text)' }}>
                    {tr(item.category)}
                  </p>
                  <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                    {tr('You:')} <strong style={{ color: 'var(--text)' }}>{tr(item.labelA)}</strong> · {firstName}: <strong style={{ color: 'var(--text)' }}>{tr(item.labelB)}</strong>
                  </p>
                </div>
                {item.isMatch ? (
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--pink-soft)', color: 'var(--pink)' }}
                    aria-label={tr('matched')}
                    title={`${item.points} pts`}
                  >
                    <CheckCircle2 className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                ) : (
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--yellow-soft)', color: 'var(--yellow)' }}
                    aria-label={tr('worth discussing')}
                    title={`${item.points} pts`}
                  >
                    <ArrowLeftRight className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {otherDiffs.length > 0
              ? `${tr('Also different:')} ${otherDiffs.slice(0, 4).map((r) => tr(r.category)).join(', ')}`
              : tr('Everything else matches')}
          </p>
        </div>

        {/* More details (collapsed so 1280×720 main view needs no scrolling) */}
        <details className="rounded-2xl border-2 px-3.5 py-2.5" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
          <summary className="text-xs font-extrabold uppercase tracking-wider cursor-pointer" style={{ color: 'var(--text)' }}>
            {tr('More details')}
          </summary>

          <div className="space-y-4 pt-3">
            {/* Photos (moved here when present so main view stays compact) */}
            {profile.photos?.length > 0 && (
              <div className="photo-preview">
                {profile.photos.map((src, i) => (
                  <img key={i} src={src} alt={profile.name + ' photo ' + (i + 1)} />
                ))}
              </div>
            )}

            {/* 1. Show all 15 questions: differences first, matches collapsed under "N matching" */}
            <details className="rounded-xl border-2 p-3" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <div className="space-y-2">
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
              <div className="space-y-2">
                <h4 className="font-display font-extrabold text-sm flex items-center gap-2" style={{ color: 'var(--text)' }}>
                  <MessageCircle className="w-4 h-4" style={{ color: 'var(--pink)' }} />
                  {tr('Suggested discussion questions')}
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
              className="flex items-start gap-2 text-[11px] p-3 rounded-xl border"
              style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text-muted)' }}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--pink)' }} />
              <span>{tr(comp.disclaimer)}</span>
            </p>
          </div>
        </details>

        {reportOpen && (
          <form
            ref={reportRef}
            onSubmit={handleReport}
            className="p-3.5 rounded-2xl border-2 space-y-2.5"
            style={{ background: 'var(--pink-soft)', borderColor: 'var(--pink-deep)' }}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold" style={{ color: 'var(--pink-deep)' }}>
                {tr('Report')} {profile.name} {tr('to Moderation')}
              </p>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1 cursor-pointer"
                style={{ color: 'var(--pink-deep)' }}
                aria-label={tr('Cancel report')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 text-xs"
              style={{ background: 'var(--surface)', borderColor: 'var(--line)', color: 'var(--text)' }}
            >
              <option value="Suspicious profile details">{tr('Suspicious profile details')}</option>
              <option value="Inappropriate messages or conduct">{tr('Inappropriate messages or conduct')}</option>
              <option value="Spam / commercial broker">{tr('Spam / commercial broker')}</option>
              <option value="Under-18 safety concern">{tr('Under-18 safety concern')}</option>
            </select>
            <button
              type="submit"
              className="btn-seal px-4 py-2 text-xs cursor-pointer"
              style={{ background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              {tr('Submit Report')}
            </button>
          </form>
        )}
      </div>
    </Modal>
  )
}

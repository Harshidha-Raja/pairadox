import { profileBio } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Bookmark,
  Check,
  Clock,
  Eye,
  GitCompareArrows,
  MapPin,
  Send,
  ShieldAlert,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { getOptionLabel } from '../../data/quizQuestions'
import { formatINR } from '../../services/format'
import { Avatar } from '../ui/Avatar'
import { StickerStrip } from '../ui/StickerStrip'

export function ProfileCard({
  profile,
  compatibility,
  view = 'grid',
  onViewProfile,
  viewerOverride = null,
  connectionOverride = undefined,
  onConnectOverride = null,
  showCompare = true,
  sending = false,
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
    navigate,
  } = useApp()

  const viewer = viewerOverride || currentUser
  const isSaved = savedProfileIds.includes(profile.id)
  const isCompared = compareIds.includes(profile.id)
  const req = connectionOverride !== undefined ? connectionOverride : getRequestWithUser(profile.id)
  const isIncomingPending = Boolean(
    req?.status === 'pending' &&
    ((viewer?.id && req.receiver === viewer.id) || (req.fromId && req.fromId === profile.id))
  )
  const score = compatibility?.percentage ?? 0
  const hasMustHaveConflict = (compatibility?.mustHaveConflicts?.length || 0) > 0
  const hasBudget = Number.isFinite(profile.budgetMax) && profile.budgetMax > 0
  const hasCommute = Number.isFinite(profile.commuteMins)
  // Deterministic tilt from profile ID so badges never jitter across renders
  const idHash = String(profile.id || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const badgeTilt = `${(idHash % 5) - 2}deg`

  const requestButtonLabel = sending
    ? 'Sending…'
    : req
      ? req.status === 'accepted'
        ? 'Connected'
        : isIncomingPending
          ? 'Review Request'
          : req.status === 'pending'
            ? 'Pending'
            : 'Declined'
      : 'Send Request'

  const handleConnectClick = () => {
    if (req?.status === 'accepted') {
      navigate('messages', { thread: req.id || profile.id })
    } else if (isIncomingPending) {
      navigate('requests')
    } else if (req?.status === 'pending') {
      return
    } else if (onConnectOverride) {
      onConnectOverride(profile.id, profile.name)
    } else {
      sendMatchRequest(profile.id)
    }
  }

  // Build actual sticker image items from lifestyle answers, marking shared ones.
  const stickerItems = Object.entries(profile.lifestyle || {})
    .filter(([, val]) => Boolean(val))
    .map(([questionId, value]) => ({
      questionId,
      value,
      label: tr(getOptionLabel(questionId, value)),
      shared: Boolean(viewer?.lifestyle?.[questionId] && viewer.lifestyle[questionId] === value),
    }))

  const subtitleLine = profile.isLiveProfile
    ? [profile.course || 'SRM KTR', profile.locality ? tr(profile.locality) : null].filter(Boolean).join(' · ')
    : [profile.college, profile.course].filter(Boolean).join(' · ')
  const liveLangs = profile.languages?.length ? profile.languages.slice(0, 3).join(', ') : ''

  if (view === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="paper-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4"
      >
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <Avatar profile={profile} size={58} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-extrabold text-lg truncate" style={{ color: 'var(--text)' }}>
                {profile.name}
              </h3>
              {profile.tieTag && (
                <span
                  className="sticker-badge text-[10px]"
                  style={{ '--tilt': badgeTilt, background: 'var(--yellow)', color: 'var(--ink)' }}
                >
                  {tr(profile.tieTag)}
                </span>
              )}
              {profile.isMinor && (
                <span
                  className="sticker-badge text-[10px]"
                  style={{ '--tilt': '-1.5deg', background: 'var(--pink-soft)', color: 'var(--text)' }}
                >
                  <ShieldAlert className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr("Guardian-Managed")}
                </span>
              )}
            </div>
            <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {subtitleLine}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
              {profile.isLiveProfile ? (
                <>
                  {liveLangs && (
                    <span className="truncate">{liveLangs}</span>
                  )}
                  <span className="font-bold" style={{ color: 'var(--text)' }}>
                    {profile.stickerCount ?? stickerItems.length} {tr('stickers')}
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" style={{ color: 'var(--pink)' }} />
                    {tr(profile.locality)}
                  </span>
                  {hasCommute && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      ~{profile.commuteMins} {tr("min")}
                    </span>
                  )}
                  {hasBudget && (
                    <span className="font-bold" style={{ color: 'var(--text)' }}>
                      {formatINR(profile.budgetMin)}–{formatINR(profile.budgetMax)}{tr("/mo")}
                    </span>
                  )}
                </>
              )}
            </div>
            <div className="mt-2">
              <StickerStrip items={stickerItems} max={5} />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 shrink-0" style={{ borderColor: 'var(--line)' }}>
          <span className="score-badge shrink-0" style={{ '--tilt': '-4deg' }}>{score}%</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleSaveProfile(profile.id)}
              className={`p-2.5 rounded-full border-2 cursor-pointer ${isSaved ? '' : 'btn-outline'}`}
              style={isSaved ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--pink)' } : undefined}
              aria-label={tr(isSaved ? 'Unsave profile' : 'Save profile')}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            {showCompare && (
              <button
                type="button"
                onClick={() => toggleCompareProfile(profile.id)}
                className={`p-2.5 rounded-full border-2 cursor-pointer ${isCompared ? '' : 'btn-outline'}`}
                style={isCompared ? { background: 'var(--yellow-soft)', borderColor: 'var(--yellow)', color: 'var(--text)' } : undefined}
                aria-label={tr(isCompared ? 'Remove from compare' : 'Add to compare')}
              >
                <GitCompareArrows className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onViewProfile?.(profile)}
              className="btn-outline px-3.5 py-2 text-xs cursor-pointer"
            >
              {tr("View Profile")}
            </button>
            <button
              type="button"
              onClick={handleConnectClick}
              disabled={sending || (req?.status === 'pending' && !isIncomingPending) || req?.status === 'declined'}
              className="btn-seal px-3.5 py-2 text-xs cursor-pointer"
            >
              {tr(requestButtonLabel)}
            </button>
          </div>
        </div>
      </motion.article>
    )
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="paper-card p-5 flex flex-col gap-4 h-full"
    >
      {/* Top Row: Avatar + Meta + Score Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar profile={profile} size={54} />
          <div className="min-w-0">
            <h3 className="font-display font-extrabold text-lg leading-tight truncate" style={{ color: 'var(--text)' }}>
              {profile.name}
            </h3>
            <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {profile.isLiveProfile ? (profile.course || tr('SRM KTR')) : profile.college}
            </p>
            <p className="text-[11px] font-medium truncate" style={{ color: 'var(--text-muted)' }}>
              {profile.isLiveProfile ? (profile.locality ? tr(profile.locality) : liveLangs) : profile.course}
            </p>
          </div>
        </div>
        <span className="score-badge shrink-0" style={{ '--tilt': badgeTilt }}>{score}%</span>
      </div>

      {/* Special badges */}
      {(profile.tieTag || profile.isMinor || hasMustHaveConflict) && (
        <div className="flex flex-wrap gap-1.5">
          {profile.tieTag && (
            <span
              className="sticker-badge text-[10px]"
              style={{ '--tilt': '-2deg', background: 'var(--yellow)', color: 'var(--ink)' }}
            >
              {tr(profile.tieTag)}
            </span>
          )}
          {profile.isMinor && (
            <span
              className="sticker-badge text-[10px]"
              style={{ '--tilt': '1.5deg', background: 'var(--pink-soft)', color: 'var(--text)' }}
            >
              <ShieldAlert className="w-3 h-3" style={{ color: 'var(--pink)' }} /> {tr("Guardian-Managed")}
            </span>
          )}
          {hasMustHaveConflict && (
            <span
              className="sticker-badge text-[10px]"
              style={{ '--tilt': '-1deg', background: 'var(--pink-deep)', color: 'var(--cream)' }}
            >
              <AlertTriangle className="w-3 h-3" /> {tr("Must-have conflict")}
            </span>
          )}
        </div>
      )}

      {/* Meta strip: real sticker count + languages for live students, locality + budget for legacy */}
      <div
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs border"
        style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}
      >
        {profile.isLiveProfile ? (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold truncate" style={{ color: 'var(--text)' }}>
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--pink)' }} />
              {liveLangs || tr('SRM KTR')}
            </span>
            <span className="font-bold shrink-0" style={{ color: 'var(--text)' }}>
              {profile.stickerCount ?? stickerItems.length} {tr('stickers')}
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 font-semibold truncate" style={{ color: 'var(--text)' }}>
              <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--pink)' }} />
              {tr(profile.locality)}{hasCommute ? ` · ${profile.commuteMins}${tr("m")}` : ''}
            </span>
            {hasBudget && (
              <span className="font-bold shrink-0" style={{ color: 'var(--text)' }}>
                {formatINR(profile.budgetMax)}{tr("/mo")}
              </span>
            )}
          </>
        )}
      </div>

      {/* Bio */}
      <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-muted)' }}>
        {profileBio(profile, tr) || tr('No fridge note yet.')}
      </p>

      {/* Lifestyle stickers */}
      <StickerStrip items={stickerItems} max={5} />

      {/* Actions */}
      <div className="mt-auto pt-3 border-t flex items-center gap-2" style={{ borderColor: 'var(--line)' }}>
        <button
          type="button"
          onClick={() => toggleSaveProfile(profile.id)}
          className={`p-2 rounded-full border-2 cursor-pointer ${isSaved ? '' : 'btn-outline'}`}
          style={isSaved ? { background: 'var(--pink-soft)', borderColor: 'var(--pink)', color: 'var(--pink)' } : undefined}
          aria-label={tr(isSaved ? 'Remove from saved' : 'Save roommate')}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>

        {showCompare && (
          <button
            type="button"
            onClick={() => toggleCompareProfile(profile.id)}
            className={`p-2 rounded-full border-2 cursor-pointer ${isCompared ? '' : 'btn-outline'}`}
            style={isCompared ? { background: 'var(--yellow-soft)', borderColor: 'var(--yellow)', color: 'var(--text)' } : undefined}
            aria-label={tr(isCompared ? 'Remove from compare' : 'Compare profile')}
            title={tr("Add to side-by-side compare")}
          >
            {isCompared ? <Check className="w-4 h-4" /> : <GitCompareArrows className="w-4 h-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={() => onViewProfile?.(profile)}
          className="btn-outline flex-1 py-2 text-xs cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          {tr("Profile")}
        </button>

        <button
          type="button"
          onClick={handleConnectClick}
          disabled={sending || (req?.status === 'pending' && !isIncomingPending) || req?.status === 'declined'}
          className="btn-seal flex-1 py-2 text-xs cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          {tr(requestButtonLabel)}
        </button>
      </div>
    </motion.article>
  )
}

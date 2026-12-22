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
import { CompatibilityRing } from '../ui/CompatibilityRing'

export function ProfileCard({
  profile,
  compatibility,
  view = 'grid',
  onViewProfile,
}) {
  const { tr } = useLanguage()
  const {
    savedProfileIds,
    toggleSaveProfile,
    compareIds,
    toggleCompareProfile,
    getRequestWithUser,
    sendMatchRequest,
    navigate,
  } = useApp()

  const isSaved = savedProfileIds.includes(profile.id)
  const isCompared = compareIds.includes(profile.id)
  const req = getRequestWithUser(profile.id)
  const score = compatibility?.percentage ?? 0
  const hasMustHaveConflict = (compatibility?.mustHaveConflicts?.length || 0) > 0

  const requestButtonLabel = req
    ? req.status === 'accepted'
      ? 'Connected'
      : req.status === 'pending'
        ? 'Pending'
        : 'Declined'
    : 'Send Request'

  const tags = [
    getOptionLabel('sleep', profile.lifestyle?.sleep),
    getOptionLabel('cleanliness', profile.lifestyle?.cleanliness),
    getOptionLabel('noise', profile.lifestyle?.noise),
    getOptionLabel('food', profile.lifestyle?.food),
  ]

  if (view === 'list') {
    return (
      <motion.article
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface-card rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4 hover:border-ocean/35 transition-colors"
      >
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <Avatar profile={profile} size={58} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white truncate">
                {profile.name}
              </h3>
              {profile.tieTag && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold/20 text-amber-800 dark:text-gold">
                  {tr(profile.tieTag)}
                </span>
              )}
              {profile.isMinor && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-lavender/20 text-lavender">
                  <ShieldAlert className="w-3 h-3" /> {tr("Guardian-Managed")}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {profile.college} · {profile.course}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 mt-1.5">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-ocean dark:text-cyan" />
                {tr(profile.locality)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                ~{profile.commuteMins} {tr("min")}
              </span>
              <span className="font-bold text-slate-900 dark:text-white">
                {formatINR(profile.budgetMin)}–{formatINR(profile.budgetMax)}{tr("/mo")}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  {tr(tag)}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
          <CompatibilityRing percentage={score} size={56} strokeWidth={5} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleSaveProfile(profile.id)}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-fire/10 border-fire/30 text-fire'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-fire'
              }`}
              aria-label={tr(isSaved ? 'Unsave profile' : 'Save profile')}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompareProfile(profile.id)}
              className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-ocean/10 border-ocean/40 text-ocean dark:text-cyan'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-ocean'
              }`}
              aria-label={tr(isCompared ? 'Remove from compare' : 'Add to compare')}
            >
              <GitCompareArrows className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewProfile?.(profile)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              {tr("View Profile")}
            </button>
            <button
              type="button"
              onClick={() => (req?.status === 'accepted' ? navigate('messages') : sendMatchRequest(profile.id))}
              disabled={req?.status === 'pending' || req?.status === 'declined'}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60 ${
                req?.status === 'accepted' ? 'btn-water' : 'btn-fire'
              }`}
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
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25 }}
      className="surface-card rounded-3xl p-5 flex flex-col gap-4 h-full"
    >
      {/* Top Row: Avatar + Meta + Compatibility Ring */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar profile={profile} size={54} />
          <div className="min-w-0">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white leading-tight truncate">
              {profile.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {profile.college}
            </p>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {profile.course}
            </p>
          </div>
        </div>
        <CompatibilityRing percentage={score} size={58} strokeWidth={5} />
      </div>

      {/* Special badges */}
      {(profile.tieTag || profile.isMinor || hasMustHaveConflict) && (
        <div className="flex flex-wrap gap-1.5">
          {profile.tieTag && (
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-gold/20 text-amber-800 dark:text-gold">
              {tr(profile.tieTag)}
            </span>
          )}
          {profile.isMinor && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-lavender/20 text-lavender">
              <ShieldAlert className="w-3 h-3" /> {tr("Guardian-Managed")}
            </span>
          )}
          {hasMustHaveConflict && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sunset/12 text-sunset">
              <AlertTriangle className="w-3 h-3" /> {tr("Must-have conflict")}
            </span>
          )}
        </div>
      )}

      {/* Locality & Budget */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-navy-card/90 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 truncate">
          <MapPin className="w-3.5 h-3.5 text-ocean dark:text-cyan shrink-0" />
          {tr(profile.locality)} · {profile.commuteMins}{tr("m")}
        </span>
        <span className="font-bold text-slate-900 dark:text-white shrink-0">
          {formatINR(profile.budgetMax)}{tr("/mo")}
        </span>
      </div>

      {/* Bio */}
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
        {profileBio(profile, tr) || tr('Completing profile introduction.')}
      </p>

      {/* Lifestyle tags */}
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300"
          >
            {tr(tag)}
          </span>
        ))}
      </div>

      {/* Actions */}
      <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleSaveProfile(profile.id)}
          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
            isSaved
              ? 'bg-fire/10 border-fire/30 text-fire'
              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-fire'
          }`}
          aria-label={tr(isSaved ? 'Remove from saved' : 'Save roommate')}
        >
          <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          onClick={() => toggleCompareProfile(profile.id)}
          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
            isCompared
              ? 'bg-ocean/12 border-ocean/40 text-ocean dark:text-cyan'
              : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-ocean'
          }`}
          aria-label={tr(isCompared ? 'Remove from compare' : 'Compare profile')}
          title={tr("Add to side-by-side compare")}
        >
          {isCompared ? <Check className="w-4 h-4" /> : <GitCompareArrows className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => onViewProfile?.(profile)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          {tr("Profile")}
        </button>

        <button
          type="button"
          onClick={() => (req?.status === 'accepted' ? navigate('messages') : sendMatchRequest(profile.id))}
          disabled={req?.status === 'pending' || req?.status === 'declined'}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60 ${
            req?.status === 'accepted' ? 'btn-water' : 'btn-fire'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          {tr(requestButtonLabel)}
        </button>
      </div>
    </motion.article>
  )
}

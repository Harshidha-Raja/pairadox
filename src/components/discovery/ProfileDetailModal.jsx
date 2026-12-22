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
  Sparkles,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { calculateCompatibility } from '../../services/compatibility'
import { formatDateShort, formatINR } from '../../services/format'
import { generateMatchInsight } from '../../services/insights'
import { Avatar } from '../ui/Avatar'
import { CompatibilityRing } from '../ui/CompatibilityRing'
import { Modal } from '../ui/Modal'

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
  const insight = generateMatchInsight(currentUser, profile, comp)
  const isSaved = savedProfileIds.includes(profile.id)
  const isCompared = compareIds.includes(profile.id)
  const req = getRequestWithUser(profile.id)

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
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 p-4 rounded-2xl bg-slate-50 dark:bg-navy-card">
          <Avatar profile={profile} size={76} />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <MapPin className="w-3.5 h-3.5 text-ocean dark:text-cyan" />
                {tr(profile.locality)} (~{profile.commuteMins} {tr("min)")}
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {formatINR(profile.budgetMin)} – {formatINR(profile.budgetMax)}{tr("/mo")}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-gold bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 rounded-full">
                <Clock className="w-3 h-3" /> {tr("Email unverified (demo)")}
              </span>
              {profile.isMinor && (
                <span className="inline-flex items-center gap-1 text-xs font-bold bg-lavender/20 text-lavender px-2 py-0.5 rounded-full">
                  <ShieldAlert className="w-3 h-3" /> {tr("Guardian-Managed")}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{profileBio(profile, tr)}</p>
            <p className="text-xs text-slate-400">
              {tr("Room:")} {tr(profile.roomType)} {tr("· Target move-in:")} {formatDateShort(profile.moveInDate, locale)} {tr("· Email hidden (")}{profile.emailHint})
            </p>
          </div>
          <CompatibilityRing percentage={comp?.percentage || 0} size={86} strokeWidth={7} label={tr("Match")} />
        </div>

        <div className="habits">{profile.interests.map(tag=><span key={tag}>{tr(tag)}</span>)}</div>
        {/* Simulated AI Match Insight */}
        {insight && (
          <div className="rounded-2xl p-4 border border-lavender/35 bg-gradient-to-br from-orange-50/60 via-white to-sky-50/70 dark:from-[#1f1a2d] dark:via-navy-card dark:to-[#0f2442] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-lavender" />
                <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {tr(insight.headline)}
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-lavender/20 text-lavender">
                {tr(insight.badgeLabel)}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              {tr(insight.summary)}
            </p>
            {insight.compromises?.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {tr("Suggested compromises")}
                </p>
                {insight.compromises.map((c) => (
                  <p key={c.category} className="text-xs text-slate-600 dark:text-slate-300">
                    <strong className="text-ocean dark:text-cyan">{tr(c.category)}:</strong> {tr(c.tip)}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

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
              className={`rounded-xl p-2.5 border ${
                chk.ok
                  ? 'bg-aqua/10 border-aqua/30 text-teal-800 dark:text-aqua'
                  : 'bg-sunset/10 border-sunset/30 text-sunset'
              }`}
            >
              <p className="font-bold flex items-center gap-1">
                {chk.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                {tr(chk.label)}
              </p>
              <p className="opacity-85 mt-0.5">{tr(chk.sub)}</p>
            </div>
          ))}
        </div>

        {/* 5 Core Category Breakdown (20 pts each) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
              {tr("Daily habits (")}{comp.coreMatchesCount}{tr("/5 matched)")}
            </h4>
            <span className="text-xs font-semibold text-slate-500">{tr("20 pts per match")}</span>
          </div>
          <div className="space-y-2">
            {comp.coreBreakdown.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/80"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    {item.isMatch ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-aqua" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-fire" />
                    )}
                    {tr(item.category)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {tr("You:")} <strong>{tr(item.labelA)}</strong> · {profile.name.split(' ')[0]}: <strong>{tr(item.labelB)}</strong>
                  </p>
                </div>
                <span
                  className={`self-start sm:self-center text-xs font-bold px-3 py-1 rounded-full ${
                    item.isMatch
                      ? 'bg-aqua/15 text-teal-700 dark:text-aqua'
                      : 'bg-fire/12 text-fire'
                  }`}
                >
                  {tr(item.isMatch ? '+20 pts' : '0 pts · Discuss')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Suggested Discussion Questions */}
        {comp.suggestedQuestions.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-ocean dark:text-cyan" />
              {tr("Suggested discussion questions")}
            </h4>
            <ul className="space-y-1.5">
              {comp.suggestedQuestions.map((q) => (
                <li
                  key={q.category}
                  className="text-xs text-slate-600 dark:text-slate-300 px-3.5 py-2 rounded-xl bg-ocean/[0.06] dark:bg-cyan/[0.07]"
                >
                  <strong className="text-ocean dark:text-cyan">{tr(q.category)}:</strong> {tr(q.question)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Secondary 8 Categories */}
        <details className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4">
          <summary className="text-xs font-bold uppercase tracking-wider text-slate-500 cursor-pointer">
            {tr("Compare other preferences")}
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
            {comp.secondaryBreakdown.map((item) => (
              <div key={item.id} className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-navy-card flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{tr(item.category)}</p>
                  <p className="text-slate-500">{tr(item.labelA)} / {tr(item.labelB)}</p>
                </div>
                <span className={`font-bold shrink-0 ${item.isMatch ? 'text-teal-600 dark:text-aqua' : 'text-fire'}`}>
                  {tr(item.isMatch ? 'Match' : 'Diff')}
                </span>
              </div>
            ))}
          </div>
        </details>

        {/* Disclaimer */}
        <p className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100/80 dark:bg-navy-card p-3 rounded-xl">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-ocean dark:text-cyan" />
          <span>{tr(comp.disclaimer)}</span>
        </p>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBlock}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-sunset hover:bg-sunset/10 cursor-pointer"
            >
              <Ban className="w-3.5 h-3.5" />
              {tr("Block")}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-fire hover:bg-fire/10 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              {tr("Report")}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSaveProfile(profile.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                isSaved ? 'border-fire/40 bg-fire/10 text-fire' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border border-ocean/30 text-ocean dark:text-cyan hover:bg-ocean/10 cursor-pointer"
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
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {tr(req?.status === 'accepted' ? 'Open Chat' : req?.status === 'pending' ? 'Request Pending' : 'Send Request')}
            </button>
          </div>
        </div>

        {reportOpen && (
          <form onSubmit={handleReport} className="p-4 rounded-2xl bg-sunset/10 border border-sunset/25 space-y-2.5">
            <p className="text-xs font-bold text-sunset">{tr("Report")} {profile.name} {tr("to Moderation")}</p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
            >
              <option value="Suspicious profile details">{tr("Suspicious profile details")}</option>
              <option value="Inappropriate messages or conduct">{tr("Inappropriate messages or conduct")}</option>
              <option value="Spam / commercial broker">{tr("Spam / commercial broker")}</option>
              <option value="Under-18 safety concern">{tr("Under-18 safety concern")}</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-xl bg-sunset text-white text-xs font-bold cursor-pointer">
              {tr("Submit Report")}
            </button>
          </form>
        )}
      </div>
    </Modal>
  )
}

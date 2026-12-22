import { useLanguage } from '../i18n/useLanguage'
import { CheckCircle2, Eye, ShieldAlert, XCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatRelativeTime } from '../services/format'

export function ModerationPage() {
  const { tr, locale } = useLanguage()
  const { reports, updateReportStatus } = useApp()

  const openCount = reports.filter((r) => r.status === 'open').length
  const reviewedCount = reports.filter((r) => r.status === 'reviewed').length
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1 flex items-center gap-2.5">
          <ShieldAlert className="w-8 h-8 text-fire" />
          {tr("Reported Listings & Profiles")}
        </h1><p className="text-sm text-slate-500 mt-2">{tr("Review flagged profiles and listings.")}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="surface-card rounded-2xl p-4 text-center">
          <p className="font-display text-2xl font-extrabold text-fire">{openCount}</p>
          <p className="text-xs font-semibold text-slate-500">{tr("Open")}</p>
        </div>
        <div className="surface-card rounded-2xl p-4 text-center">
          <p className="font-display text-2xl font-extrabold text-ocean dark:text-cyan">{reviewedCount}</p>
          <p className="text-xs font-semibold text-slate-500">{tr("Reviewed")}</p>
        </div>
        <div className="surface-card rounded-2xl p-4 text-center">
          <p className="font-display text-2xl font-extrabold text-teal-600 dark:text-aqua">{resolvedCount}</p>
          <p className="text-xs font-semibold text-slate-500">{tr("Resolved")}</p>
        </div>
      </div>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
            {tr("Moderation queue is clean!")}
          </div>
        ) : (
          reports.map((rep) => (
            <div key={rep.id} className="surface-card rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {tr(rep.targetType)}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                      rep.status === 'open'
                        ? 'bg-fire/15 text-fire'
                        : rep.status === 'reviewed'
                          ? 'bg-ocean/15 text-ocean dark:text-cyan'
                          : rep.status === 'dismissed'
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            : 'bg-aqua/15 text-teal-700 dark:text-aqua'
                    }`}
                  >
                    {tr(rep.status === 'open' ? 'Pending' : rep.status)}
                  </span>
                  <span className="text-[11px] text-slate-400">{tr(formatRelativeTime(rep.createdAt, locale))}</span>
                </div>
                <h3 className="font-display font-bold text-base text-slate-900 dark:text-white">
                  {rep.targetTitle}
                </h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {tr("Reason:")} {tr(rep.reason)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {rep.id === 'rep-1' || rep.id === 'rep-2' ? tr(rep.details) : rep.details} {tr("· Reported by")} {rep.reportedBy === 'Anonymous Student' ? tr(rep.reportedBy) : rep.reportedBy}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'reviewed')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-ocean/10 text-ocean dark:text-cyan cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> {tr("Mark Reviewed")}
                </button>
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'resolved')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-aqua/15 text-teal-700 dark:text-aqua cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {tr("Resolve")}
                </button>
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'dismissed')}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" /> {tr("Dismiss")}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

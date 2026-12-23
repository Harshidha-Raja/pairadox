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
        <h1 className="display-title text-3xl sm:text-5xl mt-1 flex items-center gap-2.5" style={{ color: 'var(--text)' }}>
          <ShieldAlert className="w-8 h-8" style={{ color: 'var(--pink)' }} />
          <span>{tr("Reported")} <span className="hl">{tr("Listings")}</span> {tr("& Profiles")}</span>
        </h1>
        <p className="text-sm mt-2" style={{ color: 'var(--text-muted)' }}>{tr("Review flagged profiles and listings.")}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="paper-card p-4 text-center">
          <p className="font-display text-2xl font-extrabold" style={{ color: 'var(--pink-deep)' }}>{openCount}</p>
          <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{tr("Open")}</p>
        </div>
        <div className="paper-card p-4 text-center">
          <p className="font-display text-2xl font-extrabold" style={{ color: 'var(--yellow)' }}>{reviewedCount}</p>
          <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{tr("Reviewed")}</p>
        </div>
        <div className="paper-card p-4 text-center">
          <p className="font-display text-2xl font-extrabold" style={{ color: 'var(--pink)' }}>{resolvedCount}</p>
          <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{tr("Resolved")}</p>
        </div>
      </div>

      <div className="space-y-3">
        {reports.length === 0 ? (
          <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {tr("Moderation queue is clean!")}
          </div>
        ) : (
          reports.map((rep, idx) => (
            <div key={rep.id} className="paper-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip text-[10px] uppercase py-0.5 px-2">
                    {tr(rep.targetType)}
                  </span>
                  <span
                    className="sticker-badge text-[10px] uppercase"
                    style={{
                      '--tilt': `${((idx % 3) - 1) * 1.5}deg`,
                      background:
                        rep.status === 'open'
                          ? 'var(--pink-deep)'
                          : rep.status === 'reviewed'
                            ? 'var(--yellow)'
                            : rep.status === 'dismissed'
                              ? 'var(--surface-2)'
                              : 'var(--pink)',
                      color:
                        rep.status === 'open'
                          ? 'var(--cream)'
                          : rep.status === 'dismissed'
                            ? 'var(--text-muted)'
                            : 'var(--ink)',
                    }}
                  >
                    {tr(rep.status === 'open' ? 'Pending' : rep.status)}
                  </span>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>{tr(formatRelativeTime(rep.createdAt, locale))}</span>
                </div>
                <h3 className="font-display font-extrabold text-base" style={{ color: 'var(--text)' }}>
                  {rep.targetTitle}
                </h3>
                <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>
                  {tr("Reason:")} {tr(rep.reason)}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {rep.id === 'rep-1' || rep.id === 'rep-2' ? tr(rep.details) : rep.details} {tr("· Reported by")} {rep.reportedBy === 'Anonymous Student' ? tr(rep.reportedBy) : rep.reportedBy}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'reviewed')}
                  className="btn-outline px-3 py-1.5 text-xs cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" style={{ color: 'var(--yellow)' }} /> {tr("Mark Reviewed")}
                </button>
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'resolved')}
                  className="btn-seal px-3 py-1.5 text-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> {tr("Resolve")}
                </button>
                <button
                  type="button"
                  onClick={() => updateReportStatus(rep.id, 'dismissed')}
                  className="btn-outline px-3 py-1.5 text-xs cursor-pointer"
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

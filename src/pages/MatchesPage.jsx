import { GenderFilter } from '../components/discovery/GenderFilter'
import { useLanguage } from '../i18n/useLanguage'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, Lock, Phone, RefreshCw, Sparkles, UserPlus, Users } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import {
  fetchContactsForUsers,
  fetchMyConnections,
  fetchOtherProfiles,
  getFriendlyConnectionError,
  sendConnectionRequest,
} from '../lib/connections'
import { formatStickerLabel, rankMatches } from '../lib/matching'

export function MatchesPage() {
  const { tr } = useLanguage()
  const { navigate, showToast } = useApp()
  const { user, profile, profileLoading } = useAuth()
  const userId = user?.id

  const [gender, setGender] = useState('mixed')
  const [candidates, setCandidates] = useState([])
  const [connections, setConnections] = useState([])
  const [contactsByUser, setContactsByUser] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [connectionsNotice, setConnectionsNotice] = useState('')
  const [sendingTo, setSendingTo] = useState(null)

  const loadData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')
    setConnectionsNotice('')

    const profilesRes = await fetchOtherProfiles(userId)
    if (profilesRes.error) {
      setError(getFriendlyConnectionError(profilesRes.error))
      setLoading(false)
      return
    }
    setCandidates(profilesRes.data || [])

    const connRes = await fetchMyConnections(userId)
    if (connRes.error) {
      setConnectionsNotice(getFriendlyConnectionError(connRes.error))
      setConnections([])
      setContactsByUser({})
      setLoading(false)
      return
    }

    const connList = connRes.data || []
    setConnections(connList)

    const acceptedPeerIds = connList
      .filter((c) => c.status === 'accepted')
      .map((c) => (c.requester === userId ? c.receiver : c.requester))

    if (acceptedPeerIds.length > 0) {
      const contactsRes = await fetchContactsForUsers(acceptedPeerIds)
      if (!contactsRes.error && contactsRes.data) {
        const map = {}
        for (const row of contactsRes.data) {
          map[row.user_id] = row.phone
        }
        setContactsByUser(map)
      }
    } else {
      setContactsByUser({})
    }

    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let active = true
    ;(async () => {
      if (active) await loadData()
    })()
    return () => { active = false }
  }, [userId, loadData])

  const ranked = useMemo(
    () => rankMatches(profile, candidates.filter(person => gender === 'mixed' || person.gender === gender)),
    [profile, candidates, gender]
  )

  const getConnectionWith = (otherId) =>
    connections.find(
      (c) =>
        (c.requester === user?.id && c.receiver === otherId) ||
        (c.receiver === user?.id && c.requester === otherId)
    ) || null

  const handleConnect = async (receiverId, name) => {
    if (!user?.id) return
    setSendingTo(receiverId)
    const { data, error: reqError } = await sendConnectionRequest({
      requesterId: user.id,
      receiverId,
    })
    setSendingTo(null)

    if (reqError) {
      showToast(getFriendlyConnectionError(reqError), 'warning')
      return
    }

    setConnections((prev) => [data, ...prev])
    showToast(`Connect request sent to ${name}!`, 'success')
  }

  const myStickerCount = profile?.stickers?.length || 0

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            {tr("Matches")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {tr("Ranked by shared stickers divided by the larger sticker count. Phone numbers stay hidden until you both accept.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            {tr("Requests")}
          </button>
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {tr("Edit stickers (")}{tr(myStickerCount)})
          </button>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={tr("Refresh matches")}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex"><GenderFilter value={gender} onChange={setGender} /></div>
      {!profileLoading && myStickerCount === 0 && (
        <div className="rounded-2xl p-4 bg-ocean/10 border border-ocean/25 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-800 dark:text-slate-100">
          <span>
            {tr("You haven't added any stickers yet — pick a few on the sticker board so we can calculate your match scores.")}
          </span>
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="px-3.5 py-2 rounded-xl font-bold btn-fire cursor-pointer"
          >
            {tr("Open sticker board")}
          </button>
        </div>
      )}

      {connectionsNotice && (
        <div role="alert" className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-300/60 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{tr(connectionsNotice)}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-2xl p-4 bg-sunset/12 border border-sunset/30 text-xs font-semibold text-sunset flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tr(error)}</span>
        </div>
      )}

      {loading || profileLoading ? (
        <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
          {tr("Loading student matches…")}
        </div>
      ) : !ranked.length && gender !== 'mixed' ? (
        <p role="status">{tr('No matches for this gender. Choose Mixed to see everyone, including students who have not shared their gender.')}</p>
      ) : ranked.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center space-y-3">
          <Users className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {tr("No other student profiles yet")}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {tr("Create 2 or 3 real SRM student accounts (or add demo profiles in Supabase) with different stickers to see ranked matches here.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ranked.map(({ profile: candidate, match }) => {
            const conn = getConnectionWith(candidate.id)
            const isIncoming = conn && conn.receiver === user?.id
            const isAccepted = conn?.status === 'accepted'
            const phone = isAccepted ? contactsByUser[candidate.id] : null

            return (
              <article
                key={candidate.id}
                className="surface-card rounded-3xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {candidate.avatar_url && (
                      <img
                        src={candidate.avatar_url}
                        alt={candidate.display_name || tr('Student')}
                        className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-extrabold text-slate-900 dark:text-white truncate">
                        {candidate.display_name || tr('Student')}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {match.theirStickers.length} {tr("sticker")}{tr(match.theirStickers.length === 1 ? '' : 's')} {tr("picked")}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-3 py-1 rounded-full text-sm font-extrabold ${
                      match.dealbreaker
                        ? 'bg-sunset/15 text-sunset'
                        : match.score >= 60
                          ? 'bg-aqua/20 text-teal-800 dark:text-aqua'
                          : 'bg-ocean/12 text-ocean dark:text-cyan'
                    }`}
                  >
                    {match.score}%
                  </span>
                </div>

                {candidate.languages?.length > 0 && (
                  <div className="language-choices" role="group" aria-label={tr('Spoken languages')}>
                    {candidate.languages.map(language => <span key={language}>{tr(language)}</span>)}
                  </div>
                )}

                {match.dealbreaker && (
                  <p className="text-xs font-semibold text-sunset bg-sunset/10 rounded-xl px-3 py-2">
                    {tr("Dealbreaker:")} {tr(match.dealbreakerReason)}
                  </p>
                )}

                {!match.dealbreaker && match.mustHaveConflicts.length > 0 && (
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-gold bg-amber-100/70 dark:bg-amber-900/25 rounded-xl px-3 py-2">
                    {tr("Must-have difference:")} {match.mustHaveConflicts.map(tr).join(', ')}
                  </p>
                )}

                {candidate.note && (
                  <p className="text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-navy-card rounded-2xl p-3 border border-slate-200/70 dark:border-slate-700">
                    &ldquo;{candidate.note}&rdquo;
                  </p>
                )}

                {match.sharedStickers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-ocean dark:text-cyan">
                      {tr("Why you match")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {match.sharedStickers.map((sticker) => (
                        <span
                          key={sticker.key}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-aqua/15 text-teal-800 dark:text-aqua border border-aqua/30"
                        >
                          {formatStickerLabel(sticker).split(': ').map(tr).join(': ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {match.theirStickers.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {tr("Their stickers")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {match.theirStickers.map((sticker) => (
                        <span
                          key={sticker.key}
                          className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-navy-card text-slate-600 dark:text-slate-300"
                        >
                          {formatStickerLabel(sticker).split(': ').map(tr).join(': ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  {isAccepted ? (
                    <div className="rounded-xl p-2.5 bg-aqua/15 border border-aqua/30 text-xs flex items-center gap-2 text-teal-800 dark:text-aqua">
                      <Phone className="w-4 h-4 shrink-0" />
                      <span className="font-semibold">
                        {tr(phone ? phone : 'Connected — no phone saved yet')}
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      {tr("Contact hidden until you both agree")}
                    </p>
                  )}

                  {!conn && (
                    <button
                      type="button"
                      disabled={sendingTo === candidate.id || Boolean(connectionsNotice)}
                      onClick={() => handleConnect(candidate.id, candidate.display_name || 'this student')}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer disabled:opacity-50"
                    >
                      <UserPlus className="w-4 h-4" />
                      {tr(sendingTo === candidate.id ? 'Sending…' : 'Connect')}
                    </button>
                  )}

                  {conn?.status === 'pending' && !isIncoming && (
                    <div className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold bg-ocean/10 text-ocean dark:text-cyan">
                      <Clock className="w-4 h-4" />
                      {tr("Request sent")}
                    </div>
                  )}

                  {conn?.status === 'pending' && isIncoming && (
                    <button
                      type="button"
                      onClick={() => navigate('requests')}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer"
                    >
                      {tr("Respond to request")}
                    </button>
                  )}

                  {conn?.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => navigate('messages', { thread: conn.id })}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold btn-water cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {tr("Connected · Chat")}
                    </button>
                  )}

                  {conn?.status === 'declined' && (
                    <p className="text-center text-xs font-semibold text-slate-400 py-1">
                      {tr("Request declined")}
                    </p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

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
import { stickersToQuizState } from '../lib/stickerSync'
import { StickerStrip } from '../components/ui/StickerStrip'
import { ProfileDetailModal } from '../components/discovery/ProfileDetailModal'

function toModalProfile(row) {
  if (!row) return null
  const quiz = stickersToQuizState(row.stickers)
  const name = row.display_name || 'Student'
  const photos = row.photos?.length ? row.photos : row.avatar_url ? [row.avatar_url] : []
  return {
    id: row.id,
    name,
    photoUrl: row.avatar_url || '',
    photos,
    bio: row.note || '',
    course: row.languages?.length ? row.languages.join(', ') : 'SRM Student',
    locality: row.gender ? (row.gender === 'male' ? 'Male student' : row.gender === 'female' ? 'Female student' : 'SRM student') : 'SRM student',
    commuteMins: null,
    budgetMin: undefined,
    budgetMax: undefined,
    moveInDate: '',
    interests: row.languages || [],
    lifestyle: quiz.lifestyle,
    importance: quiz.importance,
    avatar: { bg: '#FFE0EB', ring: '#ff3b6b', skin: '#D49A6A', hair: '#1E293B', shirt: '#ff3b6b' },
  }
}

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
  const [selectedMatch, setSelectedMatch] = useState(null)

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
          <h1 className="display-title text-4xl sm:text-5xl" style={{ color: 'var(--text)' }}>
            {tr("Your")} <span className="hl">{tr("Matches")}</span>
          </h1>
          <span className="hand-note inline-flex items-center gap-1 text-lg mt-1">
            {tr("sorted by shared stickers")}
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none" aria-hidden="true">
              <path d="M1 3C6 1 12 2 18 9M18 9L14 10M18 9L16.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {tr("Ranked by shared stickers divided by the larger sticker count. Phone numbers stay hidden until you both accept.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="btn-outline px-4 py-2 text-xs cursor-pointer"
          >
            <Users className="w-4 h-4" />
            {tr("Requests")}
          </button>
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="btn-seal px-4 py-2 text-xs cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {tr("Edit stickers (")}{tr(myStickerCount)})
          </button>
          <button
            type="button"
            onClick={loadData}
            className="btn-outline p-2 text-xs cursor-pointer"
            aria-label={tr("Refresh matches")}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex"><GenderFilter value={gender} onChange={setGender} /></div>
      {!profileLoading && myStickerCount === 0 && (
        <div
          className="rounded-2xl p-4 border-2 flex flex-wrap items-center justify-between gap-3 text-xs"
          style={{
            background: 'var(--pink-soft)',
            borderColor: 'var(--pink)',
            color: 'var(--text)',
          }}
        >
          <span>
            {tr("You haven't added any stickers yet — pick a few on the sticker board so we can calculate your match scores.")}
          </span>
          <button
            type="button"
            onClick={() => navigate('quiz')}
            className="btn-seal px-3.5 py-2 text-xs cursor-pointer"
          >
            {tr("Open sticker board")}
          </button>
        </div>
      )}

      {connectionsNotice && (
        <div
          role="alert"
          className="rounded-2xl p-4 border-2 text-xs font-semibold flex items-start gap-2.5"
          style={{
            background: 'var(--yellow-soft)',
            borderColor: 'var(--yellow)',
            color: 'var(--text)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--yellow)' }} />
          <span>{tr(connectionsNotice)}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl p-4 border-2 text-xs font-semibold flex items-center gap-2"
          style={{
            background: 'var(--pink-soft)',
            borderColor: 'var(--pink-deep)',
            color: 'var(--pink-deep)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tr(error)}</span>
        </div>
      )}

      {loading || profileLoading ? (
        <div className="paper-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          {tr("Loading student matches…")}
        </div>
      ) : !ranked.length && gender !== 'mixed' ? (
        <p role="status">{tr('No matches for this gender. Choose Mixed to see everyone, including students who have not shared their gender.')}</p>
      ) : ranked.length === 0 ? (
        <div className="paper-card p-12 text-center space-y-3">
          <Users className="w-10 h-10 mx-auto" style={{ color: 'var(--text-muted)' }} />
          <h2 className="font-display text-xl font-extrabold" style={{ color: 'var(--text)' }}>
            {tr("No other student profiles yet")}
          </h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
            {tr("Create 2 or 3 real SRM student accounts (or add demo profiles in Supabase) with different stickers to see ranked matches here.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ranked.map(({ profile: candidate, match }, idx) => {
            const conn = getConnectionWith(candidate.id)
            const isIncoming = conn && conn.receiver === user?.id
            const isAccepted = conn?.status === 'accepted'
            const phone = isAccepted ? contactsByUser[candidate.id] : null
            const scoreTilt = `${((idx % 3) - 1) * 2 - 2}deg`

            return (
              <article
                key={candidate.id}
                onClick={(e) => {
                  if (!e.target.closest('button, a')) setSelectedMatch({ candidate, match })
                }}
                className="paper-card p-5 flex flex-col gap-4 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {candidate.avatar_url && (
                      <img
                        src={candidate.avatar_url}
                        alt={candidate.display_name || tr('Student')}
                        className="w-11 h-11 rounded-full object-cover shrink-0 border-2"
                        style={{ borderColor: 'var(--line)' }}
                      />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-extrabold truncate" style={{ color: 'var(--text)' }}>
                        {candidate.display_name || tr('Student')}
                      </h2>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {match.theirStickers.length} {tr("sticker")}{tr(match.theirStickers.length === 1 ? '' : 's')} {tr("picked")}
                      </p>
                    </div>
                  </div>
                  <span
                    className="score-badge shrink-0"
                    style={{
                      '--tilt': scoreTilt,
                      background: match.dealbreaker ? 'var(--pink-deep)' : 'var(--yellow)',
                      color: match.dealbreaker ? 'var(--cream)' : 'var(--ink)',
                    }}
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
                  <p
                    className="text-xs font-semibold rounded-xl px-3 py-2 border"
                    style={{
                      background: 'var(--pink-soft)',
                      borderColor: 'var(--pink-deep)',
                      color: 'var(--pink-deep)',
                    }}
                  >
                    {tr("Dealbreaker:")} {tr(match.dealbreakerReason)}
                  </p>
                )}

                {!match.dealbreaker && match.mustHaveConflicts.length > 0 && (
                  <p
                    className="text-[11px] font-semibold rounded-xl px-3 py-2 border"
                    style={{
                      background: 'var(--yellow-soft)',
                      borderColor: 'var(--yellow)',
                      color: 'var(--text)',
                    }}
                  >
                    {tr("Must-have difference:")} {match.mustHaveConflicts.map(tr).join(', ')}
                  </p>
                )}

                {candidate.note && (
                  <p
                    className="text-xs rounded-2xl p-3 border"
                    style={{
                      background: 'var(--surface-2)',
                      borderColor: 'var(--line)',
                      color: 'var(--text)',
                    }}
                  >
                    &ldquo;{candidate.note}&rdquo;
                  </p>
                )}

                {match.theirStickers.length > 0 && (() => {
                  const sharedKeys = new Set(match.sharedStickers.map((s) => s.key))
                  const stickerItems = match.theirStickers.map((sticker) => ({
                    questionId: sticker.questionId,
                    value: sticker.value,
                    label: formatStickerLabel(sticker).split(': ').map(tr).join(': '),
                    shared: sharedKeys.has(sticker.key),
                  }))
                  return <StickerStrip items={stickerItems} max={5} />
                })()}

                <div className="mt-auto pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--line)' }}>
                  {isAccepted ? (
                    <div
                      className="rounded-xl p-2.5 border text-xs flex items-center gap-2 font-semibold"
                      style={{
                        background: 'var(--pink-soft)',
                        borderColor: 'var(--pink)',
                        color: 'var(--text)',
                      }}
                    >
                      <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--pink)' }} />
                      <span>
                        {tr(phone ? phone : 'Connected — no phone saved yet')}
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11px] flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      {tr("Contact hidden until you both agree")}
                    </p>
                  )}

                  {!conn && (
                    <button
                      type="button"
                      disabled={sendingTo === candidate.id || Boolean(connectionsNotice)}
                      onClick={() => handleConnect(candidate.id, candidate.display_name || 'this student')}
                      className="btn-seal w-full py-2.5 text-xs cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      {tr(sendingTo === candidate.id ? 'Sending…' : 'Connect')}
                    </button>
                  )}

                  {conn?.status === 'pending' && !isIncoming && (
                    <div
                      className="sticker-badge w-full justify-center py-2"
                      style={{
                        '--tilt': '-1deg',
                        background: 'var(--yellow-soft)',
                        color: 'var(--text)',
                        borderColor: 'var(--cream)',
                      }}
                    >
                      <Clock className="w-4 h-4" style={{ color: 'var(--yellow)' }} />
                      {tr("Request sent")}
                    </div>
                  )}

                  {conn?.status === 'pending' && isIncoming && (
                    <button
                      type="button"
                      onClick={() => navigate('requests')}
                      className="btn-seal w-full py-2.5 text-xs cursor-pointer"
                    >
                      {tr("Respond to request")}
                    </button>
                  )}

                  {conn?.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => navigate('messages', { thread: conn.id })}
                      className="btn-seal w-full py-2 text-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {tr("Connected · Chat")}
                    </button>
                  )}

                  {conn?.status === 'declined' && (
                    <p className="text-center text-xs font-semibold py-1" style={{ color: 'var(--text-muted)' }}>
                      {tr("Request declined")}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedMatch({ candidate, match })}
                    className="btn-outline w-full py-2 text-xs cursor-pointer"
                  >
                    {tr("View full profile")}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {selectedMatch && (() => {
        const selectedConn = getConnectionWith(selectedMatch.candidate.id)
        const selectedAccepted = selectedConn?.status === 'accepted'
        const selectedPhone = selectedAccepted ? contactsByUser[selectedMatch.candidate.id] || null : null
        return (
          <ProfileDetailModal
            profile={toModalProfile(selectedMatch.candidate)}
            viewerOverride={toModalProfile(profile)}
            scoreOverride={selectedMatch.match.score}
            connectionOverride={selectedConn}
            unlockedPhone={selectedPhone}
            onConnectOverride={handleConnect}
            onClose={() => setSelectedMatch(null)}
          />
        )
      })()}
    </div>
  )
}

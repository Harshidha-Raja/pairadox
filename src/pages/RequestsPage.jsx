import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Check, CheckCircle2, Clock, Lock, Phone, RefreshCw, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import {
  fetchContactsForUsers,
  fetchMyConnections,
  fetchOtherProfiles,
  getFriendlyConnectionError,
  respondToConnection,
} from '../lib/connections'

export function RequestsPage() {
  const { navigate, showToast } = useApp()
  const { user } = useAuth()
  const userId = user?.id

  const [connections, setConnections] = useState([])
  const [profilesById, setProfilesById] = useState({})
  const [contactsByUser, setContactsByUser] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const loadData = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError('')

    const [connRes, profRes] = await Promise.all([
      fetchMyConnections(userId),
      fetchOtherProfiles(userId),
    ])

    if (connRes.error) {
      setError(getFriendlyConnectionError(connRes.error))
      setLoading(false)
      return
    }

    const connList = connRes.data || []
    setConnections(connList)

    const pMap = {}
    for (const p of profRes.data || []) {
      pMap[p.id] = p
    }
    setProfilesById(pMap)

    const acceptedPeerIds = connList
      .filter((c) => c.status === 'accepted')
      .map((c) => (c.requester === userId ? c.receiver : c.requester))

    if (acceptedPeerIds.length > 0) {
      const contactsRes = await fetchContactsForUsers(acceptedPeerIds)
      if (!contactsRes.error && contactsRes.data) {
        const cMap = {}
        for (const row of contactsRes.data) {
          cMap[row.user_id] = row.phone
        }
        setContactsByUser(cMap)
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

  const handleRespond = async (connectionId, status, otherUserId) => {
    setBusyId(connectionId)
    const { data, error: updateError } = await respondToConnection({
      connectionId,
      status,
    })
    setBusyId(null)

    if (updateError) {
      showToast(getFriendlyConnectionError(updateError), 'warning')
      return
    }

    setConnections((prev) => prev.map((c) => (c.id === connectionId ? data : c)))

    if (status === 'accepted') {
      const contactsRes = await fetchContactsForUsers([otherUserId])
      if (!contactsRes.error && contactsRes.data?.length) {
        setContactsByUser((prev) => ({
          ...prev,
          [otherUserId]: contactsRes.data[0].phone,
        }))
      }
      showToast('Connection accepted! Contact details are now unlocked.', 'success')
    } else {
      showToast('Request declined.', 'info')
    }
  }

  const incoming = connections.filter((c) => c.receiver === user?.id && c.status === 'pending')
  const accepted = connections.filter((c) => c.status === 'accepted')
  const outgoing = connections.filter((c) => c.requester === user?.id && c.status !== 'accepted')

  const getPeerName = (id) => profilesById[id]?.display_name || 'Student'

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Connect Requests
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Phone numbers stay private until both students accept.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate('matches')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer"
          >
            Back to Matches
          </button>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Refresh requests"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl p-4 bg-sunset/12 border border-sunset/30 text-xs font-semibold text-sunset flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="surface-card rounded-3xl p-10 text-center text-sm text-slate-500">
          Loading requests…
        </div>
      ) : (
        <>
          {/* Incoming Pending Requests */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Incoming ({incoming.length})
            </h2>
            {incoming.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-500">
                No pending requests right now.
              </div>
            ) : (
              <div className="space-y-3">
                {incoming.map((conn) => (
                  <div
                    key={conn.id}
                    className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {getPeerName(conn.requester)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        Contact hidden until you both agree
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === conn.id}
                        onClick={() => handleRespond(conn.id, 'accepted', conn.requester)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer disabled:opacity-50"
                      >
                        <Check className="w-4 h-4" />
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === conn.id}
                        onClick={() => handleRespond(conn.id, 'declined', conn.requester)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50"
                      >
                        <X className="w-4 h-4" />
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Accepted Connections */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Accepted Connections ({accepted.length})
            </h2>
            {accepted.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-500">
                Accepted matches will unlock phone numbers here.
              </div>
            ) : (
              <div className="space-y-3">
                {accepted.map((conn) => {
                  const otherId = conn.requester === user?.id ? conn.receiver : conn.requester
                  const phone = contactsByUser[otherId]
                  return (
                    <div
                      key={conn.id}
                      className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          {getPeerName(otherId)}
                          <CheckCircle2 className="w-4 h-4 text-aqua" />
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Both students accepted
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-aqua/15 border border-aqua/30 text-xs font-bold text-teal-800 dark:text-aqua">
                          <Phone className="w-4 h-4" />
                          {phone || 'No phone saved yet'}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('messages', { thread: conn.id })}
                          className="px-4 py-2 rounded-xl text-xs font-bold btn-water cursor-pointer"
                        >
                          Chat
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Outgoing Requests */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Sent ({outgoing.length})
            </h2>
            {outgoing.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-sm text-slate-500">
                You haven&apos;t sent any requests yet.
              </div>
            ) : (
              <div className="space-y-3">
                {outgoing.map((conn) => (
                  <div
                    key={conn.id}
                    className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {getPeerName(conn.receiver)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        Contact hidden until you both agree
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean dark:text-cyan">
                      <Clock className="w-3.5 h-3.5" />
                      {conn.status === 'pending' ? 'Pending' : 'Declined'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

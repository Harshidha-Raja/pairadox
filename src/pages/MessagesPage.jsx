import { useLanguage } from '../i18n/useLanguage'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Lock, MessageSquare, RefreshCw, Search, Send, UserRound } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  fetchMyConnections,
  fetchOtherProfiles,
  getFriendlyConnectionError,
} from '../lib/connections'
import {
  fetchMessagesForConnection,
  getFriendlyMessageError,
  sendChatMessage,
} from '../lib/messages'
import { formatClockTime } from '../services/format'

export function MessagesPage() {
  const { tr, locale } = useLanguage()
  const { navigate, showToast, thread } = useApp()
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [connections, setConnections] = useState([])
  const [profilesById, setProfilesById] = useState({})
  const [activeConnectionId, setActiveConnectionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    if (!userId) return
    setLoadingList(true)
    setError('')

    const [connRes, profRes] = await Promise.all([
      fetchMyConnections(userId),
      fetchOtherProfiles(userId),
    ])

    if (connRes.error) {
      setError(getFriendlyConnectionError(connRes.error))
      setLoadingList(false)
      return
    }

    const accepted = (connRes.data || []).filter((c) => c.status === 'accepted')
    setConnections(accepted)

    const pMap = {}
    for (const p of profRes.data || []) {
      pMap[p.id] = p
    }
    setProfilesById(pMap)

    if (accepted.length > 0) {
      const requestedMatch = thread
        ? accepted.find(
            (c) =>
              c.id === thread ||
              c.requester === thread ||
              c.receiver === thread
          )
        : null
      setActiveConnectionId((prev) => {
        if (requestedMatch) return requestedMatch.id
        if (prev && accepted.some((c) => c.id === prev)) return prev
        return accepted[0].id
      })
    } else {
      setActiveConnectionId(null)
    }

    setLoadingList(false)
  }, [userId, thread])

  useEffect(() => {
    if (!userId) return
    let active = true
    ;(async () => {
      if (active) await loadConversations()
    })()
    return () => { active = false }
  }, [userId, loadConversations])

  // Load messages for the selected connection and subscribe to live inserts via Realtime.
  useEffect(() => {
    if (!activeConnectionId || !isSupabaseConfigured || !supabase) return

    let active = true
    ;(async () => {
      setLoadingMessages(true)
      const { data, error: msgError } = await fetchMessagesForConnection(activeConnectionId)
      if (!active) return
      if (msgError) {
        setError(getFriendlyMessageError(msgError))
      } else {
        setError('')
        setMessages(data || [])
      }
      setLoadingMessages(false)
    })()

    const channel = supabase
      .channel(`chat-${activeConnectionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `connection_id=eq.${activeConnectionId}`,
        },
        (payload) => {
          const row = payload.new
          if (!row) return
          setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]))
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [activeConnectionId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length])

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return connections
      .map((conn) => {
        const peerId = conn.requester === userId ? conn.receiver : conn.requester
        return {
          conn,
          peerId,
          peer: profilesById[peerId] || { id: peerId, display_name: 'SRM Student', avatar_url: null },
        }
      })
      .filter((item) =>
        !q || (item.peer.display_name || '').toLowerCase().includes(q)
      )
  }, [connections, profilesById, userId, search])

  const activeItem = filteredConversations.find((i) => i.conn.id === activeConnectionId)
    || (activeConnectionId
      ? (() => {
          const conn = connections.find((c) => c.id === activeConnectionId)
          if (!conn) return null
          const peerId = conn.requester === userId ? conn.receiver : conn.requester
          return {
            conn,
            peerId,
            peer: profilesById[peerId] || { id: peerId, display_name: 'SRM Student', avatar_url: null },
          }
        })()
      : null)

  const handleSend = async (e) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body || !activeConnectionId || !userId || sending) return

    setSending(true)
    const { data, error: sendError } = await sendChatMessage({
      connectionId: activeConnectionId,
      senderId: userId,
      body,
    })
    setSending(false)

    if (sendError) {
      showToast(getFriendlyMessageError(sendError), 'warning')
      return
    }

    setDraft('')
    setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]))
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
            {tr("Live Chat")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {tr("Real-time messages with students you've mutually connected with.")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {tr("Requests")}
          </button>
          <button
            type="button"
            onClick={loadConversations}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label={tr("Refresh conversations")}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-300/60 dark:border-amber-700 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{tr(error)}</span>
        </div>
      )}

      <div className="surface-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
        {/* Connected students sidebar */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 flex flex-col">
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr("Search connected students…")}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
            {loadingList ? (
              <p className="p-6 text-center text-xs text-slate-500">{tr("Loading connections…")}</p>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 space-y-3">
                <Lock className="w-6 h-6 mx-auto opacity-40" />
                <p>{tr("Chat unlocks after you and another student both accept a connect request.")}</p>
                <button
                  type="button"
                  onClick={() => navigate('matches')}
                  className="px-4 py-2 rounded-xl font-bold btn-water cursor-pointer"
                >
                  {tr("Browse Matches")}
                </button>
              </div>
            ) : (
              filteredConversations.map(({ conn, peer }) => {
                const active = conn.id === activeConnectionId
                return (
                  <button
                    key={conn.id}
                    type="button"
                    onClick={() => setActiveConnectionId(conn.id)}
                    className={`w-full text-left p-4 flex items-center gap-3 transition-colors cursor-pointer ${
                      active ? 'bg-ocean/10 dark:bg-cyan/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    {peer.avatar_url ? (
                      <img
                        src={peer.avatar_url}
                        alt={peer.display_name || tr('Student')}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-ocean/15 text-ocean dark:text-cyan flex items-center justify-center shrink-0">
                        <UserRound className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {peer.display_name || tr('SRM Student')}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {tr("Connected · Live chat")}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Active chat thread */}
        <div className="lg:col-span-8 flex flex-col">
          {!activeItem ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-400 gap-2">
              <MessageSquare className="w-10 h-10 opacity-40" />
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {tr("Select a connected student to start chatting")}
              </p>
              <p className="text-xs max-w-sm">
                {tr("Messages appear in real time for both of you as soon as you hit Send.")}
              </p>
            </div>
          ) : (
            <>
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                {activeItem.peer.avatar_url ? (
                  <img
                    src={activeItem.peer.avatar_url}
                    alt={activeItem.peer.display_name || tr('Student')}
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-ocean/15 text-ocean dark:text-cyan flex items-center justify-center shrink-0">
                    <UserRound className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    {activeItem.peer.display_name || tr('SRM Student')}
                  </p>
                  <p className="text-[11px] text-teal-600 dark:text-aqua font-semibold">
                    {tr("Live Supabase chat")}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50 dark:bg-navy/30 max-h-[420px]">
                {loadingMessages ? (
                  <p className="text-center text-xs text-slate-500 py-8">{tr("Loading messages…")}</p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">
                    {tr("No messages yet — say hi to")} {activeItem.peer.display_name || tr('your match')}!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender_id === userId
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                            isMe
                              ? 'bg-ocean text-white rounded-br-md'
                              : 'bg-white dark:bg-navy-card text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700 rounded-bl-md'
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {formatClockTime(m.created_at, locale)}
                        </span>
                      </div>
                    )
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={handleSend} className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={1000}
                  value={draft}
                  disabled={sending || Boolean(error)}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={tr(`Message ${activeItem.peer.display_name || tr('your match')}...`)}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || Boolean(error)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  {tr(sending ? 'Sending…' : 'Send')}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

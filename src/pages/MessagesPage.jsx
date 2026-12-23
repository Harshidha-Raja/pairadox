import { useLanguage } from '../i18n/useLanguage'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowLeft, Lock, MessageSquare, RefreshCw, Search, Send, UserRound } from 'lucide-react'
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
  const [mobileShowChat, setMobileShowChat] = useState(() => Boolean(thread))
  const [messages, setMessages] = useState([])
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesListRef = useRef(null)
  const chatBoxRef = useRef(null)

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
      if (requestedMatch) {
        setMobileShowChat(true)
        requestAnimationFrame(() => {
          chatBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        })
      }
    } else {
      setActiveConnectionId(null)
      setMobileShowChat(false)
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
    const el = messagesListRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages.length, activeConnectionId])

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
          <h1 className="display-title text-4xl sm:text-5xl mt-1" style={{ color: 'var(--text)' }}>
            {tr("Live")} <span className="hl">{tr("Chat")}</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {tr("Real-time messages with students you've mutually connected with.")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="btn-outline px-4 py-2 text-xs cursor-pointer"
          >
            {tr("Requests")}
          </button>
          <button
            type="button"
            onClick={loadConversations}
            className="btn-outline p-2 cursor-pointer"
            aria-label={tr("Refresh conversations")}
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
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
          <span>{tr(error)}</span>
        </div>
      )}

      <div ref={chatBoxRef} className="paper-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[500px]">
        {/* Connected students sidebar (hidden on mobile while a chat thread is open) */}
        <div
          className={`${mobileShowChat && activeItem ? 'hidden lg:flex' : 'flex'} lg:col-span-4 border-b lg:border-b-0 lg:border-r flex-col`}
          style={{ borderColor: 'var(--line)' }}
        >
          <div className="p-3.5 border-b" style={{ borderColor: 'var(--line)' }}>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr("Search connected students…")}
                className="w-full pl-9 pr-3 py-2 rounded-xl border-2 text-xs"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y" style={{ borderColor: 'var(--line)' }}>
            {loadingList ? (
              <p className="p-6 text-center text-xs" style={{ color: 'var(--text-muted)' }}>{tr("Loading connections…")}</p>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs space-y-3" style={{ color: 'var(--text-muted)' }}>
                <Lock className="w-6 h-6 mx-auto opacity-40" />
                <p>{tr("Chat unlocks after you and another student both accept a connect request.")}</p>
                <button
                  type="button"
                  onClick={() => navigate('matches')}
                  className="btn-seal px-4 py-2 text-xs cursor-pointer"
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
                    onClick={() => {
                      setActiveConnectionId(conn.id)
                      setMobileShowChat(true)
                    }}
                    className="w-full text-left p-4 flex items-center gap-3 transition-colors cursor-pointer"
                    style={active ? { background: 'var(--pink-soft)' } : undefined}
                  >
                    {peer.avatar_url ? (
                      <img
                        src={peer.avatar_url}
                        alt={peer.display_name || tr('Student')}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border-2"
                        style={{ borderColor: 'var(--line)' }}
                      />
                    ) : (
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: 'var(--pink-soft)', color: 'var(--pink)' }}
                      >
                        <UserRound className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>
                        {peer.display_name || tr('SRM Student')}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {tr("Connected · Live chat")}
                      </p>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Active chat thread (shown fullscreen inside the card on mobile when selected) */}
        <div className={`${mobileShowChat && activeItem ? 'flex' : 'hidden lg:flex'} lg:col-span-8 flex-col`}>
          {!activeItem ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-2" style={{ color: 'var(--text-muted)' }}>
              <MessageSquare className="w-10 h-10 opacity-40" />
              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                {tr("Select a connected student to start chatting")}
              </p>
              <p className="text-xs max-w-sm">
                {tr("Messages appear in real time for both of you as soon as you hit Send.")}
              </p>
            </div>
          ) : (
            <>
              <div className="px-4 sm:px-5 py-3.5 border-b flex items-center gap-3" style={{ borderColor: 'var(--line)' }}>
                <button
                  type="button"
                  onClick={() => setMobileShowChat(false)}
                  aria-label={tr("Back to chats")}
                  className="lg:hidden btn-outline p-2 rounded-full cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                {activeItem.peer.avatar_url ? (
                  <img
                    src={activeItem.peer.avatar_url}
                    alt={activeItem.peer.display_name || tr('Student')}
                    className="w-10 h-10 rounded-full object-cover shrink-0 border-2"
                    style={{ borderColor: 'var(--line)' }}
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--pink-soft)', color: 'var(--pink)' }}
                  >
                    <UserRound className="w-5 h-5" />
                  </div>
                )}
                <div>
                  <p className="font-display font-extrabold text-sm" style={{ color: 'var(--text)' }}>
                    {activeItem.peer.display_name || tr('SRM Student')}
                  </p>
                  <p className="text-[11px] font-semibold" style={{ color: 'var(--pink)' }}>
                    {tr("Live Supabase chat")}
                  </p>
                </div>
              </div>

              <div ref={messagesListRef} className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[420px]" style={{ background: 'var(--surface-2)' }}>
                {loadingMessages ? (
                  <p className="text-center text-xs py-8" style={{ color: 'var(--text-muted)' }}>{tr("Loading messages…")}</p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-xs py-8" style={{ color: 'var(--text-muted)' }}>
                    {tr("No messages yet — say hi to")} {activeItem.peer.display_name || tr('your match')}!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMe = m.sender_id === userId
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words border-2 ${
                            isMe ? 'rounded-br-md font-semibold' : 'rounded-bl-md'
                          }`}
                          style={
                            isMe
                              ? { background: 'var(--pink)', color: 'var(--ink)', borderColor: 'var(--ink)' }
                              : { background: 'var(--surface)', color: 'var(--text)', borderColor: 'var(--line)' }
                          }
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--text-muted)' }}>
                          {formatClockTime(m.created_at, locale)}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>

              <form onSubmit={handleSend} className="p-3.5 border-t flex items-center gap-2" style={{ borderColor: 'var(--line)' }}>
                <input
                  type="text"
                  maxLength={1000}
                  value={draft}
                  disabled={sending || Boolean(error)}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={tr(`Message ${activeItem.peer.display_name || tr('your match')}...`)}
                  className="flex-1 px-4 py-2.5 rounded-xl border-2 text-sm"
                  style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', color: 'var(--text)' }}
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending || Boolean(error)}
                  className="btn-seal px-4 py-2.5 text-xs cursor-pointer"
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

import { useEffect, useMemo, useState } from 'react'
import {
  Ban,
  Check,
  Flag,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { calculateCompatibility } from '../services/compatibility'
import { formatClockTime, formatRelativeTime } from '../services/format'
import { generateMatchInsight } from '../services/insights'
import { Avatar } from '../components/ui/Avatar'

export function MessagesPage() {
  const {
    currentUser,
    profiles,
    requests,
    messages,
    blockedUserIds,
    respondToRequest,
    sendMessage,
    markConversationRead,
    blockUser,
    submitReport,
    makePairKey,
  } = useApp()

  const [tab, setTab] = useState('chats') // 'chats' | 'incoming' | 'outgoing'
  const [search, setSearch] = useState('')
  const [activePeerId, setActivePeerId] = useState(null)
  const [draft, setDraft] = useState('')

  const acceptedPeers = useMemo(() => {
    return requests
      .filter(
        (r) =>
          r.status === 'accepted' &&
          (r.fromId === currentUser?.id || r.toId === currentUser?.id)
      )
      .map((r) => {
        const peerId = r.fromId === currentUser?.id ? r.toId : r.fromId
        return profiles.find((p) => p.id === peerId)
      })
      .filter((p) => p && !blockedUserIds.includes(p.id))
      .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
  }, [requests, currentUser, profiles, blockedUserIds, search])

  const incoming = useMemo(
    () =>
      requests.filter(
        (r) => r.toId === currentUser?.id && r.status === 'pending' && !blockedUserIds.includes(r.fromId)
      ),
    [requests, currentUser, blockedUserIds]
  )

  const outgoing = useMemo(
    () =>
      requests.filter(
        (r) => r.fromId === currentUser?.id && r.status === 'pending' && !blockedUserIds.includes(r.toId)
      ),
    [requests, currentUser, blockedUserIds]
  )

  const activePeer =
    acceptedPeers.find((p) => p.id === activePeerId) || acceptedPeers[0] || null
  const resolvedPeerId = activePeer?.id || null

  useEffect(() => {
    if (resolvedPeerId) {
      markConversationRead(resolvedPeerId)
    }
  }, [resolvedPeerId, markConversationRead])

  const activePairKey = activePeer ? makePairKey(currentUser?.id, activePeer.id) : null
  const activeMessages = activePairKey
    ? messages.filter((m) => m.pairKey === activePairKey)
    : []

  const activeInsight = useMemo(() => {
    if (!activePeer) return null
    const comp = calculateCompatibility(currentUser, activePeer)
    return generateMatchInsight(currentUser, activePeer, comp)
  }, [currentUser, activePeer])

  const handleSend = (e) => {
    e.preventDefault()
    if (!draft.trim() || !activePeer) return
    sendMessage(activePeer.id, draft)
    setDraft('')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-ocean dark:text-cyan">
            Requests &amp; Messaging
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
            Connect safely after mutual acceptance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Replies are simulated from fictional demo accounts when no messaging backend is connected.
          </p>
        </div>
      </div>

      {currentUser?.isMinor && (
        <div className="rounded-2xl p-4 bg-lavender/15 border border-lavender/35 flex items-start gap-3 text-xs text-slate-800 dark:text-slate-100">
          <ShieldAlert className="w-5 h-5 text-lavender shrink-0 mt-0.5" />
          <span>
            <strong>Under-18 Safety Active:</strong> Direct requests &amp; messages with unknown adult students are blocked. Use guardian/institution-managed accommodation listings in <strong>Find Rooms</strong>.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'chats', label: `Chats (${acceptedPeers.length})` },
          { id: 'incoming', label: `Incoming (${incoming.length})` },
          { id: 'outgoing', label: `Sent (${outgoing.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              tab === t.id
                ? 'btn-water'
                : 'bg-white dark:bg-navy-card border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'incoming' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {incoming.length === 0 ? (
            <div className="surface-card rounded-3xl p-8 text-center md:col-span-2 text-sm text-slate-500">
              No pending incoming requests right now.
            </div>
          ) : (
            incoming.map((req) => {
              const sender = profiles.find((p) => p.id === req.fromId)
              if (!sender) return null
              const comp = calculateCompatibility(currentUser, sender)
              return (
                <div key={req.id} className="surface-card rounded-3xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar profile={sender} size={48} />
                      <div>
                        <p className="font-display font-bold text-base text-slate-900 dark:text-white">
                          {sender.name}
                        </p>
                        <p className="text-xs text-slate-500">{sender.locality} · {comp.percentage}% core match</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatRelativeTime(req.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-navy-card p-3 rounded-xl">
                    &ldquo;{req.note}&rdquo;
                  </p>
                  {comp.mustHaveConflicts.length > 0 && (
                    <p className="text-[11px] font-semibold text-sunset">
                      Heads up: {comp.mustHaveConflicts.length} must-have difference(s) ({comp.mustHaveConflicts.map((c) => c.category).join(', ')}).
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => respondToRequest(req.id, 'accepted')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold btn-water cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Accept &amp; Unlock Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => respondToRequest(req.id, 'declined')}
                      className="inline-flex items-center justify-center gap-1 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Decline
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {tab === 'outgoing' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {outgoing.length === 0 ? (
            <div className="surface-card rounded-3xl p-8 text-center md:col-span-2 text-sm text-slate-500">
              No outgoing pending requests.
            </div>
          ) : (
            outgoing.map((req) => {
              const target = profiles.find((p) => p.id === req.toId)
              if (!target) return null
              return (
                <div key={req.id} className="surface-card rounded-3xl p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar profile={target} size={46} />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-slate-900 dark:text-white truncate">{target.name}</p>
                      <p className="text-xs text-slate-500 truncate">Pending mutual acceptance · {formatRelativeTime(req.createdAt)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => respondToRequest(req.id, 'cancel')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-sunset bg-sunset/10 hover:bg-sunset/20 cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )
            })
          )}
        </div>
      )}

      {tab === 'chats' && (
        <div className="surface-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[520px]">
          {/* Sidebar list */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 flex flex-col">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
              {acceptedPeers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                  <Lock className="w-6 h-6 mx-auto opacity-40" />
                  <p>Messaging unlocks after mutual acceptance. Check your Incoming tab or send a request in Explore!</p>
                </div>
              ) : (
                acceptedPeers.map((peer) => {
                  const key = makePairKey(currentUser?.id, peer.id)
                  const thread = messages.filter((m) => m.pairKey === key)
                  const lastMsg = thread[thread.length - 1]
                  const unread = thread.filter(
                    (m) => m.senderId !== currentUser?.id && !m.readBy?.includes(currentUser?.id)
                  ).length
                  const active = peer.id === activePeerId
                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => setActivePeerId(peer.id)}
                      className={`w-full text-left p-4 flex items-center gap-3 transition-colors cursor-pointer ${
                        active ? 'bg-ocean/10 dark:bg-cyan/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <Avatar profile={peer} size={42} showRing={false} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{peer.name}</p>
                          {unread > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-fire text-white text-[10px] font-bold flex items-center justify-center">
                              {unread}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {lastMsg ? lastMsg.text : 'Say hello and break the ice!'}
                        </p>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* Active Chat Area */}
          <div className="lg:col-span-8 flex flex-col">
            {!activePeer ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-400 gap-2">
                <MessageSquare className="w-10 h-10 opacity-40" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Select a mutual match to start chatting</p>
                <p className="text-xs">Try switching to Kabir Sharma (already connected) or accepting Diya Menon&apos;s request.</p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar profile={activePeer} size={40} />
                    <div>
                      <p className="font-display font-bold text-sm text-slate-900 dark:text-white">{activePeer.name}</p>
                      <p className="text-[11px] text-slate-500">{activePeer.locality} · Simulated demo chat</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => blockUser(activePeer.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-sunset hover:bg-sunset/10 cursor-pointer"
                      title="Block user"
                      aria-label="Block user"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        submitReport({
                          targetType: 'profile',
                          targetId: activePeer.id,
                          targetTitle: activePeer.name,
                          reason: 'Reported from chat conversation',
                        })
                      }
                      className="p-2 rounded-xl text-slate-400 hover:text-fire hover:bg-fire/10 cursor-pointer"
                      title="Report user"
                      aria-label="Report user"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Messages stream */}
                <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50 dark:bg-navy/30">
                  {activeMessages.map((m) => {
                    const isMe = m.senderId === currentUser?.id
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`max-w-[82%] sm:max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isMe
                              ? 'bg-ocean text-white rounded-br-md'
                              : 'bg-white dark:bg-navy-card text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-slate-700 rounded-bl-md'
                          }`}
                        >
                          {m.text}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1">
                          {formatClockTime(m.timestamp)}{m.simulated ? ' · Simulated reply' : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Personalized starters */}
                {activeInsight?.starters?.length > 0 && (
                  <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-white/70 dark:bg-navy-soft space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-lavender flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Simulated AI conversation starters
                    </p>
                    <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                      {activeInsight.starters.map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setDraft(s)}
                          className="shrink-0 max-w-xs truncate px-3 py-1.5 rounded-full text-[11px] font-medium bg-lavender/12 text-slate-700 dark:text-slate-200 hover:bg-lavender/25 transition-colors cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Composer */}
                <form onSubmit={handleSend} className="p-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activePeer.name.split(' ')[0]}...`}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-navy border border-slate-200 dark:border-slate-700 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold btn-fire cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import { AlertCircle, Flag, MessageCircle, PenLine, RefreshCw, Send, ShieldCheck, Star, ThumbsUp, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { useRoomFeedbackContext } from '../../context/RoomFeedbackContext'
import { formatRelativeTime } from '../../services/format'

const topics = [['Food', 'salad'], ['Hygiene', 'sponge'], ['Safety', 'lock']]

function useRoomData(room) {
  const ctx = useRoomFeedbackContext()
  const allRatings = ctx?.ratings || []
  const allComments = ctx?.comments || []
  const allLikes = ctx?.likes || []
  const authorNames = ctx?.authorNames || {}

  const roomRatings = allRatings.filter((r) => r.room_id === room.id)
  const roomComments = allComments
    .filter((c) => c.room_id === room.id)
    .map((c) => ({
      ...c,
      likeUserIds: allLikes.filter((l) => l.comment_id === c.id).map((l) => l.user_id),
      authorName: authorNames[c.author_id] || 'SRM Student',
    }))

  const scores = topics.map(([topic, art]) => {
    const votes = roomRatings.filter((r) => r.topic === topic).map((r) => r.rating)
    const average = votes.length
      ? (votes.reduce((a, b) => a + b, 0) / votes.length).toFixed(1)
      : null
    return { topic, art, count: votes.length, average }
  })

  return { roomRatings, scores, comments: roomComments, ctx }
}

export function RoomSummary({ room }) {
  const { tr } = useLanguage()
  const { scores, comments } = useRoomData(room)
  return (
    <div className="room-summary">
      {scores.map(({ topic, art, average }) => (
        <span key={topic}>
          <img src={'/stickers/' + art + '.webp'} alt="" />
          {tr(topic)} <b>{average || '—'}</b>
        </span>
      ))}
      <span aria-label={tr(comments.length + ' comments')}>
        <MessageCircle size={15} /> {comments.length}
      </span>
    </div>
  )
}

export function RoomFeedback({ room }) {
  const { tr, locale } = useLanguage()
  const { submitReport, reports, navigate } = useApp()
  const { user } = useAuth()
  const userId = user?.id ?? null
  const { roomRatings, scores, comments, ctx } = useRoomData(room)

  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [hover, setHover] = useState({})
  const [message, setMessage] = useState('')
  const [posting, setPosting] = useState(false)

  const own = {}
  if (userId) {
    for (const r of roomRatings) {
      if (r.user_id === userId) own[r.topic] = r.rating
    }
  }

  async function rate(topic, stars) {
    if (!userId || !ctx) return
    const value = own[topic] === stars ? 0 : stars
    setHover({})
    const { ok } = await ctx.rateRoom(room.id, topic, value)
    if (ok) {
      setMessage(value ? `${topic} saved · ${value}/5` : `${topic} rating removed`)
    }
  }

  function clearDraft() {
    setEditing(null)
    setText('')
  }

  async function post(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body || !userId || !ctx) return
    setPosting(true)
    const { ok } = editing
      ? await ctx.editComment(editing, body)
      : await ctx.postComment(room.id, body)
    setPosting(false)
    if (ok) clearDraft()
  }

  async function remove(id) {
    if (!ctx) return
    const { ok } = await ctx.removeComment(id)
    if (ok) {
      if (editing === id) clearDraft()
      setDeleting(null)
    }
  }

  async function helpful(id) {
    if (!userId || !ctx) return
    await ctx.toggleLike(id)
  }

  return (
    <section id="room-reviews" className="feedback-panel">
      <div className="area-line">
        <h3><Star size={21} /> {tr("Student ratings")}</h3>
        {ctx && (
          <button type="button" onClick={ctx.reload} aria-label={tr("Refresh ratings and comments")} title={tr("Refresh")}>
            <RefreshCw size={15} /> {tr("Refresh")}
          </button>
        )}
      </div>

      {ctx?.setupError && (
        <div
          role="alert"
          className="rounded-2xl p-3 border-2 text-xs flex items-start gap-2"
          style={{
            background: 'var(--yellow-soft)',
            borderColor: 'var(--yellow)',
            color: 'var(--text)',
          }}
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5" style={{ color: 'var(--yellow)' }} />
          <span>{tr(ctx.setupError)}</span>
        </div>
      )}

      <p>{tr("Rate what you’ve experienced. Skip anything you haven’t tried. Tap your selected star again to remove it.")}</p>

      <div className="rating-cards">
        {scores.map(({ topic, art, count, average }) => (
          <div key={topic}>
            <div className="topic-title"><img src={'/stickers/' + art + '.webp'} alt="" />{tr(topic)}</div>
            <span>
              {average
                ? <><strong>{average}</strong> / 5 · {count} {tr(count === 1 ? 'vote' : 'votes')}</>
                : tr('No ratings yet')}
            </span>
            <div className="star-picker" role="group" aria-label={tr('Rate ' + topic)} onMouseLeave={() => setHover({})}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={own[topic] === n}
                  disabled={!userId || Boolean(ctx?.setupError)}
                  aria-label={tr(topic + ' ' + n + ' out of 5')}
                  onMouseEnter={() => setHover({ [topic]: n })}
                  onClick={() => rate(topic, n)}
                  data-on={n <= (hover[topic] || own[topic] || 0)}
                >
                  <Star size={21} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div role="status">{tr(message)}</div>

      <div className="room-help">
        <ShieldCheck size={21} />
        <div>
          <b>{tr("Worried about ragging?")}</b>
          <p>
            {tr("Ratings reflect opinions. For immediate danger, call")} <a href="tel:112">112</a>{tr(". For ragging, call")} <a href="tel:18001805522">1800 180 5522</a> {tr("or visit the")} <a href="https://www.antiragging.in/" target="_blank" rel="noreferrer">{tr("National Anti-Ragging portal")}</a>.
          </p>
        </div>
      </div>

      <h3><MessageCircle size={20} /> {tr("Comments (")}{comments.length})</h3>
      <p>{tr("Shared live with signed-in SRM students. Keep phone numbers and exact home addresses private.")}</p>

      {userId ? (
        <form onSubmit={post} className="room-compose">
          <textarea
            id="room-comment"
            value={text}
            maxLength={500}
            rows={3}
            aria-label={tr("Room comment")}
            disabled={posting || Boolean(ctx?.setupError)}
            onChange={(event) => setText(event.target.value)}
            placeholder={tr("How’s the food? What’s the walk to class like?")}
          />
          <div className="area-line">
            <small>{text.length} / 500</small>
            {editing && <button type="button" onClick={clearDraft}>{tr("Cancel")}</button>}
            <button className="area-cta" disabled={!text.trim() || posting || Boolean(ctx?.setupError)}>
              <Send size={15} />
              {tr(posting ? 'Saving…' : editing ? 'Save edit' : 'Post comment')}
            </button>
          </div>
        </form>
      ) : (
        <button className="area-cta" onClick={() => navigate('auth')}>
          {tr("Sign in to rate or comment")}
        </button>
      )}

      {ctx?.loading ? (
        <p>{tr("Loading reviews…")}</p>
      ) : !comments.length ? (
        <div className="empty-chat">
          <img src="/stickers/friends.webp" alt="" />
          {tr("Be the first to leave a tip.")}
        </div>
      ) : (
        comments.map((c) => {
          const mine = Boolean(userId && c.author_id === userId)
          const likedByMe = Boolean(userId && c.likeUserIds.includes(userId))
          const flagged = reports.some((rep) => rep.targetId === c.id && rep.targetType === 'comment')

          return (
            <article key={c.id} className="room-comment">
              <b>{mine ? tr('You') : c.authorName}</b> · {tr(formatRelativeTime(c.created_at, locale))} {tr(c.edited && ' · Edited')}
              <p>{c.body}</p>
              <div className="area-line">
                {userId ? (
                  mine ? (
                    deleting === c.id ? (
                      <>
                        <button type="button" onClick={() => setDeleting(null)}>{tr("Keep")}</button>
                        <button type="button" onClick={() => remove(c.id)}>{tr("Confirm delete")}</button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(c.id)
                            setText(c.body)
                            document.getElementById('room-comment')?.focus()
                          }}
                        >
                          <PenLine size={14} /> {tr("Edit")}
                        </button>
                        <button type="button" onClick={() => setDeleting(c.id)}>
                          <Trash2 size={14} /> {tr("Delete")}
                        </button>
                        <small>{c.likeUserIds.length} {tr("helpful")}</small>
                      </>
                    )
                  ) : (
                    <>
                      <button
                        type="button"
                        aria-pressed={likedByMe}
                        onClick={() => helpful(c.id)}
                      >
                        <ThumbsUp size={14} /> {tr("Helpful (")}{c.likeUserIds.length})
                      </button>
                      <button
                        type="button"
                        disabled={flagged}
                        onClick={() =>
                          submitReport({
                            targetType: 'comment',
                            targetId: c.id,
                            targetTitle: room.title,
                            reason: 'Review comment',
                            details: c.body,
                          })
                        }
                      >
                        <Flag size={14} /> {tr(flagged ? 'Flagged' : 'Flag')}
                      </button>
                    </>
                  )
                ) : (
                  <small>{c.likeUserIds.length} {tr("helpful")}</small>
                )}
              </div>
            </article>
          )
        })
      )}
    </section>
  )
}

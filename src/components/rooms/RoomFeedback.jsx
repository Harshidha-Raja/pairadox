import { useState } from 'react'
import { Flag, MessageCircle, PenLine, Send, ShieldCheck, Star, ThumbsUp, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatRelativeTime } from '../../services/format'

const topics = [['Food', 'salad'], ['Hygiene', 'sponge'], ['Safety', 'lock']]
const empty = { ratings: {}, comments: [] }

function useFeedback(room) {
  const { roomFeedback, blockedUserIds } = useApp()
  const { ratings, comments } = roomFeedback[room.id] || empty
  const students = Object.keys(ratings).filter(id => !blockedUserIds.includes(id))
  const scores = topics.map(([topic, art]) => {
    const votes = students.map(id => ratings[id][topic]).filter(Boolean)
    const average = votes.length ? (votes.reduce((a,b) => a + b, 0) / votes.length).toFixed(1) : null
    return { topic, art, count: votes.length, average }
  })
  return { ratings, scores, comments: comments.filter(c => !blockedUserIds.includes(c.author)) }
}

export function RoomSummary({ room }) {
  const { scores, comments } = useFeedback(room)
  return <div className="room-summary">
    {scores.map(({ topic, art, average }) => <span key={topic}>
      <img src={'/stickers/' + art + '.webp'} alt="" />{topic} <b>{average || '—'}</b>
    </span>)}
    <span aria-label={comments.length + ' comments'}><MessageCircle size={15} /> {comments.length}</span>
  </div>
}

export function RoomFeedback({ room }) {
  const { currentUser, profiles, isAuthenticated, updateFeedback, submitReport, reports, navigate } = useApp()
  const { scores, ratings, comments } = useFeedback(room)
  const [text, setText] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [hover, setHover] = useState({})
  const [message, setMessage] = useState('')
  const own = ratings[currentUser.id] || {}
  function rate(topic, stars) {
    const value = own[topic] === stars ? 0 : stars
    updateFeedback(room.id, (data, me) => ({
      ...data, ratings: { ...data.ratings, [me]: { ...data.ratings[me], [topic]: value } },
    }))
    setHover({})
    setMessage(value ? topic + ' saved · ' + value + '/5' : topic + ' rating removed')
  }
  function clearDraft() { setEditing(null); setText('') }
  function post(event) {
    event.preventDefault()
    const body = text.trim()
    if (!body || !isAuthenticated) return
    const id = 'comment-' + Date.now()
    const time = new Date().toISOString()
    updateFeedback(room.id, (data, me) => ({
      ...data,
      comments: editing ? data.comments.map(c => c.id === editing && c.author === me
        ? { ...c, body, edited: true } : c)
        : [{ id, author: me, body, time, likes: [] }, ...data.comments],
    }))
    clearDraft()
  }
  function remove(id) {
    updateFeedback(room.id, (data, me) => ({
      ...data, comments: data.comments.filter(c => c.id !== id || c.author !== me),
    }))
    if (editing === id) clearDraft()
    setDeleting(null)
  }
  function helpful(id) {
    updateFeedback(room.id, (data, me) => ({
      ...data, comments: data.comments.map(c => c.id === id && c.author !== me ? {
        ...c, likes: c.likes.includes(me) ? c.likes.filter(user => user !== me) : [...c.likes, me],
      } : c),
    }))
  }
  return <section id="room-reviews" className="feedback-panel">
    <h3><Star size={21} /> Student ratings</h3>
    <p>Rate what you’ve experienced. Skip anything you haven’t tried. Tap your selected star again to remove it.</p>
    <div className="rating-cards">
      {scores.map(({ topic, art, count, average }) => <div key={topic}>
        <div className="topic-title"><img src={'/stickers/' + art + '.webp'} alt="" />{topic}</div>
        <span>{average ? <><strong>{average}</strong> / 5 · {count} {count === 1 ? 'vote' : 'votes'}</> : 'No ratings yet'}</span>
        <div className="star-picker" role="group" aria-label={'Rate ' + topic} onMouseLeave={() => setHover({})}>
          {[1,2,3,4,5].map(n => <button key={n} aria-pressed={own[topic] === n} disabled={!isAuthenticated}
            aria-label={topic + ' ' + n + ' out of 5'} onMouseEnter={() => setHover({ [topic]: n })}
            onClick={() => rate(topic, n)} data-on={n <= (hover[topic] || own[topic] || 0)}>
            <Star size={21} />
          </button>)}
        </div>
      </div>)}
    </div>
    <div role="status">{message}</div>
    <div className="room-help">
      <ShieldCheck size={21} />
      <div><b>Worried about ragging?</b>
        <p>Ratings reflect opinions. For immediate danger, call <a href="tel:112">112</a>. For ragging, call <a href="tel:18001805522">1800 180 5522</a> or visit the <a href="https://www.antiragging.in/" target="_blank" rel="noreferrer">National Anti-Ragging portal</a>.</p>
      </div>
    </div>
    <h3><MessageCircle size={20} /> Comments ({comments.length})</h3>
    <p>Demo ratings and comments stay in this browser. Keep names, phone numbers and home addresses private.</p>
    {isAuthenticated ? <form onSubmit={post} className="room-compose">
      <textarea id="room-comment" value={text} maxLength={500} rows={3} aria-label="Room comment"
        onChange={event => setText(event.target.value)} placeholder="How’s the food? What’s the walk to class like?" />
      <div className="area-line">
        <small>{text.length} / 500</small>
        {editing && <button type="button" onClick={clearDraft}>Cancel</button>}
        <button className="area-cta" disabled={!text.trim()}><Send size={15} />{editing ? 'Save edit' : 'Post comment'}</button>
      </div>
    </form> : <button className="area-cta" onClick={() => navigate('auth')}>Sign in to rate or comment</button>}
    {!comments.length && <div className="empty-chat"><img src="/stickers/friends.webp" alt="" />Be the first to leave a tip.</div>}
    {comments.map(c => {
      const mine = isAuthenticated && c.author === currentUser.id
      const name = profiles.find(p => p.id === c.author)?.name.split(' ')[0] || 'Student'
      const flagged = reports.some(rep => rep.targetId === c.id && rep.targetType === 'comment')
      return <article key={c.id} className="room-comment">
        <b>{mine ? 'You' : name}</b> · {formatRelativeTime(c.time)} {c.edited && ' · Edited'}
        <p>{c.body}</p>
        {isAuthenticated && <div className="area-line">
          {mine ? deleting === c.id ? <>
            <button onClick={() => setDeleting(null)}>Keep</button>
            <button onClick={() => remove(c.id)}>Confirm delete</button>
          </> : <>
            <button onClick={() => { setEditing(c.id); setText(c.body); document.getElementById('room-comment').focus() }}><PenLine size={14} /> Edit</button>
            <button onClick={() => setDeleting(c.id)}><Trash2 size={14} /> Delete</button>
            <small>{c.likes.length} helpful</small>
          </> : <>
            <button aria-pressed={c.likes.includes(currentUser.id)} onClick={() => helpful(c.id)}><ThumbsUp size={14} /> Helpful ({c.likes.length})</button>
            <button disabled={flagged} onClick={() => submitReport({ targetType: 'comment', targetId: c.id,
              targetTitle: room.title, reason: 'Review comment', details: c.body })}><Flag size={14} /> {flagged ? 'Flagged locally' : 'Flag in demo'}</button>
          </>}
        </div>}
      </article>
    })}
  </section>
}


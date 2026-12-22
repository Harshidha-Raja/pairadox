import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Maximize2, Minimize2, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { IMPORTANCE_LEVELS, QUIZ_MAP } from '../data/quizQuestions'
import './quiz.css'

// The order here also determines where each magnet sits on the door.
const artwork = {
  sleep: ['Sleep schedule', 'sunrise', 'balance', 'owl'],
  cleanliness: ['Cleanliness', 'diamond', 'broom', 'chair'],
  noise: ['Noise level', 'headphones', 'radio', 'boombox'],
  wake: ['Morning routine', 'alarm', 'latte', 'cat'],
  study: ['Study habits', 'desk', 'library', 'books'],
  food: ['Food preferences', 'salad', 'egg', 'curry'],
  guests: ['Having guests over', 'door', 'wave', 'party'],
  social: ['Roommate bond', 'cactus', 'friends', 'popcorn'],
  privacy: ['Sharing things', 'lock', 'scale', 'heart'],
  pets: ['Pets', 'petfree', 'paws', 'pets'],
  ac: ['Room temperature', 'fan', 'night', 'ice'],
  groceries: ['Groceries', 'lunch', 'staples', 'cart'],
  chores: ['Chores', 'calendar', 'sponge', 'bucket'],
}
const shortLabels = {
  headphones: 'Quiet', radio: 'Low buzz', boombox: 'Lively', broom: 'Mostly tidy',
  desk: 'Silent room', library: 'Library', books: 'Study group', egg: 'Eggs OK',
  curry: 'Non-veg OK', door: 'Rarely', wave: 'Sometimes', cactus: 'Own space',
  lock: 'Ask first', scale: 'Basics only', heart: 'Open to sharing', fan: 'Fan only',
  lunch: 'Separate', cart: 'Split bills', calendar: 'Roster', sponge: 'Pitch in', bucket: 'Hire help',
}
const questions = Object.entries(artwork).map(([id, [title, ...images]]) => {
  const question = QUIZ_MAP[id]
  const options = question.options.map((opt, i) => ({ ...opt, art: images[i] }))
  return { ...question, title, options: id === 'cleanliness' ? options.reverse() : options }
})
const turns = [8, -10, 7, -6, 5, -7, 9, -8, 6, -7, 6, -5, 8]

function Sticker({ art }) {
  return <img alt="" draggable="false" src={'/stickers/' + art + '.webp'} />
}

function popSound(delay = 0) {
  if (!window.AudioContext) return
  const context = new AudioContext()
  const tone = context.createOscillator()
  const gain = context.createGain()
  const at = context.currentTime + delay
  tone.frequency.setValueAtTime(370, at)
  tone.frequency.exponentialRampToValueAtTime(820, at + .075)
  gain.gain.setValueAtTime(.07, at)
  gain.gain.exponentialRampToValueAtTime(.001, at + .13)
  tone.connect(gain).connect(context.destination)
  tone.onended = () => context.close()
  tone.start(at)
  tone.stop(at + .14)
}

function StickerRow({ question, number, answer, importance, onPick, onPriority }) {
  const { id, title, prompt, options } = question
  return <section className="sticker-row" id={'row-' + id} aria-labelledby={'heading-' + id}>
    <div className="sticker-heading">
      <h2 id={'heading-' + id}><span>{number}</span>{title}</h2>
      <label title="How important is this to you?">
        <select aria-label={title + ' importance'} value={importance || 'flexible'}
          onChange={e => onPriority(id, e.target.value)}>
          {IMPORTANCE_LEVELS.map(level => <option key={level.id} value={level.id}>{level.label}</option>)}
        </select>
        <ChevronDown size={14} />
      </label>
    </div>
    <div role="group" aria-label={prompt} className="sticker-options">
      {options.map(option => {
        const picked = answer?.value === option.value
        return <button key={option.value} aria-pressed={picked}
          onClick={e => onPick(id, option, e.currentTarget.querySelector('img'))}>
          <span className="sticker-art">
            <Sticker art={option.art} />
            {picked && <b><Check size={15} strokeWidth={3} /></b>}
          </span>
          <strong>{option.label}</strong>
          <small>{option.sub}</small>
        </button>
      })}
    </div>
  </section>
}

function Fridge({ door, answers, jump, note, setNote, expanded, setExpanded, undo, done }) {
  return <aside className="fridge-shell" aria-label="Your sticker fridge">
    <div ref={door} className="icebox">
      <div className="door-grip" />
      <span className="hinge top-hinge" /><span className="hinge bottom-hinge" />
      <div className="fridge-note">
        <textarea aria-label="Fridge note about you" maxLength={120} value={note}
          onChange={e => setNote(e.target.value)} placeholder="Write a little about yourself…" />
        <small>{note.length} / 120</small>
      </div>
      <div className="cherry-magnet"><Sticker art="cherries" /></div>
      <i className="glint" /><i className="glint" /><i className="glint" />
      <div className="magnet-board">
        {questions.map(({ id, title }, index) => {
          const option = answers[id]
          const label = title + (option ? ' — ' + option.label : ' — Choose a sticker')
          return <button key={id} className="magnet" id={'magnet-' + id} title={label}
            aria-label={label} style={{ '--twist': turns[index] + 'deg' }} onClick={() => jump(id)}>
            {option ? <span className="magnet-print" key={option.value}>
              <Sticker art={option.art} />
              <b>{shortLabels[option.art] || option.label}</b>
            </span> : <span className="magnet-space"><Plus size={20} />{index + 1}</span>}
          </button>
        })}
      </div>
      <button className="open-fridge" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        aria-label={expanded ? 'Collapse fridge' : 'See full fridge'}>
        {expanded ? <Minimize2 size={20} /> : <Maximize2 size={19} />}
      </button>
      <div className="fridge-actions">
        <button onClick={undo} disabled={!undo}><RotateCcw size={17} /> Undo</button>
        <button onClick={done}>Done <ArrowRight size={19} /></button>
      </div>
    </div>
  </aside>
}

export function QuizPage() {
  const { currentUser, updateQuizAnswer, updateProfile, navigate, showToast } = useApp()
  const { lifestyle, importance } = currentUser
  const [history, setHistory] = useState([])
  const [expanded, setExpanded] = useState(false)
  const [sound, setSound] = useState(false)
  const door = useRef(null)
  const flyer = useRef(null)
  const flight = useRef(null)
  const panel = useRef(null)
  const answers = Object.fromEntries(questions.map(q => [q.id, q.options.find(o => o.value === lifestyle[q.id])]))
  const count = Object.values(answers).filter(Boolean).length
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function remember() {
    setHistory(prev => [...prev.slice(-49), { lifestyle, importance }])
  }

  function pick(id, option, image) {
    if (lifestyle[id] !== option.value) remember()
    flight.current = { id, from: image.getBoundingClientRect() }
    updateQuizAnswer(id, option.value, importance[id] || 'flexible')
    if (sound) popSound(reduced ? 0 : .32)
  }

  // A separate flyer can cross the scroll boundaries of the book and the compact fridge.
  useLayoutEffect(() => {
    if (!flight.current) return
    const { id, from } = flight.current
    flight.current = null
    const magnet = document.getElementById('magnet-' + id)
    const board = magnet.parentElement
    if (getComputedStyle(board).overflowX === 'auto') {
      board.scrollLeft = magnet.offsetLeft - (board.clientWidth - magnet.offsetWidth) / 2
    }
    if (reduced) return
    const print = magnet.firstElementChild
    const sticker = flyer.current
    for (const node of [door.current, print, sticker]) node.getAnimations().forEach(a => a.cancel())
    const to = print.getBoundingClientRect()
    const origin = sticker.offsetParent.getBoundingClientRect()
    sticker.src = print.querySelector('img').src
    Object.assign(sticker.style, {
      top: to.top - origin.top + 'px', left: to.left - origin.left + 'px',
      width: to.width + 'px', height: to.height + 'px',
    })
    const dx = from.left + from.width / 2 - to.left - to.width / 2
    const dy = from.top + from.height / 2 - to.top - to.height / 2
    const transform = (x, y, scale, angle) => 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ') rotate(' + angle + 'deg)'
    sticker.animate([
      { opacity: 1, transform: transform(dx, dy, from.width / to.width, -10) },
      { opacity: 1, transform: transform(dx * .47, dy * .5 - 46, 1.35, 15) },
      { opacity: 1, transform: 'scale(.86)' },
    ], { duration: 300, easing: 'ease-in-out' })
    print.animate([
      { opacity: 0, transform: 'scale(.84)' },
      { opacity: 1, transform: 'scale(1.14)', offset: .42 },
      { opacity: 1, transform: 'scale(1)' },
    ], { duration: 190, delay: 270, fill: 'backwards' })
    door.current.animate([0, -5, 5, -3, 2, 0].map(x => ({
      transform: 'translateX(' + x + 'px) rotate(' + x * .14 + 'deg)',
    })), { duration: 330, delay: 250 })
  }, [lifestyle, reduced])

  function jump(id) {
    setExpanded(false)
    requestAnimationFrame(() => {
      const row = document.getElementById('row-' + id)
      const container = panel.current
      const offset = row.getBoundingClientRect().top - container.getBoundingClientRect().top
      container.scrollBy({ top: offset - 12, behavior: reduced ? 'instant' : 'smooth' })
      const choice = row.querySelector('[aria-pressed=true]') || row.querySelector('button')
      choice.focus({ preventScroll: true })
    })
  }

  function undo() {
    updateProfile(history.at(-1))
    setHistory(prev => prev.slice(0, -1))
  }

  function done() {
    showToast('Your preferences are saved.', 'success')
    navigate('explore')
  }

  return <div className="quiz-wall">
    <img ref={flyer} alt="" className="flying-sticker" />
    <div className={'quiz-studio' + (expanded ? ' fridge-open' : '')}>
      <div className="quiz-strip">
        <button onClick={() => navigate('profile')} aria-label="Back to profile"><ArrowLeft size={19} /></button>
        <span>Lifestyle quiz</span>
        <div className="sticker-meter">
          {questions.map(({ id, title }, i) => <button key={id} title={title} aria-label={'Jump to ' + title}
            data-filled={!!answers[id]} onClick={() => jump(id)}>{i + 1}</button>)}
        </div>
        <strong aria-live="polite">{count} of {questions.length} stickers</strong>
        <button aria-label="Sticker sound" title="Sticker sound" aria-pressed={sound}
          onClick={() => { if (!sound) popSound(); setSound(!sound) }}>
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>
      <div className="quiz-workspace">
        <div ref={panel} className="sticker-book" aria-label="Lifestyle questions" role="region" tabIndex={0}>
          <div className="book-title">
            <h1>Make it <em>yours.</em></h1>
            <p>Pick a sticker.<br />It lands on the fridge!
              <svg viewBox="0 0 104 44" aria-hidden="true"><path d="M4 4C18 42 66 34 53 12C38 -6 26 45 96 32M84 23L98 32L88 42" /></svg>
            </p>
          </div>
          {questions.map((q, i) => <StickerRow key={q.id} question={q} number={i + 1}
            answer={answers[q.id]} importance={importance[q.id]} onPick={pick}
            onPriority={(id, value) => { remember(); updateQuizAnswer(id, lifestyle[id], value) }} />)}
          <div className="book-end">
            <button onClick={() => { remember(); updateProfile({ lifestyle: {} }); panel.current.scrollTop = 0 }}
              disabled={!count}>Clear stickers</button>
            <button onClick={done}>See my matches <ArrowRight size={16} /></button>
          </div>
        </div>
        <Fridge door={door} answers={answers} jump={jump} note={currentUser.fridgeNote || ''}
          setNote={fridgeNote => updateProfile({ fridgeNote })} expanded={expanded}
          setExpanded={setExpanded} undo={history.length ? undo : undefined} done={done} />
      </div>
    </div>
  </div>
}

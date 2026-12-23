import { useLanguage } from '../i18n/useLanguage'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Maximize2, Minimize2, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { IMPORTANCE_LEVELS, QUIZ_MAP } from '../data/quizQuestions'
import { MAX_NOTE_LENGTH, stickersToQuizState, validateFridgeNote } from '../lib/stickerSync'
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
  smokeFree: ['Cigarette smoke', 'smokefree', 'breeze', 'chat'],
  alcoholFree: ['Alcohol at home', 'alcoholfree', 'water', 'handshake'],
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
const turns = [8, -10, 7, -6, 5, -7, 9, -8, 6, -7, 6, -5, 8, -7, 6]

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

function StickerRow({ question, number, answer, importance, onPick, onPriority, pause }) {
  const { tr } = useLanguage()
  const { id, title, prompt, options } = question
  return <section className="sticker-row" id={'row-' + id} aria-labelledby={'heading-' + id}>
    <div className="sticker-heading">
      <h2 tabIndex={-1} id={'heading-' + id}><span>{number}</span>{tr(title)}</h2>
      <label title={tr("How important is this to you?")}>
        <select aria-label={tr(title + ' importance')} value={importance || 'flexible'} onPointerDown={pause} onFocus={pause}
          onChange={e => onPriority(id, e.target.value)}>
          {IMPORTANCE_LEVELS.map(level => <option key={level.id} value={level.id}>{tr(level.label)}</option>)}
        </select>
        <ChevronDown size={14} />
      </label>
    </div>
    <p className="question-copy">{tr(prompt)}</p>
    <div role="group" aria-label={tr(prompt)} className="sticker-options">
      {options.map(option => {
        const picked = answer?.value === option.value
        return <button key={option.value} aria-pressed={picked}
          onClick={e => onPick(id, option, e.currentTarget.querySelector('img'))}>
          <span className="sticker-art">
            <Sticker art={option.art} />
            {picked && <b><Check size={15} strokeWidth={3} /></b>}
          </span>
          <strong>{tr(option.label)}</strong>
          <small>{tr(option.sub)}</small>
        </button>
      })}
    </div>
  </section>
}

function Fridge({ current, door, answers, jump, note, noteError, setNote, expanded, setExpanded, undo, done }) {
  const { tr } = useLanguage()
  return <aside className="fridge-shell" aria-label={tr("Your sticker fridge")}>
    <div ref={door} className="icebox">
      <div className="door-grip" /><div className="freezer" aria-hidden="true"><span>pairadox.</span></div>
      <span className="hinge top-hinge" /><span className="hinge bottom-hinge" />
      <div className="fridge-note">
        <textarea aria-label={tr("Fridge note about you")} maxLength={MAX_NOTE_LENGTH} value={note}
          onChange={e => setNote(e.target.value)} placeholder={tr("Write a little about yourself…")} />
        <small>{note.length} / {MAX_NOTE_LENGTH}</small>
        {noteError && (
          <small role="alert" className="block text-[11px] font-semibold text-sunset mt-1">
            {tr(noteError)}
          </small>
        )}
      </div>
      <div className="cherry-magnet"><Sticker art="cherries" /></div>
      <i className="glint" /><i className="glint" /><i className="glint" />
      <div className="magnet-board">
        {questions.map(({ id, title }, index) => {
          const option = answers[id]
          const label = tr(title) + ' — ' + tr(option ? option.label : 'Choose a sticker')
          return <button key={id} className="magnet" aria-current={id === current ? "step" : undefined} id={'magnet-' + id} title={label}
            aria-label={label} style={{ '--twist': turns[index] + 'deg' }} onClick={() => jump(id)}>
            {option ? <span className="magnet-print" key={option.value}>
              <Sticker art={option.art} />
              <b>{tr(shortLabels[option.art] || option.label)}</b>
            </span> : <span className="magnet-space"><Plus size={20} />{index + 1}</span>}
          </button>
        })}
      </div>
      <button className="open-fridge" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
        aria-label={tr(expanded ? 'Collapse fridge' : 'See full fridge')}>
        {expanded ? <Minimize2 size={20} /> : <Maximize2 size={19} />}
      </button>
      <div className="fridge-actions">
        <button onClick={undo} disabled={!undo}><RotateCcw size={17} /> {tr("Undo")}</button>
        <button onClick={done}>{tr("Done")} <ArrowRight size={19} /></button>
      </div>
    </div>
  </aside>
}

export function QuizPage() {
  const { tr } = useLanguage()
  const { profile, profileLoading } = useAuth()

  if (profileLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-600 dark:text-slate-300">
        {tr("Loading your saved stickers…")}
      </div>
    )
  }

  return <QuizBoard key={profile?.id || 'guest'} initialProfile={profile} />
}

function QuizBoard({ initialProfile }) {
  const { tr } = useLanguage()
  const { navigate, showToast } = useApp()
  const { saveStickers } = useAuth()
  const initialQuiz = stickersToQuizState(initialProfile?.stickers)
  const [lifestyle, setLifestyle] = useState(initialQuiz.lifestyle)
  const [importance, setImportance] = useState(initialQuiz.importance)
  const [note, setNote] = useState(initialProfile?.note || '')
  const [saveStatus, setSaveStatus] = useState('idle') // 'idle' | 'saving' | 'saved' | 'error'
  const noteError = validateFridgeNote(note)
  const [history, setHistory] = useState([])
  const [expanded, setExpanded] = useState(false)
  const [sound, setSound] = useState(false)
  const door = useRef(null)
  const flyer = useRef(null)
  const flight = useRef(null)
  const dirtyRef = useRef(false)
  const saveTimerRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [backwards, setBackwards] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const advanceTimer = useRef(null)
  // Direct links or a previously scrolled profile must not hide the freezer.
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [])
  const q = questions[index]
  const last = index === questions.length - 1
  const answers = Object.fromEntries(questions.map(q => [q.id, q.options.find(o => o.value === lifestyle[q.id])]))
  const count = Object.values(answers).filter(Boolean).length
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const persistNow = useCallback(async (nextLifestyle, nextImportance, nextNote) => {
    const validationError = validateFridgeNote(nextNote || '')
    if (validationError) {
      setSaveStatus('error')
      showToast(validationError, 'warning')
      return false
    }
    clearTimeout(saveTimerRef.current)
    dirtyRef.current = false
    setSaveStatus('saving')
    const { error } = await saveStickers({
      lifestyle: nextLifestyle,
      importance: nextImportance,
      note: nextNote,
    })
    if (error) {
      dirtyRef.current = true
      setSaveStatus('error')
      showToast('Could not save your stickers. Please try again.', 'warning')
      return false
    }
    setSaveStatus('saved')
    return true
  }, [saveStickers, showToast])

  // Auto-save changes to public.profiles after a 1-second pause.
  useEffect(() => {
    if (!dirtyRef.current || noteError) return
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      persistNow(lifestyle, importance, note)
    }, 1000)
    return () => clearTimeout(saveTimerRef.current)
  }, [lifestyle, importance, note, noteError, persistNow])

  function remember() {
    setHistory(prev => [...prev.slice(-49), { lifestyle, importance, index }])
  }

  useEffect(() => () => {
    clearTimeout(advanceTimer.current)
    clearTimeout(saveTimerRef.current)
  }, [])

  function pause() {
    clearTimeout(advanceTimer.current)
    setAdvancing(false)
  }

  function move(next) {
    pause()
    setExpanded(false)
    setBackwards(next < index)
    setIndex(next)
    requestAnimationFrame(() => {
      const heading = document.getElementById('heading-' + questions[next].id)
      heading?.focus({ preventScroll: true })
    })
  }

  function pick(id, option, image) {
    pause()
    if (lifestyle[id] !== option.value) remember()
    flight.current = { id, from: image.getBoundingClientRect() }
    dirtyRef.current = true
    setLifestyle(prev => ({ ...prev, [id]: option.value }))
    setImportance(prev => ({ ...prev, [id]: prev[id] || 'flexible' }))
    if (!last) {
      setAdvancing(true)
      advanceTimer.current = setTimeout(() => move(index + 1), reduced ? 320 : 580)
    }
    if (sound) popSound(reduced ? 0 : .32)
  }

  // Animate across both panels without clipping the flying sticker.
  useLayoutEffect(() => {
    if (!flight.current) return
    const { id, from } = flight.current
    flight.current = null
    const magnet = document.getElementById('magnet-' + id)
    if (!magnet) return
    if (reduced) return
    const print = magnet.firstElementChild
    const sticker = flyer.current
    if (!print || !sticker || !door.current || !sticker.offsetParent) return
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
    move(questions.findIndex(item => item.id === id))
  }

  function undo() {
    const { index: previous, lifestyle: prevLifestyle, importance: prevImportance } = history.at(-1)
    move(previous)
    dirtyRef.current = true
    setLifestyle(prevLifestyle)
    setImportance(prevImportance)
    setHistory(prev => prev.slice(0, -1))
  }

  async function done() {
    pause()
    if (dirtyRef.current || saveStatus === 'error') {
      const ok = await persistNow(lifestyle, importance, note)
      if (!ok) return
    }
    showToast('Your stickers are saved.', 'success')
    navigate('matches')
  }

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'saved'
        ? 'Saved'
        : saveStatus === 'error'
          ? 'Save failed'
          : ''

  return <div className="quiz-wall">
    <img ref={flyer} alt="" className="flying-sticker" />
    <div className={'quiz-studio' + (expanded ? ' fridge-open' : '')}>
      <div className="quiz-strip">
        <button onClick={() => navigate('profile')} aria-label={tr("Back to profile")}><ArrowLeft size={19} /></button>
        <span>{tr("Lifestyle quiz")}</span>
        <div className="sticker-meter">
          {questions.map(({ id, title }, i) => <button key={id} title={tr(title)} aria-label={tr('Jump to ' + title)}
            aria-current={i === index ? 'step' : undefined} data-filled={!!answers[id]} onClick={() => jump(id)}>{i + 1}</button>)}
        </div>
        <strong aria-live="polite">
          {count} {tr("of")} {questions.length} {tr("stickers")}{saveLabel && ' · ' + tr(saveLabel)}
        </strong>
        <button aria-label={tr("Sticker sound")} title={tr("Sticker sound")} aria-pressed={sound}
          onClick={() => { if (!sound) popSound(); setSound(!sound) }}>
          {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>
      <div className="quiz-workspace">
        <div className="sticker-book" aria-label={tr("Lifestyle questions")} role="region">
          <div className="book-title">
            <h1>{tr("Make it")} <em>{tr("yours.")}</em></h1>
            <p>{tr("Pick a sticker.")}<br />{tr("It lands on the fridge!")}
              <svg viewBox="0 0 104 44" aria-hidden="true"><path d="M4 4C18 42 66 34 53 12C38 -6 26 45 96 32M84 23L98 32L88 42" /></svg>
            </p>
          </div>
          <div className="quiz-position">
            <span aria-live="polite" aria-atomic="true">{tr("Question")} {index + 1} {tr("of")} {questions.length}<span className="sr-only">. {tr(q.prompt)}</span></span>
            <button onClick={() => { remember(); dirtyRef.current = true; setLifestyle({}); move(0) }}
              disabled={!count}><RotateCcw size={13} /> {tr("Clear stickers")}</button>
          </div>
          <div className={'question-stage' + (backwards ? ' reverse' : '') + (advancing ? ' advancing' : '')}>
            <StickerRow key={q.id} question={q} number={index + 1} pause={pause}
              answer={answers[q.id]} importance={importance[q.id]} onPick={pick}
              onPriority={(id, value) => { remember(); dirtyRef.current = true; setImportance(prev => ({ ...prev, [id]: value })) }} />
          </div>
          <div className="book-end">
            <button disabled={!index} onClick={() => move(index - 1)}><ArrowLeft size={17} /> {tr("Previous")}</button>
            <div className="step-track" aria-hidden="true"><span style={{width: ((index + 1) / questions.length * 100) + '%'}} /></div>
            <button onClick={() => {
              if (!last) move(index + 1)
              else if (count < questions.length) move(questions.findIndex(item => !answers[item.id]))
              else done()
            }} disabled={!answers[q.id]}>
              {tr(!last ? 'Next' : count < questions.length ? 'Fill gaps' : 'See matches')} <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <Fridge current={q.id} door={door} answers={answers} jump={jump} note={note} noteError={noteError}
          setNote={(nextNote) => { dirtyRef.current = true; setNote(nextNote) }} expanded={expanded}
          setExpanded={open => { pause(); setExpanded(open) }} undo={history.length ? undo : undefined} done={done} />
      </div>
    </div>
  </div>
}

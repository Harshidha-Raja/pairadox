import { useLanguage } from '../i18n/useLanguage'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Maximize2, Minimize2, Plus, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { IMPORTANCE_LEVELS, QUIZ_MAP } from '../data/quizQuestions'
import { MAX_NOTE_LENGTH, stickersToQuizState, validateFridgeNote } from '../lib/stickerSync'
import { StickerContourGhost, StickerForgePeel } from '../components/quiz/StickerForgePeel'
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
  smokeFree: ['Cigarette smoke', 'smokefree', 'chat', 'breeze'],
  alcoholFree: ['Alcohol at home', 'alcoholfree', 'handshake', 'water'],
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

function StickerRow({ question, number, answer, importance, mustHaveCount, onPriority, pause, sound, onPick, onFreeDragStart, freeDrag }) {
  const { tr } = useLanguage()
  const { id, title, prompt, options } = question
  const currentLevel = IMPORTANCE_LEVELS.find(level => level.id === (importance || 'flexible')) || IMPORTANCE_LEVELS[0]
  const isMustHave = currentLevel.id === 'must-have'
  return <section className="sticker-row" id={'row-' + id} aria-labelledby={'heading-' + id}>
    <div className="sticker-heading">
      <h2 tabIndex={-1} id={'heading-' + id}><span>{number}</span>{tr(title)}</h2>
      <label title={tr("How important is this to you? Must-have strongly drops compatibility (0% if opposite).")}>
        <select aria-label={tr(title + ' importance')} value={currentLevel.id} onPointerDown={pause} onFocus={pause}
          onChange={e => onPriority(id, e.target.value)}>
          {IMPORTANCE_LEVELS.map(level => <option key={level.id} value={level.id}>{tr(level.label)}</option>)}
        </select>
        <ChevronDown size={14} />
      </label>
    </div>
    <p className={'importance-tip' + (isMustHave ? ' is-must-have' : '')}>
      <strong>{tr(currentLevel.label)}:</strong> {tr(currentLevel.description)}
      {isMustHave && mustHaveCount >= 4 && (
        <span className="ml-1.5">
          ({mustHaveCount} {tr('must-haves set — too many hides good matches!')})
        </span>
      )}
    </p>
    <p className="question-copy">{tr(prompt)}</p>
    <div className="peel-doodle" aria-hidden="true">
      <span className="hand-note">{tr('psst — drag a corner to peel!')}</span>
      <svg width="36" height="20" viewBox="0 0 36 20" fill="none">
        <path d="M2 5C12 2 24 4 31 15M31 15L25 14M31 15L32 9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
    <div role="group" aria-label={tr(prompt)} className="sticker-options">
      {options.map(option => {
        const picked = answer?.value === option.value
        const isFreeDragging = freeDrag?.id === id && freeDrag?.value === option.value
        return <div
          key={option.value}
          data-option-id={id + '__' + option.value}
          role="button"
          tabIndex={0}
          aria-pressed={picked}
          className={'sticker-option-card' + (picked || isFreeDragging ? ' slot-peeled' : '')}
          onClick={e => {
            // Allow tapping the label/card area directly on mobile & desktop without interfering with peel canvas.
            if (e.target.closest('.sf-peel-host')) return
            onPick(id, option, e.currentTarget.querySelector('.sticker-art'))
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onPick(id, option, e.currentTarget.querySelector('.sticker-art'))
            }
          }}
        >
          <span className="sticker-art">
            <StickerContourGhost art={option.art} active={picked || isFreeDragging} />
            <StickerForgePeel
              art={option.art}
              picked={picked}
              sound={sound}
              pause={pause}
              isFreeDragging={isFreeDragging}
              onSelect={rect => onPick(id, option, rect)}
              onFreeDragStart={info => onFreeDragStart({ id, option, ...info })}
            />
            {picked && <b><Check size={15} strokeWidth={3} /></b>}
          </span>
          <strong>{tr(option.label)}</strong>
          <small>{tr(option.sub)}</small>
        </div>
      })}
    </div>
  </section>
}

function Fridge({ current, door, answers, jump, note, noteError, setNote, expanded, setExpanded, undo, done, dropActive }) {
  const { tr } = useLanguage()
  return <aside className="fridge-shell" aria-label={tr("Your sticker fridge")}>
    <div ref={door} className={'icebox' + (dropActive ? ' drop-active' : '')}>
      <div className="door-grip" /><div className="freezer" aria-hidden="true"><span>pairadox.</span></div>
      <span className="hinge top-hinge" /><span className="hinge bottom-hinge" />
      <div className="fridge-note">
        <textarea aria-label={tr("Fridge note about you")} maxLength={MAX_NOTE_LENGTH} value={note}
          onChange={e => setNote(e.target.value)} placeholder={tr("Write a little about yourself…")} />
        <small>{note.length} / {MAX_NOTE_LENGTH}</small>
        {noteError && (
          <small role="alert" className="block text-[11px] font-semibold mt-1" style={{ color: 'var(--pink-deep)' }}>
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

export function QuizPage({ onComplete }) {
  const { tr } = useLanguage()
  const { profile, profileLoading } = useAuth()

  if (profileLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-sm text-slate-600 dark:text-slate-300">
        {tr("Loading your saved stickers…")}
      </div>
    )
  }

  return <QuizBoard key={profile?.id || 'guest'} initialProfile={profile} onComplete={onComplete} />
}

function QuizBoard({ initialProfile, onComplete }) {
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
  const [sound, setSound] = useState(true)
  const [freeDrag, setFreeDrag] = useState(null) // unclipped viewport drag state
  const freeDragRef = useRef(null)
  const door = useRef(null)
  const flyer = useRef(null)
  const returnFlyer = useRef(null)
  const flight = useRef(null)
  const dirtyRef = useRef(false)
  const saveTimerRef = useRef(null)
  const [index, setIndex] = useState(0)
  const [backwards, setBackwards] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const advanceTimer = useRef(null)
  // Direct links or a previously scrolled profile must not hide the freezer.
  useLayoutEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [])
  // Preload all sticker images once so every question (including Q11–Q15) renders instantaneously.
  useEffect(() => {
    const seen = new Set()
    for (const item of questions) {
      for (const opt of item.options) {
        if (!opt.art || seen.has(opt.art)) continue
        seen.add(opt.art)
        const img = new Image()
        img.src = '/stickers/' + opt.art + '.webp'
      }
    }
    const cherry = new Image()
    cherry.src = '/stickers/cherries.webp'
  }, [])
  const q = questions[index]
  const last = index === questions.length - 1
  const answers = Object.fromEntries(questions.map(q => [q.id, q.options.find(o => o.value === lifestyle[q.id])]))
  const count = Object.values(answers).filter(Boolean).length
  const mustHaveCount = Object.values(importance).filter(lvl => lvl === 'must-have').length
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

  function getMagnetRect(id) {
    const magnet = document.getElementById('magnet-' + id)
    if (!magnet) return null
    const target = magnet.firstElementChild || magnet
    return target.getBoundingClientRect()
  }

  function getOptionArt(id, value) {
    const question = questions.find(item => item.id === id)
    return question?.options.find(opt => opt.value === value)?.art || null
  }

  function animateFlyer({ el, src, from, to, isPeelReturn = false, delay = 0 }) {
    if (!el || !el.offsetParent || !from || !to) return
    el.getAnimations().forEach(a => a.cancel())
    const origin = el.offsetParent.getBoundingClientRect()
    el.src = src
    Object.assign(el.style, {
      top: to.top - origin.top + 'px',
      left: to.left - origin.left + 'px',
      width: to.width + 'px',
      height: to.height + 'px',
    })
    const dx = from.left + from.width / 2 - to.left - to.width / 2
    const dy = from.top + from.height / 2 - to.top - to.height / 2
    const startScale = Math.max(0.4, (from.width || to.width) / (to.width || 1))
    const transform = (x, y, scale, angle) =>
      `translate(${x}px, ${y}px) scale(${scale}) rotate(${angle}deg)`

    if (isPeelReturn) {
      // Lift cleanly off the fridge, arc back front-facing, and settle into the slot.
      el.animate([
        { opacity: 1, transform: transform(dx, dy, startScale, 6) },
        { opacity: 1, transform: transform(dx * 0.56, dy * 0.52 - 52, Math.max(1.18, startScale * 1.12), -10), offset: 0.48 },
        { opacity: 1, transform: transform(0, -4, 1.06, 2), offset: 0.86 },
        { opacity: 1, transform: transform(0, 0, 1, 0) },
      ], { duration: 400, delay, easing: 'cubic-bezier(.22,.8,.28,1)' })
    } else {
      // Lift front-facing off the board, arc smoothly, and settle onto the fridge.
      el.animate([
        { opacity: 1, transform: transform(dx, dy, startScale, -8) },
        { opacity: 1, transform: transform(dx * 0.46, dy * 0.5 - 48, 1.24, 10), offset: 0.5 },
        { opacity: 1, transform: transform(0, 0, 0.9, -3) },
      ], { duration: 320, delay, easing: 'cubic-bezier(.2,.82,.3,1)' })
    }
  }

  function pick(id, option, sourceElOrRect, opts = {}) {
    pause()
    const prevValue = lifestyle[id]
    const isSame = prevValue === option.value
    const fromRect = sourceElOrRect?.getBoundingClientRect
      ? sourceElOrRect.getBoundingClientRect()
      : sourceElOrRect
    if (!isSame) remember()

    // If replacing an existing sticker on the fridge, peel the OLD one back to the board simultaneously!
    let returning = null
    if (prevValue && !isSame) {
      const oldMagnetRect = getMagnetRect(id)
      const oldArt = getOptionArt(id, prevValue)
      if (oldMagnetRect && oldArt) {
        returning = { id, value: prevValue, art: oldArt, from: oldMagnetRect }
      }
    }

    flight.current = {
      incoming: { id, value: option.value, art: option.art, from: fromRect },
      returning,
      isUndo: false,
    }
    dirtyRef.current = true
    setLifestyle(prev => ({ ...prev, [id]: option.value }))
    setImportance(prev => ({ ...prev, [id]: prev[id] || 'flexible' }))

    // Audio plays only live while interactively peeling via sticker-forge (stops immediately when you pause).

    const shouldAdvance = !opts.skipAdvance && !last && !returning
    if (shouldAdvance) {
      setAdvancing(true)
      advanceTimer.current = setTimeout(() => move(index + 1), reduced ? 320 : 620)
    } else if (!opts.skipAdvance && !last && returning) {
      // Wait slightly longer when both stickers are animating so the user enjoys the dual peel!
      setAdvancing(true)
      advanceTimer.current = setTimeout(() => {
        move(index + 1)
      }, reduced ? 360 : 880)
    }
  }

  // Full-viewport unclipped drag handoff after a full peel-off (~78%):
  // Unfolds smoothly from curled side -> front-facing with a gentle spin settle (just like dovvstudio.com).
  function startFreeDrag({ id, option, art, rect, clientX, clientY, direction, pointerId = null }) {
    pause()
    let lastX = clientX
    let lastPos = { x: clientX, y: clientY }
    const spinStart = (direction?.x ?? 1) >= 0 ? -24 : 24
    const dragInfo = {
      id,
      value: option.value,
      art,
      option,
      width: rect.width,
      height: rect.height,
      x: clientX,
      y: clientY,
      tilt: 0,
      spinStart,
      overFridge: false,
      unfoldKey: Date.now(),
    }
    freeDragRef.current = dragInfo
    setFreeDrag(dragInfo)

    const updateDragPos = (px, py) => {
      const current = freeDragRef.current
      if (!current) return
      const vx = px - lastX
      lastX = px
      lastPos = { x: px, y: py }
      const doorRect = door.current?.getBoundingClientRect()
      const overFridge = Boolean(
        doorRect &&
        px >= doorRect.left - 36 &&
        px <= doorRect.right + 36 &&
        py >= doorRect.top - 36 &&
        py <= doorRect.bottom + 36
      )
      const next = {
        ...current,
        x: px,
        y: py,
        tilt: Math.max(-16, Math.min(16, vx * 1.15)),
        overFridge,
      }
      freeDragRef.current = next
      setFreeDrag(next)
    }

    const cleanupDrag = () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    }

    const finishDrag = (px, py) => {
      cleanupDrag()
      const current = freeDragRef.current
      freeDragRef.current = null
      setFreeDrag(null)
      if (!current) return

      const x = Number.isFinite(px) ? px : lastPos.x
      const y = Number.isFinite(py) ? py : lastPos.y
      const doorRect = door.current?.getBoundingClientRect()
      const droppedOnFridge = Boolean(
        doorRect &&
        x >= doorRect.left - 48 &&
        x <= doorRect.right + 48 &&
        y >= doorRect.top - 48 &&
        y <= doorRect.bottom + 48
      )
      // On desktop the fridge sits to the right; on mobile it sits above the sticker book.
      const draggedTowardFridge = window.innerWidth <= 790
        ? y < rect.top - 24
        : x > rect.right + 40
      if (droppedOnFridge || draggedTowardFridge) {
        const dropRect = {
          left: x - current.width / 2,
          top: y - current.height / 2,
          width: current.width,
          height: current.height,
        }
        pick(current.id, current.option, dropRect)
      }
    }

    const onPointerMove = (e) => {
      if (pointerId !== null && e.pointerId !== pointerId) return
      updateDragPos(e.clientX, e.clientY)
    }

    const onTouchMove = (e) => {
      if (!e.touches?.length) return
      e.preventDefault()
      updateDragPos(e.touches[0].clientX, e.touches[0].clientY)
    }

    const onPointerUp = (e) => {
      if (pointerId !== null && e.pointerId !== pointerId) return
      finishDrag(e.clientX, e.clientY)
    }

    const onTouchEnd = (e) => {
      const t = e.changedTouches?.[0]
      finishDrag(t?.clientX, t?.clientY)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
  }

  // Run incoming (board → fridge) and/or returning (fridge → board) peel flights!
  useLayoutEffect(() => {
    if (!flight.current) return
    const { incoming, returning } = flight.current
    flight.current = null

    if (incoming) {
      const magnet = document.getElementById('magnet-' + incoming.id)
      if (magnet) {
        const board = magnet.parentElement
        if (board && getComputedStyle(board).overflowX === 'auto') {
          board.scrollLeft = magnet.offsetLeft - (board.clientWidth - magnet.offsetWidth) / 2
        }
        if (!reduced) {
          const print = magnet.firstElementChild
          if (print && door.current) {
            for (const node of [door.current, print]) node.getAnimations().forEach(a => a.cancel())
            const to = print.getBoundingClientRect()
            animateFlyer({
              el: flyer.current,
              src: '/stickers/' + incoming.art + '.webp',
              from: incoming.from,
              to,
              isPeelReturn: false,
            })
            print.animate([
              { opacity: 0, transform: 'scale(.84)' },
              { opacity: 1, transform: 'scale(1.14)', offset: .42 },
              { opacity: 1, transform: 'scale(1)' },
            ], { duration: 190, delay: 290, fill: 'backwards' })
            door.current.animate([0, -5, 5, -3, 2, 0].map(x => ({
              transform: 'translateX(' + x + 'px) rotate(' + x * .14 + 'deg)',
            })), { duration: 330, delay: 270 })
          }
        }
      }
    }

    if (returning && !reduced) {
      const slotBtn = document.querySelector(`[data-option-id="${returning.id}__${returning.value}"] .sticker-art`)
      const to = slotBtn?.getBoundingClientRect()
      if (to && door.current) {
        door.current.animate([0, 4, -3, 2, 0].map(x => ({
          transform: 'translateX(' + x + 'px) rotate(' + x * .1 + 'deg)',
        })), { duration: 240 })
        animateFlyer({
          el: returnFlyer.current,
          src: '/stickers/' + returning.art + '.webp',
          from: returning.from,
          to,
          isPeelReturn: true,
        })
      }
    }
  }, [lifestyle, index, reduced])

  function jump(id) {
    move(questions.findIndex(item => item.id === id))
  }

  function undo() {
    const prevSnapshot = history.at(-1)
    if (!prevSnapshot) return
    const { index: previous, lifestyle: prevLifestyle, importance: prevImportance } = prevSnapshot

    // Find which question changed so we can peel the sticker off the fridge back onto the board!
    const changedId = questions.find(item => lifestyle[item.id] !== prevLifestyle[item.id])?.id
    let returning = null
    let incoming = null

    if (changedId) {
      const currentVal = lifestyle[changedId]
      const prevVal = prevLifestyle[changedId]
      if (currentVal) {
        const oldMagnetRect = getMagnetRect(changedId)
        const oldArt = getOptionArt(changedId, currentVal)
        if (oldMagnetRect && oldArt) {
          returning = { id: changedId, value: currentVal, art: oldArt, from: oldMagnetRect }
        }
      }
      if (prevVal) {
        const restoreBtn = document.querySelector(`[data-option-id="${changedId}__${prevVal}"] .sticker-art`)
        const restoreArt = getOptionArt(changedId, prevVal)
        if (restoreArt) {
          incoming = {
            id: changedId,
            value: prevVal,
            art: restoreArt,
            from: restoreBtn?.getBoundingClientRect() || null,
          }
        }
      }
    }

    flight.current = (returning || incoming) ? { incoming, returning, isUndo: true } : null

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
    if (onComplete) onComplete()
    else navigate('matches')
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
    <img ref={returnFlyer} alt="" className="flying-sticker flying-return" />
    {freeDrag && (
      <div
        key={freeDrag.unfoldKey}
        className={'free-drag-wrap' + (freeDrag.overFridge ? ' is-over-fridge' : '')}
        style={{
          left: freeDrag.x + 'px',
          top: freeDrag.y + 'px',
          width: freeDrag.width + 'px',
          height: freeDrag.height + 'px',
          transform: `translate(-50%, -50%) rotate(${freeDrag.tilt}deg)`,
          '--spin-start': `${freeDrag.spinStart}deg`,
        }}
        aria-hidden="true"
      >
        <img
          src={'/stickers/' + freeDrag.art + '.webp'}
          alt=""
          draggable="false"
          className="free-drag-unfold"
        />
      </div>
    )}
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
          onClick={() => setSound(!sound)}>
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
            <button onClick={() => { remember(); setFreeDrag(null); freeDragRef.current = null; dirtyRef.current = true; setLifestyle({}); move(0) }}
              disabled={!count}><RotateCcw size={13} /> {tr("Clear stickers")}</button>
          </div>
          <div className={'question-stage' + (backwards ? ' reverse' : '') + (advancing ? ' advancing' : '')}>
            <StickerRow key={q.id} question={q} number={index + 1} pause={pause}
              answer={answers[q.id]} importance={importance[q.id]} mustHaveCount={mustHaveCount}
              sound={sound} onPick={pick}
              freeDrag={freeDrag} onFreeDragStart={startFreeDrag}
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
          setExpanded={open => { pause(); setExpanded(open) }} undo={history.length ? undo : undefined} done={done}
          dropActive={Boolean(freeDrag?.overFridge)} />
      </div>
    </div>
  </div>
}

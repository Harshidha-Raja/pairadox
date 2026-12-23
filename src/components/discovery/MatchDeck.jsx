import { profileBio } from '../../i18n/demoCopy'
import { useLanguage } from '../../i18n/useLanguage'
import { useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform, useReducedMotion } from 'framer-motion'
import { X, Bookmark, Undo2, Heart, MapPin, ArrowUpRight, MessageCircle, Check, ArrowRight, Repeat2 } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { StickerStrip } from '../ui/StickerStrip'
import { useApp } from '../../context/AppContext'
import { formatINR } from '../../services/format'
import { getOptionLabel } from '../../data/quizQuestions'

const status = {roommate:'Has a room',room:'Needs a room',both:'Flexible'}

function SwipeCard({item,currentUser,open,onSwipe}) {
  const { tr } = useLanguage()
  const {profile:p,compatibility:c}=item
  const x=useMotionValue(0)
  const rotate=useTransform(x,[-180,180],[-9,9])
  const left=useTransform(x,[-85,-10],[1,0])
  const right=useTransform(x,[10,85],[0,1])
  const reduced=useReducedMotion()
  const shared=c.secondaryBreakdown.filter(q=>q.isMatch).length
  const bars=[['Daily habits',c.percentage],['Other preferences',Math.round(100*shared/c.secondaryBreakdown.length)]]
  const stickerItems = Object.entries(p.lifestyle || {})
    .filter(([, val]) => Boolean(val))
    .map(([questionId, value]) => ({
      questionId,
      value,
      label: tr(getOptionLabel(questionId, value)),
      shared: Boolean(currentUser?.lifestyle?.[questionId] && currentUser.lifestyle[questionId] === value),
    }))
  return <motion.article className="swipe-card" drag="x" dragConstraints={{left:0,right:0}} dragElastic={.85}
    style={{x,rotate:reduced?0:rotate,touchAction:'pan-y'}}
    onDragEnd={(_,info)=>{if(Math.abs(info.offset.x)>82)onSwipe(info.offset.x>0)}}>
    <div className="portrait">
      <span className="sticker-badge" style={{ '--tilt': '-2deg', background: 'var(--cream)', color: 'var(--ink)' }}>{tr(status[p.lookingFor])}</span>
      <span className="score-badge" style={{ position: 'absolute', top: 12, right: 14, left: 'auto', '--tilt': '4deg' }}>{c.percentage}%</span>
      <Avatar profile={p} size={94} showRing={false}/>
      <motion.em style={{opacity:left}}>{tr("Skip")}</motion.em>
      <motion.em style={{opacity:right}}>{tr("Save")}</motion.em>
    </div>
    <div className="match-copy">
      <button className="match-title" onClick={()=>open(p)}>{p.name}, {p.age}<ArrowUpRight size={22}/></button>
      <div className="place"><MapPin size={15}/>{tr(p.locality)} · {formatINR(p.budgetMin)}–{formatINR(p.budgetMax)}</div>
      <div className="my-3"><StickerStrip items={stickerItems} max={5} /></div>
      <p>{profileBio(p, tr)}</p>
      {bars.map(([label,pct])=><div className="stat" key={label}><span>{tr(label)}</span><div><motion.b initial={{width:0}} animate={{width:pct+'%'}} transition={{duration:.48}}/></div><strong>{pct}%</strong></div>)}
      <button className="more-about" onClick={()=>open(p)}>{tr("View profile & match details")} <ArrowRight size={16}/></button>
    </div>
  </motion.article>
}

export function MatchDeck({matches,open}){
  const { tr } = useLanguage()
  const {savedProfileIds,toggleSaveProfile,getRequestWithUser,sendMatchRequest,navigate,currentUser}=useApp()
  const [past,setPast]=useState([])
  const [focus,setFocus]=useState(null)
  const [direction,setDirection]=useState(1)
  const [tab,setTab]=useState('All')
  const reduced=useReducedMotion()
  const pool=matches.filter(({profile:p,compatibility:c})=>tab==='All'||(tab==='High match'?c.percentage>=80:tab==='Connected'?getRequestWithUser(p.id)?.status==='accepted':!getRequestWithUser(p.id)))
  const rest=pool.filter(m=>!past.some(prev=>prev.id===m.profile.id))
  const top=rest.find(m=>m.profile.id===focus)||rest[0]
  const p=top?.profile
  const req=p&&getRequestWithUser(p.id)
  const saved=p&&savedProfileIds.includes(p.id)
  const restricted=p&&Boolean(p.isMinor)!==Boolean(currentUser.isMinor)
  function move(save){
    if(!p)return
    if(save&&!saved)toggleSaveProfile(p.id)
    setDirection(save?1:-1)
    setFocus(null)
    setPast([...past,{id:p.id,didSave:save&&!saved}])
  }
  function undo(){
    const prev=past.at(-1)
    if(prev.didSave&&savedProfileIds.includes(prev.id))toggleSaveProfile(prev.id)
    setFocus(prev.id)
    setDirection(-1)
    setPast(past.slice(0,-1))
  }
  return <div className="match-layout">
    <div className="deck">
      <div className="deck-count"><button onClick={undo} disabled={!past.length}><Undo2 size={15}/> {tr("Undo")}</button>
        <span aria-live="polite">{rest.length} {tr("of")} {pool.length} {tr("left")}</span></div>
      <AnimatePresence mode="wait" initial={false} custom={direction}>
        {p?<motion.div key={p.id} custom={direction} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit="out"
          variants={{out:d=>({x:reduced?0:d*85,opacity:0,rotate:reduced?0:d*4})}} transition={{duration:.16}}>
          <SwipeCard item={top} currentUser={currentUser} open={open} onSwipe={move}/>
          <div className="deck-tools">
            <button title={tr("Skip")} aria-label={tr("Skip profile")} onClick={()=>move(false)}><X/></button>
            <button disabled={restricted||req?.status==='declined'} onClick={()=>req?navigate('messages',{thread:p.id}):sendMatchRequest(p.id)}>
              {req?.status==='accepted'?<MessageCircle size={19}/>:req?<Check size={19}/>:<Heart size={19}/>}
              {tr(restricted?'Managed profile':!req?'Send request':req.status==='accepted'?'Open chat':req.status==='declined'?'Declined':req.fromId===p.id?'Review request':'Request sent')}
            </button>
            <button aria-pressed={saved} aria-label={tr(saved?'Unsave profile':'Save profile')} title={tr(saved?'Unsave':'Save')} onClick={()=>toggleSaveProfile(p.id)}>
              <motion.span key={String(saved)} initial={{scale:.68}} animate={{scale:1}}><Bookmark fill={saved?'currentColor':'none'}/></motion.span>
            </button>
          </div>
          <small className="swipe-hint">{tr("Swipe left to skip · Swipe right to save")}</small>
        </motion.div>:<motion.div key="done" className="deck-done" initial={{opacity:0}} animate={{opacity:1}}>
          <h2>{tr(pool.length?'You’ve seen this group.':'No matches in this group yet.')}</h2>
          <button onClick={()=>{setPast([]);setFocus(null);setTab('All')}}><Repeat2 size={18}/>{tr("Show all again")}</button>
        </motion.div>}
      </AnimatePresence>
    </div>
    <section className="queue">
      <h2>{tr("Your matches")}</h2>
      <div className="chips">{['All','New','High match','Connected'].map(k=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);setPast([]);setFocus(null)}}>{tr(k)}</button>)}</div>
      <div className="queue-list">{rest.map(({profile:q,compatibility:c})=>
        <button key={q.id} aria-pressed={q.id===p?.id} onClick={()=>{
          if(q.id===p?.id) open(q)
          else{setFocus(q.id);if(window.innerWidth<800)document.querySelector('.deck').scrollIntoView({behavior:reduced?'instant':'smooth'})}
        }}>
          <Avatar profile={q} size={48} showRing={false}/><span><strong>{q.name}</strong><small>{tr(q.locality)}</small></span><b>{c.percentage}%</b>
        </button>)}</div>
    </section>
  </div>
}

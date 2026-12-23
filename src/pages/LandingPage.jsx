import { useLanguage } from '../i18n/useLanguage'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Check, Sparkles, Bookmark, MessageCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'

const options = [
  ['roommate','🏠','I have a room','Find someone to move in with me.'],
  ['room','🔎','I need a room','Find a place with a compatible roommate.'],
  ['both','🤝','I’m flexible','Find a person first and look together.']
]

function Lounge(){
  const { tr } = useLanguage()
  const {toggleTheme,theme} = useApp()
  const [purr,setPurr]=useState(0)
  return <div className="lounge">
    <img src="/flatmates.png" alt={tr("Two flatmates sharing a sofa with a sleeping cat")} fetchPriority="high" width="1254" height="1254"/>
    <button className="lamp" aria-label={tr("Switch theme with the lamp")} title={tr("Switch theme")} onClick={toggleTheme}/>
    <button className="cat" aria-label={tr("Pet the cat")} title={tr("Pet the cat")} onClick={()=>setPurr(v=>v+1)}>
      {purr>0 && <motion.span key={purr} initial={{opacity:0,y:0,scale:.5}} animate={{opacity:[0,1,1,0],y:-70,scale:1.25}} transition={{duration:1.15}}>{tr(purr%2?'♥':'purrr')}</motion.span>}
    </button>
    <AnimatePresence>{theme==='dark'&&<motion.div className="light-pool" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/>}</AnimatePresence>
  </div>
}

export function LandingPage(){
  const { tr } = useLanguage()
  const {currentUser,updateProfile,navigate}=useApp()
  const [choice,setChoice]=useState(currentUser.searchIntent || 'room')
  const start=()=>{
    updateProfile({lookingFor:choice,searchIntent:choice})
    navigate('matches')
  }
  return <>
    <section className="intro">
      <h1>{tr("Find your")} <span>{tr("roommate")}<span>.</span></span>
        <svg aria-hidden="true" viewBox="0 0 72 69"><path d="M6 31Q11 17 12 6M24 42Q42 20 52 17M36 58Q53 51 64 52" stroke="currentColor" strokeWidth="7" strokeLinecap="round" fill="none"/></svg>
      </h1>
      <Lounge/>
      <div className="situations">
        <fieldset><legend>{tr("What’s your situation?")}</legend>
        {options.map(([key,icon,title,desc])=><label className="pick" key={key}>
          <input type="radio" name="situation" checked={choice===key} onChange={()=>setChoice(key)}/>
          <span className="sticker" aria-hidden="true">{icon}</span>
          <span><strong>{tr(title)}</strong><small>{tr(desc)}</small></span>
          <span className="choice-dot">{choice===key&&<motion.b layoutId="pick-dot" transition={{type:'spring',stiffness:460,damping:30}}><Check strokeWidth={3} size={15}/></motion.b>}</span>
        </label>)}</fieldset>
        <button className="go" onClick={start}>{tr("Get started")} <ArrowRight size={21}/></button>
      </div>
    </section>
    <section className="steps" id="how-it-works">
      <h2>{tr("How it works")}</h2>
      <div>{[[Sparkles,'Set your routine','Choose how you like to sleep, study and share a space.','quiz'],[Bookmark,'Compare roommates','Save profiles and see where your habits line up.','explore'],[MessageCircle,'Start a chat','Talk through the details once you both accept.','messages']].map(([Icon,title,copy,id])=>
        <button onClick={()=>navigate(id)} key={id}><Icon/><strong>{tr(title)}<ArrowRight size={17}/></strong><small>{tr(copy)}</small></button>)}</div>
    </section>
  </>
}

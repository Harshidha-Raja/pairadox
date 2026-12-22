import {useState} from 'react'
import {AnimatePresence,motion} from 'framer-motion'
import {ArrowRight, ArrowLeft, Check, ChevronDown} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { IMPORTANCE_LEVELS, QUIZ_QUESTIONS } from '../data/quizQuestions'

export function QuizPage(){
  const {currentUser,updateQuizAnswer,navigate,showToast}=useApp()
  const [index,setIndex]=useState(0)
  const q=QUIZ_QUESTIONS[index], total=QUIZ_QUESTIONS.length
  const value=currentUser.lifestyle[q.id]
  const importance=currentUser.importance[q.id]||'flexible'
  const slider=['noise','cleanliness'].includes(q.id)
  const choices=q.id==='cleanliness'?[...q.options].reverse():q.options
  const set=v=>updateQuizAnswer(q.id,v,importance)
  function forward(){
    if(index<total-1)setIndex(index+1)
    else{showToast('Matches updated.','success');navigate('explore')}
  }
  return <section className="quiz-wrap">
    <div className="quiz-head">
      <button aria-label="Back" onClick={()=>index===0?navigate('profile'):setIndex(index-1)}><ArrowLeft/></button>
      <label><select aria-label="Jump to question" value={index} onChange={e=>setIndex(Number(e.target.value))}>{QUIZ_QUESTIONS.map((item,i)=><option value={i} key={item.id}>{item.category}</option>)}</select><ChevronDown size={16}/></label>
      <span>{index+1} / {total}</span>
    </div>
    <div className="quiz-line"><motion.div animate={{width:100*(index+1)/total+'%'}}/></div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={q.id} initial={{x:12,opacity:0}} animate={{x:0,opacity:1}} exit={{x:-12,opacity:0}} transition={{duration:.15}}>
        <h1>{q.prompt}</h1>
        {slider?<div className="rating">
          <strong>{choices.find(o=>o.value===value)?.label}</strong>
          <input aria-label={q.category} type="range" min="0" max={choices.length-1} step="1" value={Math.max(0,choices.findIndex(o=>o.value===value))} onChange={e=>set(choices[e.target.value].value)}/>
          <div>{choices.map(opt=><button key={opt.value} aria-pressed={opt.value===value} onClick={()=>set(opt.value)}>{opt.label}</button>)}</div>
          <p>{choices.find(o=>o.value===value)?.sub}</p>
        </div>:<fieldset aria-label={q.category}>{choices.map(o=><label className="pick" key={o.value}>
          <input type="radio" name={q.id} checked={value===o.value} onChange={()=>set(o.value)}/>
          <span className="sticker" aria-hidden="true">{o.emoji}</span>
          <span><strong>{o.label}</strong><small>{o.sub}</small></span>
          <span className="choice-dot">{value===o.value&&<motion.b layoutId="quiz-dot"><Check size={15}/></motion.b>}</span>
        </label>)}</fieldset>}
        <h2>How important is this to you?</h2>
        <div className="chips">{IMPORTANCE_LEVELS.map(i=><button key={i.id} aria-pressed={i.id===importance} onClick={()=>updateQuizAnswer(q.id,value,i.id)}>{i.label}</button>)}</div>
      </motion.div>
    </AnimatePresence>
    <button className="go" onClick={forward} disabled={!value}>{index===total-1?'See my matches':'Continue'} <ArrowRight size={19}/></button>
    <button className="finish-early" onClick={()=>navigate('explore')}>Save and see matches now</button>
  </section>
}

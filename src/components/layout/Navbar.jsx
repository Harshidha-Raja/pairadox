import { LanguageSwitch } from '../../i18n/LanguageProvider'
import { useLanguage } from '../../i18n/useLanguage'
import { useState, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Sun, Moon, ChevronDown, UserRound, LogIn, LayoutDashboard, Settings, Users, Calculator, Home, ShieldCheck, ListChecks, LogOut, Building2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { fetchMyConnections } from '../../lib/connections'
import { checkIsAdmin } from '../../lib/listings'
import { getFriendlyAuthError } from '../../lib/authHelpers'
import { Avatar } from '../ui/Avatar'
import { MusicButton } from './BackgroundMusic'
import { DEMO_ACCOUNT_IDS } from '../../data/mockProfiles'

const links = [
  ['landing','Home'],
  ['explore','Discover'],
  ['matches','Matches'],
  ['rooms','Rooms'],
  ['requests','Requests'],
  ['saved','Saved'],
  ['messages','Chat'],
]
const menu = [
  ['quiz','My fridge',ListChecks],
  ['my-listings','My listings',Building2],
  ['calculator','Split bills',Calculator],
  ['dashboard','My dashboard',LayoutDashboard],
  ['profile','Edit profile',UserRound],
  ['compare','Compare',Users],
  ['living','Household',Home],
  ['settings','Settings',Settings],
]

export function Navbar() {
  const { tr } = useLanguage()
  const {route,navigate,theme,toggleTheme,currentUser,profiles,switchDemoAccount,showToast,
    unreadMessagesCount,incomingRequestsCount,unreadNotificationsCount,setNotifOpen} = useApp()
  const { user, displayName, avatarUrl, signOut } = useAuth()
  const [open,setOpen] = useState(false)
  const [livePendingRequests, setLivePendingRequests] = useState(0)
  const [isAdmin, setIsAdmin] = useState(false)
  const wrap = useRef(null)
  const trigger = useRef(null)

  useEffect(() => {
    if (!user?.id) return
    let active = true
    checkIsAdmin().then(({ isAdmin: ok }) => {
      if (active) setIsAdmin(Boolean(ok))
    }).catch(() => {})
    return () => { active = false }
  }, [user?.id])

  // Check real Supabase incoming pending requests so the pink dot stays accurate.
  useEffect(() => {
    const uid = user?.id
    if (!uid) return
    let active = true
    fetchMyConnections(uid).then(({ data }) => {
      if (!active || !data) return
      const incoming = data.filter(c => c.receiver === uid && c.status === 'pending').length
      setLivePendingRequests(incoming)
    }).catch(() => {})
    return () => { active = false }
  }, [user?.id, route])

  const hasNewRequests = (user?.id ? livePendingRequests : incomingRequestsCount) > 0
  useEffect(()=>{
    if(!open) return
    const close = e=>{ if(!wrap.current?.contains(e.target)) setOpen(false) }
    const esc = e=>{ if(e.key==='Escape'){setOpen(false);trigger.current?.focus()} }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return ()=>{ document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  },[open])
  const go = id=>{ setOpen(false); navigate(id) }
  const handleLogout = async () => {
    setOpen(false)
    const { error } = await signOut()
    if (error) {
      showToast(getFriendlyAuthError(error), 'warning')
      return
    }
    showToast('You have been logged out.', 'info')
    navigate('auth')
  }
  const themeTitle = theme==='dark'?'Switch to Sticky Notes light mode':'Switch to Cherry Cola dark mode'
  return <header className="topline">
    <div className="topinner">
      <button onClick={()=>go('landing')} className="brand" aria-label={tr("Pairadox home")}><img src="/favicon.svg" alt=""/>{tr("pairadox")}<span>.</span></button>
      <nav aria-label={tr("Main")} className="desktop-links">
        {links.map(([id,name])=><button key={id} onClick={()=>go(id)} aria-current={route===id?'page':undefined}>
          {tr(name)}
          {id==='requests' && hasNewRequests && <i aria-label={tr('New match requests')}/>}
          {id==='messages' && unreadMessagesCount>0 && <i aria-label={tr('Unread messages')}/>}
          {id===route && <motion.b layoutId="current-nav" transition={{type:'spring',bounce:.17,duration:.38}}/>}
        </button>)}
      </nav>
      <div className="toptools">
        <button className="round-tool" aria-label={tr('Notifications, '+unreadNotificationsCount+' unread')} onClick={()=>setNotifOpen(true)}><Bell size={19}/>{unreadNotificationsCount>0 && <i/>}</button>
        <MusicButton />
        <div ref={wrap} className="relative">
          <button className="account-btn" aria-expanded={open} aria-label={tr("Account menu")} ref={trigger} onClick={()=>setOpen(!open)}>
            {user
              ? avatarUrl
                ? <img src={avatarUrl} alt={displayName} className="w-9 h-9 rounded-full object-cover"/>
                : <Avatar profile={currentUser} size={36} showRing={false}/>
              : <UserRound/>}<ChevronDown size={15}/>
          </button>
          <AnimatePresence>{open && <motion.div className="account-panel" initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}}>
            <strong>{user ? displayName : tr('Guest')}</strong>
            {menu.map(([id,name,Icon])=><button key={id} onClick={()=>go(id)}><Icon size={17}/>{tr(name)}</button>)}
            {user && isAdmin && (
              <button onClick={()=>go('admin/listings')}><ShieldCheck size={17}/>{tr('Admin')}</button>
            )}
            <div className="my-2 pt-2 border-t flex items-center justify-between gap-2 px-3" style={{ borderColor: 'var(--line)' }}>
              <button
                type="button"
                className="!w-auto !px-3 !py-1.5 rounded-full border-2 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                style={{ borderColor: 'var(--line)', color: 'var(--text)' }}
                title={tr(themeTitle)}
                aria-label={tr(themeTitle)}
                onClick={toggleTheme}
              >
                {theme==='dark'?<Sun size={15}/>:<Moon size={15}/>}
                {tr(theme==='dark'?'Light':'Dark')}
              </button>
              <LanguageSwitch />
            </div>
            {user
              ? <button onClick={handleLogout}><LogOut size={17}/>{tr("Log out")}</button>
              : <button onClick={()=>go('auth')}><LogIn size={17}/>{tr("Login or sign up")}</button>}
            <label>{tr("Demo profile")}<select value={currentUser.id} onChange={e=>{switchDemoAccount(e.target.value);setOpen(false);navigate('dashboard')}}>
              {profiles.filter(p=>DEMO_ACCOUNT_IDS.includes(p.id)||p.id===currentUser.id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </select></label>
          </motion.div>}</AnimatePresence>
        </div>
      </div>
    </div>
  </header>
}

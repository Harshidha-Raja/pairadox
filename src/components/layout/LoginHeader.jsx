import { useAuth } from '../../context/AuthContext'
import { Moon, Sun } from 'lucide-react'
import { LanguageSwitch } from '../../i18n/LanguageProvider'
import { useLanguage } from '../../i18n/useLanguage'
import { useApp } from '../../context/AppContext'
import { MusicButton } from './BackgroundMusic'

export function LoginHeader() {
  const { user, signOut } = useAuth()
  const { tr } = useLanguage()
  const { theme, toggleTheme } = useApp()
  return (
    <header className="topline">
      <div className="topinner">
        <div className="brand"><img src="/favicon.svg" alt="" />pairadox<span>.</span></div>
        <div className="toptools">
          {user && <button type="button" className="text-xs font-bold" onClick={signOut}>{tr("Log out")}</button>}
          <LanguageSwitch />
          <MusicButton />
          <button className="round-tool" aria-label={tr('Switch theme')} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </div>
    </header>
  )
}

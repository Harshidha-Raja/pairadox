import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n/LanguageProvider.jsx'
import { MusicProvider } from './components/layout/BackgroundMusic.jsx'
import './i18n/language.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <MusicProvider>
        <App />
      </MusicProvider>
    </LanguageProvider>
  </StrictMode>,
)

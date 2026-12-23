import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Music2 } from 'lucide-react'
import { useLanguage } from '../../i18n/useLanguage'
import { renderLoungeLoop } from '../../lib/loungeLoop'
import './backgroundMusic.css'

const MusicContext = createContext(null)

// The player lives above both headers so login and route changes keep the same beat.
export function MusicProvider({ children }) {
  const player = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => () => {
    const current = player.current
    player.current = null
    if (current) {
      clearTimeout(current.pauseTimer)
      current.context.close()
    }
  }, [])

  async function toggle() {
    setFailed(false)
    let current = player.current
    try {
      // A user gesture is required for audio on mobile browsers.
      if (!current) {
        const context = new AudioContext()
        const volume = context.createGain()
        volume.gain.value = 0
        volume.connect(context.destination)
        current = { context, volume, enabled: false }
        player.current = current
      }
      const { context, volume } = current
      clearTimeout(current.pauseTimer)
      current.enabled = !current.enabled
      setPlaying(current.enabled)

      if (!current.enabled) {
        volume.gain.setTargetAtTime(0, context.currentTime, 0.025)
        current.pauseTimer = setTimeout(() => context.suspend(), 150)
        return
      }

      await context.resume()
      if (player.current !== current || !current.enabled) return
      current.ready ??= renderLoungeLoop().then(buffer => {
        if (player.current !== current) return
        const source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(volume)
        source.start()
      })
      await current.ready
      if (player.current === current && current.enabled) {
        volume.gain.setTargetAtTime(1, context.currentTime, 0.12)
      }
    } catch {
      if (player.current !== current) return
      player.current = null
      current?.context.close()
      setPlaying(false)
      setFailed(true)
    }
  }

  return <MusicContext.Provider value={{ playing, failed, toggle }}>{children}</MusicContext.Provider>
}

export function MusicButton() {
  const { tr } = useLanguage()
  const { playing, failed, toggle } = useContext(MusicContext)
  const action = playing ? 'Pause background music' : 'Play background music'
  const title = tr(failed ? 'Music unavailable. Tap to retry.' : action)
  return (
    <button type="button" className="round-tool music-button" onClick={toggle}
      aria-pressed={playing} aria-label={failed ? title : tr('Background music')} title={title}>
      {playing ? (
        <span className="music-bars" aria-hidden="true"><span /><span /><span /><span /></span>
      ) : <Music2 size={18} aria-hidden="true" />}
    </button>
  )
}

import { useEffect, useRef, useState } from 'react'

// Loads the local MIT-licensed CatsJuice/sticker-forge WebGL engine once.
let forgeModulePromise = null
function loadStickerForge() {
  if (!forgeModulePromise) {
    const url = `${window.location.origin}/vendor/sticker-forge/sticker-forge.es.js`
    forgeModulePromise = import(/* @vite-ignore */ url)
  }
  return forgeModulePromise
}

/**
 * Clean, smooth empty die-cut recess matching the sticker's exact alpha silhouette
 * (no dots, no dashed lines, no dark blob).
 */
function useCleanCutout(src, enabled) {
  const [cutoutUrl, setCutoutUrl] = useState(null)

  useEffect(() => {
    if (!enabled || !src) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelled) return
      try {
        const size = 144
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, size, size)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, size, size)
        setCutoutUrl(canvas.toDataURL('image/png'))
      } catch {
        setCutoutUrl(null)
      }
    }
    img.src = src
    return () => { cancelled = true }
  }, [src, enabled])

  return cutoutUrl
}

export function StickerContourGhost({ art, active }) {
  const src = '/stickers/' + art + '.webp'
  const cutoutUrl = useCleanCutout(src, active)
  if (!active || !cutoutUrl) return null

  return (
    <span className="sticker-sheet-recess" aria-hidden="true">
      <img src={cutoutUrl} alt="" draggable="false" />
    </span>
  )
}

/**
 * Realistic dovvstudio-style peel-and-detach interaction powered by CatsJuice/sticker-forge:
 *  - Pull any edge smoothly to fold the sticker over with its satin white vinyl back
 *    and live velocity-reactive peel foley sound (goes silent the instant you stop moving).
 *  - Release early (< 76% peeled) -> springs naturally back flat onto the board.
 *  - Peel all the way off (>= 76%) -> detaches cleanly into an unclipped full-viewport
 *    sticker that smoothly rotates/unfolds back to FRONT-FACING under your cursor so you
 *    can drag it freely across the entire screen onto the fridge!
 *  - Quick click/tap -> cleanly selects and glides straight onto the fridge.
 */
export function StickerForgePeel({
  art,
  picked,
  sound,
  onSelect,
  onFreeDragStart,
  isFreeDragging,
  pause,
}) {
  const hostRef = useRef(null)
  const instanceRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const onFreeDragStartRef = useRef(onFreeDragStart)
  const pauseRef = useRef(pause)
  const [ready, setReady] = useState(false)
  const [isPeeling, setIsPeeling] = useState(false)
  const src = '/stickers/' + art + '.webp'

  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])
  useEffect(() => { onFreeDragStartRef.current = onFreeDragStart }, [onFreeDragStart])
  useEffect(() => { pauseRef.current = pause }, [pause])

  useEffect(() => {
    if (picked) return
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let cleanupListeners = () => {}
    let instance = null

    // Defer creation by one frame so destroyed WebGL contexts finish releasing GPU slots first
    // (fixes blank stickers after rapid question jumps or clicking "Clear stickers").
    const rafId = requestAnimationFrame(() => {
      if (disposed || !host) return
      host.innerHTML = ''
      loadStickerForge()
        .then(async (mod) => {
          if (disposed || !host) return
          const createSticker = mod.createSticker
          if (typeof createSticker !== 'function') return

          instance = await createSticker(host, {
            source: { type: 'image', src, name: art },
            outline: { width: 0 },
            edge: { width: 1.5, strength: 0.42 },
            shadow: { color: '#14060d', opacity: 0.36, blur: 10, distance: 5 },
            back: { color: '#f7f4ef', gloss: 0.34, roughness: 0.62 },
            material: { type: 'original' },
            peel: {
              radius: 0.13,
              stiffness: 0.56,
              grabWidth: 58,
              maxAngle: Math.PI,
              release: 'reset',
            },
            sound: {
              enabled: sound,
              volume: 0.62,
            },
            quality: 'medium',
            tilt: 0,
          })

          if (disposed) {
            instance?.destroy?.()
            return
          }

          const glCanvas = host.querySelector('canvas')
          const gl = glCanvas?.getContext('webgl2') || glCanvas?.getContext('webgl')
          const contextLost =
            !glCanvas || !gl || (typeof gl.isContextLost === 'function' && gl.isContextLost())

          if (contextLost) {
            instance?.destroy?.()
            instance = null
            instanceRef.current = null
            if (!disposed) setReady(false)
            return
          }

          instanceRef.current = instance
          setReady(true)

          // Android Chrome / mobile Safari / rapid resets can drop WebGL contexts;
          // fall back immediately to the crisp static sticker image instead of showing blank space.
          const onContextLost = (e) => {
            e.preventDefault()
            if (!disposed) setReady(false)
          }
          const onForgeError = () => {
            if (!disposed) setReady(false)
          }
          glCanvas.addEventListener('webglcontextlost', onContextLost, false)
          host.addEventListener('error', onForgeError, true)

        let downPoint = null
        let lastPoint = null
        let activePointerId = null
        let peeled = false
        let detached = false
        let lastDirection = { x: 1, y: 0 }

        const getSlotRect = () =>
          host.parentElement?.getBoundingClientRect() || host.getBoundingClientRect()

        const detachToFreeDrag = (clientX, clientY, fromAutoComplete = false) => {
          if (detached) return
          detached = true
          setIsPeeling(false)
          const rect = getSlotRect()
          instanceRef.current?.reset?.()
          onFreeDragStartRef.current?.({
            art,
            rect,
            clientX,
            clientY,
            direction: lastDirection,
            fromAutoComplete,
            pointerId: activePointerId,
          })
        }

        const onPointerDown = (e) => {
          if (e.pointerType !== 'touch' && e.button !== 0) return
          pauseRef.current?.()
          activePointerId = e.pointerId
          peeled = false
          detached = false
          downPoint = { x: e.clientX, y: e.clientY, time: Date.now() }
          lastPoint = { x: e.clientX, y: e.clientY }
        }

        const onWindowPointerMove = (e) => {
          if (!downPoint || (activePointerId !== null && e.pointerId !== activePointerId)) return
          lastPoint = { x: e.clientX, y: e.clientY }
        }

        const onWindowTouchMove = (e) => {
          if (!downPoint || !e.touches?.length) return
          const t = e.touches[0]
          lastPoint = { x: t.clientX, y: t.clientY }
        }

        const finishPointer = (clientX, clientY) => {
          if (!downPoint) return
          const x = Number.isFinite(clientX) ? clientX : lastPoint?.x ?? downPoint.x
          const y = Number.isFinite(clientY) ? clientY : lastPoint?.y ?? downPoint.y
          const dist = Math.hypot(x - downPoint.x, y - downPoint.y)
          const elapsed = Date.now() - downPoint.time
          downPoint = null
          activePointerId = null
          // Crisp click or tap (mouse or touch) without dragging -> fly straight onto the fridge.
          if (!detached && !peeled && dist < 12 && elapsed < 420) {
            instanceRef.current?.reset?.()
            onSelectRef.current?.(getSlotRect())
          }
        }

        const onWindowPointerUp = (e) => {
          if (activePointerId !== null && e.pointerId !== activePointerId) return
          finishPointer(e.clientX, e.clientY)
        }

        const onWindowPointerCancel = (e) => {
          if (activePointerId !== null && e.pointerId !== activePointerId) return
          downPoint = null
          activePointerId = null
          setIsPeeling(false)
        }

        const onPeelStart = () => {
          setIsPeeling(true)
          pauseRef.current?.()
        }

        const onPeelChange = (e) => {
          if (detached) return
          if (e?.detail?.direction) {
            lastDirection = e.detail.direction
          }
          const progress = e?.detail?.progress ?? 0
          // Only mark as peeled once the finger meaningfully drags past a tap wobble.
          if (progress >= 0.08) {
            peeled = true
          }
          // Only detach once the sticker is actually peeled almost completely off (~78%)!
          if (progress >= 0.78 && (lastPoint || downPoint)) {
            const pt = lastPoint || downPoint
            detachToFreeDrag(pt.x, pt.y, false)
          }
        }

        const onPeelEnd = (e) => {
          setIsPeeling(false)
          if (detached) return
          const progress = e?.detail?.progress ?? 0
          // If released past the detach threshold (not quite 78% yet), pop free
          // cleanly with the unfold-to-front animation and stick straight onto the fridge!
          if (progress >= 0.68) {
            detached = true
            onSelectRef.current?.(getSlotRect())
          }
        }

        host.addEventListener('pointerdown', onPointerDown)
        window.addEventListener('pointermove', onWindowPointerMove)
        window.addEventListener('touchmove', onWindowTouchMove, { passive: true })
        window.addEventListener('pointerup', onWindowPointerUp)
        window.addEventListener('pointercancel', onWindowPointerCancel)
        host.addEventListener('peelstart', onPeelStart)
        host.addEventListener('peelchange', onPeelChange)
        host.addEventListener('peelend', onPeelEnd)

        cleanupListeners = () => {
          glCanvas.removeEventListener('webglcontextlost', onContextLost, false)
          host.removeEventListener('error', onForgeError, true)
          host.removeEventListener('pointerdown', onPointerDown)
          window.removeEventListener('pointermove', onWindowPointerMove)
          window.removeEventListener('touchmove', onWindowTouchMove)
          window.removeEventListener('pointerup', onWindowPointerUp)
          window.removeEventListener('pointercancel', onWindowPointerCancel)
          host.removeEventListener('peelstart', onPeelStart)
          host.removeEventListener('peelchange', onPeelChange)
          host.removeEventListener('peelend', onPeelEnd)
        }
      })
      .catch(() => {
        if (!disposed) setReady(false)
      })
    })

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      cleanupListeners()
      if (instanceRef.current) {
        instanceRef.current.destroy?.()
        instanceRef.current = null
      } else if (instance) {
        instance.destroy?.()
      }
      setReady(false)
      setIsPeeling(false)
    }
  // Only recreate the WebGL sticker when art or picked state changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, art, picked])

  useEffect(() => {
    if (instanceRef.current) {
      instanceRef.current.setOptions({
        sound: { enabled: sound, volume: 0.62 },
      })
    }
  }, [sound])

  if (picked) return null

  return (
    <span
      className={
        'sf-peel-wrap' +
        (ready ? ' is-ready' : '') +
        (isPeeling ? ' is-peeling' : '') +
        (isFreeDragging ? ' is-hidden-drag' : '')
      }
    >
      {!ready && (
        <img
          src={src}
          alt=""
          draggable="false"
          className="sf-fallback-img"
        />
      )}
      <div
        ref={hostRef}
        className="sf-peel-host"
        onClick={(e) => {
          // Handles touch taps, keyboard activation, or pre-WebGL fallback clicks.
          if (!ready || e.detail === 0) {
            const slotRect =
              e.currentTarget.parentElement?.getBoundingClientRect() ||
              e.currentTarget.getBoundingClientRect()
            onSelectRef.current?.(slotRect)
          }
        }}
      />
    </span>
  )
}

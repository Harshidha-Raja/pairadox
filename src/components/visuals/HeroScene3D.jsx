import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Apartment2D } from './Apartment2D'

function canUseWebGL() {
  try {
    if (typeof window === 'undefined') return false
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return false
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function buildFlameMascot() {
  const group = new THREE.Group()

  // Sculpted rounded flame body via LatheGeometry
  const points = [
    new THREE.Vector2(0.001, -0.62),
    new THREE.Vector2(0.32, -0.56),
    new THREE.Vector2(0.54, -0.34),
    new THREE.Vector2(0.58, -0.05),
    new THREE.Vector2(0.49, 0.28),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.14, 0.78),
    new THREE.Vector2(0.02, 0.94),
    new THREE.Vector2(0.001, 0.96),
  ]
  const bodyGeo = new THREE.LatheGeometry(points, 32)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xff642e,
    emissive: 0xff4757,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  })
  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.castShadow = true
  group.add(body)

  // Warm golden inner belly
  const bellyGeo = new THREE.SphereGeometry(0.36, 24, 24)
  bellyGeo.scale(0.95, 1.1, 0.62)
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xffb347,
    emissive: 0xffb347,
    emissiveIntensity: 0.32,
    roughness: 0.3,
  })
  const belly = new THREE.Mesh(bellyGeo, bellyMat)
  belly.position.set(0, -0.14, 0.28)
  group.add(belly)

  // Playful flame side crests
  const crestGeo = new THREE.ConeGeometry(0.16, 0.42, 16)
  const crestMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb347,
    emissive: 0xff642e,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    clearcoat: 0.7,
  })
  const crestL = new THREE.Mesh(crestGeo, crestMat)
  crestL.position.set(-0.28, 0.52, -0.05)
  crestL.rotation.z = 0.42
  group.add(crestL)
  const crestR = new THREE.Mesh(crestGeo, crestMat)
  crestR.position.set(0.24, 0.46, -0.08)
  crestR.rotation.z = -0.45
  group.add(crestR)

  // Expressive eyes group (tracks cursor!)
  const eyesGroup = new THREE.Group()
  eyesGroup.position.set(0, 0.06, 0.48)
  const eyeGeo = new THREE.SphereGeometry(0.115, 20, 20)
  eyeGeo.scale(0.9, 1.12, 0.65)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.1 })
  const shineGeo = new THREE.SphereGeometry(0.036, 12, 12)
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff })

  ;[-0.19, 0.19].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(x, 0, 0)
    const shine = new THREE.Mesh(shineGeo, shineMat)
    shine.position.set(x - 0.03, 0.04, 0.07)
    eyesGroup.add(eye, shine)
  })
  group.add(eyesGroup)

  // Rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.08, 12, 12)
  cheekGeo.scale(1.2, 0.65, 0.4)
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xff4757, transparent: true, opacity: 0.55 })
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat)
  cheekL.position.set(-0.31, -0.09, 0.44)
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat)
  cheekR.position.set(0.31, -0.09, 0.44)
  group.add(cheekL, cheekR)

  // Smile
  const smileGeo = new THREE.TorusGeometry(0.09, 0.022, 10, 20, Math.PI)
  const smileMat = new THREE.MeshBasicMaterial({ color: 0x7c2d12 })
  const smile = new THREE.Mesh(smileGeo, smileMat)
  smile.position.set(0, -0.09, 0.53)
  smile.rotation.z = Math.PI
  group.add(smile)

  // Rounded mini arms
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.22, 8, 14)
  const armL = new THREE.Mesh(armGeo, bodyMat)
  armL.position.set(-0.6, -0.14, 0.06)
  armL.rotation.z = 0.72
  const armR = new THREE.Mesh(armGeo, bodyMat)
  armR.position.set(0.6, -0.08, 0.14)
  armR.rotation.z = -0.85
  group.add(armL, armR)

  group.userData = { eyesGroup, armR, armL }
  return group
}

function buildWaterMascot() {
  const group = new THREE.Group()

  const points = [
    new THREE.Vector2(0.001, -0.62),
    new THREE.Vector2(0.34, -0.56),
    new THREE.Vector2(0.55, -0.32),
    new THREE.Vector2(0.58, -0.04),
    new THREE.Vector2(0.47, 0.28),
    new THREE.Vector2(0.27, 0.58),
    new THREE.Vector2(0.09, 0.82),
    new THREE.Vector2(0.001, 0.92),
  ]
  const bodyGeo = new THREE.LatheGeometry(points, 32)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.18,
    roughness: 0.1,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: 0.12,
  })
  const body = new THREE.Mesh(bodyGeo, bodyMat)
  body.castShadow = true
  group.add(body)

  // Soft aqua highlight belly
  const bellyGeo = new THREE.SphereGeometry(0.36, 24, 24)
  bellyGeo.scale(0.92, 1.0, 0.62)
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.22,
    roughness: 0.16,
  })
  const belly = new THREE.Mesh(bellyGeo, bellyMat)
  belly.position.set(0, -0.14, 0.28)
  group.add(belly)

  // Droplet curl tip
  const curlGeo = new THREE.SphereGeometry(0.11, 16, 16)
  curlGeo.scale(0.85, 1.25, 0.85)
  const curl = new THREE.Mesh(curlGeo, bellyMat)
  curl.position.set(0.05, 0.86, 0)
  curl.rotation.z = -0.35
  group.add(curl)

  // Eyes group
  const eyesGroup = new THREE.Group()
  eyesGroup.position.set(0, 0.06, 0.48)
  const eyeGeo = new THREE.SphereGeometry(0.115, 20, 20)
  eyeGeo.scale(0.9, 1.12, 0.65)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b1224, roughness: 0.08 })
  const shineGeo = new THREE.SphereGeometry(0.036, 12, 12)
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff })

  ;[-0.19, 0.19].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    eye.position.set(x, 0, 0)
    const shine = new THREE.Mesh(shineGeo, shineMat)
    shine.position.set(x - 0.03, 0.04, 0.07)
    eyesGroup.add(eye, shine)
  })
  group.add(eyesGroup)

  // Aqua rosy cheeks
  const cheekGeo = new THREE.SphereGeometry(0.08, 12, 12)
  cheekGeo.scale(1.2, 0.65, 0.4)
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.62 })
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat)
  cheekL.position.set(-0.31, -0.09, 0.44)
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat)
  cheekR.position.set(0.31, -0.09, 0.44)
  group.add(cheekL, cheekR)

  // Smile
  const smileGeo = new THREE.TorusGeometry(0.09, 0.022, 10, 20, Math.PI)
  const smileMat = new THREE.MeshBasicMaterial({ color: 0x0b1224 })
  const smile = new THREE.Mesh(smileGeo, smileMat)
  smile.position.set(0, -0.09, 0.53)
  smile.rotation.z = Math.PI
  group.add(smile)

  // Rounded mini arms
  const armGeo = new THREE.CapsuleGeometry(0.075, 0.22, 8, 14)
  const armL = new THREE.Mesh(armGeo, bodyMat)
  armL.position.set(-0.6, -0.08, 0.14)
  armL.rotation.z = 0.85
  const armR = new THREE.Mesh(armGeo, bodyMat)
  armR.position.set(0.6, -0.14, 0.06)
  armR.rotation.z = -0.72
  group.add(armL, armR)

  group.userData = { eyesGroup, armL, armR }
  return group
}

function buildIsometricApartment() {
  const apt = new THREE.Group()

  // Base platform
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 })
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.22, 3.5), floorMat)
  floor.position.y = -0.11
  floor.receiveShadow = true
  apt.add(floor)

  // Subtle floor side trim
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(3.54, 0.08, 3.54),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
  )
  trim.position.y = -0.22
  apt.add(trim)

  // Back cutaway walls (warm left wall, cool right wall)
  const wallLeft = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.85, 3.5),
    new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.8 })
  )
  wallLeft.position.set(-1.68, 0.92, 0)
  apt.add(wallLeft)

  const wallRight = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 1.85, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xeff6ff, roughness: 0.8 })
  )
  wallRight.position.set(0, 0.92, -1.68)
  apt.add(wallRight)

  // Windows
  const winWarm = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.72, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xffb347, emissiveIntensity: 0.55, roughness: 0.2 })
  )
  winWarm.position.set(-1.65, 1.15, 0.25)
  apt.add(winWarm)

  const winCool = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.72, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xcffafe, emissive: 0x22d3ee, emissiveIntensity: 0.5, roughness: 0.2 })
  )
  winCool.position.set(0.25, 1.15, -1.65)
  apt.add(winCool)

  // Blended centerpiece rug
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.03, 28),
    new THREE.MeshStandardMaterial({ color: 0xa78bfa, roughness: 0.9, transparent: true, opacity: 0.55 })
  )
  rug.position.set(0.15, 0.02, 0.15)
  apt.add(rug)

  // Helper to build a cozy bed
  function createBed(duvetColor, frameColor, x, z, rotY = 0) {
    const bed = new THREE.Group()
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.18, 1.48),
      new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.65 })
    )
    frame.position.y = 0.09
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.16, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    )
    mattress.position.y = 0.25
    const duvet = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.12, 0.96),
      new THREE.MeshStandardMaterial({ color: duvetColor, roughness: 0.72 })
    )
    duvet.position.set(0, 0.34, 0.22)
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.12, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })
    )
    pillow.position.set(0, 0.36, -0.45)
    bed.add(frame, mattress, duvet, pillow)
    bed.position.set(x, 0, z)
    bed.rotation.y = rotY
    return bed
  }

  // Left Warm Bed & Right Cool Bed
  apt.add(createBed(0xff642e, 0x9a3412, -1.04, 0.66, 0))
  apt.add(createBed(0x2563eb, 0x1e3a8a, 0.85, -1.02, Math.PI / 2))

  // Two Study Desks + Lamps + Mini Laptops
  function createDesk(topColor, lampColor, x, z, rotY = 0) {
    const desk = new THREE.Group()
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.07, 0.52),
      new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.55 })
    )
    top.position.y = 0.52
    const legGeo = new THREE.BoxGeometry(0.06, 0.52, 0.06)
    const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 })
    ;[[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, legMat)
      leg.position.set(lx, 0.26, lz)
      desk.add(leg)
    })
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: lampColor, emissive: lampColor, emissiveIntensity: 0.7 })
    )
    shade.position.set(-0.26, 0.82, -0.1)
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.26, 8),
      legMat
    )
    pole.position.set(-0.26, 0.66, -0.1)
    const laptop = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.025, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.3 })
    )
    laptop.position.set(0.14, 0.565, 0.04)
    desk.add(top, shade, pole, laptop)
    desk.position.set(x, 0, z)
    desk.rotation.y = rotY
    return desk
  }

  apt.add(createDesk(0xfdba74, 0xffb347, -1.24, -0.78, Math.PI / 2))
  apt.add(createDesk(0x93c5fd, 0x22d3ee, -0.58, -1.24, 0))

  // Corner Bookshelf with tiny books
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.05, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
  )
  shelf.position.set(-1.32, 0.52, -1.32)
  apt.add(shelf)
  const bookColors = [0xff642e, 0xffb347, 0x2563eb, 0x22d3ee, 0x2dd4bf, 0xa78bfa]
  bookColors.forEach((c, idx) => {
    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.16, 0.18),
      new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })
    )
    book.position.set(-1.46 + idx * 0.062, 1.13, -1.32)
    apt.add(book)
  })

  // Potted Plants
  function createPlant(potColor, x, z) {
    const p = new THREE.Group()
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.22, 14),
      new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.7 })
    )
    pot.position.y = 0.11
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.65 })
    )
    foliage.position.y = 0.35
    p.add(pot, foliage)
    p.position.set(x, 0, z)
    return p
  }
  apt.add(createPlant(0xea580c, -0.35, 1.25))
  apt.add(createPlant(0x0284c7, 1.32, 0.28))

  // Warm orange & cool cyan interior point lights
  const warmLight = new THREE.PointLight(0xff8c42, 4.5, 6.5)
  warmLight.position.set(-1.1, 1.5, 0.3)
  const coolLight = new THREE.PointLight(0x22d3ee, 4.5, 6.5)
  coolLight.position.set(0.6, 1.5, -0.8)
  apt.add(warmLight, coolLight)

  return apt
}

export function HeroScene3D({ scrollProgress = 0, theme = 'light' }) {
  const containerRef = useRef(null)
  const scrollRef = useRef(scrollProgress)
  const [fallbackMode, setFallbackMode] = useState(() => !canUseWebGL())

  useEffect(() => {
    scrollRef.current = scrollProgress
  }, [scrollProgress])

  useEffect(() => {
    if (fallbackMode) return
    const container = containerRef.current
    if (!container) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      const id = window.setTimeout(() => setFallbackMode(true), 0)
      return () => window.clearTimeout(id)
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(container.clientWidth || 560, container.clientHeight || 460)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 560) / (container.clientHeight || 460),
      0.1,
      50
    )
    camera.position.set(0, 3.3, 8.6)
    camera.lookAt(0, 0.35, 0)

    // Base lighting (theme-aware)
    const ambient = new THREE.AmbientLight(theme === 'dark' ? 0xcbd5e1 : 0xffffff, theme === 'dark' ? 0.65 : 0.95)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xffffff, theme === 'dark' ? 0.9 : 1.1)
    keyLight.position.set(4, 7, 6)
    scene.add(keyLight)

    const rimWarm = new THREE.DirectionalLight(0xff642e, 0.85)
    rimWarm.position.set(-5, 3, 2)
    scene.add(rimWarm)

    const rimCool = new THREE.DirectionalLight(0x22d3ee, 0.9)
    rimCool.position.set(5, 3, 2)
    scene.add(rimCool)

    const world = new THREE.Group()
    scene.add(world)

    const apartment = buildIsometricApartment()
    apartment.rotation.y = Math.PI / 4
    apartment.position.set(0, -0.35, -0.2)
    apartment.scale.setScalar(0.86)
    world.add(apartment)

    const flame = buildFlameMascot()
    flame.scale.setScalar(0.95)
    flame.position.set(-2.25, 0.45, 1.05)
    world.add(flame)

    const water = buildWaterMascot()
    water.scale.setScalar(0.95)
    water.position.set(2.25, 0.45, 1.05)
    world.add(water)

    // Orange embers left & blue bubbles right
    const particleGroup = new THREE.Group()
    const sparkGeo = new THREE.SphereGeometry(0.055, 10, 10)
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.78 })
    const bubbleGeo = new THREE.SphereGeometry(0.075, 12, 12)
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.55,
      roughness: 0.05,
      clearcoat: 1,
    })

    const floaters = []
    for (let i = 0; i < 14; i++) {
      const isLeft = i < 7
      const mesh = new THREE.Mesh(isLeft ? sparkGeo : bubbleGeo, isLeft ? sparkMat : bubbleMat)
      const baseX = isLeft ? -1.4 - Math.random() * 1.9 : 1.4 + Math.random() * 1.9
      const baseY = -0.3 + Math.random() * 2.1
      const baseZ = -0.4 + Math.random() * 1.8
      mesh.position.set(baseX, baseY, baseZ)
      const scale = 0.55 + Math.random() * 0.9
      mesh.scale.setScalar(scale)
      particleGroup.add(mesh)
      floaters.push({ mesh, baseY, speed: 0.8 + Math.random() * 1.1, phase: Math.random() * Math.PI * 2 })
    }
    world.add(particleGroup)

    // Pointer parallax state
    const targetPointer = { x: 0, y: 0 }
    const smoothPointer = { x: 0, y: 0 }
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      targetPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      targetPointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    // ResizeObserver for crisp responsiveness
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width
        const h = entry.contentRect.height
        if (w > 0 && h > 0) {
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
        }
      }
    })
    ro.observe(container)

    const onContextLost = (e) => {
      e.preventDefault()
      setFallbackMode(true)
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = window.requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const sp = Math.max(0, Math.min(1, scrollRef.current))

      smoothPointer.x += (targetPointer.x - smoothPointer.x) * 0.06
      smoothPointer.y += (targetPointer.y - smoothPointer.y) * 0.06

      // Gentle overall parallax
      world.rotation.y = smoothPointer.x * 0.14
      world.rotation.x = smoothPointer.y * -0.06

      // Apartment subtle levitation
      apartment.position.y = -0.35 + Math.sin(t * 1.1) * 0.07

      // Bring Flame & Water mascots closer together as user scrolls!
      const separation = 2.22 - sp * 1.18
      flame.position.x = -separation
      flame.position.y = 0.45 + Math.sin(t * 2.1) * 0.16 + sp * 0.18
      flame.position.z = 1.05 - sp * 0.2
      flame.rotation.y = 0.34 + sp * 0.25 + smoothPointer.x * 0.2

      water.position.x = separation
      water.position.y = 0.45 + Math.sin(t * 2.1 + 1.5) * 0.16 + sp * 0.18
      water.position.z = 1.05 - sp * 0.2
      water.rotation.y = -0.34 - sp * 0.25 + smoothPointer.x * 0.2

      // Mascot eyes subtly track cursor
      if (flame.userData.eyesGroup) {
        flame.userData.eyesGroup.position.x = smoothPointer.x * 0.055
        flame.userData.eyesGroup.position.y = 0.06 + smoothPointer.y * 0.04
        flame.userData.armR.rotation.z = -0.85 + Math.sin(t * 4) * 0.16
      }
      if (water.userData.eyesGroup) {
        water.userData.eyesGroup.position.x = smoothPointer.x * 0.055
        water.userData.eyesGroup.position.y = 0.06 + smoothPointer.y * 0.04
        water.userData.armL.rotation.z = 0.85 + Math.sin(t * 4 + 1) * 0.16
      }

      // Floating embers & bubbles
      for (const f of floaters) {
        f.mesh.position.y = f.baseY + Math.sin(t * f.speed + f.phase) * 0.24
      }

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      ro.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [fallbackMode, theme])

  if (fallbackMode) {
    return (
      <div className="relative w-full h-[360px] sm:h-[430px] lg:h-[490px] flex items-center justify-center">
        <Apartment2D showMascots scrollClose={scrollProgress} />
      </div>
    )
  }

  return (
    <div className="relative w-full h-[360px] sm:h-[430px] lg:h-[500px]">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" aria-label="Interactive 3D RoomSync apartment with Flame and Water mascots" />
      <button
        type="button"
        onClick={() => setFallbackMode(true)}
        className="absolute bottom-2 right-2 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/75 dark:bg-navy-soft/80 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors cursor-pointer"
        title="Switch to lightweight 2D illustration mode"
      >
        Switch to 2D view
      </button>
    </div>
  )
}

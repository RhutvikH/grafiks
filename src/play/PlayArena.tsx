import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { MAP, SPAWNS, ARENA, aabbOf, type Box } from './map'
import { resumeAudio, sfxHit, sfxHurt, sfxJump, sfxShoot } from './audio'

export type MatchPhase = 'menu' | 'playing' | 'paused' | 'dead' | 'win'

type Kind = 'rusher' | 'cover' | 'flank'
type Enemy = { kind: Kind; hp: number; cooldown: number; group: THREE.Group; yaw: number }
type Tracer = { line: THREE.Line; life: number }

const COLORS: Record<Kind, number> = { rusher: 0xe85d3a, cover: 0x4aa3e8, flank: 0xe8c94a }

function collide(p: THREE.Vector3, r: number, boxes: Box[]): void {
  for (const b of boxes) {
    if (b.sy < 0.6) continue
    const a = aabbOf(b)
    const cx = Math.max(a.min.x, Math.min(p.x, a.max.x))
    const cz = Math.max(a.min.z, Math.min(p.z, a.max.z))
    const dx = p.x - cx
    const dz = p.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < r * r && d2 > 1e-8) {
      const d = Math.sqrt(d2)
      const push = (r - d) / d
      p.x += dx * push
      p.z += dz * push
    } else if (d2 <= 1e-8 && p.y + 0.9 > a.min.y && p.y < a.max.y) {
      const left = p.x - a.min.x
      const right = a.max.x - p.x
      const back = p.z - a.min.z
      const fwd = a.max.z - p.z
      const m = Math.min(left, right, back, fwd)
      if (m === left) p.x = a.min.x - r
      else if (m === right) p.x = a.max.x + r
      else if (m === back) p.z = a.min.z - r
      else p.z = a.max.z + r
    }
  }
  const lim = ARENA - 0.9
  p.x = Math.max(-lim, Math.min(lim, p.x))
  p.z = Math.max(-lim, Math.min(lim, p.z))
}

function makeHumanoid(kind: Kind): THREE.Group {
  const g = new THREE.Group()
  const mat = new THREE.MeshLambertMaterial({ color: COLORS[kind] })
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1a1a })
  const add = (geo: THREE.BufferGeometry, y: number, matl: THREE.Material) => {
    const m = new THREE.Mesh(geo, matl)
    m.position.y = y
    g.add(m)
  }
  add(new THREE.BoxGeometry(0.28, 0.28, 0.28), 1.55, dark)
  add(new THREE.BoxGeometry(0.42, 0.7, 0.28), 1.05, mat)
  add(new THREE.BoxGeometry(0.12, 0.55, 0.12), 1.05, mat)
  g.children[2].position.x = -0.28
  add(new THREE.BoxGeometry(0.12, 0.55, 0.12), 1.05, mat)
  g.children[3].position.x = 0.28
  add(new THREE.BoxGeometry(0.16, 0.55, 0.16), 0.35, mat)
  g.children[4].position.x = -0.12
  add(new THREE.BoxGeometry(0.16, 0.55, 0.16), 0.35, mat)
  g.children[5].position.x = 0.12
  return g
}

function makeGun(): THREE.Group {
  const g = new THREE.Group()
  const metal = new THREE.MeshLambertMaterial({ color: 0x1c1c1c })
  const accent = new THREE.MeshLambertMaterial({ color: 0x3ee0c5 })
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.42), metal)
  body.position.set(0, 0, -0.1)
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.28), metal)
  barrel.position.set(0, 0.02, -0.38)
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.02), accent)
  sight.position.set(0, 0.08, -0.22)
  g.add(body, barrel, sight)
  g.position.set(0.28, -0.22, -0.45)
  return g
}

const SETTINGS_KEY = 'foundry-match-settings'

function loadSettings(): { sens: number; invertY: boolean; mute: boolean } {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { sens: 1, invertY: false, mute: false }
    const p = JSON.parse(raw) as Partial<{ sens: number; invertY: boolean; mute: boolean }>
    return { sens: p.sens ?? 1, invertY: !!p.invertY, mute: !!p.mute }
  } catch {
    return { sens: 1, invertY: false, mute: false }
  }
}

export function PlayArena({
  height = '100%',
  startIn = 'menu',
}: {
  height?: number | string
  startIn?: MatchPhase
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<MatchPhase>(startIn)
  const [hud, setHud] = useState({ hp: 100, score: 0, feed: '' })
  const [settings, setSettings] = useState(loadSettings)
  const api = useRef<{
    restart: () => void
    play: () => void
    phase: MatchPhase
    settings: typeof settings
  }>({ restart: () => {}, play: () => {}, phase: startIn, settings })

  api.current.phase = phase
  api.current.settings = settings

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x87a0b8)
    scene.fog = new THREE.Fog(0x87a0b8, 28, 55)
    const camera = new THREE.PerspectiveCamera(75, 1, 0.08, 80)
    const gun = makeGun()
    camera.add(gun)
    scene.add(camera)
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    host.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xddeeff, 0x3d2b1f, 1.1))
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.15)
    sun.position.set(8, 18, 6)
    scene.add(sun)

    const solids: THREE.Mesh[] = []
    for (const b of MAP) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.sx, b.sy, b.sz),
        new THREE.MeshLambertMaterial({ color: b.color }),
      )
      mesh.position.set(b.cx, b.cy, b.cz)
      scene.add(mesh)
      solids.push(mesh)
    }

    const player = {
      pos: new THREE.Vector3(SPAWNS.player.x, 0, SPAWNS.player.z),
      velY: 0,
      yaw: Math.PI,
      pitch: 0,
      hp: 100,
      grounded: true,
      recoil: 0,
      score: 0,
    }
    const enemies: Enemy[] = []
    const tracers: Tracer[] = []
    const keys: Record<string, boolean> = {}
    const ray = new THREE.Raycaster()
    const tmp = new THREE.Vector3()
    const tmp2 = new THREE.Vector3()
    let lastHud = ''

    const spawnEnemies = () => {
      for (const e of enemies) scene.remove(e.group)
      enemies.length = 0
      for (const s of SPAWNS.enemies) {
        const group = makeHumanoid(s.kind)
        group.position.set(s.x, 0, s.z)
        group.visible = true
        scene.add(group)
        enemies.push({ kind: s.kind, hp: s.kind === 'cover' ? 90 : 70, cooldown: 1, group, yaw: 0 })
      }
    }

    const clearTracers = () => {
      for (const t of tracers) {
        scene.remove(t.line)
        t.line.geometry.dispose()
        ;(t.line.material as THREE.Material).dispose()
      }
      tracers.length = 0
    }

    const restart = () => {
      player.pos.set(SPAWNS.player.x, 0, SPAWNS.player.z)
      player.velY = 0
      player.yaw = Math.PI
      player.pitch = 0
      player.hp = 100
      player.grounded = true
      player.recoil = 0
      player.score = 0
      clearTracers()
      spawnEnemies()
      setHud({ hp: 100, score: 0, feed: '' })
      setPhase('playing')
    }

    spawnEnemies()
    api.current.restart = restart
    api.current.play = () => {
      resumeAudio()
      if (player.hp <= 0 || enemies.every((e) => e.hp <= 0)) restart()
      else setPhase('playing')
    }

    const size = () => {
      const w = host.clientWidth || 800
      const h = typeof height === 'number' ? height : host.clientHeight || 480
      renderer.setSize(w, h, false)
      camera.aspect = w / Math.max(h, 1)
      camera.updateProjectionMatrix()
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(host)

    const addTracer = (a: THREE.Vector3, b: THREE.Vector3, color: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()])
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }))
      scene.add(line)
      tracers.push({ line, life: 0.12 })
    }

    const losBlocked = (from: THREE.Vector3, to: THREE.Vector3): boolean => {
      tmp.copy(to).sub(from)
      const dist = tmp.length()
      if (dist < 0.01) return false
      ray.set(from, tmp.normalize())
      const hits = ray.intersectObjects(solids, false)
      return hits.length > 0 && hits[0].distance < dist - 0.4
    }

    const fire = (from: THREE.Vector3, dir: THREE.Vector3, dmg: number, againstPlayer: boolean, color: number) => {
      tmp.copy(from)
      tmp2.copy(dir).normalize()
      ray.set(tmp, tmp2)
      const wall = ray.intersectObjects(solids, false)[0]
      const end = tmp2.clone().multiplyScalar(wall ? wall.distance : 40).add(from)
      addTracer(from, end, color)
      if (againstPlayer) {
        const toP = player.pos.clone()
        toP.y += 1.45
        const d = toP.clone().sub(from)
        const t = d.dot(tmp2)
        if (t > 0.2 && t < (wall ? wall.distance : 40)) {
          const closest = tmp2.clone().multiplyScalar(t).add(from)
          if (closest.distanceTo(toP) < 0.55) {
            player.hp = Math.max(0, player.hp - dmg)
            if (!api.current.settings.mute) sfxHurt()
            setHud((h) => ({ ...h, feed: 'you were hit' }))
          }
        }
        return
      }
      for (const e of enemies) {
        if (e.hp <= 0) continue
        const c = e.group.position.clone()
        c.y += 1.0
        const d = c.clone().sub(from)
        const t = d.dot(tmp2)
        if (t < 0.2 || t > (wall ? wall.distance : 40)) continue
        const closest = tmp2.clone().multiplyScalar(t).add(from)
        if (closest.distanceTo(c) < 0.7) {
          e.hp -= dmg
          if (!api.current.settings.mute) sfxHit()
          if (e.hp <= 0) {
            player.score += e.kind === 'cover' ? 150 : 100
            e.group.visible = false
            setHud((h) => ({ ...h, feed: `${e.kind} down` }))
          }
        }
      }
    }

    const onDown = (e: KeyboardEvent) => {
      keys[e.code] = true
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) e.preventDefault()
      if (e.code === 'Escape' && api.current.phase === 'playing') {
        document.exitPointerLock()
        setPhase('paused')
      }
    }
    const onUp = (e: KeyboardEvent) => {
      keys[e.code] = false
    }
    const onClick = () => {
      if (api.current.phase !== 'playing') return
      resumeAudio()
      if (document.pointerLockElement !== renderer.domElement) {
        void renderer.domElement.requestPointerLock()
        return
      }
      if (!api.current.settings.mute) sfxShoot()
      player.recoil = 0.08
      const origin = camera.getWorldPosition(new THREE.Vector3())
      const dir = new THREE.Vector3()
      camera.getWorldDirection(dir)
      fire(origin, dir, 34, false, 0xffee88)
    }
    const onMove = (e: MouseEvent) => {
      if (api.current.phase !== 'playing') return
      if (document.pointerLockElement !== renderer.domElement) return
      const s = api.current.settings.sens
      const inv = api.current.settings.invertY ? -1 : 1
      player.yaw -= e.movementX * 0.0022 * s
      player.pitch = Math.max(-1.2, Math.min(1.2, player.pitch - e.movementY * 0.0022 * s * inv))
    }

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    renderer.domElement.addEventListener('click', onClick)
    window.addEventListener('mousemove', onMove)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.cursor = 'crosshair'

    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const ph = api.current.phase

      if (ph === 'playing' && player.hp > 0) {
        const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
        const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw))
        let wish = new THREE.Vector3()
        if (keys.KeyW) wish.add(forward)
        if (keys.KeyS) wish.sub(forward)
        if (keys.KeyD) wish.add(right)
        if (keys.KeyA) wish.sub(right)
        if (wish.lengthSq() > 0) {
          wish.normalize().multiplyScalar((keys.ShiftLeft ? 10 : 6.2) * dt)
          player.pos.add(wish)
        }
        if (keys.Space && player.grounded) {
          player.velY = 7.2
          player.grounded = false
          if (!api.current.settings.mute) sfxJump()
          keys.Space = false
        }
        player.velY -= 22 * dt
        player.pos.y += player.velY * dt
        if (player.pos.y <= 0) {
          player.pos.y = 0
          player.velY = 0
          player.grounded = true
        }
        collide(player.pos, 0.42, MAP)
        player.recoil *= Math.exp(-14 * dt)

        const eye = camera.position
        for (const e of enemies) {
          if (e.hp <= 0) continue
          e.cooldown = Math.max(0, e.cooldown - dt)
          const to = tmp.copy(player.pos).sub(e.group.position)
          to.y = 0
          const dist = to.length()
          const head = e.group.position.clone()
          head.y += 1.4
          const canSee = dist < 22 && !losBlocked(head, eye)
          if (canSee) e.yaw = Math.atan2(-to.x, -to.z)
          e.group.rotation.y = e.yaw
          const speed = e.kind === 'rusher' ? 4.4 : e.kind === 'flank' ? 3.5 : 2.2
          if (canSee && dist > 6) {
            to.normalize().multiplyScalar(speed * dt)
            e.group.position.add(to)
            collide(e.group.position, 0.4, MAP)
          } else if (!canSee) {
            const t = now * 0.0004 + e.group.id
            tmp.set(Math.cos(t) * 7, 0, Math.sin(t * 0.8) * 7)
            tmp.sub(e.group.position)
            tmp.y = 0
            if (tmp.length() > 0.4) {
              tmp.normalize().multiplyScalar(2.2 * dt)
              e.group.position.add(tmp)
              collide(e.group.position, 0.4, MAP)
            }
          }
          if (canSee && dist < 16 && e.cooldown <= 0 && player.hp > 0) {
            e.cooldown = e.kind === 'rusher' ? 0.65 : 1.05
            const dir = eye.clone().sub(head).normalize()
            fire(head, dir, e.kind === 'rusher' ? 8 : 11, true, 0xff6644)
          }
        }
        if (player.hp <= 0) setPhase('dead')
        else if (enemies.every((e) => e.hp <= 0)) setPhase('win')
      }

      camera.position.set(player.pos.x, player.pos.y + 1.6, player.pos.z)
      camera.rotation.set(0, 0, 0)
      camera.rotateY(player.yaw)
      camera.rotateX(player.pitch + player.recoil)
      gun.rotation.x = player.recoil * 2
      gun.position.z = -0.45 - player.recoil

      for (let i = tracers.length - 1; i >= 0; i--) {
        tracers[i].life -= dt
        const m = tracers[i].line.material as THREE.LineBasicMaterial
        m.opacity = Math.max(0, tracers[i].life / 0.12)
        if (tracers[i].life <= 0) {
          scene.remove(tracers[i].line)
          tracers[i].line.geometry.dispose()
          m.dispose()
          tracers.splice(i, 1)
        }
      }

      renderer.render(scene, camera)
      const next = `${Math.round(player.hp)}|${player.score}`
      if (next !== lastHud) {
        lastHud = next
        setHud((h) => ({ ...h, hp: Math.round(player.hp), score: player.score }))
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      renderer.domElement.removeEventListener('click', onClick)
      window.removeEventListener('mousemove', onMove)
      renderer.dispose()
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement)
    }
  }, [height])

  const overlayBtn = 'rounded-lg bg-teal px-4 py-2 text-sm font-medium text-ink'
  const ghostBtn = 'rounded-lg border border-line px-4 py-2 text-sm text-text hover:border-teal/50'

  return (
    <div className="relative overflow-hidden bg-ink" style={{ height, minHeight: 280 }}>
      <div ref={hostRef} className="h-full w-full" />
      {phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2">
            <div className="absolute left-1/2 top-0 h-full w-[2px] -translate-x-1/2 bg-white/80" />
            <div className="absolute top-1/2 left-0 h-[2px] w-full -translate-y-1/2 bg-white/80" />
          </div>
          <div className="absolute inset-x-0 top-0 flex justify-between p-3 font-mono text-[12px] text-teal">
            <span>HP {hud.hp}</span>
            <span className="text-muted">{hud.feed}</span>
            <span>SCORE {hud.score}</span>
          </div>
          <div className="absolute bottom-2 left-3 font-mono text-[10px] text-faint">
            Esc pause · GPU match · your engine course is still software
          </div>
        </div>
      )}
      {phase !== 'playing' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <div className="w-[min(420px,92vw)] rounded-xl border border-line bg-raised p-6">
            {phase === 'menu' && (
              <>
                <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-teal">Foundry match</div>
                <h2 className="mt-1 text-2xl text-text">Solid sector</h2>
                <p className="mt-2 text-sm text-muted">WASD, jump, shift sprint, click to shoot. Enemies fire visible tracers. Restart never reloads the page.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button type="button" className={overlayBtn} onClick={() => { resumeAudio(); api.current.play() }}>
                    Play
                  </button>
                </div>
                <div className="mt-5 space-y-2 font-mono text-[12px] text-muted">
                  <label className="flex items-center justify-between gap-3">
                    mouse sens
                    <input type="range" min={0.4} max={2} step={0.05} value={settings.sens} onChange={(e) => setSettings((s) => ({ ...s, sens: Number(e.target.value) }))} />
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={settings.invertY} onChange={(e) => setSettings((s) => ({ ...s, invertY: e.target.checked }))} />
                    invert Y
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={settings.mute} onChange={(e) => setSettings((s) => ({ ...s, mute: e.target.checked }))} />
                    mute
                  </label>
                </div>
              </>
            )}
            {phase === 'paused' && (
              <>
                <h2 className="text-2xl text-text">Paused</h2>
                <p className="mt-2 text-sm text-muted">Simulation is frozen. The course is still here.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button type="button" className={overlayBtn} onClick={() => setPhase('playing')}>Resume</button>
                  <button type="button" className={ghostBtn} onClick={() => api.current.restart()}>Restart match</button>
                  <button type="button" className={ghostBtn} onClick={() => setPhase('menu')}>Menu</button>
                </div>
              </>
            )}
            {phase === 'dead' && (
              <>
                <h2 className="text-2xl text-heat">You died</h2>
                <p className="mt-2 text-sm text-muted">Score {hud.score}. No page reload.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button type="button" className={overlayBtn} onClick={() => api.current.restart()}>Restart</button>
                  <button type="button" className={ghostBtn} onClick={() => setPhase('menu')}>Menu</button>
                </div>
              </>
            )}
            {phase === 'win' && (
              <>
                <h2 className="text-2xl text-teal">Sector clear</h2>
                <p className="mt-2 text-sm text-muted">Score {hud.score}.</p>
                <div className="mt-5 flex flex-col gap-2">
                  <button type="button" className={overlayBtn} onClick={() => api.current.restart()}>Play again</button>
                  <button type="button" className={ghostBtn} onClick={() => setPhase('menu')}>Menu</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

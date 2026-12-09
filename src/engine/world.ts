import { boxMesh, planeMesh, wallQuad, mergeMeshes, type MeshVert } from './pipeline'
import type { V3 } from './math'
import { add, len, normalize, scale, sub } from './math'

export type AABB = { min: V3; max: V3 }

export type EnemyKind = 'rusher' | 'cover' | 'flank'

export type Enemy = {
  id: number
  kind: EnemyKind
  pos: V3
  hp: number
  state: 'patrol' | 'chase' | 'attack' | 'search' | 'dead'
  path: V3[]
  pathI: number
  lastSeen: V3 | null
  cooldown: number
  yaw: number
}

export type Bullet = {
  pos: V3
  vel: V3
  life: number
}

export type World = {
  meshes: Array<{ verts: MeshVert[]; indices: number[]; kind: 'static' | 'enemy' | 'floor' }>
  walls: AABB[]
  enemies: Enemy[]
  bullets: Bullet[]
  player: { pos: V3; yaw: number; pitch: number; hp: number; grounded: boolean }
  score: number
}

const ARENA = 16
export const PLAYER_RADIUS = 0.48
const WALL_H = 3.2
const WALL_T = 1.4

export function aabb(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): AABB {
  return {
    min: { x: cx - sx / 2, y: cy - sy / 2, z: cz - sz / 2 },
    max: { x: cx + sx / 2, y: cy + sy / 2, z: cz + sz / 2 },
  }
}

export function createWorld(): World {
  const A = ARENA
  const walls: AABB[] = [
    aabb(0, WALL_H / 2, -A - WALL_T / 2, A * 2 + WALL_T * 2, WALL_H, WALL_T),
    aabb(0, WALL_H / 2, A + WALL_T / 2, A * 2 + WALL_T * 2, WALL_H, WALL_T),
    aabb(-A - WALL_T / 2, WALL_H / 2, 0, WALL_T, WALL_H, A * 2),
    aabb(A + WALL_T / 2, WALL_H / 2, 0, WALL_T, WALL_H, A * 2),
    aabb(-5.5, 1.1, -3.5, 5, 2.2, 1.6),
    aabb(6.5, 1.1, 5, 1.6, 2.2, 6),
    aabb(0, 1.1, 7.5, 6, 2.2, 1.6),
    aabb(-8, 0.7, 6, 1.8, 1.4, 1.8),
    aabb(4, 0.55, -6, 1.4, 1.1, 1.4),
    aabb(-3, 0.45, 2, 1.2, 0.9, 1.2),
  ]
  const plaster = { x: 0.42, y: 0.4, z: 0.36 }
  const plaster2 = { x: 0.28, y: 0.32, z: 0.3 }
  const floor = planeMesh(0, A * 2 + 0.4, { x: 0.16, y: 0.15, z: 0.14 })
  const ceiling = planeMesh(WALL_H, A * 2 + 0.4, { x: 0.08, y: 0.09, z: 0.1 })
  ceiling.verts.forEach((v) => {
    v.n = { x: 0, y: -1, z: 0 }
  })
  ceiling.indices = [0, 1, 2, 0, 2, 3]
  const room = mergeMeshes([
    floor,
    ceiling,
    wallQuad(-A, 0, -A, A, 0, -A, A, WALL_H, -A, -A, WALL_H, -A, plaster),
    wallQuad(A, 0, A, -A, 0, A, -A, WALL_H, A, A, WALL_H, A, plaster),
    wallQuad(-A, 0, A, -A, 0, -A, -A, WALL_H, -A, -A, WALL_H, A, plaster2),
    wallQuad(A, 0, -A, A, 0, A, A, WALL_H, A, A, WALL_H, -A, plaster2),
  ])
  const meshes: World['meshes'] = [{ ...room, kind: 'floor' }]
  const crate = { x: 0.45, y: 0.32, z: 0.22 }
  const metal = { x: 0.35, y: 0.4, z: 0.48 }
  const interiors = walls.slice(4)
  for (const w of interiors) {
    const c = {
      x: (w.min.x + w.max.x) / 2,
      y: (w.min.y + w.max.y) / 2,
      z: (w.min.z + w.max.z) / 2,
    }
    const s = {
      x: w.max.x - w.min.x,
      y: w.max.y - w.min.y,
      z: w.max.z - w.min.z,
    }
    const col = s.y < 1.5 ? crate : metal
    meshes.push({ ...boxMesh(c.x, c.y, c.z, s.x, s.y, s.z, col), kind: 'static' })
  }
  const enemies: Enemy[] = [
    { id: 1, kind: 'rusher', pos: { x: -10, y: 0.9, z: -10 }, hp: 60, state: 'patrol', path: [], pathI: 0, lastSeen: null, cooldown: 0, yaw: 0 },
    { id: 2, kind: 'cover', pos: { x: 10, y: 0.9, z: 10 }, hp: 80, state: 'patrol', path: [], pathI: 0, lastSeen: null, cooldown: 0, yaw: 0 },
    { id: 3, kind: 'flank', pos: { x: 10, y: 0.9, z: -8 }, hp: 50, state: 'patrol', path: [], pathI: 0, lastSeen: null, cooldown: 0, yaw: 0 },
  ]
  return {
    meshes,
    walls,
    enemies,
    bullets: [],
    player: { pos: { x: 0, y: 1.65, z: 11 }, yaw: Math.PI, pitch: 0, hp: 100, grounded: true },
    score: 0,
  }
}

export function collideAabb(p: V3, radius: number, walls: AABB[]): V3 {
  const out = { ...p }
  for (const w of walls) {
    const cx = Math.max(w.min.x, Math.min(out.x, w.max.x))
    const cz = Math.max(w.min.z, Math.min(out.z, w.max.z))
    const dx = out.x - cx
    const dz = out.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < radius * radius && d2 > 1e-8) {
      const d = Math.sqrt(d2)
      const push = (radius - d) / d
      out.x += dx * push
      out.z += dz * push
    } else if (d2 <= 1e-8 && out.y < w.max.y && out.y > w.min.y) {
      const left = out.x - w.min.x
      const right = w.max.x - out.x
      const back = out.z - w.min.z
      const fwd = w.max.z - out.z
      const m = Math.min(left, right, back, fwd)
      if (m === left) out.x = w.min.x - radius
      else if (m === right) out.x = w.max.x + radius
      else if (m === back) out.z = w.min.z - radius
      else out.z = w.max.z + radius
    }
  }
  const limit = ARENA - PLAYER_RADIUS - 0.04
  out.x = Math.max(-limit, Math.min(limit, out.x))
  out.z = Math.max(-limit, Math.min(limit, out.z))
  out.y = Math.max(1.65, out.y)
  return out
}

export function hitscan(origin: V3, dir: V3, enemies: Enemy[], maxDist = 40): Enemy | null {
  const d = normalize(dir)
  let best: Enemy | null = null
  let bestT = maxDist
  for (const e of enemies) {
    if (e.hp <= 0) continue
    const to = sub(e.pos, origin)
    const t = to.x * d.x + to.y * d.y + to.z * d.z
    if (t < 0 || t > bestT) continue
    const closest = add(origin, scale(d, t))
    if (len(sub(closest, e.pos)) < 0.7) {
      best = e
      bestT = t
    }
  }
  return best
}

const CELL = 1
const GRID = 37
const ORIGIN = -18

export function worldToCell(p: V3): [number, number] {
  return [Math.round((p.x - ORIGIN) / CELL), Math.round((p.z - ORIGIN) / CELL)]
}

export function cellToWorld(i: number, j: number, y: number): V3 {
  return { x: ORIGIN + i * CELL, y, z: ORIGIN + j * CELL }
}

export function blocked(i: number, j: number, walls: AABB[]): boolean {
  if (i < 0 || j < 0 || i >= GRID || j >= GRID) return true
  const p = cellToWorld(i, j, 1)
  for (const w of walls) {
    if (p.x > w.min.x - 0.6 && p.x < w.max.x + 0.6 && p.z > w.min.z - 0.6 && p.z < w.max.z + 0.6) {
      return true
    }
  }
  return false
}

export function astar(from: V3, to: V3, walls: AABB[]): V3[] {
  const [si, sj] = worldToCell(from)
  const [gi, gj] = worldToCell(to)
  const key = (i: number, j: number) => i + j * GRID
  const open: Array<{ i: number; j: number; g: number; f: number }> = [
    { i: si, j: sj, g: 0, f: Math.abs(gi - si) + Math.abs(gj - sj) },
  ]
  const came = new Map<number, number>()
  const gScore = new Map<number, number>([[key(si, sj), 0]])
  const closed = new Set<number>()
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]
  while (open.length) {
    open.sort((a, b) => a.f - b.f)
    const cur = open.shift()
    if (!cur) break
    if (cur.i === gi && cur.j === gj) {
      const path: V3[] = []
      let k = key(cur.i, cur.j)
      let ci = cur.i
      let cj = cur.j
      path.push(cellToWorld(ci, cj, from.y))
      while (came.has(k)) {
        const pk = came.get(k) as number
        ci = pk % GRID
        cj = Math.floor(pk / GRID)
        path.push(cellToWorld(ci, cj, from.y))
        k = pk
      }
      path.reverse()
      return path
    }
    closed.add(key(cur.i, cur.j))
    for (const [di, dj] of dirs) {
      const ni = cur.i + di
      const nj = cur.j + dj
      if (blocked(ni, nj, walls) || closed.has(key(ni, nj))) continue
      const step = di !== 0 && dj !== 0 ? 1.414 : 1
      const ng = cur.g + step
      const nk = key(ni, nj)
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng)
        came.set(nk, key(cur.i, cur.j))
        const f = ng + Math.abs(gi - ni) + Math.abs(gj - nj)
        open.push({ i: ni, j: nj, g: ng, f })
      }
    }
  }
  return []
}

export function los(a: V3, b: V3, walls: AABB[]): boolean {
  const d = sub(b, a)
  const dist = len(d)
  if (dist < 1e-4) return true
  const n = 24
  for (let i = 1; i < n; i++) {
    const t = i / n
    const p = add(a, scale(d, t))
    for (const w of walls) {
      if (p.x > w.min.x && p.x < w.max.x && p.z > w.min.z && p.z < w.max.z && p.y > w.min.y && p.y < w.max.y) {
        return false
      }
    }
  }
  return true
}

export function tickAi(world: World, dt: number): void {
  const player = world.player.pos
  for (const e of world.enemies) {
    if (e.hp <= 0) {
      e.state = 'dead'
      continue
    }
    e.cooldown = Math.max(0, e.cooldown - dt)
    const toP = sub(player, e.pos)
    const dist = len(toP)
    const canSee = dist < (e.kind === 'rusher' ? 16 : 20) && los(e.pos, player, world.walls)
    if (canSee) e.lastSeen = { ...player }

    if (canSee && dist < 8) e.state = 'attack'
    else if (canSee) e.state = 'chase'
    else if (e.lastSeen) e.state = 'search'
    else e.state = 'patrol'

    let target: V3 | null = null
    if (e.state === 'chase' || e.state === 'attack') target = player
    else if (e.state === 'search') target = e.lastSeen
    else {
      const t = performance.now() * 0.0003 + e.id
      target = { x: Math.cos(t) * 8, y: e.pos.y, z: Math.sin(t * 0.7) * 8 }
    }
    if (e.kind === 'cover' && e.state === 'attack') {
      target = { x: e.pos.x + (e.pos.x > 0 ? 1 : -1), y: e.pos.y, z: e.pos.z }
    }
    if (e.kind === 'flank' && target) {
      target = { x: target.x + Math.cos(e.id + performance.now() * 0.001) * 4, y: target.y, z: target.z + 3 }
    }
    if (!target) continue
    if (e.path.length === 0 || e.pathI >= e.path.length - 1 || Math.random() < dt * 0.6) {
      e.path = astar(e.pos, target, world.walls)
      e.pathI = 0
    }
    const waypoint = e.path[Math.min(e.pathI + 1, e.path.length - 1)]
    if (waypoint) {
      const dir = sub(waypoint, e.pos)
      dir.y = 0
      const l = len(dir)
      const speed = e.kind === 'rusher' ? 4.2 : e.kind === 'flank' ? 3.6 : 2.4
      if (l > 0.15) {
        const step = scale(normalize(dir), speed * dt)
        e.pos = collideAabb(add(e.pos, step), 0.4, world.walls)
        e.yaw = Math.atan2(dir.x, dir.z)
      } else {
        e.pathI++
      }
    }
    if (e.state === 'attack' && e.cooldown <= 0 && canSee && dist < 14) {
      e.cooldown = e.kind === 'rusher' ? 0.7 : 1.1
      world.player.hp = Math.max(0, world.player.hp - (e.kind === 'rusher' ? 6 : 8))
    }
  }
}

export function enemyColor(kind: EnemyKind): V3 {
  if (kind === 'rusher') return { x: 0.95, y: 0.35, z: 0.22 }
  if (kind === 'cover') return { x: 0.3, y: 0.7, z: 0.95 }
  return { x: 0.95, y: 0.8, z: 0.2 }
}

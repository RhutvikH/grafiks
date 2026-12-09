import { fillTriangle, type Vertex } from './raster'
import type { Framebuffer, Texture } from './framebuffer'
import { clipTriangle, clipToWindow, type ClipV } from './clip'
import {
  m4Mul,
  m4MulVec4,
  type M4,
  type V3,
  lookAt,
  perspective,
} from './math'

export type MeshVert = {
  p: V3
  n: V3
  uv: { u: number; v: number }
  c?: V3
}

export type Camera = {
  eye: V3
  target: V3
  up: V3
  fov: number
  near: number
  far: number
}

export function project(
  p: V3,
  viewProj: M4,
  width: number,
  height: number,
): Vertex | null {
  const clip = m4MulVec4(viewProj, { x: p.x, y: p.y, z: p.z, w: 1 })
  if (clip.w <= 0) return null
  const ndcX = clip.x / clip.w
  const ndcY = clip.y / clip.w
  const ndcZ = clip.z / clip.w
  return {
    x: (ndcX * 0.5 + 0.5) * width,
    y: (1 - (ndcY * 0.5 + 0.5)) * height,
    z: ndcZ,
    invW: 1 / clip.w,
    r: 1,
    g: 1,
    b: 1,
    u: 0,
    v: 0,
    nx: 0,
    ny: 1,
    nz: 0,
  }
}

function toClip(src: MeshVert, viewProj: M4): ClipV {
  const clip = m4MulVec4(viewProj, { x: src.p.x, y: src.p.y, z: src.p.z, w: 1 })
  return {
    x: clip.x,
    y: clip.y,
    z: clip.z,
    w: clip.w,
    r: src.c?.x ?? 0.8,
    g: src.c?.y ?? 0.8,
    b: src.c?.z ?? 0.8,
    u: src.uv.u,
    v: src.uv.v,
    nx: src.n.x,
    ny: src.n.y,
    nz: src.n.z,
  }
}

function clipToVertex(c: ClipV, width: number, height: number): Vertex | null {
  const w = clipToWindow(c, width, height)
  if (!w) return null
  return {
    x: w.x,
    y: w.y,
    z: w.z,
    invW: w.invW,
    r: c.r,
    g: c.g,
    b: c.b,
    u: c.u,
    v: c.v,
    nx: c.nx,
    ny: c.ny,
    nz: c.nz,
  }
}

export function drawMesh(
  fb: Framebuffer,
  verts: MeshVert[],
  indices: number[],
  viewProj: M4,
  texture?: Texture,
  shade?: Parameters<typeof fillTriangle>[5],
): void {
  const w = fb.width
  const h = fb.height
  for (let i = 0; i < indices.length; i += 3) {
    const poly = clipTriangle(
      toClip(verts[indices[i]], viewProj),
      toClip(verts[indices[i + 1]], viewProj),
      toClip(verts[indices[i + 2]], viewProj),
    )
    if (poly.length < 3) continue
    const screen: Vertex[] = []
    let ok = true
    for (const c of poly) {
      const v = clipToVertex(c, w, h)
      if (!v) {
        ok = false
        break
      }
      screen.push(v)
    }
    if (!ok) continue
    const a0 = screen[0]
    for (let k = 1; k < screen.length - 1; k++) {
      const a = a0
      const b = screen[k]
      const c = screen[k + 1]
      const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)
      if (area <= 0) continue
      fillTriangle(fb, a, b, c, texture, shade)
    }
  }
}

export function cameraMatrix(cam: Camera, aspect: number): M4 {
  const view = lookAt(cam.eye, cam.target, cam.up)
  const proj = perspective(cam.fov, aspect, cam.near, cam.far)
  return m4Mul(proj, view)
}

export function boxMesh(
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  color: V3 = { x: 0.7, y: 0.75, z: 0.8 },
): { verts: MeshVert[]; indices: number[] } {
  const hx = sx / 2
  const hy = sy / 2
  const hz = sz / 2
  const faces: Array<{ n: V3; q: V3[] }> = [
    {
      n: { x: 0, y: 0, z: 1 },
      q: [
        { x: cx - hx, y: cy - hy, z: cz + hz },
        { x: cx + hx, y: cy - hy, z: cz + hz },
        { x: cx + hx, y: cy + hy, z: cz + hz },
        { x: cx - hx, y: cy + hy, z: cz + hz },
      ],
    },
    {
      n: { x: 0, y: 0, z: -1 },
      q: [
        { x: cx + hx, y: cy - hy, z: cz - hz },
        { x: cx - hx, y: cy - hy, z: cz - hz },
        { x: cx - hx, y: cy + hy, z: cz - hz },
        { x: cx + hx, y: cy + hy, z: cz - hz },
      ],
    },
    {
      n: { x: 1, y: 0, z: 0 },
      q: [
        { x: cx + hx, y: cy - hy, z: cz + hz },
        { x: cx + hx, y: cy - hy, z: cz - hz },
        { x: cx + hx, y: cy + hy, z: cz - hz },
        { x: cx + hx, y: cy + hy, z: cz + hz },
      ],
    },
    {
      n: { x: -1, y: 0, z: 0 },
      q: [
        { x: cx - hx, y: cy - hy, z: cz - hz },
        { x: cx - hx, y: cy - hy, z: cz + hz },
        { x: cx - hx, y: cy + hy, z: cz + hz },
        { x: cx - hx, y: cy + hy, z: cz - hz },
      ],
    },
    {
      n: { x: 0, y: 1, z: 0 },
      q: [
        { x: cx - hx, y: cy + hy, z: cz + hz },
        { x: cx + hx, y: cy + hy, z: cz + hz },
        { x: cx + hx, y: cy + hy, z: cz - hz },
        { x: cx - hx, y: cy + hy, z: cz - hz },
      ],
    },
    {
      n: { x: 0, y: -1, z: 0 },
      q: [
        { x: cx - hx, y: cy - hy, z: cz - hz },
        { x: cx + hx, y: cy - hy, z: cz - hz },
        { x: cx + hx, y: cy - hy, z: cz + hz },
        { x: cx - hx, y: cy - hy, z: cz + hz },
      ],
    },
  ]
  const verts: MeshVert[] = []
  const indices: number[] = []
  const uvs = [
    { u: 0, v: 0 },
    { u: 1, v: 0 },
    { u: 1, v: 1 },
    { u: 0, v: 1 },
  ]
  for (const f of faces) {
    const base = verts.length
    for (let i = 0; i < 4; i++) {
      verts.push({ p: f.q[i], n: f.n, uv: uvs[i], c: color })
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  return { verts, indices }
}

export function planeMesh(
  y: number,
  size: number,
  color: V3 = { x: 0.12, y: 0.14, z: 0.16 },
): { verts: MeshVert[]; indices: number[] } {
  const s = size / 2
  const n = { x: 0, y: 1, z: 0 }
  const verts: MeshVert[] = [
    { p: { x: -s, y, z: -s }, n, uv: { u: 0, v: 0 }, c: color },
    { p: { x: s, y, z: -s }, n, uv: { u: size / 2, v: 0 }, c: color },
    { p: { x: s, y, z: s }, n, uv: { u: size / 2, v: size / 2 }, c: color },
    { p: { x: -s, y, z: s }, n, uv: { u: 0, v: size / 2 }, c: color },
  ]
  return { verts, indices: [0, 1, 2, 0, 2, 3] }
}

export function mergeMeshes(
  parts: Array<{ verts: MeshVert[]; indices: number[] }>,
): { verts: MeshVert[]; indices: number[] } {
  const verts: MeshVert[] = []
  const indices: number[] = []
  for (const p of parts) {
    const base = verts.length
    verts.push(...p.verts)
    for (const i of p.indices) indices.push(base + i)
  }
  return { verts, indices }
}

/** Inward-facing wall quad (camera in the room never sees a backface). */
export function wallQuad(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  color: V3,
): { verts: MeshVert[]; indices: number[] } {
  const e1 = { x: bx - ax, y: by - ay, z: bz - az }
  const e2 = { x: dx - ax, y: dy - ay, z: dz - az }
  const n = {
    x: e1.y * e2.z - e1.z * e2.y,
    y: e1.z * e2.x - e1.x * e2.z,
    z: e1.x * e2.y - e1.y * e2.x,
  }
  const l = Math.hypot(n.x, n.y, n.z) || 1
  n.x /= l
  n.y /= l
  n.z /= l
  const verts: MeshVert[] = [
    { p: { x: ax, y: ay, z: az }, n, uv: { u: 0, v: 0 }, c: color },
    { p: { x: bx, y: by, z: bz }, n, uv: { u: 1, v: 0 }, c: color },
    { p: { x: cx, y: cy, z: cz }, n, uv: { u: 1, v: 1 }, c: color },
    { p: { x: dx, y: dy, z: dz }, n, uv: { u: 0, v: 1 }, c: color },
  ]
  return { verts, indices: [0, 1, 2, 0, 2, 3] }
}

export function humanoidMesh(x: number, y: number, z: number, color: V3, yaw = 0): { verts: MeshVert[]; indices: number[] } {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const rot = (p: V3): V3 => ({ x: x + p.x * c + p.z * s, y: y + p.y, z: z - p.x * s + p.z * c })
  const box = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, col: V3) => {
    const m = boxMesh(cx, cy, cz, sx, sy, sz, col)
    return { verts: m.verts.map((v) => ({ ...v, p: rot({ x: v.p.x - x, y: v.p.y - y, z: v.p.z - z }) })), indices: m.indices }
  }
  return mergeMeshes([
    box(x, y + 1.35, z, 0.28, 0.28, 0.28, { x: color.x * 0.85, y: color.y * 0.85, z: color.z * 0.85 }),
    box(x, y + 0.85, z, 0.42, 0.7, 0.28, color),
    box(x - 0.28, y + 0.9, z, 0.12, 0.55, 0.12, color),
    box(x + 0.28, y + 0.9, z, 0.12, 0.55, 0.12, color),
    box(x - 0.12, y + 0.28, z, 0.16, 0.55, 0.16, color),
    box(x + 0.12, y + 0.28, z, 0.16, 0.55, 0.16, color),
  ])
}

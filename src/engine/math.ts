export type V2 = { x: number; y: number }
export type V3 = { x: number; y: number; z: number }
export type V4 = { x: number; y: number; z: number; w: number }
/** Column-major 4x4. */
export type M4 = Float32Array

export function v3(x = 0, y = 0, z = 0): V3 {
  return { x, y, z }
}

export function add(a: V3, b: V3): V3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }
}

export function sub(a: V3, b: V3): V3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }
}

export function scale(a: V3, s: number): V3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s }
}

export function dot(a: V3, b: V3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

export function cross(a: V3, b: V3): V3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

export function len(a: V3): number {
  return Math.hypot(a.x, a.y, a.z)
}

export function normalize(a: V3): V3 {
  const l = len(a)
  if (l < 1e-12) return { x: 0, y: 0, z: 0 }
  return scale(a, 1 / l)
}

export function lerp(a: V3, b: V3, t: number): V3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  }
}

export function m4Identity(): M4 {
  const m = new Float32Array(16)
  m[0] = m[5] = m[10] = m[15] = 1
  return m
}

export function m4Mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      o[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3]
    }
  }
  return o
}

export function m4MulVec4(m: M4, v: V4): V4 {
  return {
    x: m[0] * v.x + m[4] * v.y + m[8] * v.z + m[12] * v.w,
    y: m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13] * v.w,
    z: m[2] * v.x + m[6] * v.y + m[10] * v.z + m[14] * v.w,
    w: m[3] * v.x + m[7] * v.y + m[11] * v.z + m[15] * v.w,
  }
}

export function m4Translate(t: V3): M4 {
  const m = m4Identity()
  m[12] = t.x
  m[13] = t.y
  m[14] = t.z
  return m
}

export function m4Scale(s: V3): M4 {
  const m = m4Identity()
  m[0] = s.x
  m[5] = s.y
  m[10] = s.z
  return m
}

export function m4RotateY(rad: number): M4 {
  const m = m4Identity()
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  m[0] = c
  m[8] = s
  m[2] = -s
  m[10] = c
  return m
}

export function m4RotateX(rad: number): M4 {
  const m = m4Identity()
  const c = Math.cos(rad)
  const s = Math.sin(rad)
  m[5] = c
  m[9] = -s
  m[6] = s
  m[10] = c
  return m
}

/** Right-handed look-at. Camera looks down -Z in view space. */
export function lookAt(eye: V3, target: V3, up: V3): M4 {
  const z = normalize(sub(eye, target))
  const x = normalize(cross(up, z))
  const y = cross(z, x)
  const m = m4Identity()
  m[0] = x.x
  m[4] = x.y
  m[8] = x.z
  m[1] = y.x
  m[5] = y.y
  m[9] = y.z
  m[2] = z.x
  m[6] = z.y
  m[10] = z.z
  m[12] = -dot(x, eye)
  m[13] = -dot(y, eye)
  m[14] = -dot(z, eye)
  return m
}

/** Reverse-Z perspective: clip Z maps near → 1, far → 0. Infinite far if far <= 0. */
export function perspective(fovy: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fovy / 2)
  const m = new Float32Array(16)
  m[0] = f / aspect
  m[5] = f
  m[11] = -1
  if (far <= 0) {
    m[10] = 0
    m[14] = near
  } else {
    m[10] = near / (far - near)
    m[14] = (far * near) / (far - near)
  }
  return m
}

export function barycentric(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  px: number,
  py: number,
): [number, number, number] {
  const v0x = bx - ax
  const v0y = by - ay
  const v1x = cx - ax
  const v1y = cy - ay
  const v2x = px - ax
  const v2y = py - ay
  const den = v0x * v1y - v1x * v0y
  if (Math.abs(den) < 1e-12) return [-1, -1, -1]
  const inv = 1 / den
  const b = (v2x * v1y - v1x * v2y) * inv
  const c = (v0x * v2y - v2x * v0y) * inv
  const a = 1 - b - c
  return [a, b, c]
}

export function clamp(x: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, x))
}

export function srgbToLinear(c: number): number {
  const x = c / 255
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
}

export function linearToSrgb(c: number): number {
  const x = clamp(c, 0, 1)
  const s = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  return clamp(s * 255, 0, 255)
}

export function quatFromYawPitch(yaw: number, pitch: number): V4 {
  const hy = yaw * 0.5
  const hp = pitch * 0.5
  const cy = Math.cos(hy)
  const sy = Math.sin(hy)
  const cp = Math.cos(hp)
  const sp = Math.sin(hp)
  return { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp }
}

export function quatRotateVec(q: V4, v: V3): V3 {
  const u = { x: q.x, y: q.y, z: q.z }
  const t = scale(cross(u, v), 2)
  return add(add(v, scale(t, q.w)), cross(u, t))
}

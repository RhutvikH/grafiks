/** Homogeneous clip (Sutherland–Hodgman) in clip space. */

export type ClipV = {
  x: number
  y: number
  z: number
  w: number
  r: number
  g: number
  b: number
  u: number
  v: number
  nx: number
  ny: number
  nz: number
}

type DistFn = (v: ClipV) => number

function lerp(s: ClipV, e: ClipV, t: number): ClipV {
  const u = 1 - t
  return {
    x: s.x * u + e.x * t,
    y: s.y * u + e.y * t,
    z: s.z * u + e.z * t,
    w: s.w * u + e.w * t,
    r: s.r * u + e.r * t,
    g: s.g * u + e.g * t,
    b: s.b * u + e.b * t,
    u: s.u * u + e.u * t,
    v: s.v * u + e.v * t,
    nx: s.nx * u + e.nx * t,
    ny: s.ny * u + e.ny * t,
    nz: s.nz * u + e.nz * t,
  }
}

function clipPlane(poly: ClipV[], dist: DistFn): ClipV[] {
  if (poly.length === 0) return poly
  const out: ClipV[] = []
  let s = poly[poly.length - 1]
  let ds = dist(s)
  for (const e of poly) {
    const de = dist(e)
    const sIn = ds >= -1e-7
    const eIn = de >= -1e-7
    if (sIn && eIn) {
      out.push(e)
    } else if (sIn && !eIn) {
      const den = ds - de
      out.push(lerp(s, e, Math.abs(den) < 1e-12 ? 0 : ds / den))
    } else if (!sIn && eIn) {
      const den = ds - de
      out.push(lerp(s, e, Math.abs(den) < 1e-12 ? 0 : ds / den))
      out.push(e)
    }
    s = e
    ds = de
  }
  return out
}

/** Inside: -w ≤ x,y ≤ w and 0 ≤ z ≤ w (reverse-Z, w > 0 in front). */
const PLANES: DistFn[] = [
  (v) => v.w + v.x,
  (v) => v.w - v.x,
  (v) => v.w + v.y,
  (v) => v.w - v.y,
  (v) => v.z,
  (v) => v.w - v.z,
  (v) => v.w,
]

export function clipTriangle(a: ClipV, b: ClipV, c: ClipV): ClipV[] {
  let poly = [a, b, c]
  for (const p of PLANES) {
    poly = clipPlane(poly, p)
    if (poly.length < 3) return []
  }
  return poly
}

export function clipToWindow(
  v: ClipV,
  width: number,
  height: number,
): { x: number; y: number; z: number; invW: number } | null {
  if (v.w <= 1e-8) return null
  const ndcX = v.x / v.w
  const ndcY = v.y / v.w
  const ndcZ = v.z / v.w
  return {
    x: (ndcX * 0.5 + 0.5) * width,
    y: (1 - (ndcY * 0.5 + 0.5)) * height,
    z: ndcZ,
    invW: 1 / v.w,
  }
}

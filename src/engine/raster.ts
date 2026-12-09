import type { Framebuffer, Texture } from './framebuffer'
import { sampleBilinear } from './framebuffer'
import { srgbToLinear } from './math'

export type Vertex = {
  x: number
  y: number
  z: number
  invW: number
  r: number
  g: number
  b: number
  u: number
  v: number
  nx: number
  ny: number
  nz: number
}

function edge(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (cx - ax) * (by - ay) - (cy - ay) * (bx - ax)
}

export type ShadeFn = (f: {
  r: number
  g: number
  b: number
  u: number
  v: number
  nx: number
  ny: number
  nz: number
  z: number
}) => [number, number, number]

/** Half-space fill with perspective-correct attributes. Screen Y down. Reverse-Z. */
export function fillTriangle(
  fb: Framebuffer,
  a: Vertex,
  b: Vertex,
  c: Vertex,
  texture?: Texture,
  shade?: ShadeFn,
): void {
  const minX = Math.max(0, Math.floor(Math.min(a.x, b.x, c.x)))
  const maxX = Math.min(fb.width - 1, Math.ceil(Math.max(a.x, b.x, c.x)))
  const minY = Math.max(0, Math.floor(Math.min(a.y, b.y, c.y)))
  const maxY = Math.min(fb.height - 1, Math.ceil(Math.max(a.y, b.y, c.y)))
  const area = edge(a.x, a.y, b.x, b.y, c.x, c.y)
  if (Math.abs(area) < 1e-8) return
  const invArea = 1 / area
  const ia = a.invW
  const ib = b.invW
  const ic = c.invW

  for (let y = minY; y <= maxY; y++) {
    const py = y + 0.5
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5
      const w0 = edge(b.x, b.y, c.x, c.y, px, py) * invArea
      const w1 = edge(c.x, c.y, a.x, a.y, px, py) * invArea
      const w2 = edge(a.x, a.y, b.x, b.y, px, py) * invArea
      if (w0 < 0 || w1 < 0 || w2 < 0) continue
      const invW = w0 * ia + w1 * ib + w2 * ic
      const w = 1 / Math.max(invW, 1e-12)
      const z = (w0 * a.z * ia + w1 * b.z * ib + w2 * c.z * ic) * w
      const u = (w0 * a.u * ia + w1 * b.u * ib + w2 * c.u * ic) * w
      const v = (w0 * a.v * ia + w1 * b.v * ib + w2 * c.v * ic) * w
      let r = (w0 * a.r * ia + w1 * b.r * ib + w2 * c.r * ic) * w
      let g = (w0 * a.g * ia + w1 * b.g * ib + w2 * c.g * ic) * w
      let bl = (w0 * a.b * ia + w1 * b.b * ib + w2 * c.b * ic) * w
      const nx = (w0 * a.nx * ia + w1 * b.nx * ib + w2 * c.nx * ic) * w
      const ny = (w0 * a.ny * ia + w1 * b.ny * ib + w2 * c.ny * ic) * w
      const nz = (w0 * a.nz * ia + w1 * b.nz * ib + w2 * c.nz * ic) * w
      if (texture) {
        const [tr, tg, tb] = sampleBilinear(texture, u, v)
        r = srgbToLinear(tr)
        g = srgbToLinear(tg)
        bl = srgbToLinear(tb)
      }
      if (shade) {
        const out = shade({ r, g, b: bl, u, v, nx, ny, nz, z })
        r = out[0]
        g = out[1]
        bl = out[2]
      }
      fb.plotLinear(x, y, z, r, g, bl)
    }
  }
}

export function bresenham(
  fb: Framebuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  g: number,
  b: number,
): void {
  x0 = Math.round(x0)
  y0 = Math.round(y0)
  x1 = Math.round(x1)
  y1 = Math.round(y1)
  const dx = Math.abs(x1 - x0)
  const dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy
  for (;;) {
    fb.set(x0, y0, r, g, b)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      x0 += sx
    }
    if (e2 < dx) {
      err += dx
      y0 += sy
    }
  }
}

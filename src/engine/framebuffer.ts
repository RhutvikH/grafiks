import { clamp, linearToSrgb } from './math'

export class Framebuffer {
  width: number
  height: number
  color: Uint8ClampedArray
  depth: Float32Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.color = new Uint8ClampedArray(width * height * 4)
    this.depth = new Float32Array(width * height)
    this.clear(8, 10, 14, 255)
  }

  clear(r: number, g: number, b: number, a = 255, depth = 0): void {
    const c = this.color
    for (let i = 0; i < c.length; i += 4) {
      c[i] = r
      c[i + 1] = g
      c[i + 2] = b
      c[i + 3] = a
    }
    this.depth.fill(depth)
  }

  idx(x: number, y: number): number {
    return (y * this.width + x) * 4
  }

  set(x: number, y: number, r: number, g: number, b: number, a = 255): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return
    const i = this.idx(x, y)
    this.color[i] = r
    this.color[i + 1] = g
    this.color[i + 2] = b
    this.color[i + 3] = a
  }

  /** Linear RGB in 0..1, converted to sRGB bytes. Reverse-Z: keep if z >= depth. */
  plotLinear(x: number, y: number, z: number, r: number, g: number, b: number): boolean {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return false
    const di = y * this.width + x
    if (z < this.depth[di]) return false
    this.depth[di] = z
    const i = di * 4
    this.color[i] = linearToSrgb(r)
    this.color[i + 1] = linearToSrgb(g)
    this.color[i + 2] = linearToSrgb(b)
    this.color[i + 3] = 255
    return true
  }

  get(x: number, y: number): [number, number, number, number] {
    const i = this.idx(clamp(x, 0, this.width - 1), clamp(y, 0, this.height - 1))
    return [this.color[i], this.color[i + 1], this.color[i + 2], this.color[i + 3]]
  }

  blit(ctx: CanvasRenderingContext2D, scale = 1): void {
    const img = new ImageData(this.color as unknown as ImageDataArray, this.width, this.height)
    if (scale === 1 && ctx.canvas.width === this.width && ctx.canvas.height === this.height) {
      ctx.putImageData(img, 0, 0)
      return
    }
    const off = new OffscreenCanvas(this.width, this.height)
    const octx = off.getContext('2d')
    if (!octx) return
    octx.putImageData(img, 0, 0)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(off, 0, 0, ctx.canvas.width, ctx.canvas.height)
  }
}

export type Texture = {
  width: number
  height: number
  data: Uint8ClampedArray
}

export function makeChecker(size = 64, a: [number, number, number] = [40, 220, 190], b: [number, number, number] = [18, 22, 30]): Texture {
  const data = new Uint8ClampedArray(size * size * 4)
  const cell = size / 8
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const on = (Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0
      const i = (y * size + x) * 4
      const c = on ? a : b
      data[i] = c[0]
      data[i + 1] = c[1]
      data[i + 2] = c[2]
      data[i + 3] = 255
    }
  }
  return { width: size, height: size, data }
}

export function sampleBilinear(tex: Texture, u: number, v: number): [number, number, number] {
  let uu = u - Math.floor(u)
  let vv = v - Math.floor(v)
  if (uu < 0) uu += 1
  if (vv < 0) vv += 1
  const x = uu * (tex.width - 1)
  const y = vv * (tex.height - 1)
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const x1 = Math.min(x0 + 1, tex.width - 1)
  const y1 = Math.min(y0 + 1, tex.height - 1)
  const tx = x - x0
  const ty = y - y0
  const s = (ix: number, iy: number): [number, number, number] => {
    const i = (iy * tex.width + ix) * 4
    return [tex.data[i], tex.data[i + 1], tex.data[i + 2]]
  }
  const c00 = s(x0, y0)
  const c10 = s(x1, y0)
  const c01 = s(x0, y1)
  const c11 = s(x1, y1)
  const mix = (p: number, q: number, t: number) => p + (q - p) * t
  return [
    mix(mix(c00[0], c10[0], tx), mix(c01[0], c11[0], tx), ty),
    mix(mix(c00[1], c10[1], tx), mix(c01[1], c11[1], tx), ty),
    mix(mix(c00[2], c10[2], tx), mix(c01[2], c11[2], tx), ty),
  ]
}

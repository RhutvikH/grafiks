import { describe, expect, it } from 'vitest'
import { clipTriangle, type ClipV } from './clip'

function v(x: number, y: number, z: number, w: number): ClipV {
  return { x, y, z, w, r: 1, g: 1, b: 1, u: 0, v: 0, nx: 0, ny: 1, nz: 0 }
}

describe('clipTriangle', () => {
  it('keeps a fully inside triangle', () => {
    const p = clipTriangle(v(0, 0, 0.5, 1), v(0.2, 0, 0.5, 1), v(0, 0.2, 0.5, 1))
    expect(p.length).toBeGreaterThanOrEqual(3)
  })
  it('does not drop a triangle that straddles w=0', () => {
    const p = clipTriangle(v(0, 0, 0.2, 0.4), v(0, 0, 0.2, -0.2), v(0.1, 0, 0.2, 0.4))
    expect(p.length).toBeGreaterThanOrEqual(3)
    expect(p.every((c) => c.w >= -1e-5)).toBe(true)
  })
  it('rejects a triangle fully behind the camera', () => {
    const p = clipTriangle(v(0, 0, 0.2, -1), v(0.1, 0, 0.2, -1), v(0, 0.1, 0.2, -1))
    expect(p.length).toBeLessThan(3)
  })
})

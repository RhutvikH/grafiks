import { describe, expect, it } from 'vitest'
import { barycentric, lookAt, m4MulVec4, perspective } from './math'

describe('barycentric', () => {
  it('recovers vertices', () => {
    const a = barycentric(0, 0, 10, 0, 0, 10, 0, 0)
    expect(a[0]).toBeCloseTo(1)
    expect(a[1]).toBeCloseTo(0)
    expect(a[2]).toBeCloseTo(0)
  })
  it('is 1/3 at centroid', () => {
    const c = barycentric(0, 0, 6, 0, 0, 6, 2, 2)
    expect(c[0] + c[1] + c[2]).toBeCloseTo(1)
    expect(c[0]).toBeCloseTo(1 / 3, 1)
  })
})

describe('perspective reverse-Z', () => {
  it('maps a point in front to positive W', () => {
    const P = perspective(Math.PI / 2, 1, 0.1, 0)
    const V = lookAt({ x: 0, y: 0, z: 4 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })
    const clip = m4MulVec4(P, m4MulVec4(V, { x: 0, y: 0, z: 0, w: 1 }))
    expect(clip.w).toBeGreaterThan(0)
  })
})

import { useMemo, useRef } from 'react'
import { Framebuffer } from '@/engine/framebuffer'
import { boxMesh, cameraMatrix, drawMesh } from '@/engine/pipeline'
import { useRaf } from '@/labs/useRaf'

export function HeroCube() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(360, 240), [])
  useRaf((_dt, t) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(7, 9, 12, 255, 0)
    const eye = { x: Math.sin(t * 0.5) * 3.2, y: 1.6, z: Math.cos(t * 0.5) * 3.2 }
    const vp = cameraMatrix(
      { eye, target: { x: 0, y: 0.4, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 1, near: 0.15, far: 0 },
      360 / 240,
    )
    const a = boxMesh(0, 0.55, 0, 1.2, 1.2, 1.2, { x: 0.25, y: 0.85, z: 0.72 })
    const b = boxMesh(1.4, 0.25, -0.6, 0.5, 0.5, 0.5, { x: 0.95, y: 0.4, z: 0.25 })
    drawMesh(fb, a.verts, a.indices, vp, undefined, (f) => {
      const l = Math.max(0.18, 0.4 + f.ny * 0.5 + f.nz * 0.2)
      return [f.r * l, f.g * l, f.b * l]
    })
    drawMesh(fb, b.verts, b.indices, vp)
    fb.blit(ctx)
  })
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_0_80px_rgba(62,224,197,0.08)]">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
        <span className="h-1.5 w-1.5 rounded-full bg-teal" />
        software rasterizer · 360×240 · no GPU API
      </div>
      <canvas ref={canvasRef} width={360} height={240} className="w-full" style={{ imageRendering: 'pixelated' }} />
    </div>
  )
}

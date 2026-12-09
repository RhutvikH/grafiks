import { useMemo, useState, type PointerEvent } from 'react'
import { Framebuffer } from '@/engine/framebuffer'
import { barycentric } from '@/engine/math'
import { fillTriangle } from '@/engine/raster'
import { LabFrame } from './LabFrame'

type Pt = { x: number; y: number }

export function TriangleLab() {
  const W = 320
  const H = 200
  const [pts, setPts] = useState<Pt[]>([
    { x: 160, y: 28 },
    { x: 52, y: 170 },
    { x: 270, y: 160 },
  ])
  const [drag, setDrag] = useState<number | null>(null)
  const [hover, setHover] = useState<Pt | null>(null)
  const [mode, setMode] = useState<'fill' | 'bary'>('fill')

  const fb = useMemo(() => new Framebuffer(W, H), [])

  const paint = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = W
    canvas.height = H
    fb.clear(10, 12, 16)
    const [a, b, c] = pts
    if (mode === 'fill') {
      fillTriangle(
        fb,
        { x: a.x, y: a.y, z: 1, invW: 1, r: 0.1, g: 0.9, b: 0.75, u: 0, v: 0, nx: 0, ny: 0, nz: 1 },
        { x: b.x, y: b.y, z: 1, invW: 1, r: 0.95, g: 0.35, b: 0.2, u: 1, v: 0, nx: 0, ny: 0, nz: 1 },
        { x: c.x, y: c.y, z: 1, invW: 1, r: 0.35, g: 0.5, b: 1, u: 0, v: 1, nx: 0, ny: 0, nz: 1 },
      )
    } else {
      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          const [w0, w1, w2] = barycentric(a.x, a.y, b.x, b.y, c.x, c.y, x + 0.5, y + 0.5)
          if (w0 < 0 || w1 < 0 || w2 < 0) continue
          fb.set(x, y, Math.round(w0 * 255), Math.round(w1 * 255), Math.round(w2 * 255))
          fb.set(x + 1, y, Math.round(w0 * 255), Math.round(w1 * 255), Math.round(w2 * 255))
        }
      }
    }
    fb.blit(ctx)
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(232,237,245,0.35)'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(c.x, c.y)
    ctx.closePath()
    ctx.stroke()
    pts.forEach((p, i) => {
      ctx.fillStyle = i === drag ? '#3ee0c5' : '#e8edf5'
      ctx.beginPath()
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const bary = hover ? barycentric(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y, hover.x, hover.y) : null

  const pick = (e: PointerEvent<HTMLCanvasElement>, move: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * W
    const y = ((e.clientY - rect.top) / rect.height) * H
    if (!move) {
      let best = -1
      let bd = 16
      pts.forEach((p, i) => {
        const d = Math.hypot(p.x - x, p.y - y)
        if (d < bd) {
          bd = d
          best = i
        }
      })
      setDrag(best)
    } else if (drag !== null) {
      setPts((prev) => prev.map((p, i) => (i === drag ? { x, y } : p)))
    }
    setHover({ x, y })
  }

  return (
    <LabFrame title="Triangle walker" hint="Drag vertices. Toggle barycentric heat.">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2">
        <button
          type="button"
          className={`rounded-md px-2 py-1 font-mono text-[11px] ${mode === 'fill' ? 'bg-overlay text-teal' : 'text-muted'}`}
          onClick={() => setMode('fill')}
        >
          vertex colours
        </button>
        <button
          type="button"
          className={`rounded-md px-2 py-1 font-mono text-[11px] ${mode === 'bary' ? 'bg-overlay text-teal' : 'text-muted'}`}
          onClick={() => setMode('bary')}
        >
          barycentric RGB
        </button>
        {bary && bary[0] >= 0 && bary[1] >= 0 && bary[2] >= 0 ? (
          <span className="ml-auto font-mono text-[11px] text-muted">
            λ = {bary.map((n) => n.toFixed(2)).join(', ')}
          </span>
        ) : (
          <span className="ml-auto font-mono text-[11px] text-faint">outside</span>
        )}
      </div>
      <canvas
        className="w-full cursor-crosshair"
        style={{ imageRendering: 'pixelated', aspectRatio: `${W}/${H}` }}
        ref={paint}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pick(e, false)
        }}
        onPointerMove={(e) => pick(e, true)}
        onPointerUp={() => setDrag(null)}
      />
    </LabFrame>
  )
}

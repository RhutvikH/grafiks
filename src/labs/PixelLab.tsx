import { useMemo, useRef, useState } from 'react'
import { Framebuffer } from '@/engine/framebuffer'
import { srgbToLinear } from '@/engine/math'
import { LabFrame } from './LabFrame'

export function PixelLab() {
  const fb = useMemo(() => {
    const f = new Framebuffer(32, 18)
    for (let y = 0; y < f.height; y++) {
      for (let x = 0; x < f.width; x++) {
        const u = x / (f.width - 1)
        const v = y / (f.height - 1)
        const r = Math.round(u * 255)
        const g = Math.round((1 - v) * 180 + 40)
        const b = Math.round(80 + v * 120)
        f.set(x, y, r, g, b)
      }
    }
    return f
  }, [])
  const [px, setPx] = useState({ x: 8, y: 6 })
  const ref = useRef<HTMLCanvasElement>(null)
  const scale = 18
  const [r, g, b] = fb.get(px.x, px.y)
  const lin = [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)]

  const paint = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = fb.width * scale
    canvas.height = fb.height * scale
    fb.blit(ctx, scale)
    ctx.strokeStyle = '#3ee0c5'
    ctx.lineWidth = 2
    ctx.strokeRect(px.x * scale + 0.5, px.y * scale + 0.5, scale - 1, scale - 1)
  }

  return (
    <LabFrame title="Pixel inspector" hint="Click a pixel. Address = (y * width + x) * 4">
      <div className="grid gap-0 md:grid-cols-[1fr_240px]">
        <canvas
          ref={(el) => {
            ref.current = el
            paint(el)
          }}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'pixelated' }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const x = Math.min(fb.width - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * fb.width)))
            const y = Math.min(fb.height - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * fb.height)))
            setPx({ x, y })
          }}
        />
        <div className="space-y-2 border-t border-line p-3 font-mono text-[12px] text-muted md:border-t-0 md:border-l">
          <Row k="x, y" v={`${px.x}, ${px.y}`} />
          <Row k="offset" v={`${(px.y * fb.width + px.x) * 4} bytes`} />
          <Row k="pitch" v={`${fb.width * 4} B/row`} />
          <Row k="sRGB" v={`${r}, ${g}, ${b}`} />
          <Row k="linear" v={lin.map((n) => n.toFixed(3)).join(', ')} />
          <div
            className="mt-2 h-10 rounded-md border border-line"
            style={{ background: `rgb(${r},${g},${b})` }}
          />
          <p className="pt-1 text-[11px] leading-relaxed text-faint">
            Lighting math happens in linear space. The bytes you store for display are (almost always) sRGB. Mixing them is the most common colour bug in a first renderer.
          </p>
        </div>
      </div>
    </LabFrame>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-faint">{k}</span>
      <span className="text-text">{v}</span>
    </div>
  )
}

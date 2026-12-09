import { useMemo, useRef, useState } from 'react'
import { Framebuffer, makeChecker } from '@/engine/framebuffer'
import { boxMesh, cameraMatrix, drawMesh, planeMesh } from '@/engine/pipeline'
import { lookAt, m4Mul, perspective } from '@/engine/math'
import { FpsView } from './FpsView'
import { LabFrame } from './LabFrame'
import { useRaf } from './useRaf'

export function FrameLab() {
  const [yaw, setYaw] = useState(0.8)
  const [pitch, setPitch] = useState(0.4)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(280, 180), [])
  useRaf(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(8, 10, 14, 255, 0)
    const dist = 4
    const eye = {
      x: Math.sin(yaw) * Math.cos(pitch) * dist,
      y: Math.sin(pitch) * dist + 0.6,
      z: Math.cos(yaw) * Math.cos(pitch) * dist,
    }
    const vp = cameraMatrix(
      { eye, target: { x: 0, y: 0.5, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 1, near: 0.1, far: 0 },
      280 / 180,
    )
    const axes = boxMesh(0, 0.02, 0, 2.4, 0.04, 0.04, { x: 0.9, y: 0.2, z: 0.2 })
    const zax = boxMesh(0, 0.02, 0, 0.04, 0.04, 2.4, { x: 0.2, y: 0.4, z: 1 })
    const yax = boxMesh(0, 1.1, 0, 0.04, 2.2, 0.04, { x: 0.2, y: 0.9, z: 0.4 })
    const cube = boxMesh(0.7, 0.5, 0.4, 1, 1, 1, { x: 0.3, y: 0.85, z: 0.75 })
    drawMesh(fb, axes.verts, axes.indices, vp)
    drawMesh(fb, zax.verts, zax.indices, vp)
    drawMesh(fb, yax.verts, yax.indices, vp)
    drawMesh(fb, cube.verts, cube.indices, vp)
    fb.blit(ctx)
  })
  return (
    <LabFrame title="Coordinate frames" hint="Drag to orbit. RGB = X/Y/Z.">
      <canvas
        ref={canvasRef}
        width={280}
        height={180}
        className="w-full cursor-grab"
        style={{ imageRendering: 'pixelated', aspectRatio: '280/180' }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
          setYaw((y) => y - e.movementX * 0.01)
          setPitch((p) => Math.max(-1.2, Math.min(1.2, p + e.movementY * 0.01)))
        }}
      />
    </LabFrame>
  )
}

export function ClipLab() {
  const [near, setNear] = useState(0.4)
  const [reverseZ, setReverseZ] = useState(true)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(300, 180), [])
  useRaf((_dt, t) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(8, 10, 14, 255, 0)
    const eye = { x: Math.sin(t * 0.3) * 3.2, y: 1.6, z: Math.cos(t * 0.3) * 3.2 }
    const view = lookAt(eye, { x: 0, y: 0.4, z: 0 }, { x: 0, y: 1, z: 0 })
    const proj = perspective(1.1, 300 / 180, near, reverseZ ? 0 : 80)
    const vp = m4Mul(proj, view)
    const floor = planeMesh(0, 8)
    const cube = boxMesh(0, 0.5, 0, 1, 1, 1, { x: 0.35, y: 0.85, z: 0.7 })
    drawMesh(fb, floor.verts, floor.indices, vp)
    drawMesh(fb, cube.verts, cube.indices, vp)
    fb.blit(ctx)
  })
  return (
    <LabFrame title="Clip space / reverse-Z" hint="Pull the near plane through the cube.">
      <div className="flex items-center gap-4 border-b border-line px-3 py-2 font-mono text-[11px] text-muted">
        <label className="flex items-center gap-2">
          near
          <input
            type="range"
            min={0.08}
            max={2.4}
            step={0.02}
            value={near}
            onChange={(e) => setNear(Number(e.target.value))}
          />
          <span className="text-text">{near.toFixed(2)}</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={reverseZ} onChange={(e) => setReverseZ(e.target.checked)} />
          reverse-Z
        </label>
      </div>
      <canvas ref={canvasRef} width={300} height={180} className="w-full" style={{ imageRendering: 'pixelated' }} />
    </LabFrame>
  )
}

export function MaterialLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(300, 180), [])
  const tex = useMemo(() => makeChecker(64), [])
  const [rough, setRough] = useState(0.4)
  useRaf((_dt, t) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(8, 10, 14, 255, 0)
    const eye = { x: Math.sin(t * 0.4) * 2.6, y: 1.4, z: Math.cos(t * 0.4) * 2.6 }
    const vp = cameraMatrix(
      { eye, target: { x: 0, y: 0.5, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 1, near: 0.1, far: 0 },
      300 / 180,
    )
    const cube = boxMesh(0, 0.5, 0, 1.2, 1.2, 1.2)
    const light = { x: 0.4, y: 0.85, z: 0.35 }
    drawMesh(fb, cube.verts, cube.indices, vp, tex, (f) => {
      const ndotl = Math.max(0, f.nx * light.x + f.ny * light.y + f.nz * light.z)
      const spec = ndotl ** (8 + (1 - rough) * 40)
      return [f.r * (0.12 + ndotl * 0.8) + spec * 0.4, f.g * (0.12 + ndotl * 0.8) + spec * 0.4, f.b * (0.12 + ndotl * 0.8) + spec * 0.35]
    })
    fb.blit(ctx)
  })
  return (
    <LabFrame title="Material ball (cube)" hint="Blinn-ish spec vs roughness. Checker shows UVs.">
      <div className="flex items-center gap-3 border-b border-line px-3 py-2 font-mono text-[11px] text-muted">
        roughness
        <input type="range" min={0.05} max={1} step={0.01} value={rough} onChange={(e) => setRough(Number(e.target.value))} />
      </div>
      <canvas ref={canvasRef} width={300} height={180} className="w-full" style={{ imageRendering: 'pixelated' }} />
    </LabFrame>
  )
}

export function PbrLab() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(320, 160), [])
  const [metal, setMetal] = useState(0.0)
  const [rough, setRough] = useState(0.35)
  useRaf((_dt, t) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(8, 10, 14, 255, 0)
    const eye = { x: Math.sin(t * 0.35) * 2.8, y: 1.2, z: Math.cos(t * 0.35) * 2.8 }
    const vp = cameraMatrix(
      { eye, target: { x: 0, y: 0.45, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 1, near: 0.1, far: 0 },
      320 / 160,
    )
    const cube = boxMesh(0, 0.45, 0, 1.1, 1.1, 1.1, { x: 0.72, y: 0.55, z: 0.35 })
    drawMesh(fb, cube.verts, cube.indices, vp, undefined, (f) => {
      const nlen = Math.hypot(f.nx, f.ny, f.nz) || 1
      const nx = f.nx / nlen
      const ny = f.ny / nlen
      const nz = f.nz / nlen
      const lx = 0.35
      const ly = 0.8
      const lz = 0.4
      const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz)
      const a = Math.max(0.04, rough * rough)
      const spec = ndotl / (ndotl * (1 - a) + a)
      const kd = (1 - metal) * (1 - spec)
      return [
        f.r * (0.08 + kd * ndotl) + spec * (metal * f.r + (1 - metal) * 0.04),
        f.g * (0.08 + kd * ndotl) + spec * (metal * f.g + (1 - metal) * 0.04),
        f.b * (0.08 + kd * ndotl) + spec * (metal * f.b + (1 - metal) * 0.04),
      ]
    })
    fb.blit(ctx)
  })
  return (
    <LabFrame title="PBR (schematic Cook-Torrance)" hint="Metal takes the albedo as F0. Roughness opens the lobe.">
      <div className="flex flex-wrap gap-4 border-b border-line px-3 py-2 font-mono text-[11px] text-muted">
        <label className="flex items-center gap-2">
          metal
          <input type="range" min={0} max={1} step={0.01} value={metal} onChange={(e) => setMetal(Number(e.target.value))} />
        </label>
        <label className="flex items-center gap-2">
          rough
          <input type="range" min={0.05} max={1} step={0.01} value={rough} onChange={(e) => setRough(Number(e.target.value))} />
        </label>
      </div>
      <canvas ref={canvasRef} width={320} height={160} className="w-full" style={{ imageRendering: 'pixelated' }} />
    </LabFrame>
  )
}

export function TileLab() {
  const [bin, setBin] = useState(32)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fb = useMemo(() => new Framebuffer(256, 160), [])
  useRaf((_dt, t) => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    fb.clear(8, 10, 14, 255, 0)
    const eye = { x: 2.2, y: 1.8, z: 3.4 }
    const vp = cameraMatrix(
      { eye, target: { x: 0, y: 0.3, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 1, near: 0.1, far: 0 },
      256 / 160,
    )
    const cube = boxMesh(Math.sin(t) * 0.4, 0.5, 0, 1.4, 1, 1.4, { x: 0.3, y: 0.8, z: 0.7 })
    drawMesh(fb, cube.verts, cube.indices, vp)
    fb.blit(ctx)
    ctx.strokeStyle = 'rgba(62,224,197,0.35)'
    for (let x = 0; x < 256; x += bin) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 160)
      ctx.stroke()
    }
    for (let y = 0; y < 160; y += bin) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(256, y)
      ctx.stroke()
    }
  })
  return (
    <LabFrame title="Tile / bin overlay" hint="A sort-middle rasterizer bins triangles into these tiles, then rasterizes one tile at a time.">
      <div className="flex items-center gap-3 border-b border-line px-3 py-2 font-mono text-[11px] text-muted">
        bin
        {[16, 32, 64].map((n) => (
          <button
            key={n}
            type="button"
            className={`rounded px-2 py-0.5 ${bin === n ? 'bg-overlay text-teal' : ''}`}
            onClick={() => setBin(n)}
          >
            {n}px
          </button>
        ))}
      </div>
      <canvas ref={canvasRef} width={256} height={160} className="w-full" style={{ imageRendering: 'pixelated' }} />
    </LabFrame>
  )
}

export function WorkshopLab() {
  const [sel, setSel] = useState(0)
  const objects = [
    { name: 'arena.floor', t: '0, 0, 0' },
    { name: 'wall.north', t: '0, 1, -18' },
    { name: 'light.main', t: '2, 4, 1' },
    { name: 'enemy.rusher', t: '-10, 0.9, -10' },
    { name: 'ai.cover_volume', t: '7, 1, 5' },
  ]
  return (
    <LabFrame title="Scene workshop" hint="This is an editor-shaped view of the same world. Not Blender — on purpose.">
      <div className="grid md:grid-cols-[200px_1fr]">
        <ul className="border-b border-line p-2 font-mono text-[12px] md:border-r md:border-b-0">
          {objects.map((o, i) => (
            <li key={o.name}>
              <button
                type="button"
                className={`w-full rounded px-2 py-1 text-left ${sel === i ? 'bg-overlay text-teal' : 'text-muted'}`}
                onClick={() => setSel(i)}
              >
                {o.name}
              </button>
            </li>
          ))}
        </ul>
        <div>
          <FpsView ai={false} height={280} />
          <div className="border-t border-line px-3 py-2 font-mono text-[11px] text-muted">
            transform {objects[sel].t} · click the view, fly around, inspect the selected node in your own engine as a struct of {`{ name, parent, local, world }`}
          </div>
        </div>
      </div>
    </LabFrame>
  )
}

export function FpsLab() {
  return (
    <LabFrame title="First person" hint="Click canvas, then WASD + mouse. Click to shoot. Teaching rasterizer at 320×180.">
      <FpsView />
    </LabFrame>
  )
}

export function AiLab() {
  return (
    <LabFrame title="AI debugger" hint="Teal crumbs are A* waypoints. Colours: rusher / cover / flank.">
      <FpsView debugNav height={380} />
    </LabFrame>
  )
}

export function CapstoneLab() {
  return (
    <LabFrame title="Destination preview" hint="This is the in-app software-rasterized FPS. Yours should exceed it.">
      <FpsView debugNav={false} height={400} />
    </LabFrame>
  )
}

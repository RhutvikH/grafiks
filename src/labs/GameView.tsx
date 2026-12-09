import { useState } from 'react'
import { PlayArena } from '@/play/PlayArena'
import { LabFrame } from './LabFrame'

export function GameView() {
  return (
    <LabFrame title="Match UI" hint="Menu, pause (Esc), death, win — restart never reloads the page.">
      <PlayArena height={440} startIn="menu" />
    </LabFrame>
  )
}

export function WaveformLab() {
  return (
    <LabFrame title="PCM" hint="Your engine writes int16 samples. This lab is the picture of a voice.">
      <svg viewBox="0 0 320 80" className="w-full text-teal">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          points={Array.from({ length: 160 }, (_, i) => {
            const x = i * 2
            const y = 40 + Math.sin(i * 0.18) * 22 * Math.exp(-i / 90)
            return `${x},${y}`
          }).join(' ')}
        />
      </svg>
    </LabFrame>
  )
}

export function MixerLab() {
  const [g, setG] = useState(0.7)
  const [pan, setPan] = useState(0)
  return (
    <LabFrame title="Mixer" hint="Voices × gain × pan, then clip. No game-engine audio API.">
      <div className="flex flex-wrap gap-4 p-3 font-mono text-[11px] text-muted">
        <label className="flex items-center gap-2">
          gain
          <input type="range" min={0} max={1} step={0.01} value={g} onChange={(e) => setG(Number(e.target.value))} />
        </label>
        <label className="flex items-center gap-2">
          pan
          <input type="range" min={-1} max={1} step={0.01} value={pan} onChange={(e) => setPan(Number(e.target.value))} />
        </label>
        <span className="text-text">
          L {(g * (1 - pan) * 0.5).toFixed(2)} · R {(g * (1 + pan) * 0.5).toFixed(2)}
        </span>
      </div>
    </LabFrame>
  )
}

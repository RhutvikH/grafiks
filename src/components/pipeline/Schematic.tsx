import { SCHEMATIC, SCHEMATIC_EDGES } from '@/content/acts'
import { LESSONS } from '@/content/lessons'
import { useProgress } from '@/store/progress'
import { cx } from '@/lib/cx'

export function Schematic({ currentNode }: { currentNode?: string }) {
  const completed = useProgress((s) => s.completed)
  const live = new Set<string>()
  for (const l of LESSONS) {
    if (completed[l.id]) live.add(l.schematicNode)
  }

  const byId = new Map(SCHEMATIC.map((n) => [n.id, n]))
  const w = 220
  const h = 960

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" aria-label="Engine pipeline">
      {SCHEMATIC_EDGES.map(([a, b]) => {
        const na = byId.get(a)
        const nb = byId.get(b)
        if (!na || !nb) return null
        const on = live.has(a) && live.has(b)
        return (
          <line
            key={`${a}-${b}`}
            x1={na.x + 32}
            y1={na.y + 11}
            x2={nb.x + 32}
            y2={nb.y + 11}
            stroke={on ? '#3ee0c5' : '#242b38'}
            strokeWidth={on ? 1.4 : 1}
            opacity={on ? 0.85 : 0.7}
          />
        )
      })}
      {SCHEMATIC.map((n) => {
        const on = live.has(n.id)
        const cur = currentNode === n.id
        return (
          <g key={n.id} transform={`translate(${n.x}, ${n.y})`}>
            <rect
              width="64"
              height="22"
              rx="5"
              className={cx(on ? 'fill-raised' : 'fill-ink')}
              stroke={cur ? '#3ee0c5' : on ? '#1a8f7c' : '#242b38'}
              strokeWidth={cur ? 1.6 : 1}
            />
            {on ? <circle cx="8" cy="11" r="2.2" fill="#3ee0c5" /> : <circle cx="8" cy="11" r="2.2" fill="#323a4c" />}
            <text
              x="14"
              y="15"
              fill={on || cur ? '#e8edf5' : '#8b95a8'}
              fontSize="8.5"
              fontFamily="Geist Variable, sans-serif"
            >
              {n.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

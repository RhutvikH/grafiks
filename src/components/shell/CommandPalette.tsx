import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ACTS } from '@/content/acts'
import { LESSONS } from '@/content/lessons'
import { GLOSSARY } from '@/content/glossary'
import { compileSources } from '@/content/sources'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { cx } from '@/lib/cx'

type Hit = { href: string; label: string; hint: string; kind: 'lesson' | 'word' | 'source' | 'page'; done?: boolean }

const PAGES: Hit[] = [
  { href: '/start', label: 'Beginner launcher', hint: 'page', kind: 'page' },
  { href: '/glossary', label: 'Glossary', hint: 'page', kind: 'page' },
  { href: '/sources', label: 'Sources', hint: 'page', kind: 'page' },
  { href: '/play', label: 'Play the match', hint: 'page', kind: 'page' },
  { href: '/', label: 'Landing', hint: 'page', kind: 'page' },
]

export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen)
  const setOpen = useUi((s) => s.setPalette)
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const completed = useProgress((s) => s.completed)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQ('')
      setTimeout(() => input.current?.focus(), 10)
    }
  }, [open])

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase()
    const out: Hit[] = []
    for (const p of PAGES) {
      if (!s || p.label.toLowerCase().includes(s) || p.href.includes(s)) out.push(p)
    }
    for (const l of LESSONS) {
      if (out.length > 24) break
      const act = ACTS.find((a) => a.id === l.act)
      const match =
        !s ||
        l.title.toLowerCase().includes(s) ||
        l.id.includes(s) ||
        l.dek.toLowerCase().includes(s) ||
        (act?.title.toLowerCase().includes(s) ?? false)
      if (match)
        out.push({
          href: `/learn/${l.id}`,
          label: l.title,
          hint: l.id.split('-')[0] ?? '',
          kind: 'lesson',
          done: !!completed[l.id],
        })
    }
    if (s) {
      for (const g of GLOSSARY) {
        if (out.length > 28) break
        const blob = `${g.term} ${g.short} ${(g.aliases ?? []).join(' ')}`.toLowerCase()
        if (blob.includes(s))
          out.push({ href: `/glossary#${g.id}`, label: g.term, hint: 'glossary', kind: 'word' })
      }
      for (const src of compileSources(LESSONS)) {
        if (out.length > 32) break
        if (src.title.toLowerCase().includes(s) || src.why.toLowerCase().includes(s))
          out.push({ href: '/sources', label: src.title, hint: src.category, kind: 'source' })
      }
    }
    return out.slice(0, 24)
  }, [q, completed])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[12vh] backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div
        className="w-[min(560px,92vw)] overflow-hidden rounded-xl border border-line bg-raised shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Jump to a lesson, glossary term, source, or page…"
          className="w-full border-b border-line bg-transparent px-4 py-3 font-sans text-[15px] text-text outline-none placeholder:text-faint"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false)
            if (e.key === 'Enter' && hits[0]) {
              nav(hits[0].href)
              setOpen(false)
            }
          }}
        />
        <div className="flex gap-2 border-b border-line px-3 py-2 font-mono text-[11px]">
          <button
            type="button"
            className="text-muted hover:text-teal"
            onClick={() => {
              const blob = new Blob([useProgress.getState().exportJson()], { type: 'application/json' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = 'foundry-progress.json'
              a.click()
            }}
          >
            export progress
          </button>
          <button
            type="button"
            className="text-heat hover:text-text"
            onClick={() => {
              if (confirm('Reset all Foundry progress on this browser?')) useProgress.getState().reset()
            }}
          >
            reset
          </button>
        </div>
        <ul className="max-h-[50vh] overflow-auto py-1">
          {hits.map((l) => (
            <li key={l.href + l.label}>
              <button
                type="button"
                className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-overlay"
                onClick={() => {
                  nav(l.href)
                  setOpen(false)
                }}
              >
                <span className={cx('h-1.5 w-1.5 rounded-full', l.done ? 'bg-teal' : 'bg-line-2')} />
                <span className="font-mono text-[11px] text-faint">{l.hint}</span>
                <span className="text-sm text-text">{l.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

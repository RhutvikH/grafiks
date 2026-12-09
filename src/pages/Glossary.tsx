import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { GLOSSARY, type GlossaryEntry } from '@/content/glossary'
import { ChromeLinks, Wordmark } from '@/components/shell/ChromeLinks'
import { CommandPalette } from '@/components/shell/CommandPalette'
import { HelpOverlay } from '@/components/shell/HelpOverlay'
import { LESSONS } from '@/content/lessons'
import { useHotkeys } from '@/hooks/useHotkeys'

function lessonTitle(id?: string) {
  if (!id) return null
  return LESSONS.find((l) => l.id === id)?.title ?? id
}

export function Glossary() {
  useHotkeys(undefined)
  const [q, setQ] = useState('')
  const loc = useLocation()

  useEffect(() => {
    const id = loc.hash.replace('#', '')
    if (!id) return
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [loc.hash])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = !s
      ? GLOSSARY
      : GLOSSARY.filter((g) => {
          const blob = `${g.term} ${g.short} ${g.long} ${(g.aliases ?? []).join(' ')}`.toLowerCase()
          return blob.includes(s)
        })
    return [...list].sort((a, b) => a.term.localeCompare(b.term))
  }, [q])

  const letters = useMemo(() => {
    const map = new Map<string, GlossaryEntry[]>()
    for (const g of filtered) {
      const L = g.term[0]?.toUpperCase() ?? '#'
      const bucket = map.get(L) ?? []
      bucket.push(g)
      map.set(L, bucket)
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [filtered])

  return (
    <div className="min-h-full overflow-auto">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <Wordmark />
        <ChromeLinks current="/glossary" />
      </header>
      <div className="mx-auto max-w-3xl px-6 pb-24">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-teal">Glossary</div>
        <h1 className="mt-2 text-4xl tracking-tight text-text">Words the course uses</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          {GLOSSARY.length} terms. Hover dotted words in a lesson, or search here. Each entry links to the first lesson that needs it.
        </p>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="clip space, hitscan, framebuffer…"
          className="mt-6 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-[15px] text-text outline-none placeholder:text-faint focus:border-teal/50"
        />
        <p className="mt-2 font-mono text-[11px] text-faint">
          {filtered.length} shown
        </p>
        {letters.map(([L, items]) => (
          <section key={L} className="mt-10">
            <h2 className="font-mono text-[12px] text-teal">{L}</h2>
            <div className="mt-3 space-y-8">
              {items.map((g) => (
                <article key={g.id} id={g.id} className="scroll-mt-8">
                  <h3 className="text-xl text-text">{g.term}</h3>
                  <p className="mt-1 text-[15px] text-muted">{g.short}</p>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#c9d1de]">{g.long}</p>
                  <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px]">
                    {g.lessonId ? (
                      <Link to={`/learn/${g.lessonId}`} className="text-teal hover:underline">
                        Lesson: {lessonTitle(g.lessonId)}
                      </Link>
                    ) : null}
                    {g.seeAlso.map((id) => (
                      <Link key={id} to={`/glossary#${id}`} className="text-faint hover:text-teal">
                        {id}
                      </Link>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        {filtered.length === 0 ? <p className="mt-10 text-muted">No matches.</p> : null}
      </div>
      <CommandPalette />
      <HelpOverlay />
    </div>
  )
}

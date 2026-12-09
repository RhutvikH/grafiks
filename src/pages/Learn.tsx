import { Link, useParams } from 'react-router-dom'
import { ACTS, PARTS, partForAct } from '@/content/acts'
import { adjacent, LESSONS, lessonById, lessonsForAct } from '@/content/lessons'
import { LEADS } from '@/content/leads'
import { Markdown } from '@/components/Markdown'
import { Schematic } from '@/components/pipeline/Schematic'
import { Dock } from '@/components/dock/Dock'
import { CommandPalette } from '@/components/shell/CommandPalette'
import { HelpOverlay } from '@/components/shell/HelpOverlay'
import { ConfirmDone } from '@/components/shell/ConfirmDone'
import { ChromeLinks } from '@/components/shell/ChromeLinks'
import { LABS } from '@/labs'
import { useHotkeys } from '@/hooks/useHotkeys'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import { cx } from '@/lib/cx'
import { useEffect } from 'react'

export function Learn() {
  const { lessonId = LESSONS[0]?.id } = useParams()
  const lesson = lessonById(lessonId) ?? LESSONS[0]
  useHotkeys(lesson?.id)
  const setLast = useProgress((s) => s.setLast)
  const completed = useProgress((s) => s.completed)
  const schematicOpen = useUi((s) => s.schematicOpen)
  const setPalette = useUi((s) => s.setPalette)
  const setHelp = useUi((s) => s.setHelp)
  const nDone = Object.values(completed).filter(Boolean).length

  useEffect(() => {
    if (lesson) setLast(lesson.id)
  }, [lesson, setLast])

  if (!lesson) return <div className="p-8 text-muted">No lessons loaded.</div>
  const Lab = lesson.labId ? LABS[lesson.labId] : undefined
  const { prev, next } = adjacent(lesson.id)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-surface/90 px-3">
        <Link to="/" className="font-mono text-[12px] tracking-[0.2em] text-teal">
          FOUNDRY
        </Link>
        <span className="hidden text-faint sm:inline">/</span>
        <span className="hidden font-mono text-[11px] text-faint sm:inline">Act {lesson.act}</span>
        <span className="truncate text-sm text-text">{lesson.title}</span>
        <div className="ml-auto flex items-center gap-3">
          <ChromeLinks className="hidden gap-2.5 lg:flex" current="/learn" />
          <button type="button" className="font-mono text-[11px] text-faint hover:text-text" onClick={() => setPalette(true)}>
            / search
          </button>
          <button type="button" className="font-mono text-[11px] text-faint hover:text-text" onClick={() => setHelp(true)}>
            ?
          </button>
          <span className="font-mono text-[11px] text-muted">
            {nDone}/{LESSONS.length}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {schematicOpen ? (
          <nav className="hidden w-[252px] shrink-0 flex-col border-r border-line bg-ink/40 lg:flex">
            <div className="border-b border-line px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              Pipeline
            </div>
            <div className="max-h-[320px] overflow-auto px-1 pt-2">
              <Schematic currentNode={lesson.schematicNode} />
            </div>
            <div className="min-h-0 flex-1 overflow-auto border-t border-line">
              {PARTS.map((p) => (
                <div key={p.id} className="border-b border-line">
                  <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-teal">
                    Part {p.id} · {p.track} · {p.title}
                  </div>
                  {p.acts.map((aid) => {
                    const a = ACTS.find((x) => x.id === aid)
                    if (!a) return null
                    return (
                      <div key={a.id} className="border-t border-line/60">
                        <div className="px-3 py-1 font-mono text-[10px] text-faint">
                          {a.id} {a.title}
                        </div>
                        {lessonsForAct(a.id).map((l) => (
                          <Link
                            key={l.id}
                            to={`/learn/${l.id}`}
                            className={cx(
                              'flex items-center gap-2 px-3 py-1 text-[12.5px]',
                              l.id === lesson.id ? 'bg-overlay text-teal' : 'text-muted hover:text-text',
                            )}
                          >
                            <span className={cx('h-1.5 w-1.5 rounded-full', completed[l.id] ? 'bg-teal' : 'bg-line-2')} />
                            <span className="truncate">{l.title}</span>
                          </Link>
                        ))}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </nav>
        ) : null}

        <main className="min-w-0 flex-1 overflow-auto">
          <article className="mx-auto max-w-3xl px-6 py-8">
            <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-teal">
              Part {partForAct(lesson.act).id} · {partForAct(lesson.act).track} · Act {lesson.act} · {lesson.minutes} min
            </div>
            <h1 className="mt-2 text-3xl tracking-tight text-text">{lesson.title}</h1>
            <p className="mt-2 text-[16px] text-muted">{lesson.dek}</p>
            {LEADS[lesson.id] ? (
              <section className="mt-6 rounded-xl border border-line bg-surface/70 p-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-teal">In one paragraph</div>
                <p className="mt-2 text-[14.5px] leading-relaxed text-[#c9d1de]">{LEADS[lesson.id]}</p>
              </section>
            ) : null}
            {Lab ? (
              <div className="mt-6">
                <Lab />
              </div>
            ) : null}
            <div className="mt-8">
              <Markdown>{lesson.body}</Markdown>
            </div>
            <section className="mt-10">
              <h2 className="mb-3 font-mono text-[11px] uppercase tracking-[0.16em] text-faint">External study</h2>
              <ul className="space-y-2">
                {lesson.links.map((l) => (
                  <li key={l.url} className="text-[14px]">
                    <a href={l.url} target="_blank" rel="noreferrer" className="text-teal hover:underline">
                      {l.title}
                    </a>
                    <span className="text-muted"> — {l.why}</span>
                  </li>
                ))}
              </ul>
            </section>
            <nav className="mt-12 flex justify-between border-t border-line pt-4 text-sm">
              {prev ? (
                <Link to={`/learn/${prev.id}`} className="text-muted hover:text-text">
                  ← {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link to={`/learn/${next.id}`} className="text-teal hover:underline">
                  {next.title} →
                </Link>
              ) : (
                <span />
              )}
            </nav>
          </article>
        </main>

        <div className="hidden w-[380px] shrink-0 xl:block">
          <Dock lesson={lesson} />
        </div>
      </div>

      <div className="border-t border-line xl:hidden">
        <Dock lesson={lesson} />
      </div>

      <CommandPalette />
      <HelpOverlay />
      <ConfirmDone lessonId={lesson.id} />
    </div>
  )
}

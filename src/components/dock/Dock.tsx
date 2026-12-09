import { Check, Copy, Eye, EyeOff, Unlock } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Lang, Lesson } from '@/content/types'
import { LANG_LABEL, LANGS } from '@/content/types'
import { CodeBlock } from '@/components/CodeBlock'
import { glossaryForLesson } from '@/content/glossary'
import { cx } from '@/lib/cx'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'

export function Dock({ lesson }: { lesson: Lesson }) {
  const tab = useUi((s) => s.dockTab)
  const setTab = useUi((s) => s.setDockTab)
  const lang = useUi((s) => s.lang)
  const setLang = useUi((s) => s.setLang)
  const completed = useProgress((s) => s.completed[lesson.id])
  const revealed = useProgress((s) => s.revealed[lesson.id])
  const setRevealed = useProgress((s) => s.setRevealed)
  const setConfirm = useUi((s) => s.setConfirmDone)

  const tabs = [
    { id: 'objectives' as const, label: 'Objectives' },
    { id: 'pseudo' as const, label: 'Pseudocode' },
    { id: 'checklist' as const, label: 'Build' },
    { id: 'reveal' as const, label: 'Reveal' },
    { id: 'words' as const, label: 'Words' },
  ]
  const words = glossaryForLesson(lesson.body, `${lesson.title} ${lesson.dek}`, lesson.glossaryIds ?? [])

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-line bg-surface/80">
      <div className="flex border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cx(
              'flex-1 px-1 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em]',
              tab === t.id ? 'text-teal' : 'text-faint hover:text-muted',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {tab === 'objectives' && (
          <ol className="space-y-2 text-[13.5px] leading-relaxed text-[#c9d1de]">
            {lesson.objectives.map((o, i) => (
              <li key={o} className="flex gap-2">
                <span className="font-mono text-[11px] text-faint">{i + 1}.</span>
                <span>{o}</span>
              </li>
            ))}
            <p className="pt-3 text-[12px] text-faint">~{lesson.minutes} minutes of focused reading, then you implement in your own repo.</p>
          </ol>
        )}
        {tab === 'pseudo' && (
          <div className="space-y-4">
            {lesson.pseudocode.map((b) => (
              <div key={b.title}>
                <div className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">{b.title}</div>
                <CodeBlock code={b.code} lang="pseudo" />
              </div>
            ))}
          </div>
        )}
        {tab === 'checklist' && (
          <ul className="space-y-2 text-[13.5px] text-[#c9d1de]">
            {lesson.checklist.map((c) => (
              <li key={c} className="flex gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal/70" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        )}
        {tab === 'reveal' && (
          <RevealPanel
            lesson={lesson}
            lang={lang}
            setLang={setLang}
            revealed={!!revealed}
            onHide={() => setRevealed(lesson.id, false)}
            onShow={() => {
              if (completed) setRevealed(lesson.id, true)
              else setConfirm(true)
            }}
          />
        )}
        {tab === 'words' && (
          <div className="space-y-3">
            {words.length === 0 ? (
              <p className="text-sm text-muted">No glossary hits in this lesson. Browse the full list in Glossary.</p>
            ) : (
              words.map((g) => (
                <div key={g.id} className="border-b border-line/80 pb-3 last:border-0">
                  <Link to={`/glossary#${g.id}`} className="font-medium text-teal hover:underline">
                    {g.term}
                  </Link>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">{g.short}</p>
                </div>
              ))
            )}
            <Link to="/glossary" className="inline-block pt-1 font-mono text-[11px] text-faint hover:text-teal">
              Open full glossary →
            </Link>
          </div>
        )}
      </div>
      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={() => {
            if (completed) setTab('reveal')
            else setConfirm(true)
          }}
          className={cx(
            'flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition',
            completed
              ? 'border-teal/40 bg-teal/10 text-teal'
              : 'border-teal/50 bg-teal text-ink hover:bg-teal/90',
          )}
        >
          {completed ? <Unlock size={16} /> : <Check size={16} />}
          {completed ? 'Built — open reveal' : 'I built this'}
        </button>
        <p className="mt-2 text-center font-mono text-[10px] text-faint">
          {completed ? 'Soldered into the pipeline' : 'Marks the lesson done and unlocks Python / C / C++'}
        </p>
      </div>
    </aside>
  )
}

function RevealPanel({
  lesson,
  lang,
  setLang,
  revealed,
  onHide,
  onShow,
}: {
  lesson: Lesson
  lang: Lang
  setLang: (l: Lang) => void
  revealed: boolean
  onHide: () => void
  onShow: () => void
}) {
  const [copied, setCopied] = useState(false)
  const code = lesson.reveal[lang]
  if (!revealed) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <EyeOff className="text-faint" size={22} />
        <p className="text-sm text-muted">Reference implementations stay hidden until you mark the lesson done.</p>
        <button type="button" onClick={onShow} className="rounded-md border border-line px-3 py-1.5 text-sm text-text hover:border-teal/50">
          Unlock anyway
        </button>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1">
        {LANGS.map((l, i) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            className={cx(
              'rounded-md px-2 py-1 font-mono text-[11px]',
              lang === l ? 'bg-overlay text-teal' : 'text-faint hover:text-muted',
            )}
            title={`${i + 1}`}
          >
            {LANG_LABEL[l]}
          </button>
        ))}
        <button
          type="button"
          className="ml-auto text-faint hover:text-text"
          onClick={async () => {
            await navigator.clipboard.writeText(code)
            setCopied(true)
            setTimeout(() => setCopied(false), 1200)
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
        <button type="button" className="text-faint hover:text-text" onClick={onHide} title="Hide spoilers">
          <Eye size={14} />
        </button>
      </div>
      <p className="text-[12.5px] leading-relaxed text-muted">{lesson.reveal.notes}</p>
      <CodeBlock code={code} lang={lang} />
    </div>
  )
}

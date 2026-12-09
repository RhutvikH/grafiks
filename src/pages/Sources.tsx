import { Link } from 'react-router-dom'
import { ChromeLinks, Wordmark } from '@/components/shell/ChromeLinks'
import { CommandPalette } from '@/components/shell/CommandPalette'
import { HelpOverlay } from '@/components/shell/HelpOverlay'
import { CANONICAL, SOURCE_CATEGORIES, compileSources, sourceUrlOk } from '@/content/sources'
import { LESSONS } from '@/content/lessons'
import { useHotkeys } from '@/hooks/useHotkeys'

export function Sources() {
  useHotkeys(undefined)
  const all = compileSources(LESSONS)
  const byCat = SOURCE_CATEGORIES.map((cat) => ({
    cat,
    rows: all.filter((s) => s.category === cat),
  })).filter((g) => g.rows.length > 0)

  return (
    <div className="min-h-full overflow-auto">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
        <Wordmark />
        <ChromeLinks current="/sources" />
      </header>
      <div className="mx-auto max-w-3xl px-6 pb-24">
        <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-teal">Bibliography</div>
        <h1 className="mt-2 text-4xl tracking-tight text-text">Sources and links</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed text-muted">
          Every external citation in the 18 acts, plus a canonical shelf. Deduped by URL. Offline copy:{' '}
          <code className="text-teal">docs/SOURCES.md</code>. {all.length} unique entries ({CANONICAL.length} always listed).
        </p>
        <p className="mt-2 text-[13px] text-faint">
          Internal paths (/docs, /learn) stay in-app. Everything else is https.
        </p>

        {byCat.map(({ cat, rows }) => (
          <section key={cat} className="mt-12">
            <h2 className="font-mono text-[12px] uppercase tracking-[0.16em] text-teal">{cat}</h2>
            <ul className="mt-4 space-y-5">
              {rows.map((s) => (
                <li key={s.url}>
                  {sourceUrlOk(s.url) && s.url.startsWith('http') ? (
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-[15.5px] text-teal hover:underline">
                      {s.title}
                    </a>
                  ) : (
                    <Link to={s.url} className="text-[15.5px] text-teal hover:underline">
                      {s.title}
                    </Link>
                  )}
                  <p className="mt-1 text-[14px] leading-relaxed text-muted">{s.why}</p>
                  {s.lessons.length > 0 ? (
                    <p className="mt-1 font-mono text-[11px] text-faint">
                      Cited in{' '}
                      {s.lessons.slice(0, 6).map((l, i) => (
                        <span key={l.id}>
                          {i > 0 ? ', ' : ''}
                          <Link to={`/learn/${l.id}`} className="hover:text-teal">
                            {l.id.split('-')[0]}
                          </Link>
                        </span>
                      ))}
                      {s.lessons.length > 6 ? ` +${s.lessons.length - 6}` : ''}
                    </p>
                  ) : (
                    <p className="mt-1 font-mono text-[11px] text-faint">Canonical shelf</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <CommandPalette />
      <HelpOverlay />
    </div>
  )
}

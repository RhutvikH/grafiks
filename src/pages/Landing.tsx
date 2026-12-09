import { Link } from 'react-router-dom'
import { ACTS } from '@/content/acts'
import { LESSONS } from '@/content/lessons'
import { useProgress } from '@/store/progress'
import { HeroCube } from '@/components/HeroCube'
import { ChromeLinks, Wordmark } from '@/components/shell/ChromeLinks'

export function Landing() {
  const last = useProgress((s) => s.lastLessonId)
  const completed = useProgress((s) => s.completed)
  const n = Object.values(completed).filter(Boolean).length
  const startId = last ?? LESSONS[0]?.id ?? '0.0-what-is-a-picture'

  return (
    <div className="min-h-full overflow-auto">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Wordmark />
        <ChromeLinks />
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 pb-16 pt-6 lg:grid-cols-2">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-teal">Graphics engine from scratch</div>
          <h1 className="mt-3 text-4xl leading-[1.05] tracking-tight text-text md:text-5xl">
            From the first pixel
            <br />
            to a first-person engine.
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted">
            Two tracks. <strong className="text-text">Engine</strong> (Acts 0–13): OpenGL’s stages on the CPU in your repo — no libGL. <strong className="text-text">Match</strong> (Acts 14–17, Play): a WebGL FPS with menu, pause, and no page reload. Copy systems, not three.js. New here? The launcher explains pixels, coordinates, the loop, and every control before Act 0.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {n > 0 ? (
              <Link
                to={`/learn/${startId}`}
                className="rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-ink hover:bg-teal/90"
              >
                Continue
              </Link>
            ) : (
              <Link to="/start" className="rounded-lg bg-teal px-4 py-2.5 text-sm font-medium text-ink hover:bg-teal/90">
                Begin here
              </Link>
            )}
            {n > 0 ? (
              <Link to="/start" className="rounded-lg border border-line px-4 py-2.5 text-sm text-text hover:border-teal/40">
                Beginner launcher
              </Link>
            ) : (
              <Link
                to={`/learn/${startId}`}
                className="rounded-lg border border-line px-4 py-2.5 text-sm text-text hover:border-teal/40"
              >
                Skip to Act 0
              </Link>
            )}
            <Link to="/play" className="rounded-lg border border-line px-4 py-2.5 text-sm text-text hover:border-teal/40">
              Play the match
            </Link>
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-4 font-mono text-[12px]">
            <Stat k="Acts" v={`${ACTS.length}`} />
            <Stat k="Lessons" v={`${LESSONS.length}`} />
            <Stat k="Languages" v="Py / C / C++" />
          </dl>
        </div>
        <HeroCube />
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="mb-4 font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Curriculum</div>
        <div className="grid gap-2 md:grid-cols-2">
          {ACTS.map((a) => (
            <Link
              key={a.id}
              to={`/learn/${LESSONS.find((l) => l.act === a.id)?.id ?? startId}`}
              className="rounded-xl border border-line bg-surface/70 p-4 hover:border-teal/40"
            >
              <div className="flex items-baseline justify-between">
                <div className="font-mono text-[11px] text-teal">Act {a.id}</div>
                <div className="font-mono text-[11px] text-faint">{a.hours}</div>
              </div>
              <div className="mt-1 text-text">{a.title}</div>
              <div className="mt-1 text-[13px] leading-relaxed text-muted">{a.dek}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-faint">{k}</dt>
      <dd className="mt-1 text-lg text-text">{v}</dd>
    </div>
  )
}

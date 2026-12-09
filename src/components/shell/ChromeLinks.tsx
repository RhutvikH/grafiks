import { Link } from 'react-router-dom'
import { cx } from '@/lib/cx'

const LINKS = [
  { to: '/start', label: 'Start' },
  { to: '/glossary', label: 'Glossary' },
  { to: '/sources', label: 'Sources' },
  { to: '/learn', label: 'Course' },
  { to: '/play', label: 'Play' },
] as const

export function ChromeLinks({ current, className }: { current?: string; className?: string }) {
  return (
    <nav className={cx('flex flex-wrap items-center gap-3 font-mono text-[12px] text-muted', className)}>
      {LINKS.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className={cx('hover:text-text', current === l.to ? 'text-teal' : '')}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  )
}

export function Wordmark({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="font-mono text-[12px] tracking-[0.2em] text-teal">
      FOUNDRY
    </Link>
  )
}

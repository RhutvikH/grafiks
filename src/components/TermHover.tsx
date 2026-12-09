import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { glossaryById } from '@/content/glossary'

export function TermHover({ id, children }: { id: string; children: ReactNode }) {
  const g = glossaryById(id)
  if (!g) return <>{children}</>
  return (
    <span className="glossary-term group relative inline">
      <Link to={`/glossary#${g.id}`} className="border-b border-dotted border-teal/50 text-text no-underline hover:border-teal hover:text-teal">
        {children}
      </Link>
      <span className="pointer-events-none invisible absolute bottom-[calc(100%+6px)] left-0 z-30 w-72 rounded-lg border border-line bg-raised p-3 text-left shadow-xl group-hover:visible">
        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-teal">{g.term}</span>
        <span className="mt-1 block text-[12.5px] leading-relaxed text-muted">{g.short}</span>
      </span>
    </span>
  )
}

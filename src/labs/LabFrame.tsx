import type { ReactNode } from 'react'

export function LabFrame({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-teal shadow-[0_0_8px_#3ee0c5]" />
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Lab</span>
          <span className="text-sm text-text">{title}</span>
        </div>
        {hint ? <span className="hidden text-[11px] text-faint sm:block">{hint}</span> : null}
      </div>
      <div className="relative bg-ink">{children}</div>
    </div>
  )
}

import { useUi } from '@/store/ui'

const ROWS: Array<[string, string]> = [
  ['j / k', 'Next / previous lesson'],
  ['d', 'Mark done (unlock reveal)'],
  ['1 2 3', 'Python / C / C++'],
  ['/ or ⌘K', 'Command palette (lessons, glossary, sources)'],
  ['`', 'Toggle pipeline schematic'],
  ['[ / ]', 'Previous / next act'],
  ['?', 'This overlay'],
  ['Esc', 'Close overlays / pause the match'],
]

export function HelpOverlay() {
  const open = useUi((s) => s.helpOpen)
  const set = useUi((s) => s.setHelp)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => set(false)}>
      <div className="w-[min(420px,92vw)] rounded-xl border border-line bg-raised p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-teal">Keyboard</div>
        <ul className="space-y-2">
          {ROWS.map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-4 text-sm">
              <span className="text-muted">{v}</span>
              <kbd>{k}</kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

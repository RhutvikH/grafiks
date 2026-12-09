import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'

export function ConfirmDone({ lessonId }: { lessonId: string }) {
  const open = useUi((s) => s.confirmDone)
  const set = useUi((s) => s.setConfirmDone)
  const mark = useProgress((s) => s.markDone)
  const setTab = useUi((s) => s.setDockTab)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => set(false)}>
      <div className="w-[min(440px,92vw)] rounded-xl border border-line bg-raised p-5" onClick={(e) => e.stopPropagation()}>
        <div className="text-lg text-text">This is the spoiler.</div>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Marking done solders this stage into the pipeline and reveals production-quality Python, C, and C++. Hide it again any time. The point of Foundry is that you write the engine — these files are a reference, not a paste-over.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="rounded-md px-3 py-1.5 text-sm text-muted hover:text-text" onClick={() => set(false)}>
            Not yet
          </button>
          <button
            type="button"
            className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium text-ink"
            onClick={() => {
              mark(lessonId)
              set(false)
              setTab('reveal')
            }}
          >
            I built this
          </button>
        </div>
      </div>
    </div>
  )
}

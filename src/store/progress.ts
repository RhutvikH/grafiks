import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ProgressState = {
  completed: Record<string, boolean>
  revealed: Record<string, boolean>
  notes: Record<string, string>
  lastLessonId: string | null
  markDone: (id: string) => void
  markUndone: (id: string) => void
  setRevealed: (id: string, value: boolean) => void
  setNote: (id: string, note: string) => void
  setLast: (id: string) => void
  reset: () => void
  exportJson: () => string
  importJson: (raw: string) => boolean
}

type Persisted = Pick<ProgressState, 'completed' | 'revealed' | 'notes' | 'lastLessonId'>

const empty: Persisted = {
  completed: {},
  revealed: {},
  notes: {},
  lastLessonId: null,
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...empty,
      markDone: (id) =>
        set((s) => ({
          completed: { ...s.completed, [id]: true },
          revealed: { ...s.revealed, [id]: true },
          lastLessonId: id,
        })),
      markUndone: (id) =>
        set((s) => ({
          completed: { ...s.completed, [id]: false },
        })),
      setRevealed: (id, value) =>
        set((s) => ({ revealed: { ...s.revealed, [id]: value } })),
      setNote: (id, note) =>
        set((s) => ({ notes: { ...s.notes, [id]: note } })),
      setLast: (id) => set({ lastLessonId: id }),
      reset: () => set({ ...empty }),
      exportJson: () =>
        JSON.stringify(
          {
            completed: get().completed,
            revealed: get().revealed,
            notes: get().notes,
            lastLessonId: get().lastLessonId,
          },
          null,
          2,
        ),
      importJson: (raw) => {
        try {
          const data = JSON.parse(raw) as Partial<Persisted>
          set({
            completed: data.completed ?? {},
            revealed: data.revealed ?? {},
            notes: data.notes ?? {},
            lastLessonId: data.lastLessonId ?? null,
          })
          return true
        } catch {
          return false
        }
      },
    }),
    { name: 'foundry-progress-v1' },
  ),
)

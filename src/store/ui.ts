import { create } from 'zustand'
import type { Lang } from '@/content/types'

type UiState = {
  paletteOpen: boolean
  helpOpen: boolean
  schematicOpen: boolean
  dockTab: 'objectives' | 'pseudo' | 'checklist' | 'reveal' | 'words'
  lang: Lang
  confirmDone: boolean
  setPalette: (open: boolean) => void
  setHelp: (open: boolean) => void
  setSchematic: (open: boolean) => void
  toggleSchematic: () => void
  setDockTab: (tab: UiState['dockTab']) => void
  setLang: (lang: Lang) => void
  setConfirmDone: (open: boolean) => void
}

export const useUi = create<UiState>((set) => ({
  paletteOpen: false,
  helpOpen: false,
  schematicOpen: true,
  dockTab: 'objectives',
  lang: 'cpp',
  confirmDone: false,
  setPalette: (paletteOpen) => set({ paletteOpen }),
  setHelp: (helpOpen) => set({ helpOpen }),
  setSchematic: (schematicOpen) => set({ schematicOpen }),
  toggleSchematic: () => set((s) => ({ schematicOpen: !s.schematicOpen })),
  setDockTab: (dockTab) => set({ dockTab }),
  setLang: (lang) => set({ lang }),
  setConfirmDone: (confirmDone) => set({ confirmDone }),
}))

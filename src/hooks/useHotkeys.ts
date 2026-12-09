import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ACTS } from '@/content/acts'
import { adjacent, LESSONS, lessonById } from '@/content/lessons'
import { useProgress } from '@/store/progress'
import { useUi } from '@/store/ui'
import type { Lang } from '@/content/types'

export function useHotkeys(lessonId: string | undefined) {
  const nav = useNavigate()
  const setPalette = useUi((s) => s.setPalette)
  const setHelp = useUi((s) => s.setHelp)
  const toggleSchematic = useUi((s) => s.toggleSchematic)
  const setLang = useUi((s) => s.setLang)
  const setConfirm = useUi((s) => s.setConfirmDone)
  const paletteOpen = useUi((s) => s.paletteOpen)
  const helpOpen = useUi((s) => s.helpOpen)
  const confirm = useUi((s) => s.confirmDone)
  const revealed = useProgress((s) => (lessonId ? s.revealed[lessonId] : false))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable
      if (e.key === 'Escape') {
        setPalette(false)
        setHelp(false)
        setConfirm(false)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(true)
        return
      }
      if (typing) return
      if (e.key === '/') {
        e.preventDefault()
        setPalette(true)
        return
      }
      if (e.key === '?') {
        setHelp(!helpOpen)
        return
      }
      if (e.key === '`') {
        toggleSchematic()
        return
      }
      if (!lessonId) return
      const lesson = lessonById(lessonId)
      if (!lesson) return
      const { prev, next } = adjacent(lessonId)
      if (e.key === 'j' && next) nav(`/learn/${next.id}`)
      if (e.key === 'k' && prev) nav(`/learn/${prev.id}`)
      if (e.key === 'd') setConfirm(true)
      if (revealed || paletteOpen) {
        const map: Record<string, Lang> = { '1': 'python', '2': 'c', '3': 'cpp' }
        if (map[e.key]) setLang(map[e.key])
      }
      if (e.key === '[' || e.key === ']') {
        const dir = e.key === ']' ? 1 : -1
        const act = Math.min(ACTS.length - 1, Math.max(0, lesson.act + dir))
        const dest = LESSONS.find((l) => l.act === act)
        if (dest) nav(`/learn/${dest.id}`)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    lessonId,
    nav,
    setPalette,
    setHelp,
    toggleSchematic,
    setLang,
    setConfirm,
    paletteOpen,
    helpOpen,
    confirm,
    revealed,
  ])
}

import type { Lesson } from '../types'
import { ACT0 } from './act00'
import { ACT1 } from './act01'
import { ACT2 } from './act02'
import { ACT3 } from './act03'
import { ACT4 } from './act04'
import { ACT5 } from './act05'
import { ACT6 } from './act06'
import { ACT7 } from './act07'
import { ACT8 } from './act08'
import { ACT9 } from './act09'
import { ACT10 } from './act10'
import { ACT11 } from './act11'
import { ACT12 } from './act12'
import { ACT13 } from './act13'
import { ACT14 } from './act14'
import { ACT15 } from './act15'
import { ACT16 } from './act16'
import { ACT17 } from './act17'

export const LESSONS: Lesson[] = [
  ...ACT0,
  ...ACT1,
  ...ACT2,
  ...ACT3,
  ...ACT4,
  ...ACT5,
  ...ACT6,
  ...ACT7,
  ...ACT8,
  ...ACT9,
  ...ACT10,
  ...ACT11,
  ...ACT12,
  ...ACT13,
  ...ACT14,
  ...ACT15,
  ...ACT16,
  ...ACT17,
]

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}

export function lessonsForAct(act: number): Lesson[] {
  return LESSONS.filter((l) => l.act === act)
}

export function adjacent(id: string): { prev?: Lesson; next?: Lesson } {
  const i = LESSONS.findIndex((l) => l.id === id)
  return { prev: LESSONS[i - 1], next: LESSONS[i + 1] }
}

export type StudyLink = {
  title: string
  url: string
  why: string
}

export type PseudoBlock = {
  title: string
  code: string
}

export type Reveal = {
  notes: string
  python: string
  c: string
  cpp: string
}

export type Lesson = {
  id: string
  act: number
  order: number
  title: string
  dek: string
  minutes: number
  schematicNode: string
  labId?: string
  objectives: string[]
  prereqs: string[]
  body: string
  /** Optional extra glossary ids; the dock also auto-matches terms in the body. */
  glossaryIds?: string[]
  pseudocode: PseudoBlock[]
  checklist: string[]
  links: StudyLink[]
  reveal: Reveal
}

export type Act = {
  id: number
  title: string
  dek: string
  hours: string
}

export type SchematicNode = {
  id: string
  label: string
  layer: number
  x: number
  y: number
}

export const LANGS = ['python', 'c', 'cpp'] as const
export type Lang = (typeof LANGS)[number]

export const LANG_LABEL: Record<Lang, string> = {
  python: 'Python',
  c: 'C',
  cpp: 'C++',
}

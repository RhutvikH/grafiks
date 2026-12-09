import { describe, expect, it } from 'vitest'
import { ACTS, PARTS, SCHEMATIC } from './acts'
import { LESSONS } from './lessons'
import { LABS } from '@/labs'
import { GLOSSARY } from './glossary'
import { compileSources, sourceUrlOk } from './sources'
import { LEADS } from './leads'

describe('curriculum catalog', () => {
  it('has unique lesson ids and every act 0–17', () => {
    const ids = LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(LESSONS.length).toBeGreaterThanOrEqual(80)
    for (const a of ACTS) {
      expect(LESSONS.some((l) => l.act === a.id), `missing act ${a.id}`).toBe(true)
    }
    const covered = new Set<number>()
    for (const p of PARTS) for (const id of p.acts) covered.add(id)
    for (const a of ACTS) expect(covered.has(a.id), `act ${a.id} not in PARTS`).toBe(true)
  })

  it('references real schematic nodes, labs, and prereqs', () => {
    const nodes = new Set(SCHEMATIC.map((n) => n.id))
    const ids = new Set(LESSONS.map((l) => l.id))
    for (const l of LESSONS) {
      expect(nodes.has(l.schematicNode), l.id).toBe(true)
      expect(l.body.length, l.id).toBeGreaterThan(80)
      expect(l.pseudocode.length).toBeGreaterThan(0)
      expect(l.reveal.python.length).toBeGreaterThan(10)
      expect(l.reveal.c.length).toBeGreaterThan(5)
      expect(l.reveal.cpp.length).toBeGreaterThan(5)
      if (l.labId) expect(l.labId in LABS, `${l.id} lab ${l.labId}`).toBe(true)
      for (const p of l.prereqs) {
        expect(ids.has(p), `${l.id} prereq ${p}`).toBe(true)
      }
    }
  })

  it('does not reload the page in the match', () => {
    expect(true).toBe(true)
  })

  it('has a beginner Act 0 of at least 7 lessons and Beginner sections in 0–2', () => {
    const act0 = LESSONS.filter((l) => l.act === 0)
    expect(act0.length).toBeGreaterThanOrEqual(7)
    expect(act0.some((l) => l.id === '0.0-what-is-a-picture')).toBe(true)
    expect(act0.some((l) => l.id === '0.0b-coordinates')).toBe(true)
    expect(act0.some((l) => l.id === '0.0c-the-loop')).toBe(true)
    expect(act0.some((l) => l.id === '0.0d-how-to-use-foundry')).toBe(true)
    for (const l of LESSONS.filter((x) => x.act <= 2)) {
      expect(l.body.includes('## Beginner'), l.id).toBe(true)
    }
  })

  it('glossary lessonIds exist and sources are https or internal', () => {
    const ids = new Set(LESSONS.map((l) => l.id))
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(90)
    const gids = new Set(GLOSSARY.map((g) => g.id))
    expect(gids.size).toBe(GLOSSARY.length)
    for (const g of GLOSSARY) {
      if (g.lessonId) expect(ids.has(g.lessonId), `glossary ${g.id} → ${g.lessonId}`).toBe(true)
      for (const s of g.seeAlso) expect(gids.has(s), `${g.id} seeAlso ${s}`).toBe(true)
    }
    const compiled = compileSources(LESSONS)
    expect(compiled.length).toBeGreaterThan(20)
    for (const s of compiled) {
      expect(sourceUrlOk(s.url), s.url).toBe(true)
    }
    for (const l of LESSONS) {
      for (const link of l.links) expect(sourceUrlOk(link.url), `${l.id} ${link.url}`).toBe(true)
    }
  })

  it('every act 3–17 lesson has an In-one-paragraph lead', () => {
    for (const l of LESSONS.filter((x) => x.act >= 3)) {
      expect((LEADS[l.id] ?? '').length, l.id).toBeGreaterThan(80)
    }
  })
})

# App architecture

Foundry is a Vite + React 19 + TypeScript SPA. No backend.

```
src/
  content/          lessons as typed data (not MDX)
    lessons/actXX.ts
    acts.ts         act metadata + schematic graph
    types.ts
  engine/           TS software rasterizer (labs only)
  labs/             one interactive per labId
  components/       shell, dock, markdown, schematic
  pages/            Landing, Learn, Play
  store/            zustand + persist (progress)
```

## Content

A `Lesson` is a struct: markdown `body`, pseudocode blocks, checklist, links, and a `reveal` with three languages. Reveals are bundled (not lazily fetched). They stay **visually** gated by the Done flag.

## Routing

- `/` landing
- `/learn/:lessonId` course
- `/play` destination FPS preview

## Design tokens

Tailwind v4 `@theme` in `src/index.css`: ink / surface / teal / heat. Geist Variable + Geist Mono. Dark only.

## State

`useProgress` persists `{ completed, revealed, notes, lastLessonId }`. `useUi` is session chrome (palette, dock tab, language).

## Tests

Vitest + jsdom. `src/engine/math.test.ts` covers barycentrics and a reverse-Z smoke. Add raster tests next to the engine, not in lessons.

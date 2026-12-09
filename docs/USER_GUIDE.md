# User guide

Foundry is a local web app. There is no account. Progress lives in `localStorage` under `foundry-progress-v1`.

If you have never drawn a pixel, open **`/start`** (Begin here on the landing page). It explains the picture-as-array, coordinates, the game loop, the two tracks, then sends you to Act 0.

## Pages

| Path | What |
|------|------|
| `/start` | Beginner launcher — every moving part, from scratch |
| `/learn` | Course (Acts 0–17) |
| `/glossary` | A–Z terms; hover dotted words in lessons |
| `/sources` | Every external link plus a canonical shelf |
| `/play` | WebGL match (not your engine homework) |

## Layout

- **Top bar** — wordmark, Start · Glossary · Sources · Course · Play, search, `?`, completeness `n/N`.
- **Left** — pipeline schematic (nodes solder teal as you complete lessons) and the act/lesson list.
- **Centre** — “In one paragraph” (Acts 3–17), lesson prose, KaTeX, the interactive lab. Acts 0–2 open with a **Beginner** section.
- **Right dock** (wide screens; stacked below on smaller) — Objectives, Pseudocode, Build checklist, Reveal, Words (glossary hits).

## Keyboard

| Key | Action |
|-----|--------|
| `j` / `k` | Next / previous lesson |
| `d` | Mark done (opens the confirmation, then the reveal) |
| `1` `2` `3` | Python / C / C++ once revealed |
| `/` or `⌘K` / `Ctrl+K` | Command palette (lessons, glossary, sources, pages) |
| `` ` `` | Toggle the schematic column |
| `[` / `]` | Jump to previous / next act |
| `?` | Keyboard overlay |
| `Esc` | Close overlays; in Play, pause (never reloads the page) |

## Pedagogy: do not peek

Each lesson is **pseudocode + checklist** until you press **I built this**. That is deliberate. The reveal is a reference implementation, not the homework.

You can unlock anyway from the Reveal tab. You can hide the spoiler again. Completing a lesson solders its node on the pipeline; un-completing is not in the UI (export JSON, edit, import if you must).

## Languages in the reveal

- **Python** — readable laboratory. Writes PPM. Not a 1080p PBR engine.
- **C99** — explicit memory, X11 present where a window is needed.
- **C++20** — the competitive form (templates for shaders, SIMD in Act 6+).

None of them call OpenGL, Vulkan, Direct3D, Metal, or an accelerated SDL renderer.

## Progress

Stored locally. There is no cloud. To move machines, open the browser console on the app:

```js
copy(JSON.parse(localStorage.getItem('foundry-progress-v1')))
```

A future build may expose export/import buttons in the palette; the store already has `exportJson` / `importJson`.

## Labs

Click, drag, WASD as the lab hint says. The first-person views **capture the mouse** on click (pointer lock). Esc releases it. These views run a CPU rasterizer at 320×180 and scale up.

## If something looks “too dark”

Lighting in the labs is linear → sRGB. Your engine must do the same or Lambert will look like mud. That is Act 0.2.

## The match (`/play`)

This is the WebGL game, not your engine homework.

- **Play** starts the match. Click the view to lock the mouse.
- **Esc** pauses (simulation frozen). Resume / Restart / Menu.
- Death and win are overlay cards. **Restart never reloads the page.**
- Settings (sens, invert Y, mute) persist in this browser.

## Stopping

Close the tab. `Ctrl+C` the Vite process. Nothing else is running.

# Labs

**Two renderers live in this app, on purpose:**

- **Course labs** (pixels, triangles, clip, materials, tiles) use the TypeScript **CPU software rasterizer** (`src/engine/`). That is the pipeline you implement in C/C++/Python with no GPU API.
- **The playable match** (`/play`, FPS / solid / capstone labs) is a **WebGL** first-person arena (`src/play/`, three.js). Krunker-class framerate is GPU rasterization. The CPU path cannot do that. The HUD says so.

Do not copy three.js into your engine repo. Your deliverable is still a software renderer.

The CPU labs are **not** your engine. The WebGL match is **not** your engine either — it is the feel target.

## Rules the teaching (CPU) renderer follows

- Half-space triangles, perspective-correct attributes via `1/w`
- Reverse-Z depth (`clear` to 0, keep if `z >= depth`)
- Colour converted to sRGB at plot time
- Present: `CanvasRenderingContext2D.putImageData` / scaled `drawImage`

## Playable match (WebGL)

`src/play/PlayArena.tsx` uses three.js. That is how Krunker hits 60 fps in a browser. Copying it into `engine/` would violate the course (no GPU APIs in the student binary).

## Lab index

| id | Where | What you do |
|----|--------|-------------|
| `pixels` | 0.2 | Click a pixel, read address and sRGB vs linear |
| `triangle` | 1.3, 1.4 | Drag vertices, barycentric heat |
| `frames` | 2.3, 3.2 | Orbit a basis triad |
| `clip` | 3.4, 3.7 | Near plane, reverse-Z |
| `material` | 4.1, 4.4 | Checker UVs, roughness |
| `pbr` | 5.2 | Metal / rough sliders |
| `tiles` | 6.2 | Bin overlay |
| `workshop` | 7.5, 10.2 | Hierarchy + flycam |
| `fps` | 8.1 | WebGL match: WASD, jump, shoot, AI tracers |
| `ai` | 9.3 | Same match (AI visible) |
| `capstone` | 10.1 | Same match |
| `solid` | 11.6, 13.x | Menu then WebGL match |
| `waveform` | 12.1 | PCM picture |
| `mixer` | 12.2 | Gain / pan |

## Performance

CPU labs stay small (pixelated). The match fills the panel at native resolution on the GPU. Your C++ software renderer should still target 720p+ on a laptop.

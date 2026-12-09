# Foundry

**Graphics engine from scratch.** An interactive course for senior software engineers who can ship systems but have never owned a graphics pipeline.

You implement OpenGL’s stages on the CPU — no `libGL`, no Vulkan, no Direct3D, no Metal. The destination is a first-person 3D shooter whose enemies perceive, path, and fight with AI you also build from scratch.

This repository is the **instructor**: theory, labs, a living pipeline schematic, and spoiler-gated Python / C / C++ reference. You write the engine in **your** repo.

## 60-second start

Requires **Node.js 20+**.

```bash
npm install
npm run dev          # http://localhost:5173
```

Then open the app. New here: press **Begin here** (`/start`) — pixels, coordinates, the loop, then Act 0. Keyboard: `?`. Glossary: `/glossary`. Sources: `/sources`.

```bash
npm test             # rasterizer / math unit tests
npm run build        # production static build
npm run preview      # serve dist/
```

Your engine (example, Linux):

```bash
# Arch
sudo pacman -S gcc libx11
# Debian/Ubuntu
sudo apt install build-essential libx11-dev

cc -O2 engine/main.c engine/platform/x11.c -lX11 -lm -o engine
ldd ./engine | grep -i gl    # must print nothing
```

## What you will build

| Act | Title | You own |
|-----|--------|---------|
| 0 | Grounding | Picture-as-array, coordinates, loop, colour, a blit with no GPU API |
| 1 | Drawing | Lines, triangles, half-spaces, 2D clip |
| 2 | Math | vec/mat/quat laid out for SIMD |
| 3 | The pipeline | Model→clip→NDC, reverse-Z, 1/w interpolation |
| 4 | Surface | Textures, the shader model, lighting, shadows |
| 5 | Modern shading | PBR, HDR/ACES, deferred / visibility buffer |
| 6 | Make it fast | Tiles, Hi-Z, SIMD, jobs, meshlets |
| 7 | Engine | Loop, arenas, scene, glTF, collision, skinning |
| 8 | First person | Mouse look, collide-and-slide, weapons |
| 9 | AI from scratch | Perception, A*, navmesh, behavior trees |
| 10 | Capstone | A shooter, a scene workshop, then real GPUs |
| 11 | Solid world | Clip for real, no wall leaks, actual meshes |
| 12 | Audio and feel | Software mixer, spatial sound, juice |
| 13 | Engine product | Resources, UI, animation, ship the match |

Python is the laboratory. C is the systems baseline. **C++20 is the competitive path.**

## How to use it

1. Read the lesson. Drive the lab.
2. Implement the checklist in your own tree. Pseudocode is the spec.
3. Press **I built this**. That solders the stage into the pipeline and unlocks the reveal (Python / C / C++).
4. Steal structure, not a personality. If you paste Act 6 and leave, you have a binary.

Full UX: [docs/USER_GUIDE.md](docs/USER_GUIDE.md) · curriculum: [docs/CURRICULUM.md](docs/CURRICULUM.md) · engine setup: [docs/YOUR_ENGINE.md](docs/YOUR_ENGINE.md).

## Honesty

This is **not Blender** and **not Unreal**. Act 10 includes a Scene Workshop so you feel the shape of an editor, then names the remaining gap. The in-app 3D views are a TypeScript software rasterizer used for teaching. They are not your deliverable ([docs/LABS.md](docs/LABS.md)).

## License

MIT. Curriculum text and reference implementations are yours to learn from; do not drop them into a product and call it experience.

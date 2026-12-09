# Sources

Compiled bibliography for Foundry. The live page `/sources` also lists every `lesson.links` URL, deduped. This file is the canonical shelf plus the same grouping.

Internal paths (`/docs`, `/learn`, `/glossary`) stay in the app.

## Beginner

- [tinyrenderer (ssloy)](https://github.com/ssloy/tinyrenderer) — The canonical “no libraries” software renderer. Spiritual parent of Foundry’s engine track.
- [Computer Graphics from Scratch — Gambetta](https://gabrielgambetta.com/computer-graphics-from-scratch/) — Canvas-as-array mental model. Language-agnostic.
- [Scratchapixel](https://www.scratchapixel.com/) — Long-form lessons on rasterization, geometry, colour, and the pinhole camera.
- [sRGB (W3C / IEC)](https://www.w3.org/Graphics/Color/sRGB) — The transfer function implemented in lesson 0.2.
- [PPM format (Netpbm)](https://netpbm.sourceforge.net/doc/ppm.html) — The file your first renderer writes. P6, then raw RGB.

## Math

- [3Blue1Brown — Essence of linear algebra](https://www.3blue1brown.com/topics/linear-algebra) — Bases as a picture.

## Pipeline

- [Khronos: Rendering Pipeline Overview](https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview) — The map of stages you implement on the CPU.
- [Real-Time Rendering](https://www.realtimerendering.com/) — Industrial encyclopaedia and math appendix.
- [Pineda — A parallel algorithm for polygon rasterization (1988)](https://dl.acm.org/doi/10.1145/378456.378457) — Edge functions. What GPUs (and Act 1.4) actually run.
- [Learn OpenGL](https://learnopengl.com/) — Read after Act 10.4 so the API is a thin wrapper around a pipeline you already own.

## Shading

- [Physically Based Rendering (pbr-book)](https://www.pbr-book.org/) — Radiometry, BRDFs, and why PBR is not a Photoshop filter.
- [GPUOpen — tone mapping](https://gpuopen.com/learn/tonemapping/) — Why 8-bit lighting looks wrong, and where tone-mapping sits.

## Performance

- [Abrash — Graphics Programming Black Book](https://www.jagregory.com/abrash-black-book/) — Cache lines and layout dominate fill rate.
- [Fabian Giesen — Optimizing software occlusion culling](https://fgiesen.wordpress.com/2013/02/17/optimizing-sw-occlusion-culling-index/) — Tiles, Hi-Z, and why a CPU rasterizer still cares about cache.

## Engine

- [Game Engine Architecture — Jason Gregory](https://www.gameenginebook.com/) — Loop, memory, scene, renderer as a product.
- [Handmade Hero — Casey Muratori](https://handmadehero.org/) — OS as a blit + input device.
- [Xlib Programming Manual](https://tronche.com/gui/x/xlib/) — Window, GC, XImage. About four calls.
- [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) — Mesh/material/skin format after OBJ.

## AI

- [Recast & Detour](https://github.com/recastnavigation/recastnavigation) — Production navmesh. Grid A* is the laboratory.
- [Reynolds — Steering Behaviors](https://www.red3d.com/cwr/steer/) — Desired velocity, not a second character controller.

## Netcode

- [Gaffer on Games — networking](https://gafferongames.com/) — UDP, snapshots, jitter buffers, sim as a tick.
- [Gambetta — Fast-paced multiplayer](https://www.gabrielgambetta.com/client-server-game-architecture.html) — Client-server, prediction, interpolation.
- [Valve — Source multiplayer networking](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) — Lag compensation / rewind hitscan.
- [Colyseus docs (state sync)](https://docs.colyseus.io/) — A real-time room/state model to compare with the in-process teaching server.

## In the app

- `/start` — beginner launcher (picture, coordinates, loop, tracks).
- `/glossary` — ~100 terms with first-lesson links.
- `/sources` — this list plus every lesson citation.
- `docs/USER_GUIDE.md`, `docs/YOUR_ENGINE.md`, `docs/CURRICULUM.md`, `docs/LABS.md`.

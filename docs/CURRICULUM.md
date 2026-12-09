# Curriculum

Four parts, two tracks. **Engine** (I–II) is software, no GPU APIs. **Match** (III–IV) is the playable WebGL game plus netcode/maps. ~130–180 hours.

```mermaid
flowchart TD
  A0[0 Grounding] --> A1[1 Drawing]
  A1 --> A2[2 Math]
  A2 --> A3[3 Pipeline]
  A3 --> A4[4 Surface]
  A4 --> A5[5 PBR / post]
  A3 --> A6[6 Fast]
  A5 --> A6
  A6 --> A7[7 Engine]
  A7 --> A8[8 FPS]
  A8 --> A9[9 AI]
  A9 --> A10[10 Capstone]
  A10 --> A11[11 Solid world]
  A11 --> A12[12 Audio]
  A12 --> A13[13 Engine product]
  A13 --> A14[14 Match UI]
  A14 --> A15[15 Replicate match]
  A15 --> A16[16 Multiplayer]
  A16 --> A17[17 Maps and ship]
```

| Act | Hours | Gate |
|-----|-------|------|
| 0 Grounding | 6–8 | Picture-as-array, coordinates, loop, PPM + X11 blit, no libGL |
| 1 Drawing | 8–12 | Filled triangle, clipped |
| 2 Math | 6–8 | TRS, quat FPS kernel |
| 3 Pipeline | 12–16 | Textured? No — a depth-correct cube in perspective |
| 4 Surface | 10–14 | Lit, textured mesh |
| 5 Modern | 8–12 | PBR + tone map |
| 6 Fast | 12–16 | Tiled SIMD path, profiler in hand |
| 7 Engine | 10–14 | Scene + collide-and-slide |
| 8 First person | 6–8 | Walk an arena and shoot |
| 9 AI | 10–14 | Three archetypes on a navmesh |
| 10 Capstone | 8–12 | A match you can lose |
| 11 Solid world | 10–14 | No wall leaks; real meshes; occlusion holds |
| 12 Audio and feel | 8–12 | PCM mixer, spatial, juice |
| 13 Engine product | 10–14 | Resources, UI, animation, ship |
| 14 Match UI | 6–8 | States, HUD, pause, no reload |
| 15 Replicate the match | 8–10 | Viewmodel, tracers, jump, AI fire, one scene |
| 16 Multiplayer | 12–16 | Authority, prediction, interp, rewind, bots |
| 17 Maps and ship | 8–10 | Repair connectivity, spawns, scoreboard |

Acts 3 and 6 are the steep parts. Do not skip reverse-Z or `1/w`. Do not skip tiles.

External canon (read alongside, not instead):

- [tinyrenderer](https://github.com/ssloy/tinyrenderer)
- [Scratchapixel](https://www.scratchapixel.com/)
- [Khronos pipeline](https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview)
- [pbr-book](https://pbr-book.org/)
- Gregory, *Game Engine Architecture*
- Recast Navigation (navmesh ideas, not a drop-in)

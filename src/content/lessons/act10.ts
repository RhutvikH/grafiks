import type { Lesson } from '../types'

export const ACT10: Lesson[] = [
  {
    id: '10.1-assemble-fps',
    act: 10,
    order: 1,
    title: 'Assemble the shooter',
    dek: 'Arena, spawn, three enemy types, win/lose. A vertical slice, not a Steam page.',
    minutes: 50,
    schematicNode: 'game',
    labId: 'capstone',
    objectives: [
      'Load a scene of AABBs + spawn points + cover volumes.',
      'Spawn the three archetypes on a timer or at start.',
      'Win when all are dead; lose when hp=0. Restart without leaking.',
    ],
    prereqs: ['9.5-combat-ai'],
    body: `Everything you wrote is a library until it is a **match**.

The slice: one arena (the boxes you already collide against), player at a spawn, three enemies with the Act 9 brains, one hitscan weapon, a software HUD (hp, ammo, crosshair). The in-app destination preview is this at 320×180. Yours should run at the resolution Act 6 bought.

**Spawn**: a list of \`{pos, yaw, archetype}\`. Do not hardcode in \`main\` beyond a scene file (10.2). **Restart**: reset pools, arenas, scores; do not \`exit()\`.

**Feel**: mouse in, WASD, click. If it takes more than one key to start shooting, you built a menu, not a slice.

> **Failure mode.** A frame of 120 ms because you still rasterize naive bbox. If the slice is unplayable, go back to Act 6 timers, do not add particles.

> **Failure mode.** Winning by \`enemies.length==0\` while dead enemies stay in the BT tick. Pool them as inactive.

Play the in-app lab. Then beat it in your binary.`,
    pseudocode: [
      {
        title: 'Match',
        code: `fn start(scene):
    reset_pools()
    spawn_player(scene.player_spawn)
    for s in scene.enemy_spawns: spawn_enemy(s)

fn tick(dt):
    simulate_player()
    for e in alive(enemies): tick_ai(e)
    if player.hp<=0: state ← LOSE
    if no alive enemies: state ← WIN
`,
      },
    ],
    checklist: [
      'A complete match from keypress to win/lose without a debugger.',
      'Restart does not leak (ASAN, or a frame-arena reset).',
      'Three archetypes distinguishable. HUD: hp and score.',
    ],
    links: [
      { title: 'Mighty Professional — 3D capstone', url: 'https://mightyprofessionalgaming.com/tutorials/capstone-3d-from-scratch.html', why: 'A vertical slice defined as “every subsystem fires once”.' },
      { title: 'Gregory — gameplay foundation', url: 'https://www.gameenginebook.com/', why: 'Where the game sits on the engine.' },
      { title: 'Your own Acts 6–9 checklists', url: '/docs/CURRICULUM.md', why: 'If a system is a stub, this slice will show it.' },
      { title: 'tinyrenderer afterword', url: 'https://haqr.eu/tinyrenderer/', why: 'They stop at a picture. You do not.' },
    ],
    reveal: {
      notes: 'A match loop on top of your world. Python is a logic sketch; C++ is the real binary.',
      python: `def tick_match(world, dt):
    if world.player['hp'] <= 0:
        world['state'] = 'lose'; return
    alive = [e for e in world['enemies'] if e['hp'] > 0]
    if not alive:
        world['state'] = 'win'; return
    for e in alive:
        tick_ai(e, world, dt)
`,
      c: `static void tick_match(World *w, float dt) {
  if (w->player.hp <= 0) { w->state = LOSE; return; }
  int alive = 0;
  for (int i=0;i<w->n_enemies;i++) if (w->enemies[i].hp>0) { tick_ai(&w->enemies[i], w, dt); alive++; }
  if (!alive) w->state = WIN;
}
`,
      cpp: `// Same. state is an enum on World. Restart = *world = create_world(scene);
`,
    },
  },
  {
    id: '10.2-scene-workshop',
    act: 10,
    order: 2,
    title: 'Scene workshop',
    dek: 'Place meshes, lights, AI volumes. Save a tiny scene file. This is not Blender; we name the gap.',
    minutes: 40,
    schematicNode: 'editor',
    labId: 'workshop',
    objectives: [
      'A runtime inspector: hierarchy, selected node, local transform fields.',
      'Serialize/deserialize a JSON-ish or binary scene: nodes, meshes refs, lights, spawns, cover.',
      'Orbit and FPS cameras in the same world.',
    ],
    prereqs: ['10.1-assemble-fps'],
    body: `Blender is a DCC: dependency graph, modifiers, animation NLA, Python API, USD, 20 million lines. You built a **runtime editor** — a window onto the same structs the game uses. That is closer to Unreal’s editor viewport than to Blender. Good.

**Inspector**: the node list from 7.3, click to select, print/edit T. Gizmos (translate arrows) are optional; numeric fields count.

**Scene file** (minimal):

\`\`\`
{
  "nodes": [{"name":"wall.n","t":[0,1,-18],"mesh":"box","scale":[36,2,0.4]}],
  "lights": [{"dir":[0.4,0.8,0.3],"E":3}],
  "spawns": [{"kind":"player","t":[0,1.6,12]}, {"kind":"rusher","t":[-10,0.9,-10]}]
}
\`\`\`

Load at match start. Save from the workshop. No need for glTF as the *scene* format; glTF is for meshes.

**Cameras**: orbit for placing, FPS for verifying. Same renderer.

> **Failure mode.** A parallel “editor world” that diverges from the game. One world, two cameras.

The remaining gap to Blender: modelling, UVs, animation authoring, shading graphs, filmic compositing. The remaining gap to Unreal: Blueprints, networking, streaming, VFX, audio, animation graphs. You now know *why* those products are large.`,
    pseudocode: [
      {
        title: 'Scene IO',
        code: `struct Scene:
    nodes[] { name, parent, t, r, s, mesh }
    lights[] { dir, E }
    spawns[] { kind, t, yaw }

fn load(path) → Scene
fn save(path, Scene)
fn instantiate(Scene) → World
`,
      },
    ],
    checklist: [
      'Edit a wall position, save, restart, the wall moved.',
      'Hierarchy lists the same names as the lab.',
      'A README sentence: “This is a runtime inspector, not a DCC.”',
    ],
    links: [
      { title: 'glTF as a mesh container', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html', why: 'Keep using it for geometry, not for your match layout.' },
      { title: 'Unreal editor vs runtime', url: 'https://docs.unrealengine.com/', why: 'The product you are analogising, not cloning.' },
      { title: 'Blender architecture (overview)', url: 'https://developer.blender.org/docs/', why: 'So the gap is specific, not mystical.' },
      { title: 'docs/LABS.md', url: '/docs/LABS.md', why: 'The in-app workshop is pedagogy.' },
    ],
    reveal: {
      notes: 'A trivial JSON writer/reader for the struct above. Hand-rolled, no schema library required.',
      python: `import json
def save_scene(path, scene: dict) -> None:
    json.dump(scene, open(path,'w'), indent=2)
def load_scene(path) -> dict:
    return json.load(open(path))
`,
      c: `/* Write a few fprintf lines. Read with sscanf. JSON parser optional. */
`,
      cpp: `// nlohmann/json is optional. A 40-line writer is enough for the slice.
`,
    },
  },
  {
    id: '10.3-profiling',
    act: 10,
    order: 3,
    title: 'Profile the frame',
    dek: 'Where the milliseconds went. What a GPU would do with the same work. Audio is a footnote.',
    minutes: 30,
    schematicNode: 'game',
    objectives: [
      'A per-system timer HUD: sim, cull, vs, bin, raster, ai, present.',
      'Identify the actual bottleneck on your machine with your scene.',
      'Map each hotspot to a GPU stage (VS, raster, FS, ROP, compute).',
    ],
    prereqs: ['10.2-scene-workshop'],
    body: `Act 6.1’s timers, now honest. A playable slice will be raster-bound or present-bound on CPU. AI is cheap at three agents; it will not be at three hundred.

**Read the numbers**. If raster is 8 ms at 720p, tiles/SIMD/Hi-Z are not done. If present is 5 ms, MIT-SHM or a double buffer wait. If sim is 4 ms, you repath too often.

**GPU dictionary**, now that you have implemented the analogue:

| CPU (you) | GPU |
|-----------|-----|
| vertex shader callback | VS / mesh shader |
| clip + guard band | clipper / guard bands |
| tiled bin + 8×8 | rasterizer + hierarchical Z |
| fragment callback | FS |
| plot + blend | ROP |
| job per tile | SMs / waves |
| meshlets | meshlets / amplification |

You did not waste time. Drivers make sense because the pipeline is no longer a slide.

Audio: a ring buffer of PCM, mixer, maybe a sine for a shot. Out of scope for the slice; one \`write()\` of a click is enough to respect the sense of “the rest of an engine”.

> **Failure mode.** Optimising GGX before you measure. Your bottleneck is probably the bbox walk you promised to replace in 6.2.`,
    pseudocode: [
      {
        title: 'HUD timers',
        code: `frame.t_sim = time(simulate)
frame.t_cull = time(cull)
frame.t_draw = time(draw)
frame.t_ai = time(ai)          # inside sim, still report
draw_text(10,10, format(frame))
`,
      },
    ],
    checklist: [
      'On-screen ms for sim/draw/present. Captured in a screenshot in your engine README.',
      'One sentence: “My bottleneck is X; the GPU stage is Y.”',
      'No GL used to “fix” present.',
    ],
    links: [
      { title: 'Agner Fog — profiling', url: 'https://www.agner.org/optimize/', why: 'Tools and how to read them.' },
      { title: 'Arm GPU training — pipeline', url: 'https://www.youtube.com/watch?v=K6XmuVaACDY', why: 'The hardware names for stages you wrote.' },
      { title: 'Khronos pipeline', url: 'https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview', why: 'Read it again. It should be obvious now.' },
      { title: 'GLimpSW numbers', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'What a serious CPU path reports at 1080p.' },
    ],
    reveal: {
      notes: 'A FrameStats struct printed to the HUD as software-drawn text (debug 8×8 font or printf to overlay).',
      python: `class Stats:
    sim=draw=present=0.0
    def hud(self):
        return f'sim {self.sim*1e3:.2f}  draw {self.draw*1e3:.2f}  pres {self.present*1e3:.2f}'
`,
      c: `typedef struct { double sim, draw, present; } Stats;
`,
      cpp: `struct Stats { double sim=0, draw=0, present=0; };
`,
    },
  },
  {
    id: '10.4-after-foundry',
    act: 10,
    order: 4,
    title: 'After Foundry',
    dek: 'Vulkan, bindless, mesh shaders, path tracers. Why they exist. Where Blender and Unreal sit. You are done with the course, not with graphics.',
    minutes: 25,
    schematicNode: 'editor',
    objectives: [
      'Translate a Vulkan pipeline object into the CPU stages you wrote.',
      'Explain bindless and meshlets as optimizations of *your* DrawIndexed.',
      'Place Blender (DCC), Unreal/Unity (engines), and your binary (a renderer + a game) on one map.',
    ],
    prereqs: ['10.3-profiling'],
    body: `You implemented OpenGL’s pipeline without OpenGL. A real GPU does the same hops with more parallelism and a driver.

**Vulkan / D3D12 / Metal**: you now see a \`VkPipeline\` as “my Shader struct + raster state”. A descriptor set is your Uniforms. A render pass is your framebuffer + depth. Synchronization is the barrier you put between bin and present.

**Bindless**: instead of \`SetTexture\` per draw, a giant table of textures and an index in the shader. Your CPU path can do this tomorrow (an array of \`Texture*\`).

**Mesh shaders**: meshlets on the GPU, the thing you packed in 6.5.

**Visibility buffers / deferred**: Act 5.4. ReSTIR and path tracing are what happen when raster is not enough; PBR-book is the next textbook.

**Blender**: authors meshes, UVs, materials. Exports glTF. You load them. Different job.

**Unreal / Unity / Godot**: the productization of Acts 7–10 plus audio, animation graphs, networking, UI, tooling. You would not start a shipped game in Foundry. You would not *understand* those engines without Foundry.

Do not add OpenGL to this repo to “finish”. If you want a GPU path, start a **new** project and port \`Shader::vertex/fragment\` to SPIR-V, keeping the scene, AI, and collision you already own.

The slice still **leaks** if you have not clipped (holes in walls, silhouettes through plaster). Acts 11–13 fix the picture, add audio, and turn this into an engine you can ship as a demo. Keep going.

The schematic in the left rail should be fully teal **after Act 13**.`,
    pseudocode: [
      {
        title: 'The map',
        code: `Foundry binary     : renderer + FPS + AI you wrote
glTF / Blender     : content
Unreal / Unity     : engine product (your systems × 100)
Vulkan / D3D       : GPU submission of the same pipeline
pbr-book / RTR     : the next decade of reading
`,
      },
    ],
    checklist: [
      'All Foundry lessons marked done — including this one, after you write a short postmortem in your engine README.',
      'Postmortem: one bottleneck, one bug that taught you clip space, one thing you would not skip.',
      'A deliberate choice: stay on CPU and go wider (audio, net), or start a GPU port in a new tree.',
    ],
    links: [
      { title: 'Khronos — Vulkan tutorial (now readable)', url: 'https://docs.vulkan.org/tutorial/latest/00_Introduction.html', why: 'The API that used to look like noise.' },
      { title: 'pbr-book 4th ed', url: 'https://pbr-book.org/', why: 'The next serious renderer, offline.' },
      { title: 'Real-Time Rendering', url: 'https://www.realtimerendering.com/', why: 'The encyclopaedia for everything you postponed.' },
      { title: 'Spartan Engine / modern GPU-driven notes', url: 'https://github.com/PanosK92/SpartanEngine', why: 'What “bindless, meshlets, GPU-driven” looks like in a living engine.' },
      { title: 'docs/CURRICULUM.md', url: '/docs/CURRICULUM.md', why: 'The map you walked.' },
    ],
    reveal: {
      notes: 'No code. A README section. The competitive path from here is yours.',
      python: `print("Foundry complete. Keep the CPU engine, or port Shader::fragment to a GPU in a new repo.")
`,
      c: `int main(void) { puts("Foundry complete."); return 0; }
`,
      cpp: `int main() { /* postmortem.md is the deliverable */ }
`,
    },
  },
]

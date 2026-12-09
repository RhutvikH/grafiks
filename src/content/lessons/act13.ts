import type { Lesson } from '../types'

export const ACT13: Lesson[] = [
  {
    id: '13.1-resources',
    act: 13,
    order: 1,
    title: 'Resource handles',
    dek: 'Meshes, textures, clips, WAVs behind ids. No fopen on the sim tick.',
    minutes: 35,
    schematicNode: 'res',
    objectives: [
      'A handle is an index plus a generation.',
      'Load at boot or on a job; sim only sees handles.',
      'Unload is refcount or a generation bump, not a dangling pointer.',
    ],
    prereqs: ['12.5-juice'],
    body: `\`fopen\` in \`simulate()\` is a hitch. The resource system owns bytes:

\`Handle { index: u16, gen: u16 }\` → table slot. When reused, \`gen++\` so old handles miss.

Hot reload is a nicer table: mtime poll on a tool key. Not required. Required: **the match can restart without leaking** (Act 10.1) using the same table.

> **Failure mode.** \`std::shared_ptr<Mesh>\` on every instance. Handles are ids; the array is the owner.`,
    pseudocode: [
      {
        title: 'Table',
        code: `struct Slot: gen, ref, ptr
fn get(h):
    s ← slots[h.index]
    if s.gen != h.gen: return None
    return s.ptr
`,
      },
    ],
    checklist: [
      'Mesh, Texture, Sample loaded through handles.',
      'ASAN clean on play → menu → play.',
      'No path strings in the AI tick.',
    ],
    links: [
      { title: 'Bitsquid / Our Machinery resources', url: 'https://bitsquid.blogspot.com/2011/02/managing-decoupling-part-2-polling.html', why: 'Handles and polling.' },
      { title: 'Gregory — resources', url: 'https://www.gameenginebook.com/', why: 'The industrial chapter.' },
      { title: 'glTF as a bundle', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html', why: 'One file, many handles.' },
      { title: 'Act 7.2 arenas', url: '/learn/7.2-memory-arenas', why: 'Lifetime of scratch vs resources.' },
    ],
    reveal: {
      notes: 'A 256-slot table. get() returns nullptr on gen mismatch.',
      python: `class Table:
    def __init__(self, n=256):
        self.gen=[0]*n; self.ptr=[None]*n
    def get(self, idx, gen):
        return self.ptr[idx] if self.gen[idx]==gen else None
`,
      c: `typedef struct { uint16_t idx, gen; } Handle;
typedef struct { uint16_t gen; void *ptr; } Slot;
`,
      cpp: `struct Handle { uint16_t idx=0, gen=0; };
`,
    },
  },
  {
    id: '13.2-input-ui',
    act: 13,
    order: 2,
    title: 'Input maps and UI',
    dek: 'Actions, not keys. Menus, pause, settings. Software-drawn, depth off.',
    minutes: 35,
    schematicNode: 'ui',
    labId: 'solid',
    objectives: [
      'Bind \`MoveX/MoveY/Fire/Pause\` to keys/mouse; rebind without recompiling.',
      'A stack of UI screens: boot, menu, pause, settings, hud.',
      'Pause stops sim, not audio music unless the slider says so.',
    ],
    prereqs: ['13.1-resources'],
    body: `Raw \`KeyW\` in the character controller is a prototype. An **action map** is a table: action → source. WASD writes a 2D axis. Fire is an edge (pressed this tick). Pause is a toggle.

UI: immediate mode is fine (\`if (button(rect, "Play")) start()\`). Software raster of quads + a bitmap font. Cursor is a 2D pick against rects. When a menu is up, the action map’s \`ui\` context eats clicks so you do not shoot.

The in-app **solid** lab is a menu → play. Your pause overlay is the same idea with sim frozen (\`acc\` does not advance).

> **Failure mode.** \`glfwGetKey\` scattered in AI, UI, and camera. One snapshot.`,
    pseudocode: [
      {
        title: 'Actions',
        code: `struct Actions: move: vec2, fire: bool, pause: bool
fn poll(bindings, keys, mouse) → Actions
fn ui_button(r, label) → clicked
`,
      },
    ],
    checklist: [
      'Rebind fire to Mouse2 in a config file, no rebuild.',
      'Pause: world frozen, menu visible, audio policy explicit.',
      'HUD and menus never hit the 3D depth buffer.',
    ],
    links: [
      { title: 'Dear ImGui (as a model, not a dep)', url: 'https://github.com/ocornut/imgui', why: 'Immediate UI. You may write 200 lines, not vendor it, if you want purity.' },
      { title: 'SDL game controllers (input only)', url: 'https://wiki.libsdl.org/SDL3/CategoryGamepad', why: 'Optional device path; still no SDL_Renderer.' },
      { title: 'Gregory — input', url: 'https://www.gameenginebook.com/', why: 'Contexts and stacking.' },
      { title: 'Act 0.3 platform', url: '/learn/0.3-platform-contract', why: 'Keys already live there.' },
    ],
    reveal: {
      notes: 'Action struct + a json map. UI is rects.',
      python: `ACTIONS = {"fire":"mouse1","pause":"escape","forward":"w"}
class UI:
    def button(self, r, label, mouse):
        return mouse['click'] and inside(r, mouse['x'], mouse['y'])
`,
      c: `typedef struct { float mx,my; int fire, pause; } Actions;
`,
      cpp: `struct Actions { float mx=0, my=0; bool fire=false, pause=false; };
`,
    },
  },
  {
    id: '13.3-animation',
    act: 13,
    order: 3,
    title: 'Animation clips',
    dek: 'Sample two poses, blend, hit-react. LBS you already wrote.',
    minutes: 35,
    schematicNode: 'ship',
    objectives: [
      'A clip is times + samples of joint local TRS.',
      'Blend two clips with a weight; renormalize quats.',
      'Hit-react is a one-shot clip that overrides upper body.',
    ],
    prereqs: ['13.2-input-ui'],
    body: `Act 7.5 skinned a mesh. A **clip** is the missing time axis. Sample with lerp/slerp at \`t mod duration\` (loop) or clamp (one-shot).

Blend: \`pose = slerp(a,b,w)\` per joint. Walk/run is a 1D blend on speed. Hit-react: play a one-shot; while \`t < len\`, replace spine joints.

You do not need a full graph. A stack: base locomote, overlay react, is enough for the slice.

> **Failure mode.** Blending Euler. Use quats. Act 2.3.`,
    pseudocode: [
      {
        title: 'Sample',
        code: `fn sample(clip, t) → Pose:
    i ← floor(t / clip.dt)
    a,b ← clip.frames[i], clip.frames[i+1]
    return slerp_pose(a,b, frac)
`,
      },
    ],
    checklist: [
      'Idle loop on the humanoid (even if the “clip” is two poses).',
      'Hit-react plays on damage and returns.',
      'Palette uploaded once per instance per tick, not per vertex.',
    ],
    links: [
      { title: 'glTF animations', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#animations', why: 'Channels and samplers.' },
      { title: 'Shoemake slerp', url: 'https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf', why: 'Blending rotations.' },
      { title: 'Act 7.5 LBS', url: '/learn/7.5-cull-collision-skin', why: 'The palette consumer.' },
      { title: 'Act 2.3 quats', url: '/learn/2.3-rotations-quaternions', why: 'Do not Euler this.' },
    ],
    reveal: {
      notes: 'Two-frame clip + slerp. Enough to see a bob.',
      python: `def sample_clip(frames, t, dt):
    i = int(t/dt) % (len(frames)-1)
    u = (t/dt) - int(t/dt)
    return frames[i], frames[i+1], u
`,
      c: `/* Clip { dt, n, locals[] }. sample_pose(). */
`,
      cpp: `struct Clip { float dt; std::vector<Pose> frames; };
`,
    },
  },
  {
    id: '13.4-data-driven',
    act: 13,
    order: 4,
    title: 'Data-driven entities',
    dek: 'Spawn tables, particles, lights as components. The match is data plus the systems you wrote.',
    minutes: 30,
    schematicNode: 'res',
    objectives: [
      'An archetype is a row in a table, not a C++ subclass.',
      'Spawner reads the table: mesh, hp, BT, sfx.',
      'Lights and particle emitters are the same kind of row.',
    ],
    prereqs: ['13.3-animation'],
    body: `Rusher/cover/flank should already be numbers (Act 9.5). Put them in a file. Adding a fourth enemy does not require a rebuild of the C++ — only a new row (mesh handle, weights, clip).

Particles and lights: components on an id. Systems iterate arrays. You sketched this in 7.3; now it is how **content** enters the game.

> **Failure mode.** \`class Rusher : public Enemy\`. A table lost.`,
    pseudocode: [
      {
        title: 'Row',
        code: `EnemyType: name, mesh, hp, speed, bt, sfx_fire
fn spawn(type_id, pos):
    e ← pool.alloc()
    e.fields ← table[type_id]
    e.pos ← pos
`,
      },
    ],
    checklist: [
      'A JSON/bin table of three enemy types. Change hp without recompiling.',
      'A light row that the renderer consumes.',
      'No virtual \`virtual void attack()\` on the enemy.',
    ],
    links: [
      { title: 'Unity DOTS / ECS as a picture', url: 'https://docs.unity3d.com/Packages/com.unity.entities@latest', why: 'Rows and systems. You already picked arrays.' },
      { title: 'Our Machinery on ECS', url: 'https://ourmachinery.com/post/ecs-and-why-its-not-for-us/', why: 'Skepticism; still use tables.' },
      { title: 'Act 7.3 scene', url: '/learn/7.3-scene-ecs', why: 'The storage.' },
      { title: 'Act 9.5 archetypes', url: '/learn/9.5-combat-ai', why: 'The numbers that belong in the table.' },
    ],
    reveal: {
      notes: 'A C array of EnemyType. JSON optional.',
      python: `TYPES = {
  "rusher": {"hp":60,"speed":4.2,"mesh":"humanoid"},
  "cover": {"hp":80,"speed":2.4,"mesh":"humanoid"},
}
`,
      c: `typedef struct { const char *name; int hp; float speed; Handle mesh; } EnemyType;
`,
      cpp: `struct EnemyType { const char* name; int hp; float speed; Handle mesh; };
`,
    },
  },
  {
    id: '13.5-save-config',
    act: 13,
    order: 5,
    title: 'Save, config, and the gap',
    dek: 'A settings file, a save blob, and an honest list of what this engine is not.',
    minutes: 25,
    schematicNode: 'ui',
    objectives: [
      'Write/read a config: mouse sens, binds, bus gains.',
      'Save: player pos, hp, enemy states, seed. Load restores a match.',
      'Write the non-goals: net, DCC, GPU, vegetation, animation graphs.',
    ],
    prereqs: ['13.4-data-driven'],
    body: `Config is a small JSON/ini next to the binary. Save is a blob you version (\`u32 magic, u32 ver\`). If ver mismatches, start a new match.

Non-goals, said clearly so a résumé cannot lie:

- **Networking** — lockstep vs client-server is another course.
- **DCC** — Blender authors; you import.
- **GPU APIs** — you could port the shader callbacks; that is a new repo.
- **AAA animation / VFX / UI toolchains**.

What you **do** have: a correct software renderer, a solid FPS, AI, audio, UI, resources. That is a game engine. A small one.

> **Failure mode.** Calling it “like Unreal”. It is like a 1998 in-house engine that you understand line by line. That is the point.`,
    pseudocode: [
      {
        title: 'Blob',
        code: `header: magic 'FDRY', ver 1
player: pos, yaw, pitch, hp
n, enemies[n]: pos, hp, type, state
`,
      },
    ],
    checklist: [
      'Change sens in the file, restart, it applies.',
      'Save mid-fight, load, the rusher is still there.',
      'README non-goals paragraph.',
    ],
    links: [
      { title: 'Gregory — serialization', url: 'https://www.gameenginebook.com/', why: 'Versioning.' },
      { title: 'Act 10.4 after Foundry', url: '/learn/10.4-after-foundry', why: 'GPU dictionary; still true.' },
      { title: 'docs/YOUR_ENGINE.md', url: '/docs/YOUR_ENGINE.md', why: 'The layout this config sits in.' },
      { title: 'Khronos Vulkan tutorial', url: 'https://docs.vulkan.org/tutorial/latest/00_Introduction.html', why: 'If you start the GPU repo.' },
    ],
    reveal: {
      notes: 'fwrite a packed struct. Config is key=value lines.',
      python: `def save(path, world):
    open(path,'w').write(repr({"hp":world['player']['hp'],"n":len(world['enemies'])}))
`,
      c: `/* fwrite header + arrays. */
`,
      cpp: `// packed #pragma or explicit bytes. No iostream pretty print in the hot path.
`,
    },
  },
  {
    id: '13.6-ship',
    act: 13,
    order: 6,
    title: 'Ship the match',
    dek: 'Boot, menu, play, win/lose, quit. Every system on. Then stop adding.',
    minutes: 40,
    schematicNode: 'ship',
    labId: 'solid',
    objectives: [
      'A stranger can run the binary and finish a match without a debugger.',
      'All buses: render (clipped), sim, AI, audio, UI, resources.',
      'A one-page README: keys, goal, known limits.',
    ],
    prereqs: ['13.5-save-config'],
    body: `This is the last lesson. The in-app **solid** lab is the shape: menu → play. Your binary is the product.

Checklist of systems that must fire in one sitting:

1. Platform window + blit + audio
2. Clip + depth, no leaks
3. Level with objects
4. FPS controller + collide
5. Weapons + juice
6. AI archetypes
7. Mixer + spatial
8. UI + pause
9. Restart without leak

If one is a stub, the slice is not shipped. If all fire, **stop**. Extra features are a different project.

Foundry as a course ends here. The schematic should be teal through **Ship**.`,
    pseudocode: [
      {
        title: 'States',
        code: `enum: BOOT, MENU, PLAY, PAUSE, WIN, LOSE
fn tick(s, dt):
    match s:
        MENU: ui(); if play: s=PLAY; start_match()
        PLAY: sim(); draw(); audio(); if hp<=0: s=LOSE; if win: s=WIN
        PAUSE: ui(); if resume: s=PLAY
        LOSE/WIN: ui(); if retry: start_match(); s=PLAY
`,
      },
    ],
    checklist: [
      'A friend plays a match on your machine without you talking.',
      'ldd: no GL. README: how to build, how to bind, what is missing.',
      'Mark this lesson done. The course is complete.',
    ],
    links: [
      { title: 'docs/USER_GUIDE.md', url: '/docs/USER_GUIDE.md', why: 'How they used Foundry. Mirror that clarity in your game README.' },
      { title: 'docs/CURRICULUM.md', url: '/docs/CURRICULUM.md', why: 'The map you walked.' },
      { title: 'Gaffer timestep', url: 'https://gafferongames.com/post/fix_your_timestep/', why: 'The loop still has to be honest.' },
      { title: 'Act 11.1 leaks', url: '/learn/11.1-why-it-leaks', why: 'If a friend sees through a wall, you are not shipped.' },
    ],
    reveal: {
      notes: 'A state enum in main. The rest is calls you already wrote.',
      python: `STATES=("boot","menu","play","pause","win","lose")
`,
      c: `typedef enum { ST_BOOT, ST_MENU, ST_PLAY, ST_PAUSE, ST_WIN, ST_LOSE } GameState;
`,
      cpp: `enum class GameState { Boot, Menu, Play, Pause, Win, Lose };
`,
    },
  },
]

import type { Lesson } from '../types'

export const ACT7: Lesson[] = [
  {
    id: '7.1-game-loop',
    act: 7,
    order: 1,
    title: 'The game loop',
    dek: 'Fixed simulation step, variable render, clamp the spiral of death. Input is sampled, not event-driven in the sim.',
    minutes: 30,
    schematicNode: 'loop',
    objectives: [
      'Separate simulate(dt_fixed) from render(alpha).',
      'Clamp accumulated time so a hitch does not simulate 2 seconds of physics.',
      'Pump OS events once per displayed frame, not once per sim tick.',
    ],
    prereqs: ['6.5-jobs-meshlets'],
    body: `The loop from lesson 0.1 now has something to do.

**Fixed step** (120 Hz is a good default; 30/60 also fine): physics, collision, AI, weapons. Deterministic-ish. \`dt\` is a constant.

**Render** as fast as present allows. \`alpha = acc / dt_fixed\` can interpolate the previous and current sim states so the camera does not stutter. Until interpolation exists, rendering the latest sim state is OK.

**Spiral of death**: a 200 ms hitch queues 24 sim ticks; those ticks take 200 ms; you never catch up. Clamp \`acc = min(acc, 0.05)\` (or 8 ticks). The world pauses slightly; it does not explode.

Input: the OS queue is pumped in the outer loop. Sim reads a **snapshot** (\`keys_down\`, \`mouse_dx\` this frame). Do not consume events inside \`simulate\`.

> **Failure mode.** \`pos += vel * frame_dt\` with uncapped \`frame_dt\`. After a debugger break you teleport through the map.

This loop owns the job system: kick animation/AI jobs at the start of sim, wait before collision needs their results.`,
    pseudocode: [
      {
        title: 'Fixed step',
        code: `dt ← 1/120
acc ← 0
t_prev ← now()
while running:
    pump()
    t ← now(); acc += min(t-t_prev, 0.05); t_prev ← t
    while acc >= dt:
        simulate(world, dt)
        acc -= dt
    render(world, acc/dt)
    present()
`,
      },
    ],
    checklist: [
      'dt_fixed constant. Hitch clamp in place.',
      'A debug HUD of sim ticks per displayed frame (should be 1–3, not 40).',
      'Input snapshot copied at the start of the outer iteration.',
    ],
    links: [
      { title: 'Gaffer on Games — Fix your timestep', url: 'https://gafferongames.com/post/fix_your_timestep/', why: 'The piece everyone cites because it is right.' },
      { title: 'Gregory — Game Engine Architecture, ch. on the loop', url: 'https://www.gameenginebook.com/', why: 'Industrial decomposition.' },
      { title: 'Handmade Hero — game loop', url: 'https://handmadehero.org/', why: 'A programmer doing this live.' },
      { title: 'Fiedler — integration', url: 'https://gafferongames.com/post/integration_basics/', why: 'Why Euler with a huge dt explodes.' },
    ],
    reveal: {
      notes: 'The loop. Put it in main.c. simulate() can be empty for one more lesson.',
      python: `import time
DT = 1.0/120
acc = 0.0
prev = time.monotonic()
running = True
while running:
    now = time.monotonic()
    acc += min(now-prev, 0.05)
    prev = now
    while acc >= DT:
        # simulate(world, DT)
        acc -= DT
    # render(world, acc/DT); present()
    running = False  # demo one iteration in PPM tools
`,
      c: `const double DT = 1.0/120.0;
double acc = 0, prev = now_sec();
while (p.running) {
  platform_poll(&p);
  double t = now_sec(); acc += t-prev < 0.05 ? t-prev : 0.05; prev = t;
  while (acc >= DT) { simulate(DT); acc -= DT; }
  render(acc/DT);
  platform_present(&p);
}
`,
      cpp: `// Same as C. now_sec from <chrono>.
`,
    },
  },
  {
    id: '7.2-memory-arenas',
    act: 7,
    order: 2,
    title: 'Frame arenas and pools',
    dek: 'No malloc in the frame. Arena reset on tick. Pools for entities.',
    minutes: 30,
    schematicNode: 'loop',
    objectives: [
      'Ship a bump arena with reset().',
      'Allocate the frame’s temp lists (bins, hitscan results) from it.',
      'Pool enemies/bullets with a free list; no \`new\` per shot.',
    ],
    prereqs: ['7.1-game-loop'],
    body: `A 120 Hz sim that \`malloc\`s a path array for every enemy every tick will hitch. The rule: **the frame allocates only from an arena that dies at the end of the frame** (or the end of the sim tick). Long-lived objects live in pools.

## Arena

A pointer, a bump, a capacity. \`alloc(n, align)\` advances the bump. \`reset()\` sets bump to 0. Out of space: grow (rare) or assert (better during Foundry). Thread-local arenas if workers need temp space; do not share a bump without a lock.

## Pool

Fixed array of \`Enemy\`. \`freelist\` stack of indices. Spawn = pop; death = push. Generation counters if you hold ids across frames.

C++ \`std::vector\` that \`clear()\`s without shrinking is an arena in a trench coat for single-threaded tools. In the competitive path, own the bump.

> **Failure mode.** Returning a pointer into the frame arena to next frame. It is garbage. If it must live, copy to a pool.

Python: a list you \`clear()\`. The lesson is the *lifetime*, not the allocator.`,
    pseudocode: [
      {
        title: 'Bump',
        code: `struct Arena: mem, cap, bump
fn alloc(a, n, align):
    bump ← align_up(a.bump, align)
    if bump+n > a.cap: fail
    p ← a.mem + bump
    a.bump ← bump+n
    return p
fn reset(a): a.bump ← 0
`,
      },
    ],
    checklist: [
      'Frame arena reset every tick. Bins allocated from it.',
      'Bullet pool with free list. Firing 1000 shots does not grow RSS.',
      'ASAN (or valgrind) clean on a 10 s run.',
    ],
    links: [
      { title: 'Bitwise — arena allocators', url: 'https://www.rfleury.com/p/untangling-lifetimes-the-arena-allocator', why: 'The lifetime model.' },
      { title: 'Our Machinery / bitsquid — memory', url: 'https://bitsquid.blogspot.com/2010/09/custom-memory-allocation-in-c.html', why: 'Engine allocators as a set, not a singleton.' },
      { title: 'Gregory — memory', url: 'https://www.gameenginebook.com/', why: 'Chapter that names pools vs heaps.' },
      { title: 'Handmade Hero — arenas', url: 'https://handmadehero.org/', why: 'Bump pointers on stream.' },
    ],
    reveal: {
      notes: 'A 4 MB frame arena and a tiny pool. Enough to stop malloc in the raster bins.',
      python: `class Arena:
    def __init__(self, cap=4_000_000):
        self.mem = bytearray(cap); self.bump = 0
    def alloc(self, n: int) -> memoryview:
        p = self.bump; self.bump += n
        return memoryview(self.mem)[p:p+n]
    def reset(self):
        self.bump = 0
`,
      c: `typedef struct { uint8_t *mem; size_t cap, bump; } Arena;
static void *arena_alloc(Arena *a, size_t n, size_t align) {
  size_t p = (a->bump + align - 1) & ~(align - 1);
  if (p + n > a->cap) return NULL;
  a->bump = p + n; return a->mem + p;
}
`,
      cpp: `struct Arena { std::vector<std::byte> mem; size_t bump=0;
  void* alloc(size_t n, size_t align=8) {
    bump = (bump+align-1) & ~(align-1);
    void* p = mem.data()+bump; bump += n; return p; }
  void reset(){ bump=0; } };
`,
    },
  },
  {
    id: '7.3-scene-ecs',
    act: 7,
    order: 3,
    title: 'Scene: hierarchy vs ECS',
    dek: 'A transform tree is enough. ECS is a storage strategy, not a religion. Know what Unity and Unreal actually store.',
    minutes: 35,
    schematicNode: 'scene',
    objectives: [
      'Store nodes {parent, local TRS, dirty} and derive world matrices once per tick.',
      'Keep gameplay data (health, AI) in parallel arrays keyed by the same id.',
      'State when a full ECS is worth it (not yet).',
    ],
    prereqs: ['7.2-memory-arenas'],
    body: `A **scene graph** is a tree of transforms. World matrix = parent world × local. Dirty flags so you do not multiply 10k identities.

**ECS** (entity-component-system) is SoA storage: \`Position[id]\`, \`Health[id]\`, sparse sets or archetypes. Unity DOTS and many hobby engines go here because iteration over “all enemies that can shoot” is a linear scan of one array.

Unreal’s actor/component model is a hybrid: a tree for attachment, components as bags of behaviour. You do not need Unreal’s reflection.

For Foundry: **ids + transform tree + parallel arrays**. \`struct Enemy { TransformId xform; int hp; AI ai; }\`. Rendering walks the tree (or a flattened list of world matrices + mesh ids). AI walks the enemy array. That is enough for a shooter.

> **Failure mode.** A virtual \`update()\` on every node, then wondering why the profile is 40% dynamic_cast. Data first.

> **Failure mode.** Rebuilding world matrices in the vertex shader equivalent (per vertex). Once per node per tick.

The workshop lab is this data, drawn as a list. Your engine’s inspector is a printf of the same structs.`,
    pseudocode: [
      {
        title: 'Dirty tree',
        code: `fn update_world(nodes):
    for n in topological_order:        # parents first
        if n.dirty or n.parent.dirty:
            n.world ← world(n.parent) * local(n)
            n.dirty ← false
`,
      },
    ],
    checklist: [
      'Nodes with parent index, local TRS, cached world. Moving a parent moves children.',
      'Enemy array holds xform id, not a nested transform of its own.',
      'No virtual update on the node.',
    ],
    links: [
      { title: 'Gregory — object models', url: 'https://www.gameenginebook.com/', why: 'The survey: graph vs ECS vs actors.' },
      { title: 'Unity ECS / DOTS docs', url: 'https://docs.unity3d.com/Packages/com.unity.entities@latest', why: 'What an industrial ECS looks like — you will not copy it yet.' },
      { title: 'Unreal actor/component', url: 'https://docs.unrealengine.com/5.0/en-US/unreal-engine-actors/', why: 'The other industrial model.' },
      { title: 'Our Machinery — the truth', url: 'https://ourmachinery.com/post/ecs-and-why-its-not-for-us/', why: 'A dissenting view worth reading.' },
    ],
    reveal: {
      notes: 'A Node array and a world-matrix update. Parent index -1 = root.',
      python: `from dataclasses import dataclass
@dataclass
class Node:
    parent: int
    local: list  # M4
    world: list
    dirty: bool = True

def update_world(nodes: list[Node]) -> None:
    for n in nodes:
        if n.parent < 0:
            n.world = n.local
        else:
            n.world = m4_mul(nodes[n.parent].world, n.local)
        n.dirty = False
`,
      c: `typedef struct { int parent; M4 local, world; int dirty; } Node;
static void update_world(Node *n, int count) {
  for (int i=0;i<count;i++) {
    if (n[i].parent < 0) memcpy(n[i].world, n[i].local, sizeof(M4));
    else m4_mul(n[i].world, n[n[i].parent].world, n[i].local);
  }
}
`,
      cpp: `struct Node { int parent=-1; M4 local=ident(), world=ident(); };
void update_world(std::span<Node> n) {
  for (auto& node : n)
    node.world = node.parent<0 ? node.local : n[node.parent].world * node.local;
}
`,
    },
  },
  {
    id: '7.4-assets-gltf',
    act: 7,
    order: 4,
    title: 'Assets: OBJ, then glTF 2.0',
    dek: 'A minimal OBJ loader you write. Then the glTF data model so PBR meshes have a home.',
    minutes: 40,
    schematicNode: 'assets',
    objectives: [
      'Parse a subset of OBJ (v, vt, vn, f) into your SoA mesh.',
      'Map glTF’s node / mesh / primitive / material / metallic-roughness onto your structs.',
      'Not write a full glTF parser yet — load one triangle from a hand-unpacked JSON if needed.',
    ],
    prereqs: ['7.3-scene-ecs'],
    body: `**OBJ** is the teaching format: lines of text, no transforms, optional normals/UVs. Write a parser. Reject anything fancy (\`g\`, \`s\`, n-gons you do not triangulate). Indices are 1-based and can be negative. Build a VertexAoS then transpose to SoA.

**glTF 2.0** is the real format: a JSON document + buffers. Nodes have TRS. Meshes have primitives with accessors into bufferViews. Materials are metallic-roughness PBR (Act 5). You do not need a 5k-line parser this week. You need the **data model** in your engine:

\`\`\`
Asset
  nodes[] { parent, mesh, T,R,S }
  meshes[] { primitives[] { positions, normals, uvs, indices, material } }
  materials[] { albedo_tex, metal, rough, albedo_factor }
  textures[] { image, sampler }
\`\`\`

A legal path: export a cube from Blender as glTF, dump the JSON, hardcode the buffer into a C array for one mesh, then replace with a real reader.

> **Failure mode.** Flipping Y “because OpenGL” on a glTF that is already Y-up. Double flip.

> **Failure mode.** Ignoring \`UNSIGNED_SHORT\` indices and reading them as int32. A mesh of garbage.

The workshop imports “a glTF” in the teaching app as boxes. Your engine should load a real file before Act 10.`,
    pseudocode: [
      {
        title: 'OBJ face',
        code: `for line in file:
    if line starts "v ":  positions.append(parse3)
    if line starts "vt ": uvs.append(parse2)
    if line starts "vn ": normals.append(parse3)
    if line starts "f ":
        for corner in split:
            vi, vti, vni ← parse_slash(corner)   # 1-based
            verts.append({positions[vi-1], uvs[vti-1], normals[vni-1]})
        fan into triangles
`,
      },
    ],
    checklist: [
      'Load an OBJ cube (you can write the file by hand, 8 verts). Draw it.',
      'Engine structs match the glTF list above even if the loader is incomplete.',
      'Document Y-up, metres, CCW.',
    ],
    links: [
      { title: 'glTF 2.0 spec', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html', why: 'The data model. Read nodes, meshes, materials.' },
      { title: 'OBJ spec (Wavefront)', url: 'https://www.martinreddy.net/gfx/3d/OBJ.spec', why: 'v/vt/vn/f is all you need.' },
      { title: 'tinygltf / cgltf', url: 'https://github.com/jkuhlmann/cgltf', why: 'A single-header reader you may study, not require.' },
      { title: 'Scratchapixel — OBJ', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/obj-file-format/obj-file-format.html', why: 'A gentle parse.' },
    ],
    reveal: {
      notes: 'A tiny OBJ loader for triangles only. Enough to draw Suzanne later.',
      python: `def load_obj(path: str):
    pos, uvs, nrm, verts, idx = [], [], [], [], []
    for line in open(path):
        t = line.split()
        if not t: continue
        if t[0]=='v': pos.append(tuple(map(float, t[1:4])))
        elif t[0]=='vt': uvs.append(tuple(map(float, t[1:3])))
        elif t[0]=='vn': nrm.append(tuple(map(float, t[1:4])))
        elif t[0]=='f':
            ids = []
            for c in t[1:]:
                a = c.split('/')
                vi = int(a[0])-1
                verts.append({'p': pos[vi], 'uv': uvs[int(a[1])-1] if len(a)>1 and a[1] else (0,0),
                              'n': nrm[int(a[2])-1] if len(a)>2 and a[2] else (0,1,0)})
                ids.append(len(verts)-1)
            for i in range(1, len(ids)-1):
                idx.extend([ids[0], ids[i], ids[i+1]])
    return verts, idx
`,
      c: `/* load_obj: FILE*, push Vertex, uint32_t indices. Triangulate fans. 1-based indices. */
`,
      cpp: `// Same. Then aos_to_soa into a Mesh.
`,
    },
  },
  {
    id: '7.5-cull-collision-skin',
    act: 7,
    order: 5,
    title: 'Culling, collision, skinning',
    dek: 'Frustum + AABB, collide-and-slide capsules, linear-blend skinning. The gameplay substrate.',
    minutes: 50,
    schematicNode: 'collide',
    labId: 'workshop',
    objectives: [
      'Frustum-cull AABBs with planes extracted from P·V.',
      'Capsule vs AABB collide-and-slide for the player.',
      'LBS: vertex influenced by 4 joints, palette of 4×4s.',
    ],
    prereqs: ['7.4-assets-gltf'],
    body: `Three systems that look unrelated and all sit under “the world is not just a mesh”.

## Frustum cull

Extract six planes from \`P V\` (Gribb/Hartmann). An AABB is outside if it is fully on the wrong side of any plane. Optional: Hi-Z occlusion from Act 6.3 at object grain. Do this **before** vertex shade / binning.

## Collide-and-slide

Player is a capsule (or AABB). Cast the swept shape along \`vel * dt\`. Hit: move to contact minus skin, project velocity onto the plane, repeat 2–3 times. Grounded if the last hit’s normal · up > 0.7. This is the actuator Act 8 will call. Fauerby’s paper is the ellipsoid version; AABB SAT is enough for an orthogonal arena.

## Linear-blend skinning

$$
p' = \\sum_{i=1}^{4} w_i J_{j_i} p_{\\mathrm{bind}}
$$

with \(\\sum w = 1\). \`J\` is \`world_joint * inverse_bind\`. Compute the palette once per mesh per tick (job). Vertex shader (4.3) applies it. Dual-quaternion is a later anti-collapse trick; LBS is the checklist.

> **Failure mode.** Skinning in world space with matrices that already include the mesh transform twice. Palette = joint_world * inv_bind only.

The workshop lab is the scene list. Collision is what makes WASD in Act 8 not a noclip.`,
    pseudocode: [
      {
        title: 'Collide-and-slide',
        code: `fn slide(pos, vel, dt, solids) → (pos, vel, grounded):
    remaining ← vel * dt
    grounded ← false
    for i in 0..3:
        hit ← sweep(pos, remaining, solids)
        if not hit: return pos+remaining, vel, grounded
        pos ← hit.point + hit.n * skin
        if dot(hit.n, up) > 0.7: grounded ← true
        remaining ← remaining - hit.t * remaining
        remaining ← remaining - hit.n * min(0, dot(remaining, hit.n))
        vel ← vel - hit.n * min(0, dot(vel, hit.n))
    return pos, vel, grounded
`,
      },
    ],
    checklist: [
      'Objects behind the camera do not enter bins (count before/after cull).',
      'Capsule cannot walk through the workshop walls.',
      'A two-bone mesh bends (even a CPU-side debug of 8 verts is enough).',
    ],
    links: [
      { title: 'Gribb/Hartmann — frustum planes', url: 'https://www.cs.otago.ac.nz/postgrads/graphics/GP/PDF/Gribb-Hartmann-Frustum.pdf', why: 'Extract planes from the matrix you already have.' },
      { title: 'Fauerby — improved collision', url: 'https://www.peroxide.dk/papers/collision/collision.pdf', why: 'Ellipsoid collide-and-slide.' },
      { title: 'glTF skin', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#skins', why: 'inverseBindMatrices, joints, weights.' },
      { title: 'Intel software occlusion culling', url: 'https://www.intel.com/content/www/us/en/developer/articles/technical/masked-software-occlusion-culling.html', why: 'Hi-Z at scene grain.' },
    ],
    reveal: {
      notes: 'AABB vs frustum plane. A tiny slide against axis-aligned boxes. Skinning is a 4-tap loop on the vertex shader.',
      python: `def aabb_outside(cmin, cmax, planes):
    for (n, d) in planes:  # nx*x+ny*y+nz*z+d >= 0 is inside
        px = cmax[0] if n[0]>=0 else cmin[0]
        py = cmax[1] if n[1]>=0 else cmin[1]
        pz = cmax[2] if n[2]>=0 else cmin[2]
        if n[0]*px + n[1]*py + n[2]*pz + d < 0:
            return True
    return False
`,
      c: `/* aabb_outside as Python. slide() against AABB list in collide.c. */
`,
      cpp: `// planes from P*V. cull, then slide. Skin in Shader::vertex.
`,
    },
  },
]

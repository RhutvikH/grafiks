import type { Lesson } from '../types'

export const ACT11: Lesson[] = [
  {
    id: '11.1-why-it-leaks',
    act: 11,
    order: 1,
    title: 'Why the slice leaks',
    dek: 'Dropped near-plane triangles, paper-thin walls, an eye inside the mesh. Not “low-res style”.',
    minutes: 30,
    schematicNode: 'clip2',
    labId: 'fps',
    objectives: [
      'Name the three bugs: discard-on-w, interior backfaces, camera-in-solid.',
      'Show a hole in a wall that appears only when a vertex crosses w=0.',
      'Refuse to ship a rasterizer that skips straddling triangles.',
    ],
    prereqs: ['10.4-after-foundry'],
    body: `The Act 10 preview dropped any triangle with a vertex behind the camera. That is **not** clipping. A wall you walk toward has vertices with \(w\\le 0\); the triangle vanishes; you see the room behind it, including enemies. “Inner parts of walls” is the same family: you are looking at the **backface of the far side** of a 40 cm box because the camera is in the shell.

Act 3.6 wrote the clipper on paper. The inner loop never called it. This act wires it, thickens the world, and keeps the eye out of solids.

> **Failure mode.** Raising the near plane to 1 m “so walls don’t clip”. You cannot hold a gun. Clip the triangle.

> **Failure mode.** Drawing enemies first. Opaque order does not matter **if** depth is correct. If you still see through walls after clip, your Z-test is wrong — fix Z, do not sort painters.

The in-app FPS is now clipped, with inward room quads and a collision skin. Walk into a corner: you should **not** see plaster guts. If you do, file it against \`clip.ts\`, not against “the aesthetic”.`,
    pseudocode: [
      {
        title: 'The lie',
        code: `# WRONG (old drawMesh)
if project(a) is None or project(b) is None or project(c) is None:
    skip triangle          # hole

# RIGHT
poly ← clip_triangle(a,b,c in clip space)
fan poly and rasterize
`,
      },
    ],
    checklist: [
      'A unit test: a triangle with one vertex w<0 still produces ≥3 clip vertices, all w≥0.',
      'Screenshot: camera against a wall, no hole, no enemy silhouette.',
      'List the three bugs in your engine README so you do not regress.',
    ],
    links: [
      { title: 'Blinn — homogeneous clip', url: 'https://ieeexplore.ieee.org/document/60732', why: 'Why divide-first is a singularity.' },
      { title: 'GLimpSW clip notes', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Guard bands so clip is rare, not skipped.' },
      { title: 'Act 3.6 in this course', url: '/learn/3.6-homogeneous-clip', why: 'The algorithm you now actually run.' },
      { title: 'Fauerby collision', url: 'https://www.peroxide.dk/papers/collision/collision.pdf', why: 'Keeping the capsule out of the mesh.' },
    ],
    reveal: {
      notes: 'The test is the spec. Your old project() early-out is the bug.',
      python: `def must_not_discard(a_w, b_w, c_w):
    # If any w<=0, you CLIP, you do not return None for the triangle.
    return not (a_w<=0 and b_w<=0 and c_w<=0)
`,
      c: `/* See src/engine/clip.ts. Port clip_triangle to C. Do not if(!project) continue; */
`,
      cpp: `// Replace drawMesh’s discard with clipTriangle + fan. Match clip.test.ts.
`,
    },
  },
  {
    id: '11.2-clip-in-the-loop',
    act: 11,
    order: 2,
    title: 'Clip in the inner loop',
    dek: 'Six planes, attribute lerp including w, fan. Then project.',
    minutes: 45,
    schematicNode: 'clip2',
    labId: 'clip',
    objectives: [
      'Implement Sutherland–Hodgman on clip-space vertices with all varyings.',
      'Fan the convex polygon into triangles that the rasterizer already understands.',
      'Keep a guard band later; correctness first.',
    ],
    prereqs: ['11.1-why-it-leaks'],
    body: `Planes (reverse-Z, \(w>0\) in front): \(w\\pm x\\ge 0\), \(w\\pm y\\ge 0\), \(z\\ge 0\), \(w-z\\ge 0\), and \(w\\ge 0\). Lerp **every** attribute along the edge, including \(w\), UVs, normals.

Output ≤ 9 vertices typically. Fan from vertex 0. Each small triangle goes through perspective divide and the half-space filler.

The TypeScript engine’s \`src/engine/clip.ts\` is the reference. Port it. Then delete the \`if (w<=0) skip\` path.

> **Failure mode.** Lerping NDC after divide. You are back in the singularity.

> **Failure mode.** Forgetting to lerp \(w\). 1/w interpolation of UVs on clipped tris crawls.`,
    pseudocode: [
      {
        title: 'One plane',
        code: `fn clip_plane(poly, dist):
    out ← []
    S ← poly[-1]
    for E in poly:
        if dist(S)>=0 and dist(E)>=0: emit E
        else if dist(S)>=0: emit lerp(S,E, dist(S)/(dist(S)-dist(E)))
        else if dist(E)>=0: emit lerp(...); emit E
        S ← E
    return out
`,
      },
    ],
    checklist: [
      'clip.test analogue in your repo: straddle, inside, behind.',
      'PPM of a cube the camera is inside-near: you see the interior walls clipped, not garbage pixels.',
      'No GL.',
    ],
    links: [
      { title: 'Sutherland–Hodgman', url: 'https://dl.acm.org/doi/10.1145/360767.360802', why: 'Same as 1.5, now 4D.' },
      { title: 'Scratchapixel — homogeneous clip', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/clipping-using-homogeneous-coordinates.html', why: 'Pictures.' },
      { title: 'lisyarus CPU rasterizer', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'A small engine that does clip.' },
      { title: 'Foundry clip.ts', url: '/docs/ARCHITECTURE.md', why: 'The file you are porting.' },
    ],
    reveal: {
      notes: 'Python lerp + one plane. C++ is the full six planes from clip.ts.',
      python: `def lerp(s, e, t):
    return {k: s[k] + t*(e[k]-s[k]) for k in s}

def clip_w(poly):
    out, s = [], poly[-1]
    for e in poly:
        ds, de = s['w'], e['w']
        if ds>=0 and de>=0: out.append(e)
        elif ds>=0 and de<0: out.append(lerp(s,e, ds/(ds-de)))
        elif ds<0 and de>=0:
            out.append(lerp(s,e, ds/(ds-de))); out.append(e)
        s = e
    return out
`,
      c: `/* ClipV {x,y,z,w,...}. clip_plane + 7 dist functions. Fan. */
`,
      cpp: `// Port src/engine/clip.ts literally. Then drawMesh uses it.
`,
    },
  },
  {
    id: '11.3-camera-vs-solids',
    act: 11,
    order: 3,
    title: 'Camera versus solids',
    dek: 'Collision skin, inward-facing room, never render from inside a wall.',
    minutes: 35,
    schematicNode: 'occlusion',
    labId: 'fps',
    objectives: [
      'Keep a millimetre of separation between capsule and hull.',
      'Build outer walls as **inward quads** plus collision volumes *outside* the room.',
      'Place the eye at capsule centre; never in the wall mesh.',
    ],
    prereqs: ['11.2-clip-in-the-loop'],
    body: `A 40 cm box wall has an interior. If the camera radius is 40 cm, the eye sits in plaster. You will always see backfaces.

**Room:** six inward faces (floor, ceiling, four walls). Collision AABBs sit **behind** those faces, outside the playable volume. The player cannot reach the backface.

**Interior cover:** solid boxes, backface culled, thicker than the camera radius.

**Skin:** collide with radius \(r\), render at the same origin. If you still embed, the sweep missed — fix collide-and-slide, not the near plane.

> **Failure mode.** Scaling the world up so the bug is “rarer”. It will come back at a doorway.

The in-app world now uses inward quads and \(r=0.48\\,\\mathrm{m}\) with ~1.4 m outer hulls.`,
    pseudocode: [
      {
        title: 'Outer hull',
        code: `playable: |x|,|z| < A
visual wall: quad at x = ±A facing inward
collision: AABB centred at x = ±(A + T/2), thickness T > 2*radius
`,
      },
    ],
    checklist: [
      'Walk every wall at sprint. No interiors. No jitter.',
      'Eye height named. Crouch is a later flag, not a mesh intersection.',
      'A debug draw of the collision AABBs vs visual quads.',
    ],
    links: [
      { title: 'Fauerby', url: 'https://www.peroxide.dk/papers/collision/collision.pdf', why: 'Skin width.' },
      { title: 'Quake hulls', url: 'https://www.gamers.org/dEngine/quake/spec/quake-spec34/qkspec_4.htm', why: 'Visual vs clip hulls — the same split.' },
      { title: 'Gregory — collision', url: 'https://www.gameenginebook.com/', why: 'Why the render mesh is not the collide mesh.' },
      { title: 'Act 8.1', url: '/learn/8.1-fps-camera', why: 'The controller this hull serves.' },
    ],
    reveal: {
      notes: 'Inward quad + outside AABB. See world.ts createWorld().',
      python: `A, T, R = 16.0, 1.4, 0.48
# collision centre for +X wall:
# cx = A + T/2, sx = T
assert T > 2*R
`,
      c: `/* wall_quad inward. aabb outside. PLAYER_RADIUS 0.48f */
`,
      cpp: `// Same split: Mesh for draw, AABB for collide. Never one struct for both on outer walls.
`,
    },
  },
  {
    id: '11.4-real-objects',
    act: 11,
    order: 4,
    title: 'Real objects',
    dek: 'Crates, pillars, humanoids. Unique materials. Z-fight is an epsilon, not a texture.',
    minutes: 40,
    schematicNode: 'content',
    labId: 'workshop',
    objectives: [
      'Instance at least three mesh types that are not the same AABB.',
      'Give each a material (albedo, metal/rough or a Blinn pair).',
      'Kill z-fight with a depth bias on decals/overlays, not by moving the wall.',
    ],
    prereqs: ['11.3-camera-vs-solids'],
    body: `Boxes were a lie we needed to get the gun working. A game has **objects**: a crate is 8 verts with a wood albedo; an enemy is a handful of boxes parented (head, torso, limbs) until you skin a glTF.

Load OBJ/glTF from Act 7.4. Place them in the scene file from 10.2. Do not merge everything into one mesh — you want frustum cull per object.

Z-fight: two coplanar surfaces. Bias the second (decal) by a tiny offset along the normal, or a constant depth bias in the plot. Do not nudge world X by a magic centimetre.

The in-app enemies are now humanoids. Cover is mixed crate/metal boxes. Your binary should look *more* specific than that, not less.

> **Failure mode.** One atlas, every object the same 64×64 noise. Materials carry identity.`,
    pseudocode: [
      {
        title: 'Instance',
        code: `struct Instance: mesh_id, material_id, world: M4, aabb
fn draw_scene(instances, P, V):
    for i in instances:
        if frustum_cull(i.aabb, P*V): continue
        draw_mesh(meshes[i.mesh_id], P*V*i.world, materials[i.material_id])
`,
      },
    ],
    checklist: [
      'A crate, a pillar, a humanoid in the arena. Different albedos.',
      'No two surfaces share a plane without a bias.',
      'glTF or OBJ on disk, not only generated boxes.',
    ],
    links: [
      { title: 'glTF 2.0 meshes', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#meshes', why: 'Primitives and materials.' },
      { title: 'Mikkelsen tangents', url: 'https://mikktspace.com/', why: 'If you add normal maps on props.' },
      { title: 'tinyrenderer models', url: 'https://github.com/ssloy/tinyrenderer/tree/master/obj', why: 'OBJ you can actually load.' },
      { title: 'Act 7.4', url: '/learn/7.4-assets-gltf', why: 'The loader this lesson fills with content.' },
    ],
    reveal: {
      notes: 'humanoidMesh in pipeline.ts is the teaching stand-in. Replace with a glTF.',
      python: `# load_obj crate.obj; instance at 4 places from the scene file
`,
      c: `/* Mesh catalog: floor, wall_inward, crate, humanoid. Draw by id. */
`,
      cpp: `// vector<Instance>. humanoid as 6 boxes or a glTF.
`,
    },
  },
  {
    id: '11.5-occlusion-holds',
    act: 11,
    order: 5,
    title: 'Occlusion that holds',
    dek: 'If the depth buffer is honest, enemies behind walls are gone. Debug the cases that are not.',
    minutes: 30,
    schematicNode: 'occlusion',
    labId: 'fps',
    objectives: [
      'Prove with a screenshot that a fully covered enemy writes no pixels.',
      'Draw a debug LOS from camera to enemy coloured by the first hit.',
      'Use Hi-Z to skip tiles; never skip the Z-test.',
    ],
    prereqs: ['11.4-real-objects'],
    body: `After clip and hulls, remaining “see through” is:

1. **Z not written** on the wall (discarded fragment, failed plot).
2. **Z compared in the wrong space** (affine vs reverse-Z mix).
3. **Two-sided** foliage you meant to be opaque.
4. **Clear colour** showing because the wall never rasterized (still a clip hole).

Debug: false-colour overdraw, and a ray from the camera. If the ray hits the wall first, the enemy must be invisible. If you still see them, log the fragment’s z vs the wall’s z at that pixel.

Hi-Z is an acceleration. It must be conservative. The pixel Z-test is the law.

> **Failure mode.** Drawing the HUD into the 3D depth buffer. Crosshair then occludes, or world occludes the HUD. HUD is a 2D pass with depth disabled.`,
    pseudocode: [
      {
        title: 'Why visible',
        code: `hit ← ray(eye, enemy.chest)
if hit is wall: assert enemy_pixels == 0 for this frame
else: enemy may be drawn
`,
      },
    ],
    checklist: [
      'Stand so a crate fully covers an enemy. Zero enemy pixels (count by colour).',
      'HUD is a second pass, depth off.',
      'Overdraw debug toggle.',
    ],
    links: [
      { title: 'Greene hierarchical Z', url: 'https://dl.acm.org/doi/10.1145/166117.166147', why: 'Acceleration, not a replacement for the test.' },
      { title: 'Intel software occlusion', url: 'https://www.intel.com/content/www/us/en/developer/articles/technical/masked-software-occlusion-culling.html', why: 'Object-grain Hi-Z.' },
      { title: 'Act 3.7 reverse-Z', url: '/learn/3.7-depth-reversez', why: 'The compare you must not mix.' },
      { title: 'Act 6.3', url: '/learn/6.3-hierarchical-z', why: 'Tile reject with a full-coverage bit.' },
    ],
    reveal: {
      notes: 'Count pixels of enemy albedo after a frame. A test, not a vibe.',
      python: `def count_colour(fb, rgb, tol=8):
    n=0
    for i in range(0,len(fb),4):
        if abs(fb[i]-rgb[0])<tol and abs(fb[i+1]-rgb[1])<tol: n+=1
    return n
`,
      c: `/* after render, scan fb for enemy tint. Must be 0 when occluded. */
`,
      cpp: `// Same. Put it in a unit test with a canned camera pose.
`,
    },
  },
  {
    id: '11.6-a-place',
    act: 11,
    order: 6,
    title: 'A place, not a sandbox',
    dek: 'Textured room, doorways, props, three enemy bodies. The match should read as a space.',
    minutes: 40,
    schematicNode: 'content',
    labId: 'solid',
    objectives: [
      'Ship a level with a readable layout (choke, cover, spawn).',
      'Texture floor vs walls vs crates.',
      'Play a full fight without a graphics glitch you would call a bug.',
    ],
    prereqs: ['11.5-occlusion-holds'],
    body: `Art direction is not optional once the pipeline is honest. A checker floor, plaster walls, darker metal cover, humanoid silhouettes — that is the minimum for a senior engineer’s demo.

Doorways: a hole in a wall quad is a clip of the quad or two quads with a gap **and** collision that matches. If collision blocks a gap you can see, the player feels cheated. If collision is open and the mesh is not, they stuck.

The in-app **solid** lab is the menu + this world. Your binary should exceed it: a second room, a pickup, a unique gun mesh.

> **Failure mode.** Adding bloom to hide holes. Fix clip.

Play it until you are bored of the glitches. Then there should be none.`,
    pseudocode: [
      {
        title: 'Level as data',
        code: `Level:
  shells[] inward quads
  hulls[]  collision AABB
  props[]  {mesh, material, T}
  spawns[]
`,
      },
    ],
    checklist: [
      'Five minute playtest: no interiors, no see-through, no stuck in a doorway.',
      'Floor, wall, crate textures differ.',
      'Scene file loads the same level twice in a row.',
    ],
    links: [
      { title: 'Mighty capstone slice', url: 'https://mightyprofessionalgaming.com/tutorials/capstone-3d-from-scratch.html', why: 'Every system fires once, in a *place*.' },
      { title: 'glTF scenes', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#scenes', why: 'Nodes as layout.' },
      { title: 'Act 10.2 workshop', url: '/learn/10.2-scene-workshop', why: 'Serialize this level.' },
      { title: 'docs/LABS.md', url: '/docs/LABS.md', why: 'The preview is still pedagogy; yours is the game.' },
    ],
    reveal: {
      notes: 'Level struct. The teaching world.ts is the sketch.',
      python: `level = {"shells":"inward","hulls":"outside","props":["crate","pillar"]}
`,
      c: `/* Load level.bin. Instantiate meshes + AABBs. */
`,
      cpp: `// Scene file from 10.2 now includes mesh ids, not only boxes.
`,
    },
  },
]

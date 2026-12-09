import type { Lesson } from '../types'

export const ACT15: Lesson[] = [
  {
    id: '15.1-viewmodel',
    act: 15,
    order: 1,
    title: 'Viewmodel',
    dek: 'The gun is parented to the camera. It rotates with look. Recoil is a local offset.',
    minutes: 30,
    schematicNode: 'viewmodel',
    labId: 'fps',
    objectives: [
      'Parent the weapon mesh to the camera (or multiply view * gunLocal).',
      'Recoil: add pitch and −Z, decay exponentially.',
      'Never place an unrotated world AABB at the eye.',
    ],
    prereqs: ['14.4-two-uis'],
    body: `The old demo put a box at \`eye + offset\` with **identity rotation**. Turning the camera left the gun facing world −Z. Krunker (and any FPS) parents an \`fpsCamera\` / weapon node under the view.

In software: \`M_gun = V^{-1} * T_local\` or draw in view space with a small projection. In the match: \`camera.add(gun)\`.

Track: **Both**. The lab is the GPU match so you can *see* it; your engine copies the transform.`,
    pseudocode: [
      {
        title: 'Gun',
        code: `gun.local = T(0.28, -0.22, -0.45) * Rx(recoil)
recoil *= exp(-14*dt)
p_clip = P * gun.local * p_model     # already in view space
`,
      },
    ],
    checklist: [
      'Turn 90°: the barrel still points at the crosshair.',
      'Shot kicks and settles.',
      'No world-axis box floating in the room.',
    ],
    links: [
      { title: 'Krunker fpsCamera (pattern)', url: 'https://deepwiki.com/z3db0y/Krunker-1.5.6-unpacked/3.1-webgl-renderer-and-scene-management', why: 'Camera-parented weapon layer.' },
      { title: 'Act 3.2 FPS camera', url: '/learn/3.2-pinhole-camera', why: 'The parent transform.' },
      { title: 'Act 12.5 juice', url: '/learn/12.5-juice', why: 'Recoil as data.' },
      { title: '/play', url: '/play', why: 'The gun in the match.' },
    ],
    reveal: {
      notes: 'View-space draw for the gun. Match uses camera.add.',
      python: `gun_local = m4_translate(0.28, -0.22, -0.45)
# vertices already in view: skip V
`,
      c: `/* draw_viewmodel(P, gun_local, mesh) — do not multiply V. */
`,
      cpp: `void draw_viewmodel(const M4& P, const M4& gunLocal, const Mesh& m);
`,
    },
  },
  {
    id: '15.2-tracers',
    act: 15,
    order: 2,
    title: 'Hitscan tracers',
    dek: 'A shot is a ray plus a short-lived line. AI uses the same function.',
    minutes: 25,
    schematicNode: 'viewmodel',
    labId: 'fps',
    objectives: [
      'One fire(origin, dir) for player and AI.',
      'Tracer: two points, life 120 ms, fade opacity.',
      'First hit: wall or actor. Visible either way.',
    ],
    prereqs: ['15.1-viewmodel'],
    body: `If you only subtract HP, the player cannot tell they were shot. A tracer is the debug line you ship.

Same ray as weapons (8.2) and perception (9.1). Colour: player yellow, AI red.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Fire',
        code: `fn fire(from, dir, dmg, team):
    hit ← ray(from, dir, world+actors)
    spawn_tracer(from, hit.point, team.colour)
    if hit.actor: apply_damage(hit.actor, dmg)
`,
      },
    ],
    checklist: [
      'You see your shots.',
      'You see enemy shots, including ones that miss.',
      'A crate blocks a tracer.',
    ],
    links: [
      { title: 'Act 8.2 hitscan', url: '/learn/8.2-weapons', why: 'The ray.' },
      { title: 'Act 9.1 LOS', url: '/learn/9.1-perception', why: 'Same query.' },
      { title: '/play', url: '/play', why: 'Yellow vs red lines.' },
      { title: 'Source hitscan', url: 'https://developer.valvesoftware.com/wiki/Hitscan', why: 'Instant ray, not a bullet entity.' },
    ],
    reveal: {
      notes: 'A Tracer[32] pool. life countdown in sim.',
      python: `class Tracer:
    def __init__(self, a, b):
        self.a, self.b, self.life = a, b, 0.12
`,
      c: `typedef struct { V3 a,b; float life; } Tracer;
`,
      cpp: `struct Tracer { V3 a,b; float life=0.12f; };
`,
    },
  },
  {
    id: '15.3-move-jump',
    act: 15,
    order: 3,
    title: 'Move, jump, collide',
    dek: 'Wish on XZ, gravity, ground snap, AABB slide. The match already does this; your engine must.',
    minutes: 25,
    schematicNode: 'viewmodel',
    labId: 'fps',
    objectives: [
      'WASD wish, shift sprint, Space jump if grounded.',
      'Gravity and floor at y=0.',
      'Slide against the same boxes as the renderer.',
    ],
    prereqs: ['15.2-tracers'],
    body: `One collision world. The GPU match uses \`MAP\` boxes; your engine uses the same numbers from a scene file (15.5).

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Move',
        code: `wish = norm(forward*(W-S)+right*(D-A)) * speed * dt
pos += wish
if jump and grounded: velY = 7.2; grounded=false
velY -= 22*dt; pos.y += velY*dt
if pos.y<=0: pos.y=0; velY=0; grounded=true
slide(pos, radius, boxes)
`,
      },
    ],
    checklist: [
      'Jump onto a crate.',
      'Sprint into a wall: slide, no jitter, no interior.',
      'Same box list for draw and collide.',
    ],
    links: [
      { title: 'Act 8.1', url: '/learn/8.1-fps-camera', why: 'Wish and snap.' },
      { title: 'Act 7.5 collide-and-slide', url: '/learn/7.5-cull-collision-skin', why: 'The actuator.' },
      { title: 'src/play/map.ts', url: '/play', why: 'The box list.' },
      { title: 'Quake movement', url: 'https://www.jwchong.com/pub/quake3-move.html', why: 'Feel target, not a port.' },
    ],
    reveal: {
      notes: 'Copy collide() from PlayArena into C. Same radii.',
      python: `SPEED=6.2; SPRINT=10; GRAV=22; JUMP=7.2
`,
      c: `enum { SPEED=62, SPRINT=100 }; /* tenths */
`,
      cpp: `constexpr float kSpeed=6.2f, kSprint=10.f, kGrav=22.f, kJump=7.2f;
`,
    },
  },
  {
    id: '15.4-visible-ai-fire',
    act: 15,
    order: 4,
    title: 'Visible AI fire',
    dek: 'If they can see you, they face you, shoot tracers, you can die. Death is a state.',
    minutes: 25,
    schematicNode: 'viewmodel',
    labId: 'fps',
    objectives: [
      'AI uses the same fire() as the player.',
      'Cooldown per archetype. LOS via the wall ray.',
      'hp<=0 → DEAD overlay, not reload.',
    ],
    prereqs: ['15.3-move-jump'],
    body: `Act 9 decided *whether* to shoot. This lesson makes the shot **exist** in the world. The match already does. Your engine must call \`fire()\` from the BT leaf.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'AI leaf',
        code: `if can_see and cooldown<=0:
    fire(head, dir_to_player, dmg, team_ai)
    cooldown = arch.cd
`,
      },
    ],
    checklist: [
      'Stand still: red tracers, HP drops, DEAD card, Restart works.',
      'Cover blocks AI shots.',
      'No location.reload in your tree (grep it).',
    ],
    links: [
      { title: 'Act 9.5 combat', url: '/learn/9.5-combat-ai', why: 'When to shoot.' },
      { title: 'Act 14.1 states', url: '/learn/14.1-game-states', why: 'DEAD.' },
      { title: '/play', url: '/play', why: 'The behaviour.' },
      { title: 'Act 15.2', url: '/learn/15.2-tracers', why: 'The line.' },
    ],
    reveal: {
      notes: 'BT leaf ShootPlayer calls fire().',
      python: `def shoot_player(e, player, world):
    if e['cd']>0: return 'running'
    fire(e['head'], toward(player), e['dmg'])
    e['cd']=e['arch']['cd']
    return 'success'
`,
      c: `static Status shoot_player(Enemy *e, World *w);
`,
      cpp: `St shoot_player(Enemy& e, World& w);
`,
    },
  },
  {
    id: '15.5-one-scene',
    act: 15,
    order: 5,
    title: 'One scene, two presents',
    dek: 'map.ts is the source of truth. GPU match and CPU engine load the same boxes.',
    minutes: 30,
    schematicNode: 'maps',
    labId: 'fps',
    objectives: [
      'A scene file: boxes, spawns, enemy kinds.',
      'Match and engine parse it (JSON is fine).',
      'Changing a crate position moves it in both.',
    ],
    prereqs: ['15.4-visible-ai-fire'],
    body: `If the GPU match hardcodes geometry and your engine hardcodes different geometry, you have two games. \`src/play/map.ts\` is the spec. Export JSON. Load it in C.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Scene',
        code: `{ "boxes":[{cx,cy,cz,sx,sy,sz,color}],
  "player":{x,z},
  "enemies":[{x,z,kind}] }
`,
      },
    ],
    checklist: [
      'One JSON in the repo. Match imports it. Engine fopen’s it at boot (resource handle).',
      'Edit a box, both worlds change.',
      'No second set of magic numbers in main.c.',
    ],
    links: [
      { title: 'src/play/map.ts', url: '/play', why: 'The list.' },
      { title: 'Act 10.2 scene file', url: '/learn/10.2-scene-workshop', why: 'The format you started.' },
      { title: 'Act 13.1 handles', url: '/learn/13.1-resources', why: 'Load once.' },
      { title: 'glTF vs match layout', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html', why: 'Meshes vs this JSON.' },
    ],
    reveal: {
      notes: 'Dump MAP to JSON. C parser with sscanf or a tiny JSON subset.',
      python: `import json
json.dump({"player":{"x":0,"z":12}}, open("scene.json","w"))
`,
      c: `/* scene_load("scene.json", World*) */
`,
      cpp: `void scene_load(const char* path, World& w);
`,
    },
  },
]

import type { Lesson } from '../types'

export const ACT9: Lesson[] = [
  {
    id: '9.1-perception',
    act: 9,
    order: 1,
    title: 'Sense: perception',
    dek: 'View cones, occlusion rays, hearing events, last-known-position. Sense is not Think.',
    minutes: 40,
    schematicNode: 'sense',
    objectives: [
      'Implement a vision cone with a range and a cosine FOV test.',
      'Occlude with a ray vs world (the same trace weapons use).',
      'Store last-known-position when the player leaves LOS.',
    ],
    prereqs: ['8.3-entities-hud'],
    body: `Game AI is **Sense → Think → Act**. This lesson is Sense. If you skip it and write \`if distance < 10: chase\`, enemies see through walls and the player calls it cheating — correctly.

## Vision

A cone: \`dot(forward, normalize(to_player)) > cos(half_fov)\` and \`length < range\`. Then a **LOS ray** from eye-height to the player’s chest. If the ray hits world first, they do not see. Use the same raycast as hitscan (Act 8.2) so cover is consistent.

Peripheral vs focus: two cones (wide/short, narrow/long) is enough. Do not raycast 50 times; one to the player is the checklist. Multi-sample for partial cover later.

## Hearing

A shot is an event \`{pos, radius, time}\` on a 200 ms buffer. If an enemy is in radius and not deaf, they acquire a **stimulus** at \`pos\` (not a lock on the player). Footsteps are quieter, smaller radius.

## Memory

\`last_seen: vec3 | none\` and \`time_seen\`. When LOS is lost, keep the last position for \`search_seconds\`. Think (9.4) uses this. Sense only writes it.

> **Failure mode.** Ray origin at the enemy’s feet. They see under walls, or never see over a crate. Eye height is a named constant.

The in-app AI lab draws cones. Yours should too — a debug line is a feature.`,
    pseudocode: [
      {
        title: 'Can see',
        code: `fn can_see(e, player, world) → bool:
    to ← player.pos - e.pos; d ← len(to)
    if d > e.sight_range: return false
    if dot(e.forward, to/d) < cos(e.fov/2): return false
    hit ← ray(e.pos+eye, player.pos+chest, world)
    return hit is player or hit is none
`,
      },
    ],
    checklist: [
      'Enemy does not acquire through a wall. Removing the wall, they do.',
      'A shot behind them sets last_seen to the shot position, not the player.',
      'Debug draw: cone + LOS ray.',
    ],
    links: [
      { title: 'Millington — AI for Games, perception', url: 'https://www.gameaipro.com/', why: 'The sense/think/act split used industrially.' },
      { title: 'Game AI Pro — perception systems', url: 'https://www.gameaipro.com/', why: 'Essays on stimuli and knowledge representation.' },
      { title: 'Unreal AI Perception (read, do not copy)', url: 'https://docs.unrealengine.com/5.0/en-US/ai-perception-in-unreal-engine/', why: 'Sight+hearing as a product feature. You are writing the subset.' },
      { title: 'WILD-SCAV / FPS AI notes', url: 'https://ar5iv.labs.arxiv.org/html/2210.09026', why: 'What “seeing” means in a 3D shooter testbed.' },
    ],
    reveal: {
      notes: 'Cone + ray. last_seen write. Hearing is a radius check on a ring buffer of events.',
      python: `import math
def can_see(eye, forward, fov, rng, target, los) -> bool:
    to = (target[0]-eye[0], target[1]-eye[1], target[2]-eye[2])
    d = math.sqrt(to[0]**2+to[1]**2+to[2]**2)
    if d < 1e-6 or d > rng: return False
    nd = (to[0]/d, to[1]/d, to[2]/d)
    if nd[0]*forward[0]+nd[1]*forward[1]+nd[2]*forward[2] < math.cos(fov*0.5):
        return False
    return los(eye, target)
`,
      c: `static int can_see(V3 eye, V3 fwd, float fov, float rng, V3 tgt, int (*los)(V3,V3)) {
  V3 to = vsub(tgt, eye); float d = sqrtf(vdot(to,to));
  if (d < 1e-6f || d > rng) return 0;
  to = vscale(to, 1.f/d);
  if (vdot(fwd, to) < cosf(fov*0.5f)) return 0;
  return los(eye, tgt);
}
`,
      cpp: `// Same. los() is the world ray from 8.2.
`,
    },
  },
  {
    id: '9.2-steering',
    act: 9,
    order: 2,
    title: 'Act: steering',
    dek: 'Seek, arrive, flee, avoid. The character controller is the actuator — steering only produces a wish velocity.',
    minutes: 30,
    schematicNode: 'sense',
    objectives: [
      'Implement seek/arrive/flee as velocity wishes.',
      'Add a simple obstacle avoid (side ray or trajectory probe).',
      'Feed the wish into collide-and-slide, not into pos += dir.',
    ],
    prereqs: ['9.1-perception'],
    body: `Reynolds’ steering behaviours output a **desired velocity**. Your capsule already knows how to move (Act 7.5 / 8.1). Do not write a second mover.

**Seek**: \`normalize(target - pos) * max_speed\`.
**Arrive**: seek, then scale by \`min(1, dist/slowing_radius)\`.
**Flee**: seek the opposite way.
**Avoid**: a short ray in front; if hit, add a lateral wish along the hit tangent.

Combine with weights; clamp to \`max_speed\`. Then \`character.move(wish)\`.

Path following (next lesson) is steering along a polyline: seek the current waypoint, arrive at the last, increment when close.

> **Failure mode.** Integrating steering by \`pos += seek * dt\` and *then* colliding. You tunnel. Wish → controller.

The rusher in the lab is seek + arrive. Cover enemies seek a point that is not the player.`,
    pseudocode: [
      {
        title: 'Arrive',
        code: `fn arrive(pos, target, vmax, slow) → wish:
    to ← target-pos; d ← len(to)
    if d < 1e-4: return 0
    speed ← vmax * min(1, d/slow)
    return to * (speed / d)
`,
      },
    ],
    checklist: [
      'An enemy arrives at a point and stops, does not orbit.',
      'A crate in front: avoid adds a lateral component; they do not stick forever (timeout → repath).',
      'Movement goes through collide-and-slide.',
    ],
    links: [
      { title: 'Reynolds — Steering behaviors', url: 'https://www.red3d.com/cwr/steer/', why: 'The original catalogue.' },
      { title: 'Millington — steering', url: 'https://www.gameaipro.com/', why: 'Game-shaped versions with arrive.' },
      { title: 'Vienna Game AI Library', url: 'https://github.com/hlavacs/ViennaGameAILibrary', why: 'A small C++ catalogue you can read.' },
      { title: 'OpenSteer', url: 'http://opensteer.sourceforge.net/', why: 'Historical, still the pictures people copy.' },
    ],
    reveal: {
      notes: 'arrive() as the default locomotion. seek = arrive with slow=0+eps.',
      python: `def arrive(pos, target, vmax, slow):
    to = (target[0]-pos[0], target[1]-pos[1], target[2]-pos[2])
    d = (to[0]**2+to[1]**2+to[2]**2)**0.5
    if d < 1e-4: return (0.0, 0.0, 0.0)
    speed = vmax * (1.0 if d >= slow else d/slow)
    s = speed / d
    return (to[0]*s, to[1]*s, to[2]*s)
`,
      c: `static V3 arrive(V3 p, V3 t, float vmax, float slow) {
  V3 to = vsub(t,p); float d = sqrtf(vdot(to,to));
  if (d < 1e-4f) return v3(0,0,0);
  float speed = d >= slow ? vmax : vmax * (d/slow);
  return vscale(to, speed/d);
}
`,
      cpp: `inline V3 arrive(V3 p, V3 t, float vmax, float slow) {
  V3 to = t-p; float d = len(to); if (d<1e-4f) return {};
  float speed = d>=slow ? vmax : vmax*(d/slow);
  return to * (speed/d);
}
`,
    },
  },
  {
    id: '9.3-astar-navmesh',
    act: 9,
    order: 3,
    title: 'A* and a small navmesh',
    dek: 'Grid A* first. Then voxels → walkable regions → polygons, and the funnel to string-pull. Not a Recast port.',
    minutes: 50,
    schematicNode: 'nav',
    labId: 'ai',
    objectives: [
      'A* on a grid with 8-connected movement and a consistent heuristic.',
      'Explain Recast’s pipeline well enough to implement a toy: voxelize AABBs, flood walkable, extract a coarse poly mesh.',
      'String-pull (funnel) a corridor into a taut path.',
    ],
    prereqs: ['9.2-steering'],
    body: `**Grid A*** is the laboratory. 1 m cells, blocked if an AABB overlaps. Octile heuristic. 8-connected. This is what the teaching FPS uses (\`src/engine/world.ts\`). It is good enough for a box arena.

**Navmesh** is what games ship. Recast: voxelize geometry → filter walkable (agent height, slope) → compact heightfield → distance field → regions → contours → poly mesh. You will implement a **tiny** version: voxelize the floor and walls you already have as AABBs, mark walkable cells, merge into rectangles, run A* on the dual graph (centres + portals). Then **funnel**: given a corridor of portals, string-pull to the taut path (simple stupid funnel algorithm).

Do not vendor Recast. Cite it. If your arena is orthogonal, grid A* + funnel on portals is the checklist.

> **Failure mode.** A* on every tick for every enemy. Path cache: repath on a timer, on “blocked”, or when the goal cell changes.

> **Failure mode.** Steering seek to the next *cell centre* without funnel. Agents walk like drunk grids.

The lab’s teal crumbs are A* waypoints. Replace them with a funnelled polyline in your engine.`,
    pseudocode: [
      {
        title: 'A* sketch',
        code: `open ← {start}; g[start]←0
while open:
    u ← pop min f=g+h
    if u==goal: reconstruct
    for v in neighbours(u):
        ng ← g[u] + cost(u,v)
        if ng < g[v]:
            g[v]←ng; parent[v]←u; push v
`,
      },
    ],
    checklist: [
      'A* finds a path around a crate. No path → empty list, AI searches, does not NaN.',
      'Repath at ≤ 2 Hz, not 120 Hz.',
      'Funnel (or at least “skip waypoints with LOS”) so paths are not staircases.',
    ],
    links: [
      { title: 'Hart, Nilsson, Raphael — A*', url: 'https://ieeexplore.ieee.org/document/4082128', why: 'The paper.' },
      { title: 'Recast Navigation', url: 'https://github.com/recastnavigation/recastnavigation', why: 'The industrial pipeline. Read the README, do not copy the repo into yours.' },
      { title: 'Simple Stupid Funnel Algorithm', url: 'http://digestingduck.blogspot.com/2010/03/simple-stupid-funnel-algorithm.html', why: 'String-pull. Mikko Mononen (Recast’s author).' },
      { title: 'Amit’s A* pages', url: 'https://www.redblobgames.com/pathfinding/a-star/introduction.html', why: 'The best teaching of A* on grids.' },
    ],
    reveal: {
      notes: 'Grid A* with a parent array. The teaching engine’s astar() is the spec; write your own in C.',
      python: `import heapq
def astar(start, goal, blocked, W, H):
    def h(a,b): return abs(a[0]-b[0])+abs(a[1]-b[1])
    openh = [(h(start,goal), 0, start)]
    g = {start: 0}; parent = {}
    while openh:
        _, gc, u = heapq.heappop(openh)
        if u == goal:
            path=[u]
            while u in parent:
                u = parent[u]; path.append(u)
            return path[::-1]
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            v = (u[0]+dx, u[1]+dy)
            if not (0<=v[0]<W and 0<=v[1]<H) or blocked(v): continue
            ng = gc+1
            if ng < g.get(v, 1e9):
                g[v]=ng; parent[v]=u
                heapq.heappush(openh, (ng+h(v,goal), ng, v))
    return []
`,
      c: `/* astar on a flat grid, parent[W*H], binary heap or simple scan for N<64. */
`,
      cpp: `// Same. Then funnel on the cell portals if you have time.
`,
    },
  },
  {
    id: '9.4-fsm-bt',
    act: 9,
    order: 4,
    title: 'Think: FSM, then behavior trees',
    dek: 'A four-state FSM first. Then a BT with composites, decorators, a blackboard. Think is not Act.',
    minutes: 40,
    schematicNode: 'bt',
    objectives: [
      'Ship patrol / chase / attack / search as an FSM with explicit transitions.',
      'Replace it with a BT: selector, sequence, decorator (cooldown, until-fail), leaf tasks.',
      'Blackboard holds last_seen, target, path — not globals.',
    ],
    prereqs: ['9.3-astar-navmesh'],
    body: `**FSM**: \`enum { PATROL, CHASE, ATTACK, SEARCH }\` plus a \`switch\` of transitions. Fine for four states. Explodes at seven.

**Behavior tree**: a tick returns SUCCESS / FAILURE / RUNNING. 

- **Selector**: first child that does not fail.
- **Sequence**: first child that does not succeed (all must succeed).
- **Decorator**: invert, cooldown, “while condition”.
- **Leaf**: \`MoveTo\`, \`Shoot\`, \`HasLOS\` — these *call* Sense queries and Act steering, they do not inline raycasts.

**Blackboard**: a small struct per agent (\`target_id, last_seen, path, ammo\`). The tree reads/writes it. No \`extern Player\`.

Unreal’s BT + blackboard + EQS is this with an editor. You write the runtime. The editor is printf and the AI lab overlay.

> **Failure mode.** A leaf that \`while(!arrived) steer()\` inside one tick. Leaves must be **reentrant** and use RUNNING.

> **Failure mode.** Duplicating LOS tests in every leaf. Sense writes \`bb.can_see\`; leaves read it.

Start FSM. When a transition table hurts, lift to a BT. Both can live: BT for tactics, FSM inside a leaf for reloading.`,
    pseudocode: [
      {
        title: 'BT tick',
        code: `enum Status: SUCCESS, FAILURE, RUNNING

fn selector(children, bb, dt):
    for c in children:
        s ← tick(c, bb, dt)
        if s != FAILURE: return s
    return FAILURE

fn sequence(children, bb, dt):
    for c in children:
        s ← tick(c, bb, dt)
        if s != SUCCESS: return s
    return SUCCESS
`,
      },
    ],
    checklist: [
      'FSM: four states, no hidden fifth. Transitions printed in debug.',
      'BT: selector( attack_seq, chase, search, patrol ) ticks at sim rate.',
      'Blackboard is per-enemy, no globals.',
    ],
    links: [
      { title: 'Millington — decision making', url: 'https://www.gameaipro.com/', why: 'FSM vs BT vs utility, when each wins.' },
      { title: 'Isla — Halo BT talk (GDC)', url: 'https://www.gamedeveloper.com/design/gdc-2005-proceeding-handling-complexity-in-the-halo-2-ai', why: 'Why BTs ate FSMs in shooters.' },
      { title: 'Unreal BT docs', url: 'https://docs.unrealengine.com/5.0/en-US/behavior-trees-in-unreal-engine/', why: 'Composites/decorators/services as a product. Implement a subset.' },
      { title: 'Game AI Pro — BT runtime', url: 'https://www.gameaipro.com/', why: 'Practical tick semantics, including RUNNING.' },
    ],
    reveal: {
      notes: 'A tiny BT: Node vtable or tagged union. Selector + sequence + two leaves.',
      python: `from enum import Enum
class St(Enum):
    SUCCESS=1; FAILURE=2; RUNNING=3

def selector(children):
    def tick(bb, dt):
        for c in children:
            s = c(bb, dt)
            if s != St.FAILURE: return s
        return St.FAILURE
    return tick

def sequence(children):
    def tick(bb, dt):
        for c in children:
            s = c(bb, dt)
            if s != St.SUCCESS: return s
        return St.SUCCESS
    return tick
`,
      c: `typedef enum { ST_OK, ST_FAIL, ST_RUN } Status;
typedef Status (*Tick)(void *bb, float dt);
/* selector/sequence loop children[] */
`,
      cpp: `enum class St { Ok, Fail, Run };
using Tick = St(*)(struct BB&, float);
`,
    },
  },
  {
    id: '9.5-combat-ai',
    act: 9,
    order: 5,
    title: 'Combat utility and archetypes',
    dek: 'Cover scoring, suppression, three personalities: rusher, cover, flank. Utility is a weighted sum, not an LLM.',
    minutes: 40,
    schematicNode: 'bt',
    objectives: [
      'Score cover points: hidden from player, LOS to player from peek, distance.',
      'Implement rusher / cover / flank as different utility weights and BT parameters.',
      'Fire only with LOS and a cooldown; misses are a cone, not a hacked accuracy float only.',
    ],
    prereqs: ['9.4-fsm-bt'],
    body: `Tactics is **utility** over a small set of actions: hold, peek, relocate, rush, flank. Each action gets a score from 0–1 considerations (distance, cover quality, ammo, “have I been shot”). Pick \`argmax\`, hysteresis so they do not flicker.

**Cover points**: pre-place (designer volumes) or generate at AABB corners offset by 0.8 m. Score:

- not visible from player (your LOS inverted)
- peek: a 0.4 m sidestep *would* see the player
- path length via nav
- occupancy (one enemy per point)

**Rusher**: high weight on distance-to-player (want small), low on cover. Sprint wish speed. Short attack range.

**Cover**: high on cover score. Strafe peek, longer cooldown.

**Flank**: high on “angle between player-forward and to-me”, seek a nav point off to the side.

Suppression: if shots near an enemy, add a consideration that biases relocate.

The teaching FPS already tags three colours. Your BT parameters should match that fantasy.

> **Failure mode.** Perfect aim. Hitscan from the enemy eye with no spread. Add a cone, or the player feels the AI cheats even when it does not see through walls.

> **Failure mode.** All three archetypes sharing one \`attack_range\`. Then they are palettes, not behaviours.`,
    pseudocode: [
      {
        title: 'Utility pick',
        code: `fn score_cover(e, p, c):
    hide ← 0 if can_see_from(p, c) else 1
    peek ← 1 if can_see_from(p, c+side) else 0
    dist ← 1 - clamp(pathlen(e,c)/20, 0, 1)
    return 0.5*hide + 0.3*peek + 0.2*dist

fn pick(e):
    return argmax(actions, a → dot(e.weights, considerations(a)))
`,
      },
    ],
    checklist: [
      'Three archetypes distinguishable in 30 s of play (speed, range, whether they hide).',
      'Cover enemies stop in cover, not on the player’s head.',
      'Spread on AI hitscan. Debug: draw the chosen cover point.',
    ],
    links: [
      { title: 'Mark — Architecture of a shooter AI (GDC)', url: 'https://www.gamedeveloper.com/', why: 'Utility and considerations in shipped FPS AI (search the talk title).' },
      { title: 'Game AI Pro — cover', url: 'https://www.gameaipro.com/', why: 'Generating and scoring cover.' },
      { title: 'mtrebi AI_FPS writeup', url: 'https://github.com/mtrebi/AI_FPS', why: 'Sense/think/act in a shooter, even if the code is UE4.' },
      { title: 'Killzone AI (Straatman et al.)', url: 'https://www.slideshare.net/', why: 'Tactical pathfinding with danger as cost — the next step after this lesson.' },
    ],
    reveal: {
      notes: 'Weights per archetype. Cover score. Fire with cooldown + cone.',
      python: `ARCH = {
  'rusher': {'speed': 4.2, 'range': 8, 'w_cover': 0.1, 'w_dist': 0.9, 'cd': 0.7},
  'cover':  {'speed': 2.4, 'range': 14,'w_cover': 0.8, 'w_dist': 0.2, 'cd': 1.1},
  'flank':  {'speed': 3.6, 'range': 12,'w_cover': 0.4, 'w_dist': 0.4, 'cd': 0.9},
}
def fire_dir(forward, spread, rng):
    # jitter forward by spread radians in a random axis
    return forward  # fill in with a small random rotation
`,
      c: `typedef struct { float speed, range, w_cover, w_dist, cd; } Archetype;
`,
      cpp: `struct Archetype { float speed, range, w_cover, w_dist, cd; };
`,
    },
  },
]

import type { Lesson } from '../types'

export const ACT17: Lesson[] = [
  {
    id: '17.1-layout-repair',
    act: 17,
    order: 1,
    title: 'Layout, then repair',
    dek: 'Generate walls, then flood-fill from spawn and delete unreachable pockets. Never skip repair.',
    minutes: 35,
    schematicNode: 'maps',
    labId: 'solid',
    objectives: [
      'Stamp rooms/corridors or random boxes onto a grid.',
      'Flood from player spawn; cells not reached become solid.',
      'Prove every enemy spawn is reachable (A*).',
    ],
    prereqs: ['16.6-join-in-progress'],
    body: `Academic shooter generators (Cube 2, ARENA, snappable meshes) all **repair connectivity**. A pretty map with a trapped spawn is a failed map.

Grid 32×32, 2 m cells, is enough. Digger or room+corridor. Then flood. Then place.

Track: **Match + Engine**.`,
    pseudocode: [
      {
        title: 'Repair',
        code: `open = {spawn_cell}
seen = {spawn}
while open:
    c = pop
    for n in 4-neighbors(c):
        if walkable[n] and n not in seen:
            seen.add(n); open.push(n)
for cell not in seen:
    walkable[cell] = false
`,
      },
    ],
    checklist: [
      'A random seed never yields a disconnected spawn (test 50 seeds).',
      'A* from player to each enemy spawn succeeds.',
      'Pockets filled or walled off.',
    ],
    links: [
      { title: 'Evolving interesting FPS maps (Cardamone)', url: 'https://www.um.edu.mt/library/oar/bitstream/123456789/22932/1/Evolving_Interesting_Maps_for_a_First_Person_Shoot.pdf', why: 'Drop unreachable cells.' },
      { title: 'ARENA runtime maps', url: 'http://www.comp.nus.edu.sg/~bhojan/papers/ARENA-2014.pdf', why: 'Fitness includes connectivity=1.' },
      { title: 'Snappable meshes', url: 'https://arxiv.org/pdf/2108.00056.pdf', why: 'Bake nav, spawn in largest region.' },
      { title: 'Act 9.3 A*', url: '/learn/9.3-astar-navmesh', why: 'The checker.' },
    ],
    reveal: {
      notes: 'A bitgrid + flood. 50-seed unit test.',
      python: `def repair(walk, spawn):
    seen={spawn}; q=[spawn]
    while q:
        c=q.pop()
        for n in neigh(c):
            if walk[n] and n not in seen:
                seen.add(n); q.append(n)
    return {k: (k in seen) for k in walk}
`,
      c: `/* uint8_t walk[N*N]; flood_fill(sx,sy); */
`,
      cpp: `void repair(std::vector<uint8_t>& walk, int n, int sx, int sy);
`,
    },
  },
  {
    id: '17.2-spawns-items',
    act: 17,
    order: 2,
    title: 'Spawns and items',
    dek: 'Space spawns apart. Items on the remaining walkable tiles. Fair, not random-in-a-wall.',
    minutes: 25,
    schematicNode: 'maps',
    objectives: [
      'Player spawn vs enemy spawns: min distance (e.g. 8 m).',
      'Reject tiles inside collision boxes.',
      'One pickup optional (HP). If you cannot path to it, don’t place it.',
    ],
    prereqs: ['17.1-layout-repair'],
    body: `Cachia’s two-stage Cube 2 maps: far-apart spawns, mixed near/far items. Copy the *constraints*, not the GA.

Track: **Match**.`,
    pseudocode: [
      {
        title: 'Place',
        code: `candidates = walkable cells not colliding
player = random(candidates)
enemies = greedy farthest from player and each other
`,
      },
    ],
    checklist: [
      'Never spawn inside a crate.',
      'Min spawn distance enforced.',
      'Seed replay: same map.',
    ],
    links: [
      { title: 'Multi-level evolution of shooter levels', url: 'https://cdn.aaai.org/ojs/12799/12799-52-16316-1-2-20201228.pdf', why: 'Spawn rules.' },
      { title: 'Act 17.1', url: '/learn/17.1-layout-repair', why: 'Candidates come from repair.' },
      { title: 'Act 15.5 scene JSON', url: '/learn/15.5-one-scene', why: 'Write the result here.' },
      { title: 'ARENA flags/spawns', url: 'http://www.comp.nus.edu.sg/~bhojan/papers/ARENA-2014.pdf', why: 'Fairness as distance.' },
    ],
    reveal: {
      notes: 'Greedy farthest-point sampling on the grid.',
      python: `def farthest(cands, taken):
    return max(cands, key=lambda c: min(dist(c,t) for t in taken))
`,
      c: `/* pick_spawn(walk, taken[], n_taken) */
`,
      cpp: `IVec2 farthest(const std::vector<IVec2>& cands, const std::vector<IVec2>& taken);
`,
    },
  },
  {
    id: '17.3-nav-generated',
    act: 17,
    order: 3,
    title: 'Nav on generated floors',
    dek: 'A* on the repaired grid. Bots path on the same graph you used to place them.',
    minutes: 20,
    schematicNode: 'maps',
    labId: 'fps',
    objectives: [
      'Build a grid graph from walkable cells.',
      'AI requestPath uses it (Act 9.3).',
      'If the map changes, rebuild nav — do not keep the old one.',
    ],
    prereqs: ['17.2-spawns-items'],
    body: `Recast is overkill for a 32×32 grid. Use the grid. When you add stairs later, *then* navmesh. Rebuild the graph whenever the seed changes on Restart so bots do not path through new walls.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Graph',
        code: `for cell in walkable:
    for n in 8-neighbors:
        if walkable[n]: edge(cell,n, cost)
`,
      },
    ],
    checklist: [
      'Bots reach the player on a generated map.',
      'Rebuild on Restart if the seed changed.',
      'No path → bot holds, does not NaN.',
    ],
    links: [
      { title: 'Act 9.3', url: '/learn/9.3-astar-navmesh', why: 'A*.' },
      { title: 'Red Blob Games A*', url: 'https://www.redblobgames.com/pathfinding/a-star/introduction.html', why: 'Grids.' },
      { title: 'Recast (later)', url: 'https://github.com/recastnavigation/recastnavigation', why: 'When the grid is not enough.' },
      { title: 'Act 17.1', url: '/learn/17.1-layout-repair', why: 'walkable[].' },
    ],
    reveal: {
      notes: 'Reuse astar() on the bitgrid.',
      python: `# astar(walk, start, goal) from 9.3
`,
      c: `/* nav_rebuild(walk); path = astar(...) */
`,
      cpp: `void nav_rebuild(const std::vector<uint8_t>& walk, int n);
`,
    },
  },
  {
    id: '17.4-scoreboard-stop',
    act: 17,
    order: 4,
    title: 'Scoreboard and stop',
    dek: 'Boot → menu → match → scoreboard → menu. README. Then stop adding features.',
    minutes: 30,
    schematicNode: 'maps',
    labId: 'solid',
    objectives: [
      'After WIN/DEAD: scoreboard (kills, deaths, score) then Menu.',
      'README: two tracks, keys, how to build the engine, how to play the match.',
      'Grep: no location.reload. tsc + tests green.',
    ],
    prereqs: ['17.3-nav-generated'],
    body: `Foundry as a product ends here. You have:

- A software renderer and engine (Parts I–II) you wrote.
- A playable WebGL match (Parts III–IV) that does not reload, has UI, AI fire, and (if you did 16) a fake server.

Not Unreal. Not Krunker with matchmaking. A vertical slice that **works**.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Loop',
        code: `BOOT → MENU → PLAY ⇄ PAUSE
PLAY → DEAD|WIN → SCOREBOARD → MENU
`,
      },
    ],
    checklist: [
      'A stranger finishes a match without you talking.',
      'Death: overlay, Restart, no blank tab.',
      'This lesson is the last. Mark it done.',
    ],
    links: [
      { title: 'docs/USER_GUIDE.md', url: '/docs/USER_GUIDE.md', why: 'Keys and tracks.' },
      { title: 'docs/CURRICULUM.md', url: '/docs/CURRICULUM.md', why: 'Four parts.' },
      { title: 'Mighty capstone', url: 'https://mightyprofessionalgaming.com/tutorials/capstone-3d-from-scratch.html', why: 'Every system fires once.' },
      { title: '/play', url: '/play', why: 'The match.' },
    ],
    reveal: {
      notes: 'A scoreboard struct. Print it. Stop.',
      python: `print("kills", kills, "score", score)
`,
      c: `printf("score %d\\n", score);
`,
      cpp: `std::printf("score %d\\n", score);
`,
    },
  },
]

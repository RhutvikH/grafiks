import type { Lesson } from '../types'

export const ACT16: Lesson[] = [
  {
    id: '16.1-authoritative-sim',
    act: 16,
    order: 1,
    title: 'Authoritative simulation',
    dek: 'Clients send inputs. The server (even an in-process fake) owns the state. Never “I moved here.”',
    minutes: 40,
    schematicNode: 'net',
    labId: 'solid',
    objectives: [
      'Define TickInput { buttons, mouse_dx, mouse_dy, fire, tick }.',
      'Advance world only from inputs + dt_fixed.',
      'Run a FakeServer in the same process as the first slice.',
    ],
    prereqs: ['15.5-one-scene'],
    body: `A cheat is a client that says “I am at the spawn of the enemy.” The fix is architectural: **the sim does not accept poses**. It accepts buttons.

Even one player: treat the match as server. The render interpolates. Later a real socket just replaces FakeServer::push(input).

Track: **Match + Engine theory**. Reveals are C structs, not three.js.`,
    pseudocode: [
      {
        title: 'Tick',
        code: `struct Input: tick, bits, mx, my, fire
fn server_tick(world, inputs[player_id]):
    for id, in in inputs:
        apply(world.players[id], in)
    ai_tick(world)          # same tick, server-owned
    world.tick += 1
`,
      },
    ],
    checklist: [
      'Player pose is not in the network/input struct.',
      'FakeServer.tick() is the only writer of enemy HP.',
      'Single-player still uses this path (client=server).',
    ],
    links: [
      { title: 'Source multiplayer networking', url: 'https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking', why: 'The canonical split.' },
      { title: 'Bernier — latency compensating methods', url: 'https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization', why: 'Why inputs, not poses.' },
      { title: 'Colyseus server input', url: 'https://docs.colyseus.io/netcode/server-input', why: 'Browser-shaped version.' },
      { title: 'Act 7.1 fixed step', url: '/learn/7.1-game-loop', why: 'dt is already constant.' },
    ],
    reveal: {
      notes: 'Input + FakeServer. No sockets yet.',
      python: `from dataclasses import dataclass
@dataclass
class Input:
    tick: int; bits: int; mx: float; my: float; fire: bool
class FakeServer:
    def tick(self, inputs: dict[int, Input]):
        for pid, inp in inputs.items():
            apply(self.world.players[pid], inp)
        ai_tick(self.world)
        self.world.tick += 1
`,
      c: `typedef struct { uint32_t tick, bits; float mx, my; int fire; } Input;
`,
      cpp: `struct Input { uint32_t tick=0, bits=0; float mx=0, my=0; bool fire=false; };
`,
    },
  },
  {
    id: '16.2-prediction',
    act: 16,
    order: 2,
    title: 'Client prediction',
    dek: 'Play your own inputs immediately. When the server snapshot disagrees, reconcile.',
    minutes: 35,
    schematicNode: 'net',
    objectives: [
      'Keep a ring of unacked inputs.',
      'On snapshot: set pose to server, replay unacked inputs.',
      'Never rubber-band if the prediction was correct.',
    ],
    prereqs: ['16.1-authoritative-sim'],
    body: `Without prediction, RTT/2 delay on every WASD. With it, you simulate locally, then correct. Store unacked inputs in a ring. On a snapshot, snap to the server pose and replay only newer ticks. If you predicted well, nothing visible happens.

Track: **Match + Engine**.`,
    pseudocode: [
      {
        title: 'Reconcile',
        code: `on snapshot(s):
    if s.tick <= last_acked: return
    player ← s.player
    last_acked ← s.tick
    for inp in pending where inp.tick > s.tick:
        apply(player, inp)
`,
      },
    ],
    checklist: [
      'Artificial 100 ms delay: movement still feels immediate.',
      'A server correction (bump) is visible once, then stable.',
      'Pending buffer bounded (128).',
    ],
    links: [
      { title: 'Source prediction', url: 'https://developer.valvesoftware.com/wiki/Prediction', why: 'Replay unacked.' },
      { title: 'Colyseus client prediction', url: 'https://docs.colyseus.io/netcode/client-prediction', why: 'Browser.' },
      { title: 'Gaffer — networked physics', url: 'https://gafferongames.com/post/deterministic_lockstep/', why: 'When lockstep instead.' },
      { title: 'Act 16.1', url: '/learn/16.1-authoritative-sim', why: 'The server you reconcile against.' },
    ],
    reveal: {
      notes: 'A ring buffer of Input. replay() is apply() in a loop.',
      python: `pending: list[Input] = []
def reconcile(player, snap, pending):
    player.pose = snap.pose
    for inp in pending:
        if inp.tick > snap.tick: apply(player, inp)
`,
      c: `Input pending[128]; uint32_t pend_n;
`,
      cpp: `std::array<Input,128> pending{};
`,
    },
  },
  {
    id: '16.3-interp',
    act: 16,
    order: 3,
    title: 'Remote interpolation',
    dek: 'Draw other humans ~100 ms in the past so you always have two snapshots to lerp.',
    minutes: 25,
    schematicNode: 'net',
    objectives: [
      'Buffer snapshots. Render at t_now - 0.1 s.',
      'Lerp poses; slerp yaw.',
      'Do not lerp the local player (they are predicted).',
    ],
    prereqs: ['16.2-prediction'],
    body: `If you draw the latest remote pose, a lost packet teleports them. A 100 ms buffer (two snapshots at 20 Hz, more at 64) lets you interpolate. Bots can dead-reckon if their think is deterministic; humans lerp.

Track: **Match + Engine**.`,
    pseudocode: [
      {
        title: 'Lerp',
        code: `t_draw = now - 0.1
a,b ← snapshots around t_draw
u ← (t_draw - a.t)/(b.t-a.t)
pos ← lerp(a.pos, b.pos, u)
`,
      },
    ],
    checklist: [
      'A remote dummy moving: smooth, not stepped.',
      'Local player not delayed.',
      'Buffer drop if older than 0.5 s.',
    ],
    links: [
      { title: 'Source interpolation', url: 'https://developer.valvesoftware.com/wiki/Interpolation', why: 'cl_interp 0.1.' },
      { title: 'Bernier GDC', url: 'https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization', why: 'Why 100 ms.' },
      { title: 'Colyseus recipes', url: 'https://docs.colyseus.io/netcode/recipes', why: 'reckon vs lerp.' },
      { title: 'Act 2.3 slerp', url: '/learn/2.3-rotations-quaternions', why: 'Yaw.' },
    ],
    reveal: {
      notes: 'Snapshot {t, poses[]}. Two-slot lerp.',
      python: `def lerp_pose(a, b, u):
    return {k: a[k]+(b[k]-a[k])*u for k in a}
`,
      c: `typedef struct { double t; V3 pos[8]; float yaw[8]; } Snap;
`,
      cpp: `struct Snap { double t; V3 pos[8]; float yaw[8]; };
`,
    },
  },
  {
    id: '16.4-rewind',
    act: 16,
    order: 4,
    title: 'Lag-compensated hitscan',
    dek: 'Rewind remotes to what the shooter saw, test, restore. What you see is what you hit.',
    minutes: 35,
    schematicNode: 'net',
    objectives: [
      'On fire: rewind other bodies to shooter’s view time.',
      'Ray test, apply damage, restore present poses.',
      'Clamp rewind (e.g. 250–500 ms).',
    ],
    prereqs: ['16.3-interp'],
    body: `Without rewind, you shoot at a lagged silhouette and miss on the server. Valve: Command Execution Time = server_now − latency − lerp.

Track: **Engine theory + Match fake server**.`,
    pseudocode: [
      {
        title: 'Rewind',
        code: `t_view = client_stamp   # clamped
save ← current_poses
set_poses(snapshot_at(t_view))
hit ← ray(shooter)
restore(save)
if hit: damage
`,
      },
    ],
    checklist: [
      'A dummy moving sideways: shooting the silhouette registers.',
      'Rewind > 500 ms rejected (anti-cheat / sanity).',
      'Bots use the same rewind as humans.',
    ],
    links: [
      { title: 'Bernier 2001', url: 'https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization', why: 'The paper.' },
      { title: 'Colyseus lag compensation', url: 'https://docs.colyseus.io/netcode/lag-compensation', why: 'maxRewindMs.' },
      { title: 'Source lag compensation', url: 'https://developer.valvesoftware.com/wiki/Lag_Compensation', why: 'Implementation notes.' },
      { title: 'Act 15.2 fire()', url: '/learn/15.2-tracers', why: 'The ray you rewind for.' },
    ],
    reveal: {
      notes: 'A pose history ring per entity, 32 slots.',
      python: `history = []  # (tick, poses)
def rewind_to(tick):
    return min(history, key=lambda h: abs(h[0]-tick))[1]
`,
      c: `typedef struct { uint32_t tick; V3 pos; } PoseHist;
`,
      cpp: `struct PoseHist { uint32_t tick; V3 pos; };
`,
    },
  },
  {
    id: '16.5-bots-same-sim',
    act: 16,
    order: 5,
    title: 'Bots on the same sim',
    dek: 'AI is a server-side input generator. Not a second match. Clients only display.',
    minutes: 20,
    schematicNode: 'net',
    labId: 'fps',
    objectives: [
      'AI writes Input into the same tick as humans.',
      'Clients do not run BT for remotes (display-only).',
      'Single-player is server+1 client+N bots in one process.',
    ],
    prereqs: ['16.4-rewind'],
    body: `If the client runs AI and the server runs AI, they desync. One BT, on the authority.

Track: **Both**. The current match is already this (offline server).`,
    pseudocode: [
      {
        title: 'Fill bot inputs',
        code: `for bot in bots:
    inputs[bot.id] = bt_think(bot, world)  # returns Input
server_tick(world, inputs)
`,
      },
    ],
    checklist: [
      'Grep: no tickAi on the client path in a split build.',
      'Killing a bot on server makes it vanish on client snapshot.',
      'Same fire() as 15.4.',
    ],
    links: [
      { title: 'Unreal dedicated server AI', url: 'https://docs.unrealengine.com/5.0/en-US/networking-overview-for-unreal-engine/', why: 'AIController on server.' },
      { title: 'Colyseus recipes', url: 'https://docs.colyseus.io/netcode/recipes', why: 'Bots in the room sim.' },
      { title: 'Act 9 BT', url: '/learn/9.4-fsm-bt', why: 'The think you call on the server.' },
      { title: 'Act 16.1', url: '/learn/16.1-authoritative-sim', why: 'The tick.' },
    ],
    reveal: {
      notes: 'bt_think returns Input, not a pose.',
      python: `def bt_think(bot, world) -> Input:
    return Input(tick=world.tick, bits=WISH_FORWARD, fire=can_see(bot, world.player))
`,
      c: `Input bt_think(const Enemy *e, const World *w);
`,
      cpp: `Input bt_think(const Enemy& e, const World& w);
`,
    },
  },
  {
    id: '16.6-join-in-progress',
    act: 16,
    order: 6,
    title: 'Join in progress',
    dek: 'Full snapshot on join. Optional two-tab WebSocket demo. Tick rate advertised.',
    minutes: 30,
    schematicNode: 'net',
    objectives: [
      'On join: send world blob (poses, hp, tick, dt).',
      'Client starts predicting at that dt.',
      'Optional: ws:// localhost two browsers. Not required to pass the course.',
    ],
    prereqs: ['16.5-bots-same-sim'],
    body: `Delta snapshots are an optimization. Join is a **full** snapshot. Advertise Hz so prediction matches.

A production Krunker has rooms and matchmaking. Your slice: one room, N bots, 1–2 humans, FakeServer or a 80-line ws server.

Track: **Match**.`,
    pseudocode: [
      {
        title: 'Join',
        code: `on_join(client):
    send { hz, tick, scene_id, players[], bots[] }
    client.predict_dt = 1/hz
`,
      },
    ],
    checklist: [
      'Fake join: spawn a second local view from a snapshot, it matches.',
      'README: how to run two tabs if you added ws.',
      'No “required cloud account.”',
    ],
    links: [
      { title: 'Colyseus room lifecycle', url: 'https://docs.colyseus.io/room/lifecycle', why: 'onJoin / reservation.' },
      { title: 'Source full snapshots', url: 'https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking', why: 'Signon.' },
      { title: 'WebSocket API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSocket', why: 'Optional transport.' },
      { title: 'Act 16.1', url: '/learn/16.1-authoritative-sim', why: 'The blob you send.' },
    ],
    reveal: {
      notes: 'A SnapshotBlob fwrite. WS is optional comments.',
      python: `def snapshot(world):
    return {"tick": world.tick, "hp": [p.hp for p in world.players]}
`,
      c: `/* pack_snapshot(World*, uint8_t *out, size_t *n) */
`,
      cpp: `std::vector<uint8_t> pack_snapshot(const World& w);
`,
    },
  },
]

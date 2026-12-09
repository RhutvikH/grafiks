import type { Lesson } from '../types'

export const ACT14: Lesson[] = [
  {
    id: '14.1-game-states',
    act: 14,
    order: 1,
    title: 'Game states — never reload',
    dek: 'menu / playing / paused / dead / win. Restart is a function. The document stays mounted.',
    minutes: 35,
    schematicNode: 'hud',
    labId: 'solid',
    objectives: [
      'Name five match states and the legal transitions.',
      'Implement restartMatch() that resets world without touching the window.',
      'Prove death → Restart does not change the URL or remount the course.',
    ],
    prereqs: ['13.6-ship'],
    body: `\`window.location.reload()\` is not a game over screen. It destroys the React tree, your progress store’s in-memory UI, pointer lock, and audio context. A match is a **state machine**.

\`\`\`
menu → playing ⇄ paused
playing → dead | win
dead | win → playing (restart) | menu
\`\`\`

Simulation runs **only** in \`playing\`. Rendering may continue (frozen world) so pause still shows the sector. Overlay UI is DOM (match) or software quads (your engine). Both read the same enum.

The in-app match now does this. Open Play, die, hit Restart: the address bar does not flicker. Port that pattern to C++: \`enum GameState\` in \`main\`, \`restart()\` zeros pools.

> **Failure mode.** Remounting the WebGL canvas on every restart. You hitch and leak GPU memory. Reset *entities*, keep the renderer.

Track: **Match + Engine**.`,
    pseudocode: [
      {
        title: 'States',
        code: `enum Phase: MENU, PLAY, PAUSE, DEAD, WIN
fn restart(world):
    world ← spawn(scene)
    phase ← PLAY
fn tick(dt):
    if phase == PLAY: simulate(dt)
    render()
    draw_overlay(phase)
`,
      },
    ],
    checklist: [
      'No location.reload / location.href in the match.',
      'Die, Restart, still in /play. Course header visible.',
      'Your engine: same enum, same restart function.',
    ],
    links: [
      { title: 'Gaffer — timestep', url: 'https://gafferongames.com/post/fix_your_timestep/', why: 'Sim only advances in PLAY.' },
      { title: 'Gregory — game states', url: 'https://www.gameenginebook.com/', why: 'Boot/front-end/play.' },
      { title: 'src/play/PlayArena.tsx', url: '/play', why: 'The implementation you are specifying.' },
      { title: 'Act 7.1 loop', url: '/learn/7.1-game-loop', why: 'Where simulate() already lives.' },
    ],
    reveal: {
      notes: 'A Phase enum. restart() is not abort().',
      python: `from enum import Enum
class Phase(Enum):
    MENU=1; PLAY=2; PAUSE=3; DEAD=4; WIN=5
def restart(world, scene):
    world.clear(); world.load(scene)
    return Phase.PLAY
`,
      c: `typedef enum { PH_MENU, PH_PLAY, PH_PAUSE, PH_DEAD, PH_WIN } Phase;
static void restart(World *w) { world_reset(w); }
`,
      cpp: `enum class Phase { Menu, Play, Pause, Dead, Win };
void restart(World& w, const Scene& s) { w = World::spawn(s); }
`,
    },
  },
  {
    id: '14.2-hud',
    act: 14,
    order: 2,
    title: 'HUD',
    dek: 'HP, score, crosshair, feed. Second pass, depth off. Never in the Z-buffer.',
    minutes: 25,
    schematicNode: 'hud',
    labId: 'solid',
    objectives: [
      'Draw HUD after the 3D pass with depth disabled.',
      'Crosshair at centre. HP and score in corners. A one-line feed.',
      'Damage flash is a full-screen transparent quad, not a world mesh.',
    ],
    prereqs: ['14.1-game-states'],
    body: `The match HUD is DOM. Your engine HUD is software-rasterized quads + a 5×7 font. Same data: \`hp, score, feed, ammo\`.

Crosshair is two rectangles. If it writes depth, the world eats it or it occludes enemies. **Depth off.**

Feed: last event, 2 s lifetime (“rusher down”, “you were hit”).

> **Failure mode.** Parenting the HUD to the camera in 3D at z=−0.1. Perspective-correct text is a waste and a clip bug.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'HUD pass',
        code: `disable_depth()
draw_rect(cross_v); draw_rect(cross_h)
draw_text(8,8, "HP "+hp)
draw_text(W-80,8, "SCORE "+score)
if feed.age < 2: draw_text(W/2, 24, feed.text)
enable_depth()
`,
      },
    ],
    checklist: [
      'HUD visible in PLAY only. Menu has its own overlay.',
      'Crosshair not in the depth buffer (toggle wireframe to prove).',
      'Feed shows a kill.',
    ],
    links: [
      { title: 'Act 11.5 HUD pass', url: '/learn/11.5-occlusion-holds', why: 'Depth off, already stated.' },
      { title: 'Krunker HUD (as feel, not code)', url: 'https://krunker.io/', why: 'Minimal chrome.' },
      { title: 'PlayArena overlay', url: '/play', why: 'DOM version of this lesson.' },
      { title: 'Act 8.3', url: '/learn/8.3-entities-hud', why: 'The first HUD sketch.' },
    ],
    reveal: {
      notes: 'Blit text after 3D. Match uses DOM; engine uses software glyphs.',
      python: `def hud(fb, hp, score):
    # draw_text is your 5x7 blit
    pass
`,
      c: `static void hud(FB *f, int hp, int score); /* depth already done */
`,
      cpp: `void hud(FB& fb, int hp, int score);
`,
    },
  },
  {
    id: '14.3-pause-settings',
    act: 14,
    order: 3,
    title: 'Pause and settings',
    dek: 'Esc unlocks the mouse and freezes sim. Sens, invert Y, mute persist.',
    minutes: 25,
    schematicNode: 'ui',
    labId: 'solid',
    objectives: [
      'Esc: exit pointer lock, phase=PAUSE, sim frozen.',
      'Settings: mouse sens, invert Y, mute — written to localStorage / a config file.',
      'Resume re-enters PLAY; user clicks to lock again.',
    ],
    prereqs: ['14.2-hud'],
    body: `Pointer lock and pause are coupled. Esc in the browser already drops lock; you map that to PAUSE. Do not fight the browser.

Settings are not uniforms in the vertex shader. They are a small struct loaded at boot. The match stores \`foundry-match-settings\`. Your engine stores \`config.ini\`.

Mute must silence the mixer, not skip \`play()\` calls (so cooldown still runs).

> **Failure mode.** Pausing by \`dt=0\` but still running AI that uses wall-clock \`now()\`. Use sim time.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Esc',
        code: `on Esc:
    unlock_mouse()
    if phase==PLAY: phase ← PAUSE
on Resume:
    phase ← PLAY
    # lock on next click, do not steal focus
`,
      },
    ],
    checklist: [
      'Esc from a fight: enemies freeze, overlay shows Resume.',
      'Sens change applies on the next mouse move.',
      'Mute: no beep, still take damage.',
    ],
    links: [
      { title: 'Pointer Lock API', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Pointer_Lock_API', why: 'Esc is the browser’s.' },
      { title: 'Act 13.5 config', url: '/learn/13.5-save-config', why: 'The file format.' },
      { title: 'Act 13.2 input maps', url: '/learn/13.2-input-ui', why: 'Rebind lives next to these sliders.' },
      { title: '/play settings', url: '/play', why: 'The sliders on the menu card.' },
    ],
    reveal: {
      notes: 'A Settings struct + JSON. Pause sets phase.',
      python: `import json
def load_settings(path):
    try: return json.load(open(path))
    except OSError: return {"sens":1.0,"invertY":False,"mute":False}
`,
      c: `typedef struct { float sens; int invert_y, mute; } Settings;
`,
      cpp: `struct Settings { float sens=1; bool invertY=false, mute=false; };
`,
    },
  },
  {
    id: '14.4-two-uis',
    act: 14,
    order: 4,
    title: 'DOM overlay vs software UI',
    dek: 'The match uses HTML. Your engine uses quads. Same states, two presents.',
    minutes: 20,
    schematicNode: 'ui',
    labId: 'solid',
    objectives: [
      'List what the match overlay draws vs what your engine must draw.',
      'Do not import three.js or the DOM into the engine repo.',
      'Keep one Phase enum in both.',
    ],
    prereqs: ['14.3-pause-settings'],
    body: `No confusion: **the course engine never uses the DOM**. The Foundry app may. Copy the **state diagram**, not the JSX.

Engine UI: axis-aligned quads, a baked font atlas, click tests in screen space. That is Act 13.2 made real against this menu. The match overlay is HTML because this is a browser app; your binary has no HTML.

If you ship three.js inside engine/, you have left the course. The GPU match is the feel target only.

Track: **Both**.`,
    pseudocode: [
      {
        title: 'Shared contract',
        code: `Phase, Settings, Hud { hp, score, feed }
fn overlay(phase, hud, settings)   # DOM or software
`,
      },
    ],
    checklist: [
      'README: “Match UI is DOM; engine UI is software quads.”',
      'Both support the five phases.',
      'No three.js in engine/.',
    ],
    links: [
      { title: 'docs/LABS.md', url: '/docs/LABS.md', why: 'The two-renderer rule.' },
      { title: 'Act 13.2', url: '/learn/13.2-input-ui', why: 'Rects and hits.' },
      { title: 'Dear ImGui as a model', url: 'https://github.com/ocornut/imgui', why: 'Immediate UI, not a dependency.' },
      { title: '/play', url: '/play', why: 'The DOM overlay.' },
    ],
    reveal: {
      notes: 'A comment block in ui.h. The code is the enum plus draw_menu().',
      python: `# overlay(phase) -> None  # pygame/software
`,
      c: `void ui_menu(FB *f, Settings *s);
`,
      cpp: `void ui_menu(FB& fb, Settings& s);
`,
    },
  },
]

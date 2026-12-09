import type { Lesson } from '../types'
import { PLATFORM_C, WRITE_PPM } from '../snippets'

export const ACT0: Lesson[] = [
  {
    id: '0.0-what-is-a-picture',
    act: 0,
    order: 1,
    title: 'A picture is memory',
    dek: 'A picture is not magic. It is a grid of numbers in RAM. That grid is the framebuffer.',
    minutes: 25,
    schematicNode: 'fb',
    labId: 'pixels',
    glossaryIds: ['pixel', 'framebuffer', 'rgb', 'resolution', 'ppm', 'present'],
    objectives: [
      'Explain a picture as a 2D array of RGB numbers, and name width × height as resolution.',
      'Compute the byte index of pixel (x, y) in a packed RGB or RGBA buffer.',
      'Write a tiny program that dumps a PPM file and open it.',
    ],
    prereqs: [],
    body: `If you have never thought about how a screen is built, start here. You do not need graphics experience. You need arrays.

## Beginner

Open any image. Zoom in far enough and it becomes a **grid of coloured squares**. Each square is a {{pixel}}. The whole grid is a {{framebuffer}} — “the buffer that holds one frame of picture.”

A pixel is usually three numbers: {{rgb}} (red, green, blue), each 0–255.

- (255, 0, 0) is red
- (0, 255, 0) is green
- (0, 0, 255) is blue
- (255, 255, 255) is white
- (0, 0, 0) is black

{{resolution}} is just the count: 64 wide × 64 tall is 4096 pixels. A 1920×1080 “HD” picture is the same idea with more cells. Nothing else changes.

In memory the grid is almost always **one long array**, row by row, left to right, top to bottom:

\`\`\`
index of pixel (x, y) = (y * width + x) * 3     # if 3 bytes per pixel
\`\`\`

There is no smaller drawing command. A line is a set of pixels. A triangle is a set of pixels. A 3D shooter is a set of pixels, 60 times a second.

Click the lab. The address it prints is the only addressing that exists. The computer does not “know where the pixel is” as a geometric fact — you compute an integer offset into an array.

## Your first renderer

The smallest honest renderer does this:

1. Allocate an array of bytes, width × height × 3.
2. Fill it with colours (even a solid teal).
3. Write a {{ppm}} file (a header plus those bytes).
4. Open the file. That is a picture you made.

A window comes later (lesson 0.3). A file is enough to prove you own the bytes.

{{present}} is the name for “show the array.” For now, presenting means writing a file. Later it means copying the array into a window. Same array.

## What this is not

You are not calling OpenGL. You are not using a canvas drawImage of a photo you did not generate. You own every byte.

> **Failure mode.** Starting with a game engine “just to get a window” hides the array. The whole course is about that array, then the math that decides which colour each cell should be.

## Words

- **{{pixel}}** — one cell.
- **{{framebuffer}}** — the whole grid you own.
- **{{rgb}}** — the three numbers in a cell.
- **{{resolution}}** — how many cells.
- **{{ppm}}** — a file format that is almost “print the array.”

When a later lesson says “write the framebuffer,” it means “put numbers in this array.”`,
    pseudocode: [
      {
        title: 'A picture is an array',
        code: `W ← 64
H ← 64
buf ← bytes[W * H * 3]          # packed RGB, row-major, top-left origin

fn put(x, y, r, g, b):
    i ← (y * W + x) * 3
    buf[i]   ← r
    buf[i+1] ← g
    buf[i+2] ← b

for y in 0 .. H-1:
    for x in 0 .. W-1:
        put(x, y, 0x3E, 0xE0, 0xC5)   # teal

write_ppm("hello.ppm", W, H, buf)
`,
      },
    ],
    checklist: [
      'On paper: a 4×3 image, 3 bytes/pixel. What is the index of (2, 1)? (answer: (1*4+2)*3 = 18)',
      'Write a program that emits a 64×64 PPM of a solid colour. Open it in an image viewer.',
      'Change one pixel in the middle to white. Prove you computed the offset correctly.',
    ],
    links: [
      { title: 'PPM format (Netpbm)', url: 'https://netpbm.sourceforge.net/doc/ppm.html', why: 'The file your first renderer writes. P6, then raw RGB bytes.' },
      { title: 'Computer Graphics from Scratch — Gambetta', url: 'https://gabrielgambetta.com/computer-graphics-from-scratch/', why: 'Canvas-as-array. The same mental model, language-agnostic.' },
      { title: 'Glossary: pixel, framebuffer, RGB', url: '/glossary', why: 'Short definitions you can hover in later lessons.' },
    ],
    reveal: {
      notes: 'A 64×64 solid teal PPM. This is the entire graphics stack at this moment: memory you own, written to disk.',
      python: `${WRITE_PPM}

W, H = 64, 64
buf = bytearray(W * H * 3)
for i in range(0, len(buf), 3):
    buf[i] = 0x3E
    buf[i + 1] = 0xE0
    buf[i + 2] = 0xC5
# punch a white pixel in the centre so you can see addressing
cx, cy = W // 2, H // 2
i = (cy * W + cx) * 3
buf[i:i+3] = b"\\xff\\xff\\xff"
write_ppm("foundry_0_0.ppm", W, H, bytes(buf))
print("wrote foundry_0_0.ppm")
`,
      c: `#include <stdio.h>
#include <stdint.h>

int main(void) {
  const int w = 64, h = 64;
  FILE *f = fopen("foundry_0_0.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", w, h);
  for (int y = 0; y < h; y++) {
    for (int x = 0; x < w; x++) {
      uint8_t px[3] = { 0x3E, 0xE0, 0xC5 };
      if (x == w/2 && y == h/2) { px[0] = px[1] = px[2] = 255; }
      fwrite(px, 1, 3, f);
    }
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <cstdint>
#include <fstream>
#include <vector>

int main() {
  constexpr int w = 64, h = 64;
  std::vector<std::uint8_t> rgb(static_cast<size_t>(w * h * 3), 0);
  for (size_t i = 0; i < rgb.size(); i += 3) {
    rgb[i] = 0x3E; rgb[i + 1] = 0xE0; rgb[i + 2] = 0xC5;
  }
  size_t mid = static_cast<size_t>((h/2) * w + (w/2)) * 3;
  rgb[mid] = rgb[mid+1] = rgb[mid+2] = 255;
  std::ofstream out("foundry_0_0.ppm", std::ios::binary);
  out << "P6\\n" << w << " " << h << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), rgb.size());
}
`,
    },
  },
  {
    id: '0.0b-coordinates',
    act: 0,
    order: 2,
    title: 'Coordinates, left and right, up and down',
    dek: 'A number pair is meaningless until you name the origin and the axes. Pixel space is not world space.',
    minutes: 22,
    schematicNode: 'math',
    labId: 'frames',
    glossaryIds: ['coordinate', 'origin', 'basis', 'right-handed', 'world-space'],
    objectives: [
      'Name origin and axes for pixel space (top-left, Y down) versus world space (Y up).',
      'Convert a 2D point from a simple world frame into pixel coordinates by hand.',
      'State Foundry’s 3D convention: right-handed, Y up, camera looks down −Z.',
    ],
    prereqs: ['0.0-what-is-a-picture'],
    body: `A pair of numbers is not a place until you say **where zero is** and **which way the axes point**.

## Beginner

Think of a sheet of graph paper.

- You must pick a corner (or the centre) as the {{origin}} — the point (0, 0).
- You must pick which way X increases (usually to the **right**).
- You must pick which way Y increases (**up** on a map; **down** on most images).

Those three choices are a **frame**. Later we call the three axis arrows a {{basis}}.

### Pixel space (the picture)

In Foundry’s framebuffer:

- (0, 0) is the **top-left** pixel
- X grows to the right
- Y grows **down** the screen
- Units are pixels, integers

This matches almost every image file and HTML canvas. OpenGL’s old convention was bottom-left; we will flip when we map 3D to pixels, on purpose, in Act 3.

### A tiny “world” (the room)

When we talk about a room, we want:

- Units in **metres**
- Y **up** (so jumping increases Y)
- X right, Z “forward or back”

Foundry’s 3D world is {{right-handed}}: +X right, +Y up, the camera looks down **−Z**. Write that on a sticky note. Changing it in Act 8 is how you get an inside-out world.

### The same object, two frames

A crate at world (2, 0, 0) is “two metres to the right of the world origin.” On screen it might be pixel (180, 90) this frame, because the **camera** moved. Coordinates always need a last name: world, camera, or pixel.

The lab shows a small frame you can rotate. The numbers on the axes are the basis. If they look like gibberish, remember: they are just “which way is x, y, z from here.”

> **Failure mode.** Mixing Y-down pixels with Y-up world without a flip. The cube is not “in the floor”; you negated Y twice, or zero times, instead of once.

## Why this lesson exists

Acts 2–3 are “linear algebra.” The only idea you need from this page is: **every vector is in a named frame.** The rest is how to change frames with a matrix.`,
    pseudocode: [
      {
        title: 'World (Y up) to pixels (Y down)',
        code: `# world: metres, origin at centre of a 2D “floor plan”
# screen: pixels, origin top-left

fn world_to_pixel(wx, wy, W, H, metres_per_screen):
    # wx=0, wy=0 should land near the centre of the picture
    sx ← W/2 + wx / metres_per_screen * (W/2)
    sy ← H/2 - wy / metres_per_screen * (H/2)   # minus: Y flips
    return round(sx), round(sy)
`,
      },
    ],
    checklist: [
      'Draw a 8×8 grid. Label pixel (0,0) and pixel (7,7). Which is bottom-right?',
      'On paper: world (0, 1) with the flip above, W=H=8, metres_per_screen=1. Which pixel?',
      'Write the 3D convention in a comment at the top of your future math header: right-handed, Y up, camera looks down -Z.',
    ],
    links: [
      { title: 'Scratchapixel — points, vectors, normals', url: 'https://www.scratchapixel.com/lessons/mathematics-physics-for-computer-graphics/geometry/points-vectors-and-normals.html', why: 'Frames as a picture. Read the first half; skip the renderer bits.' },
      { title: '3Blue1Brown — Essence of linear algebra', url: 'https://www.3blue1brown.com/topics/linear-algebra', why: 'Vectors as arrows. Optional if the word “basis” still feels like a class you forgot.' },
      { title: 'Glossary: origin, basis, right-handed', url: '/glossary', why: 'The words this lesson introduced.' },
    ],
    reveal: {
      notes: 'A 64×64 PPM with axes: +X red to the right, +Y green toward the top of the image (world Y up, flipped into pixel Y down). The white dot is the origin.',
      python: `${WRITE_PPM}

W = H = 64
buf = bytearray(W * H * 3)
def put(x, y, r, g, b):
    if 0 <= x < W and 0 <= y < H:
        i = (y * W + x) * 3
        buf[i:i+3] = bytes((r, g, b))
cx, cy = W // 2, H // 2
for x in range(W):
    put(x, cy, 40, 40, 48)
for y in range(H):
    put(cx, y, 40, 40, 48)
for t in range(28):
    put(cx + t, cy, 220, 60, 60)          # +X right, red
    put(cx, cy - t, 60, 200, 80)          # +Y up in world → toward top of image
put(cx, cy, 255, 255, 255)
write_ppm("foundry_0_0b.ppm", W, H, bytes(buf))
`,
      c: `#include <stdio.h>
#include <stdint.h>
int main(void) {
  const int w = 64, h = 64, cx = 32, cy = 32;
  FILE *f = fopen("foundry_0_0b.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", w, h);
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    uint8_t r = 12, g = 14, b = 18;
    if (y == cy) { r = 40; g = 40; b = 48; }
    if (x == cx) { r = 40; g = 40; b = 48; }
    if (y == cy && x >= cx && x < cx + 28) { r = 220; g = 60; b = 60; }
    if (x == cx && y <= cy && y > cy - 28) { r = 60; g = 200; b = 80; }
    if (x == cx && y == cy) { r = g = b = 255; }
    uint8_t px[3] = { r, g, b };
    fwrite(px, 1, 3, f);
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <cstdint>
#include <fstream>
#include <vector>
int main() {
  constexpr int w = 64, h = 64, cx = 32, cy = 32;
  std::vector<std::uint8_t> rgb(static_cast<size_t>(w * h * 3), 0);
  auto put = [&](int x, int y, uint8_t r, uint8_t g, uint8_t b) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    size_t i = static_cast<size_t>(y * w + x) * 3;
    rgb[i] = r; rgb[i+1] = g; rgb[i+2] = b;
  };
  for (int x = 0; x < w; x++) put(x, cy, 40, 40, 48);
  for (int y = 0; y < h; y++) put(cx, y, 40, 40, 48);
  for (int t = 0; t < 28; t++) {
    put(cx + t, cy, 220, 60, 60);
    put(cx, cy - t, 60, 200, 80);
  }
  put(cx, cy, 255, 255, 255);
  std::ofstream out("foundry_0_0b.ppm", std::ios::binary);
  out << "P6\\n" << w << " " << h << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), rgb.size());
}
`,
    },
  },
  {
    id: '0.0c-the-loop',
    act: 0,
    order: 3,
    title: 'The program that never stops',
    dek: 'A game is not a script that exits. It is input → simulate → render → present, forever, with a fixed clock.',
    minutes: 20,
    schematicNode: 'loop',
    glossaryIds: ['game-loop', 'dt', 'fixed-timestep', 'present'],
    objectives: [
      'Write the four-stage loop in your own words: input, simulate, render, present.',
      'Explain why simulation uses a fixed dt and why you clamp a hitch.',
      'Distinguish “a frame” (a picture) from “a tick” (a simulation step).',
    ],
    prereqs: ['0.0b-coordinates'],
    body: `A compiler tutorial writes a program that runs and **exits**. A game (and a renderer) is a program that **does not exit** until the player quits.

## Beginner

Every interactive program that draws is the same shape:

1. **Input** — which keys are down, how far the mouse moved, did they press Quit?
2. **Simulate** — move people, bullets, AI. Advance the world by a little time.
3. **Render** — given the world, fill the {{framebuffer}}.
4. **{{present}}** — show that array (file, window, or page).

Then go to 1. That is the {{game-loop}}.

### Time

If you say “move 5 pixels every time I draw,” a fast computer runs faster. Unfair, and physics explodes.

Instead, measure {{dt}} — **delta time**, how many seconds passed. Better: simulate in **fixed slices**, e.g. 1/120 of a second, as many times as needed to catch up. Drawing can happen as fast as it can. That is a {{fixed-timestep}}.

If the machine hitchs for half a second, do **not** simulate 0.5 s in one gulp (the player teleports through a wall). Clamp: pretend at most ~50 ms passed.

### Frame vs tick

- A **tick** is one simulation step (the world clock).
- A **frame** is one picture you presented.

They are not the same number. A slow renderer might draw 30 frames while the sim ran 120 ticks (in batches). Act 7 writes this carefully. Here you only need the words.

### What you do this week

A loop that:

- sleeps a little so you do not spin the fan at 2 kHz
- fills the framebuffer with a colour that pulses with time
- quits on a key (or after writing N PPM frames, in Python)

That is a real-time renderer. It is ugly. It is honest.

> **Failure mode.** Using wall-clock that jumps when the laptop sleeps, then wondering why the character fell through the floor. Monotonic clocks only (\`CLOCK_MONOTONIC\`, \`performance.now()\`).`,
    pseudocode: [
      {
        title: 'The only loop that matters',
        code: `t_prev ← now()
accumulator ← 0
dt_fixed ← 1/120

while window_open:
    t ← now()
    accumulator += min(t - t_prev, 0.05)   # clamp hitch
    t_prev ← t
    pump_input()
    while accumulator ≥ dt_fixed:
        simulate(world, dt_fixed)
        accumulator -= dt_fixed
    render(world)                          # fill framebuffer
    present(framebuffer)                   # blit or write
`,
      },
    ],
    checklist: [
      'Write the four words on paper: input, simulate, render, present.',
      'Python: write 30 PPM frames of a pulsing colour named frame_000.ppm … (or one file overwritten). That is a loop.',
      'C: a loop that prints tick n and sleeps 16 ms, quits after 120 ticks. No graphics yet required.',
    ],
    links: [
      { title: 'Gaffer on Games — Fix your timestep', url: 'https://gafferongames.com/post/fix_your_timestep/', why: 'The accumulator pattern. Short. Read it once now, implement it in Act 7.' },
      { title: 'Game Engine Architecture — Gregory', url: 'https://www.gameenginebook.com/', why: 'Chapter 7-ish in most editions is the loop. Skim the diagram.' },
      { title: 'Glossary: game loop, dt, tick', url: '/glossary', why: 'The words this lesson introduced.' },
    ],
    reveal: {
      notes: 'Python writes a handful of pulsed frames (a loop you can see). C prints 120 ticks at ~60 Hz. The C++ version is the same tick printer.',
      python: `import math
${WRITE_PPM}

W, H = 48, 48
for n in range(8):
    u = 0.5 + 0.5 * math.sin(n / 8 * 6.283)
    buf = bytearray(W * H * 3)
    for i in range(0, len(buf), 3):
        buf[i] = int(62 * u)
        buf[i+1] = int(224 * u)
        buf[i+2] = int(197 * u)
    write_ppm("foundry_0_0c_" + str(n).zfill(2) + ".ppm", W, H, bytes(buf))
print("wrote 8 frames")
`,
      c: `#include <stdio.h>
#include <time.h>
int main(void) {
  struct timespec sl = { .tv_nsec = 16 * 1000 * 1000 };
  for (int tick = 0; tick < 120; tick++) {
    printf("tick %d\\n", tick);
    nanosleep(&sl, NULL);
  }
  return 0;
}
`,
      cpp: `#include <chrono>
#include <iostream>
#include <thread>
int main() {
  using namespace std::chrono_literals;
  for (int tick = 0; tick < 120; tick++) {
    std::cout << "tick " << tick << "\\n";
    std::this_thread::sleep_for(16ms);
  }
}
`,
    },
  },
  {
    id: '0.0d-how-to-use-foundry',
    act: 0,
    order: 4,
    title: 'How to sit in this app',
    dek: 'Two tracks, a dock, a Done button, reveals, a glossary, and a repo that is yours. Read this once.',
    minutes: 18,
    schematicNode: 'platform',
    glossaryIds: ['software-renderer', 'webgl', 'opengl', 'gpu'],
    objectives: [
      'Name the two tracks (Engine vs Match) and what you may copy from each.',
      'Use the schematic, Done, language reveals, glossary, and sources without wrecking the pedagogy.',
      'Create a personal engine directory whose README says “no graphics APIs”.',
    ],
    prereqs: ['0.0c-the-loop'],
    body: `Foundry is three things in one tab: a **course**, a **lab**, and a **spoiler-gated reference**. You write the engine in **your** folder.

## Beginner — the two tracks (do not mix)

**1. Engine (Parts I–II, Acts 0–13)**  
A {{software-renderer}}: OpenGL’s stages as ordinary C/C++ (and Python experiments). You do **not** link {{opengl}}, Vulkan, Direct3D, Metal, WebGPU, or three.js. Windowing is a blit of bytes you own (X11 on Linux).

**2. Match (Parts III–IV, Acts 14–17, and Play)**  
A browser FPS ({{webgl}}) so you can *feel* a fast shooter: menu, pause, no page reload, visible AI fire. Copy **systems** (state machine, viewmodel parented to camera, hitscan, netcode ideas). Do **not** copy the three.js scene into \`engine/\`.

The in-app 3D views in early labs are a tiny TypeScript rasterizer or the WebGL match. They are pedagogy. They are not your deliverable.

## How a lesson is laid out

- **Centre** — prose, pictures, an interactive lab when there is one. Dotted words are glossary terms; hover them or open Glossary.
- **Left** — pipeline schematic (nodes solder teal as you complete lessons) and the act list, grouped by Part.
- **Right dock** — Objectives, Pseudocode (the spec), Build (your checklist), Reveal (hidden), Words (glossary hits).
- **Top** — Start · Glossary · Sources · Play · search (\`/\`) · help (\`?\`).

## The Done contract

1. Read the body. Failure-mode callouts are the parts that save a week.
2. Drive the lab until the picture in your head matches the pixels.
3. Implement the checklist in **your** repo. Pseudocode is the spec.
4. Only then press **I built this**. That unlocks Python / C / C++.

Python is the laboratory (PPM files). C is the systems baseline. C++20 is the competitive path (tiles, SIMD, jobs). We will not pretend CPython is a 1080p PBR engine.

You can unlock a reveal early. You can hide it again. Peeking is your business; the button exists so the default is “I tried.”

## Keyboard

- \`j\` / \`k\` — next / previous lesson
- \`d\` — mark done
- \`1\` \`2\` \`3\` — Python / C / C++ once revealed
- \`/\` — command palette (lessons, glossary, sources)
- \`?\` — this list
- Esc — close overlays. In Play, Esc **pauses**; it does not reload the page.

## Recommended engine layout

\`\`\`
engine/
  platform/   window, blit, input, clock
  math/       vec, mat4, quat
  raster/     framebuffer, triangle, texture, tiles
  scene/      transforms, mesh, camera, lights
  collide/    aabb, capsule, collide-and-slide
  ai/         perception, astar, navmesh, bt
  game/       fps, weapons, entities
\`\`\`

Compile with a C/C++ toolchain and X11 (Linux) or GDI (Windows). Python writes PPM until you present via Tk or ctypes.

## Where to go when stuck

- **Glossary** — /glossary, or the Words tab, or a dotted term.
- **Sources** — /sources, every external link in the course plus a canonical shelf.
- **docs/** in the repo — USER_GUIDE, YOUR_ENGINE (how to compile with no GL), CURRICULUM.

Next lesson (0.1) is the same map in a denser voice, then pixels and colour for real (0.2), then a window (0.3).

> **Failure mode.** Starting with GLFW + OpenGL “just to get a window” teaches you the driver, not the pipeline. Windowing is a blit of bytes you own.`,
    pseudocode: [
      {
        title: 'How you work a lesson',
        code: `read(body)
drive(lab) until mental_model == pixels
implement(checklist) in your_repo
# only then:
mark_done()
compare(reveal.python, reveal.c, reveal.cpp)   # steal structure, not a paste
`,
      },
    ],
    checklist: [
      'Create the engine directory tree. Put a README that says “no graphics APIs”.',
      'Open /glossary, search “framebuffer”, follow it back to lesson 0.0.',
      'Open /sources and star tinyrenderer + Scratchapixel for later.',
      'Play the match once (/play): menu, click-to-lock, Esc to pause, Restart — confirm the page does not reload.',
    ],
    links: [
      { title: 'docs/YOUR_ENGINE.md', url: '/docs/YOUR_ENGINE.md', why: 'How to compile on this machine with X11 and no GL.' },
      { title: 'docs/USER_GUIDE.md', url: '/docs/USER_GUIDE.md', why: 'Keyboard, progress, labs, the match.' },
      { title: 'Khronos: Rendering Pipeline Overview', url: 'https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview', why: 'The map of stages. Skim headings only; Act 3 is the close read.' },
      { title: 'tinyrenderer (ssloy)', url: 'https://github.com/ssloy/tinyrenderer', why: 'The spiritual parent of the engine track.' },
    ],
    reveal: {
      notes: 'No pixels this lesson — a README stub for your engine repo. The “reveal” is the comment you put at the top of the tree.',
      python: `# engine/README.md  (copy this text)
# Foundry engine
# No OpenGL, Vulkan, Direct3D, Metal, WebGPU, or three.js in this tree.
# Python is the laboratory (PPM). C/C++ is what we ship.
print("your engine lives in a folder you created, not in this app")
`,
      c: `/* engine/README.md lives next to this file.
   Rule: no graphics APIs in ldd output. */
#include <stdio.h>
int main(void) {
  puts("foundry engine: no libGL");
  return 0;
}
`,
      cpp: `// engine/README.md lives next to this file.
#include <iostream>
int main() {
  std::cout << "foundry engine: no libGL\\n";
}
`,
    },
  },
  {
    id: '0.1-how-foundry-works',
    act: 0,
    order: 5,
    title: 'How Foundry works',
    dek: 'The contract: you write the engine. This app is the instructor, the lab, and a spoiler-gated reference.',
    minutes: 18,
    schematicNode: 'platform',
    glossaryIds: ['software-renderer', 'opengl', 'webgl', 'pipeline', 'game-loop'],
    objectives: [
      'Know what you will have built by Act 10, and what you will not (Blender, a GPU driver).',
      'Use the pipeline schematic, Done button, and language reveals without wrecking the pedagogy.',
      'Set up a personal engine repo with the recommended layout.',
    ],
    prereqs: ['0.0d-how-to-use-foundry'],
    body: `## Beginner

If the last four lessons were new, you already have the pieces: a picture is an array (0.0), coordinates need a named frame (0.0b), a game is a loop (0.0c), and this app has two tracks (0.0d). This lesson is the same map in a denser voice — what you will *not* build, and how not to cheat the pedagogy.

You can skip the “How to sit with a lesson” section if 0.0d stuck. Do not skip the two-track split.

---

You already know how to write software. You do not yet own the path from a vertex in \(\\mathbb{R}^3\) to a byte in a framebuffer. Foundry exists to close that gap without lying to you.

## What this is

A **software implementation of the real-time graphics pipeline** — the same stages Khronos documents for OpenGL — running on the CPU. After the pipeline is correct, you wrap it in a tiny retained API (\`BindVertexBuffer\`, \`SetShader\`, \`DrawIndexed\`). That API *is* your OpenGL. You will not call \`libGL\`, Vulkan, Direct3D, Metal, or WebGPU in the engine you write.

Then you grow that renderer into an **engine**: a loop, a scene, assets, collision, a first-person controller. Then **AI from scratch**: perception, A*, a small navmesh, behavior trees. Then you **replicate the match you can already play in this app** (UI, viewmodel, tracers) and, if you want, netcode and generated maps.

There are **two tracks**. Do not mix them:

1. **Engine (Parts I–II, Acts 0–13)** — software renderer in *your* repo. No OpenGL, Vulkan, Direct3D, Metal, WebGPU, or three.js.
2. **Match (Parts III–IV, Acts 14–17, /play)** — the browser game (WebGL) so you can feel Krunker-class movement, UI that never reloads the page, visible AI fire, then multiplayer theory. Copy **systems**, not the three.js scene, into the engine.

## What this is not

- **Not Blender.** Blender is a digital content creation tool with a dependency graph, modifiers, and a half-century of UX. Act 10 includes a Scene Workshop so you feel the *shape* of an editor. We will name the remaining gap instead of pretending we closed it.
- **Not a GPU course.** After you have rasterized tiles with SIMD and a hierarchical Z-buffer, GPU vocab (wavefronts, ROPs, bindless) will read as engineering instead of magic. That is the point of Act 10.4.
- **Not a paste-from-the-app homework.** Reveals exist so you can unstick, compare, and steal structure. If you paste Act 6 C++ and walk away, you will have a binary and no intuition.

## How to sit with a lesson

1. Read the body. The failure-mode callouts are the parts a senior engineer actually needs.
2. Drive the lab until the picture in your head matches the pixels.
3. Implement the checklist in **your** repo, in the language you will ship. Pseudocode is the spec.
4. Only then press **I built this**. Python is the laboratory. C is the systems baseline. C++20 is the competitive path (tiles, SIMD, jobs). We will not pretend CPython is a 1080p PBR engine.

Keyboard: \`j\`/\`k\` lesson, \`d\` done, \`/\` search, \`?\` help.

## Recommended engine layout

\`\`\`
engine/
  platform/   window, blit, input, clock
  math/       vec, mat4, quat
  raster/     framebuffer, triangle, texture, tiles
  scene/      transforms, mesh, camera, lights
  collide/    aabb, capsule, collide-and-slide
  ai/         perception, astar, navmesh, bt
  game/       fps, weapons, entities
\`\`\`

Compile with nothing but a C/C++ toolchain and X11 (Linux) or GDI (Windows). Python writes PPM files until you present via Tk or ctypes.

> **Failure mode.** Starting with GLFW + OpenGL "just to get a window" teaches you the driver, not the pipeline. Windowing is a blit of bytes you own. Treat it as I/O.

The in-app 3D views are themselves a TypeScript software rasterizer. They are pedagogy. They are not your deliverable.`,
    pseudocode: [
      {
        title: 'The only loop that matters',
        code: `t_prev ← now()
accumulator ← 0
dt_fixed ← 1/120

while window_open:
    t ← now()
    accumulator += min(t - t_prev, 0.05)
    t_prev ← t
    pump_input()
    while accumulator ≥ dt_fixed:
        simulate(world, dt_fixed)     # physics, AI, weapons
        accumulator -= dt_fixed
    alpha ← accumulator / dt_fixed
    render(world, alpha)              # interpolation is optional until Act 8
    present(framebuffer)              # blit bytes, not glSwapBuffers
`,
      },
    ],
    checklist: [
      'Create the engine directory tree. Put a README that says "no graphics APIs".',
      'Write a program that emits a 64×64 PPM of a solid colour. Open it. That is a renderer.',
      'Decide your language for the competitive path (if unsure: C++20). Keep Python for experiments.',
    ],
    links: [
      { title: 'Khronos: Rendering Pipeline Overview', url: 'https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview', why: 'The map of stages you will implement. Read it once now, then again after Act 3.' },
      { title: 'tinyrenderer (ssloy)', url: 'https://github.com/ssloy/tinyrenderer', why: 'The canonical "no libraries" renderer. We go further (engine, SIMD, AI) but this is the spiritual parent.' },
      { title: 'Game Engine Architecture — Gregory', url: 'https://www.gameenginebook.com/', why: 'The industrial decomposition (loop, memory, scene, renderer). We follow it from Act 7.' },
      { title: 'docs/YOUR_ENGINE.md', url: '/docs/YOUR_ENGINE.md', why: 'How to compile on this machine with X11 and no GL.' },
    ],
    reveal: {
      notes: 'A 64×64 solid-colour PPM. This is the entire graphics stack: memory you own, written to disk. Compile: python3 this.py  |  cc -O2 this.c -o this',
      python: `${WRITE_PPM}

W, H = 64, 64
buf = bytearray(W * H * 3)
for i in range(0, len(buf), 3):
    buf[i] = 0x3E
    buf[i + 1] = 0xE0
    buf[i + 2] = 0xC5
write_ppm("foundry_0_1.ppm", W, H, bytes(buf))
print("wrote foundry_0_1.ppm")
`,
      c: `#include <stdio.h>
#include <stdint.h>

int main(void) {
  const int w = 64, h = 64;
  FILE *f = fopen("foundry_0_1.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", w, h);
  for (int i = 0; i < w * h; i++) {
    uint8_t px[3] = { 0x3E, 0xE0, 0xC5 };
    fwrite(px, 1, 3, f);
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <cstdint>
#include <fstream>
#include <vector>

int main() {
  constexpr int w = 64, h = 64;
  std::vector<std::uint8_t> rgb(static_cast<size_t>(w * h * 3), 0);
  for (size_t i = 0; i < rgb.size(); i += 3) {
    rgb[i] = 0x3E; rgb[i + 1] = 0xE0; rgb[i + 2] = 0xC5;
  }
  std::ofstream out("foundry_0_1.ppm", std::ios::binary);
  out << "P6\\n" << w << " " << h << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), rgb.size());
}
`,
    },
  },
  {
    id: '0.2-display-pixels-color',
    act: 0,
    order: 6,
    title: 'Display, pixels, colour',
    dek: 'Scanout, vsync, pitch, and why lighting in sRGB bytes is a bug you will otherwise spend a week on.',
    minutes: 35,
    schematicNode: 'color',
    labId: 'pixels',
    glossaryIds: ['pixel', 'framebuffer', 'pitch', 'srgb', 'linear-colour', 'vsync', 'tearing', 'double-buffering'],
    objectives: [
      'Explain the path from a framebuffer in RAM to photons, including vsync.',
      'Compute byte offset from (x, y) given width, height, and pitch.',
      'Convert sRGB bytes ↔ linear light, and know when to do each.',
    ],
    prereqs: ['0.1-how-foundry-works'],
    body: `## Beginner

You already stored a picture as an array (lesson 0.0). This lesson adds three facts that bite later:

1. **{{pitch}}** — the byte jump to the next row. Often width × 4, sometimes more so rows align. If you ignore pitch, the picture shears and looks like a 3D bug.
2. **The panel is always reading.** If you write the buffer it is scanning, you get {{tearing}}. {{double-buffering}} (two arrays, show A, draw B) plus {{vsync}} (wait for the gap between scans) is the textbook fix. A software blit can tear; that is OK for a while.
3. **{{srgb}} is not linear light.** Byte 128 is not half as bright as 255. Lighting math happens in {{linear-colour}}, then you encode sRGB for the display. Skip this and Lambert looks like mud.

Click the lab. The offset it prints is \`y * width + x\` on a packed teaching buffer. Your real framebuffer will use pitch.

---

A display is a rectangular array of colour samples refreshed at a fixed rate. Your job is to produce the next array before the previous one is scanned out.

## Framebuffer as a data structure

The obvious layout is packed row-major:

\`\`\`
offset = y * pitch + x * bytes_per_pixel
pitch  = width * bytes_per_pixel   # or more, for alignment
\`\`\`

\`pitch\` is not always \`width * 4\`. SIMD stores and some present paths want 16- or 64-byte row alignment. If you iterate \`y * width + x\` while the blit expects a padded pitch, you get a sheared image that looks like a GPU bug and is a multiply.

We store **4 bytes per pixel**, 8-bit sRGB, A unused or 255. Later: a parallel **float depth** buffer, then HDR colour as \`float\` or \`half\` before tone-map.

Click the lab. The offset it prints is the only addressing that exists. There is no "the GPU knows where the pixel is" — you will *become* that knowledge.

## Scanout and vsync

The panel (or compositor) reads the image at a steady Hz. If you write the same buffer it is reading, you get tearing: one frame's scanline mixed with the next. Double-buffering: draw into A, present A, draw into B. Vsync: wait until the scan is in vblank before flipping. On X11 with \`XPutImage\` you are racing the compositor; tearing is acceptable until Act 6. Do not "fix" it by calling OpenGL.

## Linear versus sRGB

A byte 128 is **not** half as much light as 255. sRGB encodes a gamma curve so that equal byte steps look roughly equal. Lighting, mip filtering, and blending are **linear** operations. The pipeline is:

1. Textures: sRGB bytes → linear floats when sampled.
2. Shade in linear.
3. Tone-map (Act 5) then linear → sRGB bytes for present.

If you Lambert-shade with bytes, dark areas crush and highlights blow. This is the most common first-renderer colour bug.

$$
C_{\\mathrm{lin}} =
\\begin{cases}
C_{s}/12.92 & C_{s} \\le 0.04045 \\\\
((C_{s}+0.055)/1.055)^{2.4} & \\text{otherwise}
\\end{cases}
$$

where \(C_s\) is the channel in \\([0,1]\\).

> **Failure mode.** Clearing the framebuffer to \`(0.2, 0.2, 0.2)\` as bytes \`51\` and then adding linear lighting on top. Pick a space per buffer and convert at the edges.

## Bit depth and banding

8-bit sRGB is 256 steps. Smooth gradients band. Dither (Act 5 footnote) or stay in 16-bit until present. Depth is a *separate* problem: 24-bit integer Z fights with perspective; we will use **reverse-Z** in float in Act 3.7.`,
    pseudocode: [
      {
        title: 'Addressing and sRGB',
        code: `fn offset(x, y, pitch, bpp=4) → y * pitch + x * bpp

fn srgb_to_linear(c_byte):
    cs ← c_byte / 255
    return cs/12.92               if cs ≤ 0.04045
    return ((cs+0.055)/1.055)^2.4

fn linear_to_srgb(cl):
    cl ← clamp(cl, 0, 1)
    cs ← 12.92*cl                 if cl ≤ 0.0031308
    cs ← 1.055*cl^(1/2.4) - 0.055 otherwise
    return round(cs * 255)
`,
      },
    ],
    checklist: [
      'Define Framebuffer { width, height, pitch, rgba: u8[], depth: f32[] }.',
      'Implement set_pixel, clear, write_ppm. Pitch may be > width*4; prove it with a padded dump.',
      'Implement srgb_to_linear / linear_to_srgb and unit-test 0, 128, 255.',
      'Visualize a linear gradient vs an sRGB gradient side by side in one PPM.',
    ],
    links: [
      { title: 'Scratchapixel: Color', url: 'https://www.scratchapixel.com/lessons/digital-imaging/colors/introduction.html', why: 'Colour as radiometry, not decoration.' },
      { title: 'Microsoft: sRGB', url: 'https://www.w3.org/Graphics/Color/sRGB', why: 'The transfer function you just implemented.' },
      { title: 'gpuopen: Rendering in linear', url: 'https://gpuopen.com/learn/tonemapping/', why: 'Why 8-bit lighting looks wrong, and where tone-mapping sits.' },
      { title: 'Computer Graphics from Scratch — Gambetta', url: 'https://gabrielgambetta.com/computer-graphics-from-scratch/', why: 'Canvas-as-array mental model, language-agnostic.' },
    ],
    reveal: {
      notes: 'Framebuffer + sRGB conversion + a diagnostic PPM (linear ramp vs sRGB ramp). Depth is allocated now, unused until Act 3.',
      python: `from __future__ import annotations
${WRITE_PPM}

def srgb_to_linear(c: int) -> float:
    cs = c / 255.0
    return cs / 12.92 if cs <= 0.04045 else ((cs + 0.055) / 1.055) ** 2.4

def linear_to_srgb(cl: float) -> int:
    cl = 0.0 if cl < 0.0 else 1.0 if cl > 1.0 else cl
    cs = 12.92 * cl if cl <= 0.0031308 else 1.055 * (cl ** (1 / 2.4)) - 0.055
    return int(cs * 255.0 + 0.5)

class Framebuffer:
    def __init__(self, w: int, h: int, align: int = 4):
        self.w, self.h = w, h
        self.pitch = (w * 4 + align - 1) // align * align
        self.rgba = bytearray(self.pitch * h)
        self.depth = [0.0] * (w * h)

    def set(self, x: int, y: int, r: int, g: int, b: int, a: int = 255) -> None:
        i = y * self.pitch + x * 4
        self.rgba[i:i+4] = bytes((r, g, b, a))

    def to_ppm_bytes(self) -> bytes:
        out = bytearray(self.w * self.h * 3)
        o = 0
        for y in range(self.h):
            row = y * self.pitch
            for x in range(self.w):
                i = row + x * 4
                out[o:o+3] = self.rgba[i:i+3]
                o += 3
        return bytes(out)

fb = Framebuffer(256, 64, align=16)
for x in range(256):
    u = x / 255.0
    s = linear_to_srgb(u)
    for y in range(32):
        fb.set(x, y, s, s, s)           # correctly encoded grey
        fb.set(x, y + 32, x, x, x)      # naive bytes (banded perceptual)
write_ppm("foundry_0_2.ppm", fb.w, fb.h, fb.to_ppm_bytes())
`,
      c: `#include <math.h>
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef struct { int w, h, pitch; uint8_t *rgba; float *depth; } Framebuffer;

static float srgb_to_linear(uint8_t c) {
  float cs = c / 255.f;
  return cs <= 0.04045f ? cs / 12.92f : powf((cs + 0.055f) / 1.055f, 2.4f);
}
static uint8_t linear_to_srgb(float cl) {
  if (cl < 0) cl = 0; if (cl > 1) cl = 1;
  float cs = cl <= 0.0031308f ? 12.92f * cl : 1.055f * powf(cl, 1.f/2.4f) - 0.055f;
  return (uint8_t)(cs * 255.f + 0.5f);
}
static Framebuffer fb_create(int w, int h, int align) {
  Framebuffer fb = { .w = w, .h = h };
  fb.pitch = (w * 4 + align - 1) / align * align;
  fb.rgba = calloc((size_t)fb.pitch * h, 1);
  fb.depth = calloc((size_t)w * h, sizeof(float));
  return fb;
}
int main(void) {
  Framebuffer fb = fb_create(256, 64, 16);
  for (int x = 0; x < 256; x++) {
    uint8_t s = linear_to_srgb(x / 255.f);
    for (int y = 0; y < 32; y++) {
      int i0 = y * fb.pitch + x * 4;
      fb.rgba[i0] = s; fb.rgba[i0+1] = s; fb.rgba[i0+2] = s; fb.rgba[i0+3] = 255;
      int i1 = (y + 32) * fb.pitch + x * 4;
      fb.rgba[i1] = (uint8_t)x; fb.rgba[i1+1] = (uint8_t)x; fb.rgba[i1+2] = (uint8_t)x; fb.rgba[i1+3] = 255;
    }
  }
  FILE *f = fopen("foundry_0_2.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", fb.w, fb.h);
  for (int y = 0; y < fb.h; y++)
    for (int x = 0; x < fb.w; x++)
      fwrite(fb.rgba + y * fb.pitch + x * 4, 1, 3, f);
  fclose(f);
  (void)srgb_to_linear;
  return 0;
}
`,
      cpp: `#include <cmath>
#include <cstdint>
#include <fstream>
#include <vector>

inline float srgb_to_linear(uint8_t c) {
  float cs = c / 255.f;
  return cs <= 0.04045f ? cs / 12.92f : std::pow((cs + 0.055f) / 1.055f, 2.4f);
}
inline uint8_t linear_to_srgb(float cl) {
  cl = cl < 0 ? 0 : cl > 1 ? 1 : cl;
  float cs = cl <= 0.0031308f ? 12.92f * cl : 1.055f * std::pow(cl, 1.f / 2.4f) - 0.055f;
  return static_cast<uint8_t>(cs * 255.f + 0.5f);
}

struct Framebuffer {
  int w, h, pitch;
  std::vector<uint8_t> rgba;
  std::vector<float> depth;
  Framebuffer(int w, int h, int align = 16)
      : w(w), h(h), pitch((w * 4 + align - 1) / align * align),
        rgba(static_cast<size_t>(pitch * h), 0), depth(static_cast<size_t>(w * h), 0.f) {}
  void set(int x, int y, uint8_t r, uint8_t g, uint8_t b) {
    auto i = static_cast<size_t>(y * pitch + x * 4);
    rgba[i] = r; rgba[i+1] = g; rgba[i+2] = b; rgba[i+3] = 255;
  }
};

int main() {
  Framebuffer fb(256, 64);
  for (int x = 0; x < 256; x++) {
    uint8_t s = linear_to_srgb(x / 255.f);
    for (int y = 0; y < 32; y++) {
      fb.set(x, y, s, s, s);
      fb.set(x, y + 32, static_cast<uint8_t>(x), static_cast<uint8_t>(x), static_cast<uint8_t>(x));
    }
  }
  std::ofstream out("foundry_0_2.ppm", std::ios::binary);
  out << "P6\\n" << fb.w << " " << fb.h << "\\n255\\n";
  for (int y = 0; y < fb.h; y++)
    for (int x = 0; x < fb.w; x++)
      out.write(reinterpret_cast<const char*>(fb.rgba.data() + y * fb.pitch + x * 4), 3);
}
`,
    },
  },
  {
    id: '0.3-platform-contract',
    act: 0,
    order: 7,
    title: 'The platform contract',
    dek: 'Window, blit, input, time. X11 XPutImage on Linux. Still no graphics API.',
    minutes: 40,
    schematicNode: 'platform',
    glossaryIds: ['platform', 'present', 'blit', 'x11', 'software-renderer'],
    objectives: [
      'Own a present path that copies your framebuffer to a window without a GPU API.',
      'Pump input and a monotonic clock. Quit on key.',
      'Keep platform/ isolated so raster/ never includes X11.h.',
    ],
    prereqs: ['0.2-display-pixels-color'],
    body: `## Beginner

You can fill an array and write a PPM. A game needs a **window** that updates many times a second, plus keys and a clock.

That is all the {{platform}} layer is:

- open a window
- copy your {{framebuffer}} into it ({{present}} / {{blit}})
- read keys and mouse
- read a clock that only goes forward
- shut down

On Linux, {{x11}} does this with about four calls (\`XCreateSimpleWindow\`, \`XPutImage\`, event pump, close). You do **not** call OpenGL to “get a window.” If \`ldd ./foundry\` lists libGL, you took a wrong turn.

Keep \`raster/\` free of \`X11.h\`. The rasterizer speaks bytes; the platform speaks the OS. That split is how a Win32 port stays a weekend.

---

A renderer produces an array of pixels. Something else must **present** it. That something is the operating system's window system, not OpenGL.

## The contract

\`\`\`
platform.init(w, h, title)
platform.poll() → { keys, mouse_delta, quit }
platform.present(rgba, pitch)
t = platform.time()   # monotonic seconds
platform.shutdown()
\`\`\`

Raster code speaks only this. If \`raster.c\` includes \`X11/Xlib.h\`, you have already lost the isolation that makes a later Win32 port a weekend.

## Linux / X11

Create a window, allocate a \`uint32_t\` buffer, wrap it in \`XImage\`, call \`XPutImage\` each frame. Colour order is a trap: X wants native-endian 0x00RRGGBB or BGRA depending on visual. Probe once, swizzle if needed.

MIT-SHM (\`XShmPutImage\`) avoids a copy. Optional. Wayland is a shared-memory + \`wl_surface.attach\` story; we document it, we implement X11 first because it is one file.

## What you may not do

- \`glfwCreateWindow\` + \`glfwMakeContextCurrent\` + \`glDrawPixels\` / a fullscreen triangle.
- SDL renderer with an accelerated backend.
- minifb *with* \`MINIFB_USE_OPENGL_API=ON\` (its default on some platforms). If you use minifb, force the XImage/GDI backend.

minifb-without-GL is an allowed convenience. It is not the default reveal. Own the blit.

## Time

\`CLOCK_MONOTONIC\` (Linux), \`QueryPerformanceCounter\` (Windows). Never wall-clock. Clamp frame delta (\`min(dt, 0.05)\`) or a hitch becomes a teleport in Act 8.

## Input

For now: any key quits. Act 8 adds relative mouse (\`XGrabPointer\` / raw input) and a key bitset. Do not design an "input manager" yet. A \`uint64_t key_down\` is enough.

> **Failure mode.** Busy-spinning without vsync at 2 kHz, then wondering why the laptop is on fire. Even a software present can \`nanosleep\` the remainder of a 16 ms slot until you have a compositor wait.

Compile the C reveal with:

\`\`\`
cc -O2 main.c platform_x11.c -lX11 -lm -o foundry
\`\`\`

Python may keep writing PPM until you care; ctypes X11 is in the notes as optional.`,
    pseudocode: [
      {
        title: 'Owned present',
        code: `struct Platform:
    native_window
    pixels[w*h] : u32
    running : bool

fn frame(p, fb):
    swizzle_rgba_to_native(fb.rgba, p.pixels)
    blit(p.native_window, p.pixels)     # XPutImage / StretchDIBits
    pump_events(p)
`,
      },
    ],
    checklist: [
      'platform.h with init/poll/present/time/shutdown. No X11 types leak.',
      'Linux: XCreateSimpleWindow + XPutImage of your RGBA buffer.',
      'A loop that clears a colour that pulses with time and presents at ~60 Hz (sleep the remainder).',
      'Key press sets running = 0. No graphics library in ldd output.',
    ],
    links: [
      { title: 'Xlib Programming Manual (Gettys)', url: 'https://tronche.com/gui/x/xlib/', why: 'Window, GC, XImage. You need about four calls.' },
      { title: 'minifb', url: 'https://github.com/emoon/minifb', why: 'Optional convenience. Build with OpenGL API OFF. Prefer owning XPutImage first.' },
      { title: 'docs/YOUR_ENGINE.md', url: '/docs/YOUR_ENGINE.md', why: 'Exact packages on Arch/Debian and the ldd check.' },
      { title: 'Casey Muratori — Handmade Hero platform layer', url: 'https://handmadehero.org/', why: 'The attitude: OS as a blit + input device, not a framework.' },
    ],
    reveal: {
      notes: 'C/C++ open an X11 window and blit a time-varying colour. Python still writes PPM (portable). ldd ./foundry must not list libGL. cc -O2 main.c -lX11 -lm',
      python: `import math, time
${WRITE_PPM}

W, H = 320, 180
start = time.monotonic()
# A "frame" written to disk. Swap this for ctypes/X11 when you want a window.
t = time.monotonic() - start
u = 0.5 + 0.5 * math.sin(t)
rgb = bytearray(W * H * 3)
for i in range(W * H):
    rgb[i*3] = int(62 * u)
    rgb[i*3+1] = int(224 * u)
    rgb[i*3+2] = int(197 * u)
write_ppm("foundry_0_3.ppm", W, H, bytes(rgb))
`,
      c: `${PLATFORM_C}

int main(void) {
  Platform p;
  if (platform_init(&p, 320, 180, "foundry 0.3") != 0) return 1;
  double t0 = now_sec();
  while (p.running) {
    double t = now_sec() - t0;
    float u = 0.5f + 0.5f * sinf((float)t);
    uint8_t r = (uint8_t)(62 * u), g = (uint8_t)(224 * u), b = (uint8_t)(197 * u);
    for (int i = 0; i < p.w * p.h; i++)
      p.pixels[i] = (r << 16) | (g << 8) | b;
    platform_present(&p);
    platform_poll(&p);
    struct timespec sl = { .tv_nsec = 16 * 1000 * 1000 };
    nanosleep(&sl, NULL);
  }
  platform_shutdown(&p);
  return 0;
}
`,
      cpp: `// platform_x11.cpp — same ABI as the C file in this reveal. Link -lX11.
#include <X11/Xlib.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <ctime>
#include <vector>

int main() {
  Display* dpy = XOpenDisplay(nullptr);
  if (!dpy) return 1;
  int w = 320, h = 180, screen = DefaultScreen(dpy);
  Window win = XCreateSimpleWindow(dpy, RootWindow(dpy, screen), 32, 32, w, h, 0, 0,
                                   BlackPixel(dpy, screen));
  XStoreName(dpy, win, "foundry 0.3");
  XSelectInput(dpy, win, KeyPressMask);
  XMapWindow(dpy, win);
  GC gc = XCreateGC(dpy, win, 0, nullptr);
  std::vector<std::uint32_t> px(static_cast<size_t>(w * h));
  XImage* img = XCreateImage(dpy, DefaultVisual(dpy, screen), 24, ZPixmap, 0,
                             reinterpret_cast<char*>(px.data()), w, h, 32, w * 4);
  bool running = true;
  timespec t0{}; clock_gettime(CLOCK_MONOTONIC, &t0);
  auto now = [] {
    timespec t{}; clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec + t.tv_nsec * 1e-9;
  };
  double start = now();
  while (running) {
    while (XPending(dpy)) { XEvent e; XNextEvent(dpy, &e); if (e.type == KeyPress) running = false; }
    float u = 0.5f + 0.5f * std::sin(static_cast<float>(now() - start));
    auto r = static_cast<uint32_t>(62 * u), g = static_cast<uint32_t>(224 * u), b = static_cast<uint32_t>(197 * u);
    std::fill(px.begin(), px.end(), (r << 16) | (g << 8) | b);
    XPutImage(dpy, win, gc, img, 0, 0, 0, 0, w, h);
    XFlush(dpy);
    timespec sl{.tv_nsec = 16'000'000}; nanosleep(&sl, nullptr);
  }
  img->data = nullptr; XDestroyImage(img);
  XFreeGC(dpy, gc); XDestroyWindow(dpy, win); XCloseDisplay(dpy);
}
`,
    },
  },
]

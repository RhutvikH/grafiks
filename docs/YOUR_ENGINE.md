# Your engine

Foundry does not compile your code. You keep a separate repository (or a folder beside this one) and treat each lesson’s checklist as a spec.

## Recommended tree

```
engine/
  platform/    window, blit, input, clock
  math/        vec3, mat4, quat
  raster/      framebuffer, triangle, texture, tiles, hi-z
  scene/       transforms, mesh, camera, lights
  anim/        skeleton, skinning
  collide/     aabb, capsule, collide-and-slide
  ai/          perception, astar, navmesh, bt
  game/        fps controller, weapons, entities
  main.c       or main.cpp
```

Raster code **must not** include `X11/Xlib.h`, `windows.h`, or Cocoa headers. Present is I/O.

## No graphics APIs

Forbidden in the engine you submit to yourself:

- OpenGL, GLES, GLX, WGL, EGL
- Vulkan, Direct3D, Metal, WebGPU
- GLFW/SDL used to create a GL/Vulkan context
- `SDL_Renderer` accelerated, pygame OpenGL, PyOpenGL, moderngl

Allowed:

- **X11 `XPutImage` / MIT-SHM** (Linux default)
- Win32 `StretchDIBits` / DIB section
- macOS CoreGraphics bitmap blit
- Writing **PPM / TGA / PNG** (always valid, always first)
- minifb **only** with `MINIFB_USE_OPENGL_API=OFF` (XImage/GDI). Optional convenience, not the default.

Check:

```bash
ldd ./engine | grep -Ei 'gl|vulkan|d3d'    # Linux: empty
```

## Linux (this machine)

```bash
# Arch
sudo pacman -S gcc libx11

# Debian / Ubuntu
sudo apt install build-essential libx11-dev

cc -O2 -std=c11 engine/main.c engine/platform/x11.c -lX11 -lm -o engine
c++ -O2 -std=c++20 engine/main.cpp engine/platform/x11.c -lX11 -lm -o engine
```

Wayland: a `wl_shm` pool is the analogue of `XPutImage`. Implement X11 first.

## Windows / macOS

- Windows: window class, `CreateWindowEx`, `StretchDIBits` of a 32-bit DIB. Raw input for the mouse in Act 8.
- macOS: `CGImage` from a buffer, blit into an `NSView`. Or write PPM and skip a window until you care.

## Language roles

| Language | Role |
|----------|------|
| Python 3 | Laboratory. PPM, algorithms, no numpy required (allowed later as a footnote). |
| C11 | Systems baseline. The platform layer. |
| C++20 | Competitive renderer: templates as shaders, SoA packets, `immintrin.h`, a job queue. |

Do not pretend CPython will hit 1080p PBR at 60 Hz. The course never claims that.

## Mapping reveals → files

Early lessons are standalone programs that write a PPM. From 0.3, keep `platform/` stable and **add files**. Act 6 replaces the triangle inner loop; it should not rewrite X11.

## Audio (Act 12)

Own a PCM ring buffer. Present with:

```bash
# Arch
sudo pacman -S alsa-lib
# Debian
sudo apt install libasound2-dev
```

Optional: [miniaudio](https://github.com/mackron/miniaudio) as a device convenience, like minifb-without-GL. Do not make FMOD/OpenAL the engine.

## Time and input

Monotonic clock (`CLOCK_MONOTONIC`). Clamp `dt`. A `uint64_t` key bitset is enough until Act 8. Relative mouse: `XGrabPointer` or raw input — not “GUI cursor on a menu”.

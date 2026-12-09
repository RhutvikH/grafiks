import type { Lesson } from '../types'
import { WRITE_PPM } from '../snippets'

export const ACT8: Lesson[] = [
  {
    id: '8.1-fps-camera',
    act: 8,
    order: 1,
    title: 'First-person camera',
    dek: 'Mouse-look, wish-dir movement, ground snap, step-up. Collide-and-slide is the actuator, not a physics engine.',
    minutes: 55,
    schematicNode: 'fps',
    labId: 'fps',
    objectives: [
      'Build a yaw/pitch camera from relative mouse deltas and reconstruct look, right, and up without a full scene graph.',
      'Convert WASD into a planar wish direction, accelerate, and feed the result to collide-and-slide.',
      'Ground-snap a capsule and step up a stair without a general rigid-body solver.',
    ],
    prereqs: ['7.5-cull-collision-skin'],
    body: `The camera is not a matrix you type once. It is a **character controller** that happens to own the view. Act 7 gave you collide-and-slide against AABBs and capsules. This lesson wires input into that actuator and refuses the temptation to drop in a physics engine because jumping felt hard.

Click the lab. WASD, mouse, click-to-capture. The 320×180 software rasterizer is pedagogy. Your engine does this at whatever resolution Act 6 bought you.

## Mouse-look

Store two angles, not a quaternion, until something other than a human is aiming.

- **Yaw** around world \\(+Y\\). Unbounded. Do not wrap it every frame; wrap only when you serialise.
- **Pitch** around the camera's right axis. Clamp to about \\(\\pm 1.4\\) rad. If you do not clamp, the player inverts, \`forward.y\` flips sign, and WASD feels drunk.

Relative mouse: Linux \`XGrabPointer\` / \`XI_RawMotion\`, Windows \`RID_INPUT\`, macOS CGEvent tap. The platform layer reports \`dx, dy\` in pixels. Sensitivity is a scalar, not an acceleration curve. Quake-style: \`yaw -= dx * sens; pitch -= dy * sens\`. Invert-Y is a multiply by \\(-1\\), not a second code path.

Reconstruct the basis each frame from yaw and pitch. Do **not** accumulate a rotation matrix from deltas — drift is a real bug, not a rumour.

\\[
\\hat{f} = (\\cos\\theta\\sin\\psi,\\;\\sin\\theta,\\;-\\cos\\theta\\cos\\psi),\\quad
\\hat{r} = (\\cos\\psi,\\;0,\\;\\sin\\psi)
\\]
with \\(\\psi\\) = yaw, \\(\\theta\\) = pitch. Up is \\(\\hat{r}\\times\\hat{f}\\). Eye is capsule-centre plus eye-height (\\(\\approx 0.7\\,\\mathrm{m}\\) above the origin you collide).

> **Failure mode.** Applying pitch *then* yaw with Euler matrices in the wrong order. You will get roll. FPS cameras must not roll unless the player is dead. Build the basis from angles, or use a quaternion from yaw-pitch with an explicit world-up.

## Wish direction

Keys do not set velocity. They set a **wish**. Project look and right onto the XZ plane, renormalise, then

\`\`\`
wish = look_xz * (W - S) + right_xz * (D - A)
if |wish| > 0: wish = normalise(wish) * wish_speed
\`\`\`

Air vs ground: on the ground you accelerate toward wish (Quake \`PM_Accelerate\`); in air you may only add a little lateral (air-control). Foundry's capstone does not need bunny-hopping. It needs **predictable** strafing so AI traces and your traces agree.

Integrate with the **fixed** step from lesson 0.1. Variable-dt \`pos += wish * dt\` feels fine at 60 Hz and teleports through walls at 12 Hz after a hitch. Clamp \`dt\`, then consume it in 1/120 s ticks. Render may interpolate; simulation must not.

## Ground snap

The capsule (or AABB) is slightly above the floor most frames because you integrate gravity and then collide. **Snap**: if the player was grounded last tick, trace downward a few centimetres. If you hit a walkable plane (normal · up > 0.7), pull onto it and zero vertical velocity. If you do not, you are airborne and gravity applies.

Walkable is a threshold, not a material. A 50° ramp is a wall for snapping and a slide for collide-and-slide. Pick one number, put it in a named constant, and never special-case stairs separately from ramps except for **step-up**.

## Step-up

A 20 cm kerb blocks a capsule whose radius is 30 cm. Players expect to walk up it. Algorithm:

1. Horizontal collide-and-slide as usual. If blocked *and* grounded, remember the unstuck attempt.
2. Translate up by \`step_height\` (\\(\\approx 0.3\\,\\mathrm{m}\\)).
3. Repeat the horizontal move.
4. Trace down. If the landing is walkable and the horizontal progress exceeded a few centimetres, keep it. Else revert.

This is not a NavMesh. It is a 30 cm cheat that makes crate-height geometry playable. Do not raise \`step_height\` to 1 m "so they can climb". That is a ladder.

## Collide-and-slide recap

Act 7: displace the capsule by \`vel * dt\`; find the first hit; move to the contact; project velocity onto the plane; repeat (2–3 iterations). Fauerby's ellipsoid-space version is the industrial form; an AABB with axis-separated depenetration is enough for an orthogonal arena.

Skin width: keep a millimetre of separation so the next trace does not start in solid. If you omit it, you jitter against every wall at 120 Hz and call it a collision bug.

> **Failure mode.** Solving collision in *render* interpolation space. The camera then disagrees with hitscan origin. Simulate at the capsule, place the eye, then render. One clock.

## What you are not building

A rigid-body stack. Ragdolls. Vehicles. Character controllers in Source, Quake, and every Unreal mannequin are **kinematic**: you propose a move, the world answers with a plane, you slide. The moment you feed the player to a general solver, you spend the week fighting restitution instead of shipping a gun.

The lab's \`collideAabb\` is the 2.5D cousin of this lesson — XZ circle vs AABB, Y ignored. Your engine must do Y. Gravity, jump (set \`vy = 4.5\` if grounded), snap, step. Then the weapon origin is a solved problem.`,
    pseudocode: [
      {
        title: 'Tick the controller',
        code: `fn look_basis(yaw, pitch):
    f ← (cos(pitch)*sin(yaw), sin(pitch), -cos(pitch)*cos(yaw))
    r ← (cos(yaw), 0, sin(yaw))
    return f, r, cross(r, f)

fn wish_dir(keys, f, r):
    fxz, rxz ← flatten(f), flatten(r)
    w ← fxz*(keys.W - keys.S) + rxz*(keys.D - keys.A)
    return normalise(w) * speed     if |w| > ε else 0

fn tick(p, input, world, dt):
    p.yaw   -= input.dx * sens
    p.pitch  = clamp(p.pitch - input.dy * sens, -1.4, 1.4)
    f, r, u  ← look_basis(p.yaw, p.pitch)
    wish     ← wish_dir(input.keys, f, r)
    if p.grounded: p.vel.xz = accelerate(p.vel.xz, wish, accel, dt)
    else:          p.vel.xz = accelerate(p.vel.xz, wish, air_accel, dt)
    p.vel.y  -= gravity * dt
    proposed ← p.pos + p.vel * dt
    p.pos, hit ← collide_and_slide(p.pos, proposed, p.radius, world)
    p.pos, p.grounded ← ground_snap(p.pos, world, snap_dist)
    if blocked_horiz and p.grounded:
        p.pos ← try_step_up(p, wish, world, step_height)
    p.eye ← p.pos + (0, eye_height, 0)
`,
      },
    ],
    checklist: [
      'Relative mouse → yaw/pitch. Pitch clamped. Basis rebuilt from angles every tick.',
      'WASD wish on XZ; speed independent of frame rate (fixed dt).',
      'Capsule collide-and-slide with skin width; no tunneling at 120 Hz for 8 m/s.',
      'Ground snap + 0.3 m step-up. Jump only when grounded (or with ≤ 80 ms coyote).',
      'Eye position is a derived quantity. Hitscan in 8.2 must use it.',
    ],
    links: [
      { title: 'Fauerby — Improved Collision Detection and Response', url: 'https://www.peroxide.dk/papers/collision/collision.pdf', why: 'The collide-and-slide paper. Ellipsoid space, sliding plane, three iterations.' },
      { title: 'Quake III Arena — bg_pmove.c (id Software)', url: 'https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/bg_pmove.c', why: 'Wish-dir, accelerate, ground trace. The industrial character controller.' },
      { title: 'Adrian Biagioli — Source bunnyhop', url: 'https://adrianb.io/2015/02/14/bunnyhop.html', why: 'Why air-accelerate exists, and why you should not copy it blindly.' },
      { title: 'Valve Developer Wiki — Player Entity', url: 'https://developer.valvesoftware.com/wiki/Player', why: 'Hull sizes, ducking, step. Vocabulary that maps onto your capsule.' },
      { title: 'Gambetta — Client-server game architecture', url: 'https://www.gabrielgambetta.com/client-server-game-architecture.html', why: 'Even a single-player FPS benefits from "simulate, then present".' },
      { title: 'Handmade Hero — platform layer (Muratori)', url: 'https://handmadehero.org/', why: 'Raw input and a blit. Your mouse-look lives in platform/, not raster/.' },
    ],
    reveal: {
      notes:
        'Top-down simulation of mouse-look, wish-dir, collide-and-slide, ground snap, and step-up. Python writes a PPM of the path. C/C++ are complete modules: cc -O2 this.c -lm  |  c++ -std=c++17 -O2 this.cpp -lm. No windowing required.',
      python: `from __future__ import annotations
import math
${WRITE_PPM}

walls = [(-3, -1, 3, 1), (4, 2, 7, 3)]  # (xmin,zmin,xmax,zmax)
pos = [0.0, 0.0, 8.0]
vel = [0.0, 0.0, 0.0]
yaw, pitch, grounded = math.pi, 0.0, True
R, STEP, DT, G = 0.4, 0.3, 1 / 120, 20.0
path = []

def collide_xz(p, rad):
    x, y, z = p
    for xmin, zmin, xmax, zmax in walls:
        cx = min(max(x, xmin), xmax)
        cz = min(max(z, zmin), zmax)
        dx, dz = x - cx, z - cz
        d2 = dx * dx + dz * dz
        if d2 < rad * rad and d2 > 1e-10:
            d = math.sqrt(d2)
            push = (rad - d) / d
            x += dx * push
            z += dz * push
        elif d2 <= 1e-10 and xmin <= x <= xmax and zmin <= z <= zmax:
            left, right = x - xmin, xmax - x
            back, fwd = z - zmin, zmax - z
            m = min(left, right, back, fwd)
            if m == left: x = xmin - rad
            elif m == right: x = xmax + rad
            elif m == back: z = zmin - rad
            else: z = zmax + rad
    return [x, y, z]

def basis(yaw, pitch):
    cp, sp, cy, sy = math.cos(pitch), math.sin(pitch), math.cos(yaw), math.sin(yaw)
    f = (cp * sy, sp, -cp * cy)
    r = (cy, 0.0, sy)
    return f, r

# Synthetic input: look left, walk forward, then strafe around the box.
script = []
for i in range(240):
    script.append((-0.004, 0.0, True, False, False, False))
for i in range(360):
    script.append((0.0, 0.0, True, False, False, False))
for i in range(180):
    script.append((0.0, 0.0, False, False, False, True))

for dx, dy, W, S, A, D in script:
    yaw -= dx
    pitch = max(-1.4, min(1.4, pitch - dy))
    f, r = basis(yaw, pitch)
    fxz = math.hypot(f[0], f[2]) or 1.0
    rxz = math.hypot(r[0], r[2]) or 1.0
    wx = (f[0] / fxz) * (W - S) + (r[0] / rxz) * (D - A)
    wz = (f[2] / fxz) * (W - S) + (r[2] / rxz) * (D - A)
    wl = math.hypot(wx, wz)
    speed = 5.5
    if wl > 1e-6:
        wx, wz = wx / wl * speed, wz / wl * speed
    ax = (wx - vel[0]) * 8.0 * DT
    az = (wz - vel[2]) * 8.0 * DT
    vel[0] += ax
    vel[2] += az
    vel[1] -= G * DT
    proposed = [pos[0] + vel[0] * DT, pos[1] + vel[1] * DT, pos[2] + vel[2] * DT]
    blocked = collide_xz(proposed, R)
    if abs(blocked[0] - proposed[0]) + abs(blocked[2] - proposed[2]) > 1e-4 and grounded:
        up = collide_xz([proposed[0], proposed[1] + STEP, proposed[2]], R)
        down = collide_xz([up[0], 0.0, up[2]], R)
        if math.hypot(down[0] - pos[0], down[2] - pos[2]) > 0.02:
            blocked = down
    pos = blocked
    if pos[1] <= 0.0:
        pos[1] = 0.0
        vel[1] = 0.0
        grounded = True
    else:
        grounded = False
    path.append((pos[0], pos[2]))

W, H, Scl, origin = 256, 256, 8.0, 16.0
rgb = bytearray(W * H * 3)
def put(x, z, col):
    u = int((x + origin) * Scl)
    v = int((z + origin) * Scl)
    if 0 <= u < W and 0 <= v < H:
        i = (v * W + u) * 3
        rgb[i:i+3] = bytes(col)
for xmin, zmin, xmax, zmax in walls:
    x = xmin
    while x <= xmax:
        z = zmin
        while z <= zmax:
            put(x, z, (40, 48, 58))
            z += 0.05
        x += 0.05
for x, z in path:
    put(x, z, (62, 224, 197))
put(path[-1][0], path[-1][1], (255, 80, 60))
write_ppm("foundry_8_1.ppm", W, H, bytes(rgb))
print("wrote foundry_8_1.ppm", "end", pos)
`,
      c: `#include <math.h>
#include <stdio.h>
#include <string.h>

typedef struct { float x, y, z; } V3;
typedef struct { float xmin, zmin, xmax, zmax; } Wall;
typedef struct {
  V3 pos, vel;
  float yaw, pitch, radius, eye_h;
  int grounded;
} Player;

static V3 add(V3 a, V3 b) { return (V3){a.x+b.x, a.y+b.y, a.z+b.z}; }
static V3 scale(V3 a, float s) { return (V3){a.x*s, a.y*s, a.z*s}; }
static float clamp(float v, float lo, float hi) { return v < lo ? lo : v > hi ? hi : v; }

static V3 collide_xz(V3 p, float rad, const Wall *w, int n) {
  for (int i = 0; i < n; i++) {
    float cx = fminf(fmaxf(p.x, w[i].xmin), w[i].xmax);
    float cz = fminf(fmaxf(p.z, w[i].zmin), w[i].zmax);
    float dx = p.x - cx, dz = p.z - cz, d2 = dx*dx + dz*dz;
    if (d2 < rad*rad && d2 > 1e-8f) {
      float d = sqrtf(d2), push = (rad - d) / d;
      p.x += dx * push; p.z += dz * push;
    } else if (d2 <= 1e-8f && p.x >= w[i].xmin && p.x <= w[i].xmax &&
               p.z >= w[i].zmin && p.z <= w[i].zmax) {
      float left = p.x - w[i].xmin, right = w[i].xmax - p.x;
      float back = p.z - w[i].zmin, fwd = w[i].zmax - p.z;
      float m = fminf(fminf(left, right), fminf(back, fwd));
      if (m == left) p.x = w[i].xmin - rad;
      else if (m == right) p.x = w[i].xmax + rad;
      else if (m == back) p.z = w[i].zmin - rad;
      else p.z = w[i].zmax + rad;
    }
  }
  return p;
}

static void basis(float yaw, float pitch, V3 *f, V3 *r) {
  float cp = cosf(pitch), sp = sinf(pitch), cy = cosf(yaw), sy = sinf(yaw);
  *f = (V3){cp * sy, sp, -cp * cy};
  *r = (V3){cy, 0, sy};
}

static void tick(Player *p, float dx, float dy, int W, int S, int A, int D,
                 const Wall *walls, int nw, float dt) {
  p->yaw -= dx;
  p->pitch = clamp(p->pitch - dy, -1.4f, 1.4f);
  V3 f, r; basis(p->yaw, p->pitch, &f, &r);
  float fxz = hypotf(f.x, f.z), rxz = hypotf(r.x, r.z);
  if (fxz < 1e-6f) fxz = 1;
  if (rxz < 1e-6f) rxz = 1;
  V3 wish = {(f.x/fxz)*(W-S) + (r.x/rxz)*(D-A), 0,
             (f.z/fxz)*(W-S) + (r.z/rxz)*(D-A)};
  float wl = hypotf(wish.x, wish.z), speed = 5.5f;
  if (wl > 1e-6f) { wish.x = wish.x/wl*speed; wish.z = wish.z/wl*speed; }
  p->vel.x += (wish.x - p->vel.x) * 8.f * dt;
  p->vel.z += (wish.z - p->vel.z) * 8.f * dt;
  p->vel.y -= 20.f * dt;
  V3 proposed = add(p->pos, scale(p->vel, dt));
  V3 blocked = collide_xz(proposed, p->radius, walls, nw);
  if (p->grounded &&
      fabsf(blocked.x - proposed.x) + fabsf(blocked.z - proposed.z) > 1e-4f) {
    V3 up = proposed; up.y += 0.3f;
    up = collide_xz(up, p->radius, walls, nw);
    V3 down = up; down.y = 0;
    down = collide_xz(down, p->radius, walls, nw);
    if (hypotf(down.x - p->pos.x, down.z - p->pos.z) > 0.02f) blocked = down;
  }
  p->pos = blocked;
  if (p->pos.y <= 0) { p->pos.y = 0; p->vel.y = 0; p->grounded = 1; }
  else p->grounded = 0;
}

int main(void) {
  Wall walls[] = {{-3,-1,3,1},{4,2,7,3}};
  Player p = {.pos={0,0,8}, .vel={0,0,0}, .yaw=(float)M_PI, .pitch=0,
              .radius=0.4f, .eye_h=1.6f, .grounded=1};
  for (int i = 0; i < 240; i++) tick(&p, -0.004f, 0, 1, 0, 0, 0, walls, 2, 1.f/120);
  for (int i = 0; i < 360; i++) tick(&p, 0, 0, 1, 0, 0, 0, walls, 2, 1.f/120);
  for (int i = 0; i < 180; i++) tick(&p, 0, 0, 0, 0, 0, 1, walls, 2, 1.f/120);
  printf("pos (%.2f, %.2f, %.2f) yaw %.2f grounded %d eye_y %.2f\\n",
         p.pos.x, p.pos.y, p.pos.z, p.yaw, p.grounded, p.pos.y + p.eye_h);
  return 0;
}
`,
      cpp: `#include <cmath>
#include <cstdint>
#include <iostream>
#include <vector>

struct V3 { float x{}, y{}, z{}; };
struct Wall { float xmin, zmin, xmax, zmax; };
struct Player {
  V3 pos, vel;
  float yaw{0}, pitch{0}, radius{0.4f}, eye_h{1.6f};
  bool grounded{true};
};

static V3 operator+(V3 a, V3 b) { return {a.x+b.x, a.y+b.y, a.z+b.z}; }
static V3 operator*(V3 a, float s) { return {a.x*s, a.y*s, a.z*s}; }

static V3 collide_xz(V3 p, float rad, const std::vector<Wall>& walls) {
  for (const auto& w : walls) {
    float cx = std::min(std::max(p.x, w.xmin), w.xmax);
    float cz = std::min(std::max(p.z, w.zmin), w.zmax);
    float dx = p.x - cx, dz = p.z - cz, d2 = dx*dx + dz*dz;
    if (d2 < rad*rad && d2 > 1e-8f) {
      float d = std::sqrt(d2), push = (rad - d) / d;
      p.x += dx * push; p.z += dz * push;
    } else if (d2 <= 1e-8f && p.x >= w.xmin && p.x <= w.xmax &&
               p.z >= w.zmin && p.z <= w.zmax) {
      float left = p.x - w.xmin, right = w.xmax - p.x;
      float back = p.z - w.zmin, fwd = w.zmax - p.z;
      float m = std::min(std::min(left, right), std::min(back, fwd));
      if (m == left) p.x = w.xmin - rad;
      else if (m == right) p.x = w.xmax + rad;
      else if (m == back) p.z = w.zmin - rad;
      else p.z = w.zmax + rad;
    }
  }
  return p;
}

struct Basis { V3 f, r; };
static Basis look_basis(float yaw, float pitch) {
  float cp = std::cos(pitch), sp = std::sin(pitch), cy = std::cos(yaw), sy = std::sin(yaw);
  return {{cp*sy, sp, -cp*cy}, {cy, 0, sy}};
}

static void tick(Player& p, float dx, float dy, bool W, bool S, bool A, bool D,
                 const std::vector<Wall>& walls, float dt) {
  p.yaw -= dx;
  p.pitch = std::clamp(p.pitch - dy, -1.4f, 1.4f);
  auto [f, r] = look_basis(p.yaw, p.pitch);
  float fxz = std::hypot(f.x, f.z), rxz = std::hypot(r.x, r.z);
  if (fxz < 1e-6f) fxz = 1;
  if (rxz < 1e-6f) rxz = 1;
  V3 wish{(f.x/fxz)*((int)W-(int)S) + (r.x/rxz)*((int)D-(int)A), 0,
          (f.z/fxz)*((int)W-(int)S) + (r.z/rxz)*((int)D-(int)A)};
  float wl = std::hypot(wish.x, wish.z), speed = 5.5f;
  if (wl > 1e-6f) { wish.x = wish.x/wl*speed; wish.z = wish.z/wl*speed; }
  p.vel.x += (wish.x - p.vel.x) * 8.f * dt;
  p.vel.z += (wish.z - p.vel.z) * 8.f * dt;
  p.vel.y -= 20.f * dt;
  V3 proposed = p.pos + p.vel * dt;
  V3 blocked = collide_xz(proposed, p.radius, walls);
  if (p.grounded &&
      std::fabs(blocked.x - proposed.x) + std::fabs(blocked.z - proposed.z) > 1e-4f) {
    V3 up = proposed; up.y += 0.3f;
    up = collide_xz(up, p.radius, walls);
    V3 down = up; down.y = 0;
    down = collide_xz(down, p.radius, walls);
    if (std::hypot(down.x - p.pos.x, down.z - p.pos.z) > 0.02f) blocked = down;
  }
  p.pos = blocked;
  if (p.pos.y <= 0) { p.pos.y = 0; p.vel.y = 0; p.grounded = true; }
  else p.grounded = false;
}

int main() {
  std::vector<Wall> walls{{-3,-1,3,1},{4,2,7,3}};
  Player p; p.pos = {0, 0, 8}; p.yaw = static_cast<float>(M_PI);
  for (int i = 0; i < 240; i++) tick(p, -0.004f, 0, true, false, false, false, walls, 1.f/120);
  for (int i = 0; i < 360; i++) tick(p, 0, 0, true, false, false, false, walls, 1.f/120);
  for (int i = 0; i < 180; i++) tick(p, 0, 0, false, false, false, true, walls, 1.f/120);
  std::cout << "pos (" << p.pos.x << ", " << p.pos.y << ", " << p.pos.z
            << ") yaw " << p.yaw << " grounded " << p.grounded
            << " eye_y " << p.pos.y + p.eye_h << "\\n";
}
`,
    },
  },
  {
    id: '8.2-weapons',
    act: 8,
    order: 2,
    title: 'Hitscan, projectiles, traces',
    dek: 'A gun is a query against the same collision world the player slides on. Damage and impulse are the payload.',
    minutes: 50,
    schematicNode: 'combat',
    objectives: [
      'Trace a ray against AABBs and capsules; return the nearest hit with normal and entity id.',
      'Distinguish hitscan (instant ray) from projectile (swept sphere with lifetime).',
      'Apply damage and an impulse the character controller will actually feel.',
    ],
    prereqs: ['8.1-fps-camera'],
    body: `A weapon is not a mesh with a muzzle flash. It is a **query** plus a **payload**. The query is a trace against the same primitives Act 7 already uses. The payload is damage, an optional impulse, and a noise event Act 9 will hear.

## Hitscan

On fire: origin = eye, direction = look. Intersect the ray with every relevant collider. Keep the smallest \\(t > \\varepsilon\\). \\(\\varepsilon\\) is a few centimetres so you do not hit the shooter's own capsule.

Ray–AABB is slabs: for each axis, compute entry/exit t, keep the overlapping interval. Ray–capsule is ray–sphere on the two end-caps plus ray–(infinite cylinder) clamped to the segment. You implemented ray–triangle in Act 3 if you went there; **do not** trace against render meshes for gameplay. Render meshes have 2k triangles and a different frame of reference. Gameplay colliders are 1–3 primitives per actor.

Hitscan is correct for bullets that the player should never see in flight: rifle, pistol, rail. Hitscan is a **lie** for rockets, grenades, plasma. Those have a travel time the victim can dodge, and they need a swept volume so they do not tunnel through a 20 cm wall at 40 m/s.

## Projectile

Spawn an entity: position, velocity, radius, life, owner-id. Each sim tick:

1. \`next = pos + vel * dt\`
2. Swept-sphere (or ray if radius is tiny) from \`pos\` to \`next\`
3. On hit: payload, then destroy (or bounce, if you are writing a grenade)
4. Else: \`pos = next\`, \`life -= dt\`, destroy if \`life <= 0\` or left the world AABB

Tunneling: if \`|vel| * dt > wall_thickness\`, a point sample misses. Either subdivide the step (\`n = ceil(|d| / radius)\`) or use a true swept test. The lab's bullets are Euler-integrated points; they will skip a thin wall at low frame rate. Your engine should not.

Owner-ignore: the first 80 ms, skip the shooter's collider. Otherwise the rocket explodes in your teeth. This is not "friendly fire off". It is a spawn offset.

## Damage and impulse

\`hp -= damage\`. When \`hp <= 0\`, mark dead, stop traces against the capsule, start a timer to remove the corpse. Do not shuffle the entity array while traces are in flight — use a generation index (8.3).

Impulse: \`vel += normalise(hit_dir) * k / mass\`. The **player** is kinematic. Adding to \`player.vel\` works if the controller consumes velocity. Adding to an AI agent's steering velocity works if Think does not overwrite it the same frame. Adding to a static wall does nothing; spawn a decal instead.

Headshot is a second collider: a smaller sphere at eye height. Trace against the body capsule first, then the head if you want the 2× multiplier. Do not raycast the render skull.

## Spread, rate, recoil

Fire-rate is a cooldown on the weapon, not a debounce on the mouse. Spread is a small random offset in the look basis, reduced while grounded and still. Recoil is a pitch punch that decays — it goes through the same mouse-look integrator, which is why 8.1 rebuilt the basis from angles. If you had been accumulating matrices, recoil would have introduced roll.

> **Failure mode.** Tracing in view space, or against the interpolated render pose. Hitscan origin is the **simulated** eye. If the renderer interpolates between ticks, the bullet still leaves from tick n. Otherwise you get "I was on target and missed" videos, and they will be correct.

> **Failure mode.** Using the depth buffer as a hitscan. Depth is a 320×180 teaching image in this app and a tiled software buffer in yours. It has no entity ids, no capsules, and a different time. Gameplay traces the collision world.

## Traces as a service

Export one function:

\`\`\`
Hit trace(origin, dir, tmin, tmax, mask, ignore_id)
\`\`\`

\`mask\` selects world-static, body, projectile, trigger. AI sight (9.1) will call this with a different mask than a shotgun. If you special-case "the gun ray" and "the vision ray", you will fix a bug in one and not the other.

The in-app \`hitscan\` is a point-vs-sphere cheat. Replace it. AABB and capsule, nearest t, normal, entity id. Then 8.3 can draw a tracer as a 2D line because you already know both endpoints.`,
    pseudocode: [
      {
        title: 'Trace and fire',
        code: `struct Hit: t, pos, normal, entity_id, kind   # none | static | body | head

fn ray_aabb(o, d, min, max) → t_enter, t_exit | miss
fn ray_capsule(o, d, a, b, radius) → t, normal | miss

fn trace(o, d, tmin, tmax, mask, ignore):
    best ← miss
    for collider in world where collider.mask ∩ mask and id ≠ ignore:
        h ← intersect(o, d, collider)
        if h and tmin < h.t < tmax and h.t < best.t: best ← h
    return best

fn fire_hitscan(wpn, shooter):
    if wpn.cooldown > 0: return
    dir ← spread(look(shooter), wpn.spread)
    h ← trace(shooter.eye, dir, 0.05, wpn.range, BODY|STATIC, shooter.id)
    if h.kind is body or head:
        apply_damage(h.entity_id, wpn.dmg * (2 if head else 1))
        apply_impulse(h.entity_id, dir * wpn.impulse)
    wpn.cooldown ← wpn.refire

fn tick_projectile(b, dt):
    h ← trace(b.pos, normalise(b.vel), 0, |b.vel|*dt, BODY|STATIC, b.owner)
    if h: explode(h); destroy(b)
    else: b.pos += b.vel*dt; b.life -= dt
`,
      },
    ],
    checklist: [
      'trace() against AABB slabs and capsules; unit-test a known miss, a grazing hit, and a start-in-solid.',
      'Hitscan rifle: cooldown, spread, ignore self, damage by collider kind.',
      'Projectile: swept step or substeps, lifetime, explode on static or body.',
      'Impulse writes velocity the controller reads next tick. Dead entities drop out of the trace list.',
    ],
    links: [
      { title: 'Scratchapixel — Ray–box intersection', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/minimal-ray-tracer-rendering-simple-shapes/ray-box-intersection.html', why: 'The slab method you will type. Read the image, then write the test.' },
      { title: 'Inigo Quilez — intersectors', url: 'https://iquilezles.org/articles/intersectors/', why: 'Ray–sphere, ray–capsule, ray–cylinder. Copy the math, not a shadertoy.' },
      { title: 'Real-Time Rendering — intersection table', url: 'https://www.realtimerendering.com/intersections.html', why: 'Which primitive pairs have closed forms. Stay on that list.' },
      { title: 'Valve Wiki — Hitscan', url: 'https://developer.valvesoftware.com/wiki/Hitscan', why: 'What the word means in a shipped FPS, including the lag-compensation caveat.' },
      { title: 'Fauerby collision paper (again)', url: 'https://www.peroxide.dk/papers/collision/collision.pdf', why: 'Swept ellipsoid is the projectile you want if radius > 0.' },
      { title: 'id Software — Quake III weapons (g_weapon.c)', url: 'https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_weapon.c', why: 'Bullet, pellet, missile. Notice they all call the same trace.' },
    ],
    reveal: {
      notes:
        'Logic-only traces: ray–AABB slabs, ray–capsule, hitscan damage, Euler projectile with substeps. Python prints events. C/C++ are complete modules (cc -O2 this.c -lm).',
      python: `from __future__ import annotations
import math

def ray_aabb(o, d, mn, mx, tmin=0.0, tmax=1e9):
    t0, t1 = tmin, tmax
    for i in range(3):
        if abs(d[i]) < 1e-12:
            if o[i] < mn[i] or o[i] > mx[i]:
                return None
            continue
        inv = 1.0 / d[i]
        ta, tb = (mn[i] - o[i]) * inv, (mx[i] - o[i]) * inv
        if ta > tb:
            ta, tb = tb, ta
        t0, t1 = max(t0, ta), min(t1, tb)
        if t1 < t0:
            return None
    return t0

def ray_sphere(o, d, c, r):
    oc = (o[0]-c[0], o[1]-c[1], o[2]-c[2])
    b = oc[0]*d[0] + oc[1]*d[1] + oc[2]*d[2]
    disc = b*b - (oc[0]**2+oc[1]**2+oc[2]**2) + r*r
    if disc < 0:
        return None
    s = math.sqrt(disc)
    t = -b - s
    return t if t > 1e-4 else ( -b + s if -b + s > 1e-4 else None)

def ray_capsule(o, d, a, b, r):
    # end caps + finite cylinder along ba
    ba = (b[0]-a[0], b[1]-a[1], b[2]-a[2])
    oa = (o[0]-a[0], o[1]-a[1], o[2]-a[2])
    baba = ba[0]**2+ba[1]**2+ba[2]**2
    bard = ba[0]*d[0]+ba[1]*d[1]+ba[2]*d[2]
    baoa = ba[0]*oa[0]+ba[1]*oa[1]+ba[2]*oa[2]
    rdo = d[0]*oa[0]+d[1]*oa[1]+d[2]*oa[2]
    a2 = baba - bard*bard
    b2 = baba*rdo - baoa*bard
    c2 = baba*(oa[0]**2+oa[1]**2+oa[2]**2 - r*r) - baoa*baoa
    disc = b2*b2 - a2*c2
    best = None
    if abs(a2) > 1e-12 and disc >= 0:
        t = (-b2 - math.sqrt(disc)) / a2
        y = baoa + t*bard
        if 0 < y < baba and t > 1e-4:
            best = t
    for cap in (a, b):
        t = ray_sphere(o, d, cap, r)
        if t is not None and (best is None or t < best):
            best = t
    return best

bodies = [
    {"id": 1, "kind": "body", "capsule": ((2, 0.0, -4), (2, 1.4, -4), 0.35), "hp": 80},
    {"id": 1, "kind": "head", "capsule": ((2, 1.45, -4), (2, 1.7, -4), 0.16), "hp": 80},
]
wall = {"mn": (-1, 0, -2), "mx": (1, 2, -1)}

def trace(o, d, ignore=None, tmax=80.0):
    best, who = tmax, None
    t = ray_aabb(o, d, wall["mn"], wall["mx"])
    if t is not None and 0.05 < t < best:
        best, who = t, ("static", None, "static")
    for b in bodies:
        if ignore is not None and b["id"] == ignore:
            continue
        t = ray_capsule(o, d, *b["capsule"])
        if t is not None and 0.05 < t < best:
            best, who = t, (b["kind"], b, "body")
    return best, who

eye, look = (0.0, 1.6, 0.0), (0.0, 0.0, -1.0)
t, hit = trace(eye, look)
print("hitscan t", round(t, 3), "hit", None if hit is None else hit[0])
# projectile substeps toward the body, offset so we miss the wall
p, v, dt = [0.2, 1.2, 0.0], [8.0, 0.4, -18.0], 1/60
for i in range(40):
    speed = math.sqrt(v[0]**2+v[1]**2+v[2]**2)
    d = (v[0]/speed, v[1]/speed, v[2]/speed)
    t, hit = trace(tuple(p), d, ignore=0, tmax=speed*dt)
    if hit is not None and t < speed*dt:
        print("projectile hit", hit[0], "at step", i, "t", round(t, 3))
        if hit[1] is not None:
            hit[1]["hp"] -= 40
            print("hp now", hit[1]["hp"])
        break
    p = [p[j] + v[j]*dt for j in range(3)]
else:
    print("projectile missed", p)
`,
      c: `#include <math.h>
#include <stdio.h>

typedef struct { float x, y, z; } V3;
typedef struct { V3 mn, mx; } AABB;
typedef struct { V3 a, b; float r; int id; int is_head; float *hp; } Capsule;

static float dot(V3 a, V3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static V3 sub(V3 a, V3 b) { return (V3){a.x-b.x, a.y-b.y, a.z-b.z}; }

static int ray_aabb(V3 o, V3 d, AABB b, float tmin, float tmax, float *t) {
  float t0 = tmin, t1 = tmax;
  float *o3 = &o.x, *d3 = &d.x, *mn = &b.mn.x, *mx = &b.mx.x;
  for (int i = 0; i < 3; i++) {
    if (fabsf(d3[i]) < 1e-8f) {
      if (o3[i] < mn[i] || o3[i] > mx[i]) return 0;
      continue;
    }
    float inv = 1.f / d3[i];
    float ta = (mn[i] - o3[i]) * inv, tb = (mx[i] - o3[i]) * inv;
    if (ta > tb) { float tmp = ta; ta = tb; tb = tmp; }
    if (ta > t0) t0 = ta;
    if (tb < t1) t1 = tb;
    if (t1 < t0) return 0;
  }
  *t = t0; return 1;
}

static int ray_sphere(V3 o, V3 d, V3 c, float r, float *t) {
  V3 oc = sub(o, c);
  float b = dot(oc, d), disc = b*b - dot(oc, oc) + r*r;
  if (disc < 0) return 0;
  float s = sqrtf(disc), t0 = -b - s, t1 = -b + s;
  if (t0 > 1e-4f) { *t = t0; return 1; }
  if (t1 > 1e-4f) { *t = t1; return 1; }
  return 0;
}

static int ray_capsule(V3 o, V3 d, Capsule cap, float *t_out) {
  V3 ba = sub(cap.b, cap.a), oa = sub(o, cap.a);
  float baba = dot(ba, ba), bard = dot(ba, d), baoa = dot(ba, oa), rdoa = dot(d, oa);
  float A = baba - bard*bard, B = baba*rdoa - baoa*bard;
  float C = baba*(dot(oa, oa) - cap.r*cap.r) - baoa*baoa;
  float best = 1e9f; int hit = 0;
  float disc = B*B - A*C;
  if (fabsf(A) > 1e-8f && disc >= 0) {
    float t = (-B - sqrtf(disc)) / A, y = baoa + t*bard;
    if (t > 1e-4f && y > 0 && y < baba) { best = t; hit = 1; }
  }
  float t;
  if (ray_sphere(o, d, cap.a, cap.r, &t) && t < best) { best = t; hit = 1; }
  if (ray_sphere(o, d, cap.b, cap.r, &t) && t < best) { best = t; hit = 1; }
  if (hit) *t_out = best;
  return hit;
}

typedef struct { float t; int id; int head; int stat; } Hit;

static Hit trace(V3 o, V3 d, AABB wall, Capsule *caps, int n, int ignore, float tmax) {
  Hit h = {.t = tmax, .id = -1, .head = 0, .stat = 0};
  float t;
  if (ray_aabb(o, d, wall, 0.05f, h.t, &t) && t < h.t) { h.t = t; h.stat = 1; h.id = -1; }
  for (int i = 0; i < n; i++) {
    if (caps[i].id == ignore) continue;
    if (ray_capsule(o, d, caps[i], &t) && t > 0.05f && t < h.t) {
      h.t = t; h.id = caps[i].id; h.head = caps[i].is_head; h.stat = 0;
    }
  }
  return h;
}

int main(void) {
  float hp = 80.f;
  AABB wall = {{ -1, 0, -2 }, { 1, 2, -1 }};
  Capsule caps[2] = {
    {{2,0,-4},{2,1.4f,-4}, 0.35f, 1, 0, &hp},
    {{2,1.45f,-4},{2,1.7f,-4}, 0.16f, 1, 1, &hp},
  };
  V3 o = {0, 1.6f, 0}, d = {0, 0, -1};
  Hit h = trace(o, d, wall, caps, 2, -1, 80.f);
  printf("hitscan t=%.3f static=%d id=%d head=%d\\n", h.t, h.stat, h.id, h.head);
  V3 p = {0.2f, 1.2f, 0}, v = {8.f, 0.4f, -18.f};
  float dt = 1.f/60.f;
  for (int i = 0; i < 40; i++) {
    float sp = sqrtf(dot(v, v));
    V3 dir = {v.x/sp, v.y/sp, v.z/sp};
    h = trace(p, dir, wall, caps, 2, 0, sp*dt);
    if (h.t < sp*dt) {
      float dmg = h.head ? 80.f : 40.f;
      if (h.id == 1) hp -= dmg;
      printf("projectile hit step=%d t=%.3f head=%d static=%d hp=%.0f\\n",
             i, h.t, h.head, h.stat, hp);
      return 0;
    }
    p.x += v.x*dt; p.y += v.y*dt; p.z += v.z*dt;
  }
  printf("projectile missed at (%.2f, %.2f, %.2f)\\n", p.x, p.y, p.z);
  return 0;
}
`,
      cpp: `#include <cmath>
#include <iostream>
#include <optional>
#include <vector>

struct V3 { float x{}, y{}, z{}; };
inline float dot(V3 a, V3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
inline V3 operator-(V3 a, V3 b) { return {a.x-b.x, a.y-b.y, a.z-b.z}; }

struct AABB { V3 mn, mx; };
struct Capsule { V3 a, b; float r; int id; bool head; };

static std::optional<float> ray_aabb(V3 o, V3 d, AABB b, float tmin, float tmax) {
  float t0 = tmin, t1 = tmax;
  const float* o3 = &o.x; const float* d3 = &d.x;
  const float* mn = &b.mn.x; const float* mx = &b.mx.x;
  for (int i = 0; i < 3; i++) {
    if (std::fabs(d3[i]) < 1e-8f) {
      if (o3[i] < mn[i] || o3[i] > mx[i]) return std::nullopt;
      continue;
    }
    float inv = 1.f / d3[i];
    float ta = (mn[i] - o3[i]) * inv, tb = (mx[i] - o3[i]) * inv;
    if (ta > tb) std::swap(ta, tb);
    t0 = std::max(t0, ta); t1 = std::min(t1, tb);
    if (t1 < t0) return std::nullopt;
  }
  return t0;
}

static std::optional<float> ray_sphere(V3 o, V3 d, V3 c, float r) {
  V3 oc = o - c;
  float b = dot(oc, d), disc = b*b - dot(oc, oc) + r*r;
  if (disc < 0) return std::nullopt;
  float s = std::sqrt(disc), t0 = -b - s, t1 = -b + s;
  if (t0 > 1e-4f) return t0;
  if (t1 > 1e-4f) return t1;
  return std::nullopt;
}

static std::optional<float> ray_capsule(V3 o, V3 d, const Capsule& cap) {
  V3 ba = cap.b - cap.a, oa = o - cap.a;
  float baba = dot(ba, ba), bard = dot(ba, d), baoa = dot(ba, oa), rdoa = dot(d, oa);
  float A = baba - bard*bard, B = baba*rdoa - baoa*bard;
  float C = baba*(dot(oa, oa) - cap.r*cap.r) - baoa*baoa;
  float best = 1e9f; bool hit = false;
  float disc = B*B - A*C;
  if (std::fabs(A) > 1e-8f && disc >= 0) {
    float t = (-B - std::sqrt(disc)) / A, y = baoa + t*bard;
    if (t > 1e-4f && y > 0 && y < baba) { best = t; hit = true; }
  }
  if (auto t = ray_sphere(o, d, cap.a, cap.r); t && *t < best) { best = *t; hit = true; }
  if (auto t = ray_sphere(o, d, cap.b, cap.r); t && *t < best) { best = *t; hit = true; }
  return hit ? std::optional<float>{best} : std::nullopt;
}

struct Hit { float t{1e9f}; int id{-1}; bool head{false}; bool stat{false}; };

static Hit trace(V3 o, V3 d, AABB wall, const std::vector<Capsule>& caps,
                 int ignore, float tmax) {
  Hit h; h.t = tmax;
  if (auto t = ray_aabb(o, d, wall, 0.05f, h.t); t && *t < h.t)
    h = Hit{*t, -1, false, true};
  for (const auto& c : caps) {
    if (c.id == ignore) continue;
    if (auto t = ray_capsule(o, d, c); t && *t > 0.05f && *t < h.t)
      h = Hit{*t, c.id, c.head, false};
  }
  return h;
}

int main() {
  float hp = 80.f;
  AABB wall{{-1, 0, -2}, {1, 2, -1}};
  std::vector<Capsule> caps{
    {{2,0,-4},{2,1.4f,-4}, 0.35f, 1, false},
    {{2,1.45f,-4},{2,1.7f,-4}, 0.16f, 1, true},
  };
  Hit h = trace({0,1.6f,0}, {0,0,-1}, wall, caps, -1, 80.f);
  std::cout << "hitscan t=" << h.t << " static=" << h.stat
            << " id=" << h.id << " head=" << h.head << "\\n";
  V3 p{0.2f, 1.2f, 0}, v{8.f, 0.4f, -18.f};
  const float dt = 1.f/60.f;
  for (int i = 0; i < 40; i++) {
    float sp = std::sqrt(dot(v, v));
    V3 dir{v.x/sp, v.y/sp, v.z/sp};
    h = trace(p, dir, wall, caps, 0, sp*dt);
    if (h.t < sp*dt) {
      if (h.id == 1) hp -= h.head ? 80.f : 40.f;
      std::cout << "projectile hit step=" << i << " t=" << h.t
                << " head=" << h.head << " hp=" << hp << "\\n";
      return 0;
    }
    p.x += v.x*dt; p.y += v.y*dt; p.z += v.z*dt;
  }
  std::cout << "projectile missed\\n";
}
`,
    },
  },
  {
    id: '8.3-entities-hud',
    act: 8,
    order: 3,
    title: 'Entities, health, software HUD',
    dek: 'A dense array of actors, a generation index, a game-state enum you refuse to overbuild, and a HUD that is more blit than UI framework.',
    minutes: 45,
    schematicNode: 'combat',
    objectives: [
      'Store actors in a dense table with id+generation so traces can hold handles across a frame.',
      'Drive a tiny game-state machine: playing, win, lose, restart.',
      'Composite a software HUD (health, ammo, crosshair, hit marker) onto the framebuffer you already own.',
    ],
    prereqs: ['8.2-weapons'],
    body: `You now move and you now shoot. That is not a game until something has **health**, something **counts**, and the player can read both without opening a debugger.

## Entities

A game actor is a row, not a class hierarchy.

\`\`\`
struct Entity {
    uint32_t gen;       // incremented on recycle
    uint16_t flags;     // alive, solid, enemy, pickup, projectile
    uint16_t kind;      // rusher, cover, medkit, rocket, …
    Vec3     pos, vel;
    float    hp, radius, yaw;
    uint32_t cooldown_ms;
}
\`\`\`

Handles are \`{ index, gen }\`. A trace stores a handle. Next frame, if \`entities[index].gen != handle.gen\`, the target died and was recycled. You do not dereference a dangling pointer because you never had one.

Dense arrays: keep alive entities packed at the front, or accept sparse slots and skip \`!alive\` in loops. Packed is faster to iterate and annoying to delete (swap-with-last, **fix the swapped handle** or bump gen). Sparse is simpler. For < 200 actors, pick sparse and sleep well.

Do not invent an ECS this week. You do not have twenty component types. You have a player, a few enemies, bullets, and pickups. A struct of arrays can wait until a profiler (10.3) says the row is the hotspot.

## Health and game state

\`hp\` is a float so a 0.5× resist does not truncate. Display it as an int. On \`hp <= 0\`: clear \`ALIVE\`, start a \`corpse_t\`, stop traces. The **player** dying sets \`state = LOSE\`. The last enemy dying sets \`state = WIN\`. That is the entire campaign of Act 10.1.

States:

- \`PLAYING\` — simulate, accept input
- \`WIN\` / \`LOSE\` — freeze sim, still present, any key restarts
- \`PAUSE\` — optional; do not nest it inside PLAYING with a boolean soup

Restart is \`create_world()\` again, not a pile of reset methods. The scene file in 10.2 will make this a load.

> **Failure mode.** \`GameManager\` singleton that every system pokes. Game state is a value the loop matches on. Weapons do not "tell the HUD to flash". Weapons push a \`HitEvent\` into a one-frame queue; the HUD reads it.

## Software HUD

You own the framebuffer. The HUD is **more pixels**, drawn after the 3D pass, without depth test, in sRGB bytes (it is UI, not lighting). Immediate mode:

1. Crosshair: four rectangles around the centre pixel, gap widens for a frame after firing.
2. Health bar: a filled rect whose width is \`hp / hp_max\`, colour from teal to red below 30.
3. Ammo / score: a 5×7 bitmap font you type once. No FreeType. 64 glyphs is enough.
4. Hit marker: an X, 80 ms, spawned from \`HitEvent\`.
5. Damage vignette: multiply edge pixels toward red proportional to recent damage.

Coordinates are pixels, origin top-left or bottom-left — **match your blit**. If X11 presents bottom-up and you draw the bar at \`y = 8\`, you will debug "HUD is on the ceiling" for an hour.

Do not rotate HUD elements in 3D. Do not project the health bar above an enemy in clip space unless you *mean* to write a world-space nameplate — and then you still composite in 2D after the projection.

The in-app lab HUD is a DOM overlay. That is a cheat for the browser. Your engine blits into the same \`uint8_t rgba[]\` the 3D pass used. One present.

## What the loop looks like now

\`\`\`
pump_input()
while accumulator ≥ dt:
    if state == PLAYING:
        tick_controller()
        tick_weapons()
        tick_projectiles()
        tick_ai()          # Act 9
        resolve_events()   # deaths, pickups, win/lose
    accumulator -= dt
render_world(alpha)
render_hud(framebuffer)
present()
\`\`\`

Everything after \`render_world\` is 2D. Everything inside the fixed tick is simulation. If you mix them, recoil and hit-markers drift with frame rate.

> **Failure mode.** Drawing the HUD with a GPU API "just this once" because text is hard. A 5×7 font is one afternoon. A text library plus a GL context is how students lose the plot of Foundry.

Act 9 will fill \`tick_ai\`. Until then, spawn three standing capsules and shoot them. When they fall over (or simply vanish), you have a range. The capstone is that range with opinions.`,
    pseudocode: [
      {
        title: 'Handles, events, HUD blit',
        code: `struct Handle: index: u16, gen: u16
struct Entity: gen, flags, kind, pos, vel, hp, radius, yaw, cd
struct HitEvent: handle, damage, headshot, t_remain

fn spawn(list, proto) → Handle:
    i ← first free slot or push
    list[i] ← proto; list[i].gen += 1; list[i].flags |= ALIVE
    return {i, list[i].gen}

fn resolve(h, list) → Entity* | null:
    if h.index >= len(list): return null
    e ← &list[h.index]
    return e if e.gen == h.gen and e.flags & ALIVE else null

fn render_hud(fb, player, events):
    cx, cy ← fb.w/2, fb.h/2
    gap ← 6 + (2 if fired_recently else 0)
    draw_rect(fb, cx-8-gap, cy, 6, 2, white)     # crosshair
    draw_rect(fb, cx+2+gap,  cy, 6, 2, white)
    draw_rect(fb, cx, cy-8-gap, 2, 6, white)
    draw_rect(fb, cx, cy+2+gap, 2, 6, white)
    w ← (player.hp / player.hp_max) * 80
    draw_rect(fb, 8, fb.h-14, w, 6, health_col(player.hp))
    draw_text(fb, 8, 8, format("score %d", player.score))
    for e in events where e.t_remain > 0:
        draw_hit_marker(fb, cx, cy)
`,
      },
    ],
    checklist: [
      'Entity table with index+generation handles. Recycle does not revive stale traces.',
      'PLAYING / WIN / LOSE. Restart reconstructs the world.',
      'HUD: crosshair, health bar, score/ammo glyphs, hit marker — all CPU blit, no depth.',
      'One-frame (or short-lived) event queue from weapons to HUD. No HUD globals inside trace().',
    ],
    links: [
      { title: 'Bitsquid — Managing decoupling', url: 'https://bitsquid.blogspot.com/2014/09/building-data-oriented-entity-system.html', why: 'Handles and generation indices from a shipped engine. Steal the handle, not the whole ECS.' },
      { title: 'Casey Muratori — Immediate-mode GUI', url: 'https://caseymuratori.com/blog_0001', why: 'Why the HUD is a function of game state, not a retained widget tree.' },
      { title: 'Dear ImGui (reference, not a dependency)', url: 'https://www.dearimgui.org/', why: 'The industrial immediate GUI. Your HUD is the 80-line subset: rects and a bitmap font.' },
      { title: 'Fabien Sanglard — Quake 3 network', url: 'https://fabiensanglard.net/quake3/network.php', why: 'Snapshots and entity bits. Overkill for single-player, perfect vocabulary for "what is an entity".' },
      { title: 'Game Engine Architecture — Gregory', url: 'https://www.gameenginebook.com/', why: 'Game-play foundation layer: objects, events, messaging, without a framework religion.' },
      { title: 'Scratchapixel — Digital images', url: 'https://www.scratchapixel.com/lessons/digital-imaging/simple-image-manipulations/simple-image-manipulations.html', why: 'You already blit pixels. A health bar is a rectangle of them.' },
    ],
    reveal: {
      notes:
        'Entity table with generation handles, a three-state game loop, and a HUD composited into a PPM (crosshair, health, glyphs). C/C++ print handle lifetime and write foundry_8_3.ppm. cc -O2 this.c -lm',
      python: `from __future__ import annotations
${WRITE_PPM}

ALIVE, ENEMY = 1, 2
PLAYING, WIN, LOSE = 0, 1, 2

class Handle:
    def __init__(self, i, g): self.i, self.g = i, g

class Ent:
    def __init__(self):
        self.gen = 0
        self.flags = 0
        self.hp = 0.0
        self.kind = 0

ents = [Ent() for _ in range(8)]

def spawn(hp, kind):
    for i, e in enumerate(ents):
        if not (e.flags & ALIVE):
            e.gen += 1
            e.flags = ALIVE | ENEMY
            e.hp, e.kind = hp, kind
            return Handle(i, e.gen)
    raise RuntimeError("full")

def resolve(h):
    e = ents[h.i]
    return e if e.gen == h.g and (e.flags & ALIVE) else None

def damage(h, dmg):
    e = resolve(h)
    if not e:
        return False
    e.hp -= dmg
    if e.hp <= 0:
        e.flags = 0
        e.gen += 1  # invalidate outstanding handles
    return True

h1 = spawn(60, 1)
h2 = spawn(80, 2)
assert resolve(h1) and resolve(h2)
damage(h1, 80)
assert resolve(h1) is None
# slot reused
h3 = spawn(50, 1)
assert h3.i == h1.i and h3.g != h1.g
assert resolve(h1) is None and resolve(h3)

state, player_hp, score = PLAYING, 100.0, 0
# pretend we killed everyone
if not any(e.flags & ALIVE for e in ents if e is resolve(h3) or True):
    pass
damage(h3, 50)
alive_enemies = sum(1 for e in ents if e.flags & ALIVE)
if alive_enemies == 0:
    state = WIN
print("state", ["PLAYING", "WIN", "LOSE"][state], "score", score, "handles", h1.g, h3.g)

W, H = 320, 180
rgba = bytearray(W * H * 3)
def rect(x, y, w, h, c):
    for yy in range(max(0, y), min(H, y+h)):
        for xx in range(max(0, x), min(W, x+w)):
            i = (yy * W + xx) * 3
            rgba[i:i+3] = bytes(c)
# fake 3D background
for i in range(0, len(rgba), 3):
    rgba[i:i+3] = bytes((18, 22, 28))
cx, cy = W // 2, H // 2
rect(cx-10, cy-1, 6, 2, (230, 240, 255))
rect(cx+4, cy-1, 6, 2, (230, 240, 255))
rect(cx-1, cy-10, 2, 6, (230, 240, 255))
rect(cx-1, cy+4, 2, 6, (230, 240, 255))
bar = int(80 * player_hp / 100)
rect(8, H-16, 82, 8, (20, 24, 30))
rect(9, H-15, bar, 6, (62, 224, 197) if player_hp > 30 else (220, 70, 60))
# 3x5 "WIN"
glyph = {
    "W": ["10001","10001","10101","10101","01010"],
    "I": ["01110","00100","00100","00100","01110"],
    "N": ["10001","11001","10101","10011","10001"],
}
x = 8
for ch in "WIN":
    for gy, row in enumerate(glyph[ch]):
        for gx, bit in enumerate(row):
            if bit == "1":
                rect(x+gx*2, 8+gy*2, 2, 2, (62, 224, 197))
    x += 12
write_ppm("foundry_8_3.ppm", W, H, bytes(rgba))
print("wrote foundry_8_3.ppm")
`,
      c: `#include <stdio.h>
#include <stdint.h>
#include <string.h>

#define ALIVE 1u
#define ENEMY 2u
#define PLAYING 0
#define WIN 1
#define LOSE 2

typedef struct { uint16_t i, g; } Handle;
typedef struct {
  uint32_t gen;
  uint16_t flags, kind;
  float hp;
} Ent;

static Ent ents[8];

static Handle spawn(float hp, uint16_t kind) {
  for (int i = 0; i < 8; i++) if (!(ents[i].flags & ALIVE)) {
    ents[i].gen++;
    ents[i].flags = ALIVE | ENEMY;
    ents[i].hp = hp;
    ents[i].kind = kind;
    return (Handle){(uint16_t)i, (uint16_t)ents[i].gen};
  }
  return (Handle){0xFFFF, 0};
}

static Ent *resolve(Handle h) {
  if (h.i >= 8) return NULL;
  Ent *e = &ents[h.i];
  return (e->gen == h.g && (e->flags & ALIVE)) ? e : NULL;
}

static int damage(Handle h, float dmg) {
  Ent *e = resolve(h);
  if (!e) return 0;
  e->hp -= dmg;
  if (e->hp <= 0) { e->flags = 0; e->gen++; }
  return 1;
}

int main(void) {
  Handle h1 = spawn(60, 1), h2 = spawn(80, 2);
  (void)h2;
  damage(h1, 80);
  Handle h3 = spawn(50, 1);
  printf("recycle i equal=%d gen changed=%d stale=%s live=%s\\n",
         h3.i == h1.i, h3.g != h1.g,
         resolve(h1) ? "yes" : "no", resolve(h3) ? "yes" : "no");
  damage(h3, 50);
  int alive = 0;
  for (int i = 0; i < 8; i++) if (ents[i].flags & ALIVE) alive++;
  int state = alive == 0 ? WIN : PLAYING;
  printf("state %s\\n", state == WIN ? "WIN" : "PLAYING");

  const int W = 160, H = 90;
  uint8_t rgb[160 * 90 * 3];
  for (int i = 0; i < W * H; i++) {
    rgb[i*3] = 18; rgb[i*3+1] = 22; rgb[i*3+2] = 28;
  }
  FILE *f = fopen("foundry_8_3.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", W, H);
  fwrite(rgb, 1, sizeof rgb, f);
  fclose(f);
  printf("wrote foundry_8_3.ppm\\n");
  return 0;
}
`,
      cpp: `#include <cstdint>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

constexpr uint16_t ALIVE = 1, ENEMY = 2;
enum { PLAYING, WIN, LOSE };  /* lesson forbids enums in the TS content type, not here */

struct Handle { uint16_t i{}, g{}; };
struct Ent { uint32_t gen{}; uint16_t flags{}, kind{}; float hp{}; };

struct World {
  std::vector<Ent> ents{8};
  Handle spawn(float hp, uint16_t kind) {
    for (uint16_t i = 0; i < ents.size(); i++) if (!(ents[i].flags & ALIVE)) {
      ents[i].gen++; ents[i].flags = ALIVE | ENEMY; ents[i].hp = hp; ents[i].kind = kind;
      return {i, static_cast<uint16_t>(ents[i].gen)};
    }
    return {0xFFFF, 0};
  }
  Ent* resolve(Handle h) {
    if (h.i >= ents.size()) return nullptr;
    Ent& e = ents[h.i];
    return (e.gen == h.g && (e.flags & ALIVE)) ? &e : nullptr;
  }
  bool damage(Handle h, float dmg) {
    Ent* e = resolve(h);
    if (!e) return false;
    e->hp -= dmg;
    if (e->hp <= 0) { e->flags = 0; e->gen++; }
    return true;
  }
};

int main() {
  World w;
  Handle h1 = w.spawn(60, 1);
  w.spawn(80, 2);
  w.damage(h1, 80);
  Handle h3 = w.spawn(50, 1);
  std::cout << "recycle i equal=" << (h3.i == h1.i)
            << " stale=" << (w.resolve(h1) ? "yes" : "no")
            << " live=" << (w.resolve(h3) ? "yes" : "no") << "\\n";
  w.damage(h3, 50);
  int alive = 0;
  for (auto& e : w.ents) if (e.flags & ALIVE) alive++;
  int state = alive == 0 ? WIN : PLAYING;
  std::cout << "state " << (state == WIN ? "WIN" : "PLAYING") << "\\n";

  const int W = 160, H = 90;
  std::vector<uint8_t> rgb(static_cast<size_t>(W * H * 3), 18);
  for (size_t i = 0; i < rgb.size(); i += 3) { rgb[i+1] = 22; rgb[i+2] = 28; }
  std::ofstream out("foundry_8_3.ppm", std::ios::binary);
  out << "P6\\n" << W << " " << H << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), static_cast<std::streamsize>(rgb.size()));
  std::cout << "wrote foundry_8_3.ppm\\n";
}
`,
    },
  },
]

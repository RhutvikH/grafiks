import type { Lesson } from '../types'

export const ACT3: Lesson[] = [
  {
    id: '3.1-coordinate-spaces',
    act: 3,
    order: 1,
    title: 'Coordinate spaces',
    dek: 'Model → world → view → clip → NDC → window. One matrix per hop, one convention, no folklore.',
    minutes: 40,
    schematicNode: 'vertex',
    objectives: [
      'Name the six spaces and the matrix that leaves each one.',
      'Multiply as P·V·M on column vectors and predict where the origin goes.',
      'Keep world and view right-handed, Y-up, camera looking down −Z.',
    ],
    prereqs: ['2.4-simd-math-lib'],
    body: `A vertex is not "in 3D". It is in a **named space**. The pipeline is a sequence of changes of space. If you skip a name, you debug the wrong multiply for a day.

## The chain

| Space | Who lives there | How you leave |
|-------|-----------------|---------------|
| Model (object) | Mesh as authored, origin at the pivot | \`M\` (TRS) |
| World | Shared metres, Y-up | \`V\` (look-at / FPS) |
| View (eye) | Camera at origin, looking down −Z | \`P\` (projection) |
| Clip | Homogeneous, before divide | perspective divide |
| NDC | \(x,y,z \\in [-1,1]\) historically; we use reverse-Z in \(z\\) | viewport |
    | Window | pixels, Y down in our framebuffer | rasterizer |

$$
p_{\\mathrm{clip}} = P\\, V\\, M\\, p_{\\mathrm{model}}
$$

Column vectors, **right to left**. \`mvp = model * view * proj\` is the row-vector (HLSL-style) order. Mixing the two produces a random affine crush that looks like a FOV bug.

## View space

After \`V\`, the camera is at the origin. Points in front have **negative Z** (right-handed, look down −Z). If your cube is behind the camera, \`z_view > 0\` and \`w\` after projection will have the wrong sign. Print one known point before you rasterize anything.

## Why clip is 4D

Projection puts the focal length into \(w\). Until you divide, a vertex behind the camera is still a finite 4-vector. Divide first and it jumps through infinity — that is Act 3.6. For this lesson, transform a cube's eight corners through \`P V M\`, print clip and NDC, and do not fill triangles yet.

> **Failure mode.** Transforming normals with \`M\` when \`M\` has translation (use \(w=0\)) or non-uniform scale (use inverse-transpose of the 3×3). Lighting will crawl as the object moves.

The Khronos pipeline wiki is this table with GPU names. You are implementing the same hops on the CPU.`,
    pseudocode: [
      {
        title: 'Space hops',
        code: `p_world = M * (p_model, 1)
p_view  = V * p_world          # V = lookAt(eye, target, up)
p_clip  = P * p_view           # P = perspective(fov, aspect, near)
ndc     = p_clip.xyz / p_clip.w
win.x   = (ndc.x * 0.5 + 0.5) * width
win.y   = (1 - (ndc.y * 0.5 + 0.5)) * height   # Y-down framebuffer
win.z   = ndc.z                                  # reverse-Z: near→1
`,
      },
    ],
    checklist: [
      'Functions: look_at, perspective (stub OK), mul chain. Print origin after V: should be (0,0,d) with d = distance.',
      'A unit cube at the world origin, camera at (0,0,4) looking at origin: all eight NDC xy in (-1,1) if FOV is ~60°.',
      'A comment in math.h restating handedness. Do not change it later.',
    ],
    links: [
      { title: 'Khronos — Rendering Pipeline Overview', url: 'https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview', why: 'The official names for the hops you are writing.' },
      { title: 'Scratchapixel — transforming objects', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/transforming-objects-using-matrices/using-4x4-matrices-transform-objects-3D.html', why: 'Pictures of model/world/view.' },
      { title: 'tinyrenderer — camera', url: 'https://haqr.eu/tinyrenderer/geometry/', why: 'A minimal look-at they build by hand.' },
      { title: 'glTF coordinate system', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#coordinate-system-and-units', why: 'Match this and assets import without a Y-flip surprise.' },
    ],
    reveal: {
      notes: 'Print a cube’s clip and NDC. No raster yet. Confirms P·V·M order.',
      python: `from math import tan, pi

def ident():
    m = [0.0]*16; m[0]=m[5]=m[10]=m[15]=1; return m

def mul(a, b):
    o = [0.0]*16
    for c in range(4):
        for r in range(4):
            o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]
    return o

def mulv(m, x, y, z, w=1.0):
    return (m[0]*x+m[4]*y+m[8]*z+m[12]*w,
            m[1]*x+m[5]*y+m[9]*z+m[13]*w,
            m[2]*x+m[6]*y+m[10]*z+m[14]*w,
            m[3]*x+m[7]*y+m[11]*z+m[15]*w)

def look_at(eye, target, up):
    zx,zy,zz = eye[0]-target[0], eye[1]-target[1], eye[2]-target[2]
    lz = (zx*zx+zy*zy+zz*zz)**0.5
    zx,zy,zz = zx/lz, zy/lz, zz/lz
    xx = up[1]*zz - up[2]*zy; xy = up[2]*zx - up[0]*zz; xz = up[0]*zy - up[1]*zx
    lx = (xx*xx+xy*xy+xz*xz)**0.5
    xx,xy,xz = xx/lx, xy/lx, xz/lx
    yx,yy,yz = zy*xz-zz*xy, zz*xx-zx*xz, zx*xy-zy*xx
    m = ident()
    m[0],m[4],m[8] = xx,xy,xz
    m[1],m[5],m[9] = yx,yy,yz
    m[2],m[6],m[10] = zx,zy,zz
    m[12] = -(xx*eye[0]+xy*eye[1]+xz*eye[2])
    m[13] = -(yx*eye[0]+yy*eye[1]+yz*eye[2])
    m[14] = -(zx*eye[0]+zy*eye[1]+zz*eye[2])
    return m

def perspective(fovy, aspect, near):
    f = 1.0 / tan(fovy/2)
    m = [0.0]*16
    m[0] = f/aspect; m[5] = f; m[11] = -1; m[14] = near
    return m

V = look_at((0,0,4),(0,0,0),(0,1,0))
P = perspective(60*pi/180, 1.0, 0.1)
PV = mul(P, V)
for sx in (-1,1):
    for sy in (-1,1):
        for sz in (-1,1):
            c = mulv(PV, sx*0.5, sy*0.5, sz*0.5)
            print('clip', tuple(round(v,3) for v in c), 'ndc', tuple(round(c[i]/c[3],3) for i in range(3)))
`,
      c: `/* See Python: look_at + reverse-Z infinite perspective (m[11]=-1, m[14]=near).
   Print clip and ndc for the 8 cube corners. Link with math.c from Act 2. */
`,
      cpp: `// P * V * p, column-major. Infinite reverse-Z: m[11] = -1, m[14] = near.
// Print 8 cube corners. Raster is 3.4+.
`,
    },
  },
  {
    id: '3.2-pinhole-camera',
    act: 3,
    order: 2,
    title: 'Pinhole camera and look-at',
    dek: 'An orthonormal camera basis, then the FPS camera as eye + yaw/pitch. Same V either way.',
    minutes: 35,
    schematicNode: 'camera',
    labId: 'frames',
    objectives: [
      'Build look-at from eye, target, up without a library.',
      'Derive FPS forward from yaw/pitch and feed it to the same look-at.',
      'Handle the degeneracy eye ≈ target and up ∥ forward.',
    ],
    prereqs: ['3.1-coordinate-spaces'],
    body: `A pinhole camera is a point (the eye) and a frame. Rays through the film plane hit the scene; in rasterization we invert that: we push vertices onto the film.

## look-at

$$
\\hat{z} = \\mathrm{normalize}(\\mathrm{eye}-\\mathrm{target}),\\quad
\\hat{x} = \\mathrm{normalize}(\\mathrm{up}\\times\\hat{z}),\\quad
\\hat{y} = \\hat{z}\\times\\hat{x}
$$

The 3×3 with those as **rows** (in column-major, that is columns of the rotation if you think of mapping world→view) plus translation \(-R\\,\\mathrm{eye}\). Our \`lookAt\` in \`src/engine/math.ts\` is this. Read it.

If \`up\` is parallel to \`z\` (looking straight up), \`x\` is zero. Fallback: use world X or the previous frame's right vector.

## FPS camera

Eye is the capsule. Yaw about world Y, pitch about camera X, clamp pitch. Forward is the quaternion from Act 2.3 applied to \((0,0,-1)\). Then \`look_at(eye, eye+forward, world_up)\` — do not invent a second view matrix.

The lab is an orbiting basis triad. That is look-at from a spherical eye. Your FPS path is the same matrix with a different eye/target.

> **Failure mode.** Building V as the inverse of a camera-to-world matrix you composed as T*R, then using row-major multiply. Invert once, test with a point at the eye: view-space origin must be (0,0,0,1).

Near plane is not part of the camera frame. It belongs to P. Mixing near into look-at is how people "fix" clipping by moving the world.`,
    pseudocode: [
      {
        title: 'FPS → look-at',
        code: `fn fps_view(eye, yaw, pitch):
    q ← quat_yaw_pitch(yaw, pitch)
    forward ← quat_rotate(q, (0,0,-1))
    return look_at(eye, eye+forward, (0,1,0))
`,
      },
    ],
    checklist: [
      'look_at unit-tested: eye at (0,0,4), target origin, a world point (0,0,0) has view z = -4 (right-handed).',
      'FPS path: mouse deltas update yaw/pitch; V rebuilt each frame from angles, not incremented.',
      'Degenerate up ∥ forward returns a fallback basis, not NaNs.',
    ],
    links: [
      { title: 'Scratchapixel — lookAt', url: 'https://www.scratchapixel.com/lessons/mathematics-physics-for-computer-graphics/lookat-function/framing-lookat-function.html', why: 'The construction with pictures.' },
      { title: 'Scratchapixel — pinhole', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/3d-viewing-pinhole-camera/how-pinhole-camera-works-part-1.html', why: 'Why a film plane and a hole are a camera.' },
      { title: 'gluLookAt man page', url: 'https://registry.khronos.org/OpenGL-Refpages/gl2.1/xhtml/gluLookAt.xml', why: 'The historical API you are replacing with ten lines.' },
      { title: 'tinyrenderer — camera', url: 'https://haqr.eu/tinyrenderer/geometry/', why: 'They delay a proper look-at; you should not.' },
    ],
    reveal: {
      notes: 'look_at + FPS wrapper. Print the view-space origin of the world origin.',
      python: `def fps_view(eye, yaw, pitch):
    q = quat_yaw_pitch(yaw, pitch)          # Act 2.3
    f = quat_rotate(q, V3(0, 0, -1))
    target = V3(eye.x+f.x, eye.y+f.y, eye.z+f.z)
    return look_at(eye, target, V3(0, 1, 0))
`,
      c: `static M4 fps_view(V3 eye, float yaw, float pitch) {
  Quat q = quat_yaw_pitch(yaw, pitch);
  V3 f = quat_rotate(q, v3(0,0,-1));
  return look_at(eye, vadd(eye, f), v3(0,1,0));
}
`,
      cpp: `inline M4 fps_view(V3 eye, float yaw, float pitch) {
  auto f = rotate(quat_yaw_pitch(yaw, pitch), V3{0,0,-1});
  return look_at(eye, eye + f, V3{0,1,0});
}
`,
    },
  },
  {
    id: '3.3-projection-matrix',
    act: 3,
    order: 3,
    title: 'Perspective and orthographic projection',
    dek: 'FOV, aspect, near. Infinite reverse-Z is the default. Ortho is the debug camera.',
    minutes: 40,
    schematicNode: 'camera',
    objectives: [
      'Derive a right-handed infinite reverse-Z perspective matrix.',
      'Map FOV and aspect onto m[0] and m[5].',
      'Produce an ortho matrix for UI/debug without mixing it into the FPS camera.',
    ],
    prereqs: ['3.2-pinhole-camera'],
    body: `Projection is the matrix that makes \(w\) carry depth so that after the divide, parallel lines meet.

## Infinite reverse-Z (OpenGL-style clip, our convention)

Camera looks down −Z, so view-space \(z_v < 0\) in front. We want clip \(w = -z_v > 0\), and ndc \(z = z_c/w\) equal to 1 at the near plane and 0 at infinity:

$$
P = \\begin{bmatrix}
f/a & 0 & 0 & 0 \\\\
0 & f & 0 & 0 \\\\
0 & 0 & 0 & n \\\\
0 & 0 & -1 & 0
\\end{bmatrix}
\\quad f = 1/\\tan(\\mathrm{fov}/2),\\; a = \\mathrm{width}/\\mathrm{height}
$$

Column-major: \`m[0]=f/a, m[5]=f, m[11]=-1, m[14]=n\`. This is what \`perspective()\` in the teaching engine does when \`far <= 0\`.

At \(z_v = -n\), \(w=n\), \(z_c=n\), ndc \(z=1\). As \(z_v \\to -\\infty\), ndc \(z \\to 0\). Depth buffer clears to 0; keep a fragment if \`z >= depth\`.

## Why reverse-Z

A 24-bit integer Z with conventional mapping puts almost all precision at the near plane, but hyperbolic perspective already clustered samples there; far-away surfaces fight. Reverse-Z + floating-point depth uses the exponent so precision is far more even. This is not optional on a serious renderer. Do it now while the buffer is still simple.

## Orthographic

No divide needed in spirit: \(w=1\), linear Z. Useful for debug and for shadow maps of directional lights (Act 4.5). Do not use ortho for the FPS camera.

> **Failure mode.** \`fov\` in degrees fed to \`tan\` without converting. A "90°" camera that is actually 90 radians is a black frame.

> **Failure mode.** Finite far plane with a conventional mapping *and* a tiny near (0.01) "so I can put the camera close". You spent all your bits on 2 cm of space. Keep near at 0.1–0.2 m for an FPS and reverse-Z.`,
    pseudocode: [
      {
        title: 'Infinite reverse-Z',
        code: `fn perspective(fovy_rad, aspect, near) → P:
    f ← 1 / tan(fovy_rad / 2)
    P ← 0
    P[0]  ← f / aspect
    P[5]  ← f
    P[11] ← -1          # w = -z_view
    P[14] ← near        # z_clip = near
    return P
`,
      },
    ],
    checklist: [
      'perspective() matches the matrix above. Unit test: a point at view (0,0,-near) has ndc.z ≈ 1.',
      'A point at (0,0,-1000*near) has ndc.z ≈ 0.',
      'fov=60°, aspect=16/9, print m[0]/m[5] == 9/16.',
    ],
    links: [
      { title: 'Scratchapixel — projection matrix', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/perspective-and-orthographic-projection-matrix/projection-matrix-introduction.html', why: 'Derivation from the pinhole.' },
      { title: 'Nathan Reed — Depth precision visualized', url: 'https://developer.nvidia.com/content/depth-precision-visualized', why: 'Why reverse-Z exists. Read this once.' },
      { title: 'lisyarus — projection', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'A CPU rasterizer making the same choice.' },
      { title: 'Khronos — clip coordinates', url: 'https://www.khronos.org/opengl/wiki/Clip_Coordinate', why: 'What clip space is supposed to be.' },
    ],
    reveal: {
      notes: 'The 4×4 above. Test ndc.z at near and far-away points.',
      python: `from math import tan
def perspective(fovy, aspect, near):
    f = 1.0 / tan(fovy * 0.5)
    m = [0.0]*16
    m[0] = f / aspect
    m[5] = f
    m[11] = -1.0
    m[14] = near
    return m
`,
      c: `static void perspective(M4 m, float fovy, float aspect, float near) {
  float f = 1.f / tanf(fovy * 0.5f);
  memset(m, 0, 16*4);
  m[0] = f/aspect; m[5] = f; m[11] = -1.f; m[14] = near;
}
`,
      cpp: `inline M4 perspective(float fovy, float aspect, float near) {
  float f = 1.f / std::tan(fovy * 0.5f);
  M4 m{};
  m.m[0] = f/aspect; m.m[5] = f; m.m[11] = -1.f; m.m[14] = near;
  return m;
}
`,
    },
  },
  {
    id: '3.4-clip-ndc-viewport',
    act: 3,
    order: 4,
    title: 'Clip, divide, viewport',
    dek: 'w ≤ 0 is behind the camera. Divide is after clipping. Viewport is a scale and a Y flip.',
    minutes: 40,
    schematicNode: 'clip',
    labId: 'clip',
    objectives: [
      'Reject primitives with w ≤ 0 at all three vertices (full clip is 3.6).',
      'Perspective-divide and map NDC to window with Y-down.',
      'Rasterize a cube with the 2D filler from Act 1, still without a correct Z test.',
    ],
    prereqs: ['3.3-projection-matrix'],
    body: `Clip space is \(\\mathbb{R}^4\). A vertex is **inside the volume** iff

$$
-w \\le x \\le w,\\quad -w \\le y \\le w,\\quad 0 \\le z \\le w
$$

(for our reverse-Z mapping; conventional GL used \(-w \\le z \\le w\)). If \(w \\le 0\), the vertex is behind the camera or at the eye. **Do not divide.** The lab lets you pull the near plane through the cube; triangles that cross \(w=0\) will sparkle until 3.6.

## Divide

$$
\\mathrm{ndc} = (x/w,\\, y/w,\\, z/w)
$$

Then window:

$$
x_w = (\\mathrm{ndc}_x \\cdot 0.5 + 0.5)\\, W,\\qquad
y_w = (1 - (\\mathrm{ndc}_y \\cdot 0.5 + 0.5))\\, H
$$

Y-flip because our framebuffer origin is top-left and NDC Y is up. Forget the flip and the cube is upside-down *and* winding flips, so backface cull (next lesson) eats the front.

## First 3D picture

Project three vertices, skip if any \`w <= 0\`, fill in 2D with vertex colours. You will see a cube that is wrong when it straddles the camera, and depth fighting because you are not testing Z yet. That is expected. The lab is this picture with a moving camera.

Store \`invW = 1/w\` on the vertex **now**. Act 3.7 interpolates with it. If you drop it, affine UVs will crawl.

> **Failure mode.** Viewport as \`x * width\` without the 0.5 centering. Your pixel centres and edge functions disagree by half a pixel, and shared edges crack.`,
    pseudocode: [
      {
        title: 'Project a vertex',
        code: `fn project(p_world, P, V, W, H) → Vertex | None:
    clip ← P * V * (p_world, 1)
    if clip.w <= 0: return None
    ndc ← clip.xyz / clip.w
    return Vertex(
        x = (ndc.x*0.5+0.5)*W,
        y = (1-(ndc.y*0.5+0.5))*H,
        z = ndc.z,
        invW = 1/clip.w,
        ...
    )
`,
      },
    ],
    checklist: [
      'project() as above. Cube rasterized with Act 1 filler.',
      'invW stored per vertex.',
      'A vertex with w≤0 is skipped, not divided.',
    ],
    links: [
      { title: 'Khronos — viewport transform', url: 'https://www.khronos.org/opengl/wiki/Vertex_Post-Processing#Viewport_transform', why: 'The scale you are writing by hand.' },
      { title: 'lisyarus — NDC', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'A CPU rasterizer’s project().' },
      { title: 'Scratchapixel — rasterization', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/overview-rasterization-algorithm.html', why: 'From projected points to coverage.' },
      { title: 'tinyrenderer — projection', url: 'https://haqr.eu/tinyrenderer/projection/', why: 'The teaching shortcut, and where it lies.' },
    ],
    reveal: {
      notes: 'project() + draw a cube with fill_tri from Act 1. PPM. Depth test comes in 3.7.',
      python: `def project(m, x, y, z, W, H):
    cx,cy,cz,cw = mulv(m, x, y, z, 1.0)
    if cw <= 0:
        return None
    ndx, ndy, ndz = cx/cw, cy/cw, cz/cw
    return ((ndx*0.5+0.5)*W, (1-(ndy*0.5+0.5))*H, ndz, 1.0/cw)
`,
      c: `typedef struct { float x,y,z,invw; } PVert;
static int project(const M4 m, float x,float y,float z, int W,int H, PVert *o) {
  float c[4]; m4_mul_v4(m,x,y,z,1,c);
  if (c[3] <= 0) return 0;
  o->x = (c[0]/c[3]*0.5f+0.5f)*W;
  o->y = (1.f-(c[1]/c[3]*0.5f+0.5f))*H;
  o->z = c[2]/c[3];
  o->invw = 1.f/c[3];
  return 1;
}
`,
      cpp: `struct PVert { float x,y,z,invw; };
inline bool project(const M4& m, V3 p, int W, int H, PVert& o) {
  auto c = mul(m, V4{p.x,p.y,p.z,1});
  if (c.w <= 0) return false;
  o.x = (c.x/c.w*0.5f+0.5f)*W;
  o.y = (1.f-(c.y/c.w*0.5f+0.5f))*H;
  o.z = c.z/c.w;
  o.invw = 1.f/c.w;
  return true;
}
`,
    },
  },
  {
    id: '3.5-winding-culling',
    act: 3,
    order: 5,
    title: 'Winding and backface culling',
    dek: 'A 2D signed area in window space, with the Y-down sign flip. Cull before raster.',
    minutes: 25,
    schematicNode: 'clip',
    objectives: [
      'Define front faces as CCW in *view* space after Y-up projection.',
      'Compute signed area in Y-down window space and flip the test.',
      'Skip back faces before the bbox loop.',
    ],
    prereqs: ['3.4-clip-ndc-viewport'],
    body: `A closed mesh has two sides. The GPU drops the side that faces away. You do the same with a 2D cross product of two edges after projection:

$$
A = (b_x-a_x)(c_y-a_y) - (b_y-a_y)(c_x-a_x)
$$

In a Y-up space, CCW ⇒ \(A>0\). Our window Y is down, so the sign **flips**. The teaching engine skips \`area <= 0\` in window space for that reason (\`drawMesh\`). If you copy a GL snippet that culls \`area < 0\` without the flip, you will draw only insides.

Alternatively cull in view space: \(n \\cdot (p_a - \\mathrm{eye}) > 0\) with a geometric normal. That survives the Y-flip but fails for two-sided leaves (disable cull) and for degenerate projection.

Do **not** cull before clipping. A triangle that straddles the camera can have a screen-space area whose sign is nonsense.

> **Failure mode.** Mixing index winding (glTF is CCW) with a left-handed view matrix. Everything is inside-out and cull eats the world. Fix the matrix, not the indices.

Wireframe debug: draw all edges with cull off. If the solid path is empty, your area sign is wrong.`,
    pseudocode: [
      {
        title: 'Window-space cull',
        code: `fn front_facing(a, b, c) → bool:     # window coords, Y down
    area ← (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x)
    return area > 0    # matches src/engine/pipeline.ts
`,
      },
    ],
    checklist: [
      'Cube with cull on: you see 1–3 faces, not 6, from a corner.',
      'Disable cull: hidden faces overdraw (will fight in 3.7).',
      'Import a glTF later (Act 7) without reversing indices.',
    ],
    links: [
      { title: 'Khronos — Face Culling', url: 'https://www.khronos.org/opengl/wiki/Face_Culling', why: 'CCW vs CW, front vs back.' },
      { title: 'tinyrenderer — backface', url: 'https://haqr.eu/tinyrenderer/geometry/', why: 'n·v test they use before a proper clip.' },
      { title: 'Real-Time Rendering — culling', url: 'https://www.realtimerendering.com/', why: 'Where this sits next to frustum and occlusion cull.' },
      { title: 'glTF winding', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#_primitive_mode', why: 'CCW front by spec.' },
    ],
    reveal: {
      notes: 'Signed area in Y-down window space. Skip area≤0 before fill.',
      python: `def front_facing(a, b, c) -> bool:
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]) > 0.0
`,
      c: `static int front_facing(PVert a, PVert b, PVert c) {
  return (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x) > 0.f;
}
`,
      cpp: `inline bool front_facing(PVert a, PVert b, PVert c) {
  return (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x) > 0.f;
}
`,
    },
  },
  {
    id: '3.6-homogeneous-clip',
    act: 3,
    order: 6,
    title: 'Homogeneous clipping and guard bands',
    dek: 'Clip against ±w in 4D *before* the divide. Guard bands so most triangles never clip.',
    minutes: 45,
    schematicNode: 'clip',
    objectives: [
      'Clip a triangle against the six (or four XY + near) homogeneous planes.',
      'Explain why divide-first is a singularity at w=0.',
      'Use a guard band so only triangles near the camera or extreme FOV hit the clipper.',
    ],
    prereqs: ['3.5-winding-culling'],
    body: `If any vertex has \(w \\le 0\), or \(x\) outside \([-w,w]\), the projected 2D triangle is not the intersection of the 3D triangle with the film. You must clip in **4D**.

## Sutherland–Hodgman in homogeneous space

Same algorithm as Act 1.5, planes \(w \\pm x = 0\), \(w \\pm y = 0\), \(z \\ge 0\), \(z \\le w\). Intersection along an edge:

$$
t = \\frac{d_S}{d_S - d_E},\\qquad d = w_S - x_S
$$

for the \(x = w\) plane, and lerp **all** attributes (including \(w\)). Output is a convex polygon of up to 9 vertices; fan it.

A triangle entirely behind the camera becomes empty. A triangle that straddles the eye becomes a quad or pentagon that no longer crosses \(w=0\).

## Guard bands

Hardware (and GLimpSW) lets clip-space XY go to \(\\pm 2w\) or more and only runs the clipper for the rare triangles that still stick out or have \(w\\le 0\). Raster bbox clamp does the rest. Implement full clip first, then skip it when all three outcodes are zero and \(w>0\).

Cohen-Sutherland outcodes on the 6 planes: trivial accept (all inside), trivial reject (common bit), else clip.

> **Failure mode.** Clipping in NDC after divide. Vertices with negative \(w\) have already flown through infinity; lerp of their ndc is not a line on the film.

> **Failure mode.** Interpolating attributes in 4D without including \(w\). Perspective-correct interpolation in 3.7 will then be wrong on clipped triangles.`,
    pseudocode: [
      {
        title: 'Homogeneous edge clip (x = w)',
        code: `fn dist_x_pos(v) → v.w - v.x
fn clip_plane(poly, dist):
    out ← []
    S ← poly[-1]
    for E in poly:
        dS, dE ← dist(S), dist(E)
        if dS>=0 and dE>=0: emit E
        else if dS>=0 and dE<0: emit lerp(S,E, dS/(dS-dE))
        else if dS<0 and dE>=0: emit lerp(S,E, dS/(dS-dE)); emit E
        S ← E
    return out
`,
      },
    ],
    checklist: [
      'A triangle with one vertex behind the camera draws a clipped quad, no wild pixels.',
      'Outcodes: all-inside skips the clipper.',
      'Attributes (uv, colour) lerp in clip space including w.',
    ],
    links: [
      { title: 'Blinn — A Trip Down the Graphics Pipeline: clipping', url: 'https://ieeexplore.ieee.org/document/60732', why: 'Homogeneous clip explained by someone who shipped it.' },
      { title: 'GLimpSW clip notes', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Guard bands, outcodes, <0.1% of tris actually clip.' },
      { title: 'Scratchapixel — clipping', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/clipping-using-homogeneous-coordinates.html', why: 'If present; otherwise Blinn.' },
      { title: 'Sutherland–Hodgman', url: 'https://dl.acm.org/doi/10.1145/360767.360802', why: 'The 2D algorithm you already wrote, now in 4D.' },
    ],
    reveal: {
      notes: 'Clip against w-x ≥ 0 as a template; repeat for four XY planes and near. Fan the result.',
      python: `def lerp_v(s, e, t):
    return tuple(s[i] + t*(e[i]-s[i]) for i in range(len(s)))  # x,y,z,w,...

def clip_w_minus_x(poly):
    def d(v): return v[3]-v[0]
    out, s = [], poly[-1]
    for e in poly:
        ds, de = d(s), d(e)
        if ds >= 0 and de >= 0: out.append(e)
        elif ds >= 0 and de < 0: out.append(lerp_v(s,e, ds/(ds-de)))
        elif ds < 0 and de >= 0:
            out.append(lerp_v(s,e, ds/(ds-de))); out.append(e)
        s = e
    return out
`,
      c: `/* Vertex4 {x,y,z,w,r,g,b,u,v}. clip_plane() as in Python. Fan from v[0]. */
`,
      cpp: `// Homogeneous Sutherland–Hodgman on a small array<ClipV, 16>.
// Planes: ±x+w, ±y+w, z, w-z. Then project() each output vertex.
`,
    },
  },
  {
    id: '3.7-depth-reversez',
    act: 3,
    order: 7,
    title: 'Depth buffer, reverse-Z, 1/w interpolation',
    dek: 'The Z-test, why reverse-Z, and why UVs must interpolate a/w and 1/w.',
    minutes: 40,
    schematicNode: 'depth',
    labId: 'clip',
    objectives: [
      'Test and write reverse-Z (keep if z ≥ depth, clear to 0).',
      'Interpolate attributes as (Σ λᵢ aᵢ / wᵢ) / (Σ λᵢ / wᵢ).',
      'Show affine vs perspective-correct UVs on a large ground plane.',
    ],
    prereqs: ['3.6-homogeneous-clip'],
    body: `Two independent facts, both non-negotiable.

## Depth

After divide, \`ndc.z\` is a monotone function of view depth (in reverse-Z, nearer ⇒ larger). For each pixel, if the candidate \(z\) is **greater** than the stored depth, it is closer; write colour and depth. Clear depth to **0**. The teaching engine's \`plotLinear\` is this test.

Conventional Z (near=0, far=1, keep if z < depth, clear to 1) fights float precision. Do not "support both" in the inner loop. Pick reverse-Z.

## Perspective-correct attributes

Barycentric \(\\lambda\) in **window space** are not affine in world space. A quantity \(a\) that was linear in clip space (UV, colour, world pos) must be interpolated as

$$
a = \\frac{\\sum_i \\lambda_i a_i / w_i}{\\sum_i \\lambda_i / w_i}
$$

You already stored \`invW = 1/w\`. The inner loop is:

\`\`\`
invW = λ0*a.invW + λ1*b.invW + λ2*c.invW
u = (λ0*a.u*a.invW + …) / invW
\`\`\`

Affine interpolation (\`u = Σ λ u_i\`) makes textures crawl toward the horizon. Draw a checker floor with both and keep the screenshot on the fridge.

Depth itself can be interpolated with the same 1/w, or linearly in window space — for reverse-Z both are usable; be consistent with what you *test*.

> **Failure mode.** Using \`1/z_ndc\` as \`invW\`. ndc.z is not clip.w. You stored invW at project() for a reason.

The lab's reverse-Z toggle is the depth story. Texturing in Act 4 will make 1/w visible.`,
    pseudocode: [
      {
        title: 'Perspective-correct fill',
        code: `invW ← λ0*A.invW + λ1*B.invW + λ2*C.invW
w ← 1 / invW
z ← (λ0*A.z*A.invW + λ1*B.z*B.invW + λ2*C.z*C.invW) * w
if z < depth[x,y]: skip          # reverse-Z
u ← (λ0*A.u*A.invW + …) * w
write colour, depth[x,y] ← z
`,
      },
    ],
    checklist: [
      'Depth test reverse-Z. Two overlapping triangles: the nearer one wins, no order dependence for opaque.',
      'Checker plane to the horizon: affine vs correct side by side.',
      'invW comes from clip.w, not from ndc.z.',
    ],
    links: [
      { title: 'Low — Perspective texture mapping', url: 'https://www.cs.cmu.edu/afs/cs/academic/class/15462-s09/www/lec/09/lec09.pdf', why: 'Why 1/w. The original pain.' },
      { title: 'Nathan Reed — reverse-Z', url: 'https://developer.nvidia.com/content/depth-precision-visualized', why: 'Precision plots.' },
      { title: 'tinyrenderer — Z-buffer', url: 'https://haqr.eu/tinyrenderer/zbuffer/', why: 'The naive Z they use; you already did better.' },
      { title: 'Fabian Giesen — interpolation', url: 'https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/', why: 'Setup of 1/w planes.' },
    ],
    reveal: {
      notes: 'Inner loop with invW. Reverse-Z test. This is the rasterizer you keep until Act 6 replaces the walk.',
      python: `def plot(fb, x, y, z, r, g, b):
    i = y * fb.w + x
    if z < fb.depth[i]:
        return
    fb.depth[i] = z
    fb.set(x, y, r, g, b)

# inside the pixel loop, λ0,λ1,λ2 already computed:
# invw = λ0*A.invw + λ1*B.invw + λ2*C.invw
# w = 1.0 / invw
# z = (λ0*A.z*A.invw + λ1*B.z*B.invw + λ2*C.z*C.invw) * w
# u = (λ0*A.u*A.invw + λ1*B.u*B.invw + λ2*C.u*C.invw) * w
`,
      c: `/* plot_linear(): if (z < depth[i]) return; depth[i]=z; write sRGB.
   Pixel loop uses invw as in Python. */
`,
      cpp: `// Match src/engine/raster.ts fillTriangle. That file is the spec for this lesson.
`,
    },
  },
]

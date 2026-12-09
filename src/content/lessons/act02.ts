import type { Lesson } from '../types'

export const ACT2: Lesson[] = [
  {
    id: '2.1-vectors-bases',
    act: 2,
    order: 1,
    title: 'Points, vectors, bases',
    dek: 'The distinction that stops camera bugs: points have W=1, directions have W=0. Left- vs right-handed frames.',
    minutes: 35,
    schematicNode: 'math',
    objectives: [
      'Implement vec3 with add, sub, scale, dot, cross, normalize, and reject a NaN early.',
      'Explain points vs displacements, and why subtracting two points is a vector.',
      'Build an orthonormal basis from two vectors (look-at preview).',
    ],
    glossaryIds: ['vector', 'point', 'basis', 'right-handed', 'origin'],
    prereqs: ['1.5-clipping-aa'],
    body: `## Beginner

Lesson 0.0b named frames. This lesson is the small toolkit you will run billions of times.

- A {{point}} is a place (the camera, a vertex). Homogeneous w = 1.
- A {{vector}} is a displacement (velocity, a direction). w = 0, so a translation matrix must not move it.
- point − point = vector. point + vector = point. point + point is meaningless.
- A {{basis}} is three unit arrows (right, up, forward) plus an {{origin}}. {{right-handed}} means X × Y = Z. Foundry: Y up, camera looks down −Z.

Implement vec3 (add, sub, scale, dot, cross, normalize). Guard normalize(0) — it is a NaN factory that paints the whole screen garbage one frame later.

---

Graphics math is not "linear algebra class". It is a small set of operations you will run billions of times, on data with a **unit and a W**.

## Points and vectors

A **point** is a location in a frame. A **vector** is a displacement (or a direction+magnitude). Their difference:

- point − point = vector
- point + vector = point
- vector + vector = vector
- point + point is meaningless (unless you are averaging with barycentrics, which is an affine combination: weights sum to 1)

In homogeneous coordinates (next lesson) this is \(w=1\) vs \(w=0\). If you transform a direction with a matrix that has a translation, you have translated a direction. That is the classic "normals follow the object and pick up the camera offset" bug.

## Bases and handedness

Three orthonormal vectors \(e_x, e_y, e_z\) plus an origin define a frame. **Right-handed**: \(e_x \\times e_y = e_z\). We use right-handed **world** and **view** (camera looks down **−Z**, +Y up, +X right). This matches GL clip space's historical X-right Y-up, and most glTF.

Direct3D is often left-handed in older docs. Mixing a left-handed look-at with a right-handed projection inverts winding and "everything is inside out". Pick one, write it on the whiteboard, do not change it in Act 8.

## Cross and degenerate

\(\\mathbf{a}\\times\\mathbf{b}\) is zero when they are parallel. \`look_at\` when eye ≈ target produces a zero Z axis. Guard: if \`len2 < eps\` pick a fallback (previous frame's basis, or world up). \`normalize\` of a near-zero vector is a NaN factory that paints the whole framebuffer with garbage one frame later.

## Units

Store world units as metres. A camera at \(z=3\) looking at a 1 m cube is a real picture. A camera at \(z=300\) with near=0.1 and far=1e9 is a depth-precision suicide (Act 3.7) even if the picture "looks OK" in wireframe.

> **Failure mode.** Using Euler angles as your only rotation primitive and accumulating \`pitch += mouse_dy\` without wrapping. Fine for FPS pitch (clamped), lethal for object orientation. Quaternions in 2.3.

Dot product as cosine: \`n·l\` for Lambert. If you forget to normalize, the "light" is a scaled colour and you will "fix" it by multiplying magic numbers.`,
    pseudocode: [
      {
        title: 'vec3',
        code: `struct v3: x, y, z : f32

fn add(a,b) → a+b
fn sub(a,b) → a-b
fn scale(a,s) → a*s
fn dot(a,b) → a.x*b.x + a.y*b.y + a.z*b.z
fn cross(a,b) → (a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x)
fn len2(a) → dot(a,a)
fn normalize(a):
    l2 ← len2(a)
    if l2 < 1e-20: return (0,0,0)   # or assert
    return a / sqrt(l2)

fn orthonormal(forward, up):
    z ← normalize(forward)          # convention-dependent sign
    x ← normalize(cross(up, z))
    y ← cross(z, x)
    return x, y, z
`,
      },
    ],
    checklist: [
      'vec3 in a header/module used by everything else. No STL in the inner ops if you are in C++ competitive path (or forceinline them).',
      'Tests: cross of i,j is k; normalize of 0 is 0; dot of orthogonals is 0.',
      'A comment at the top of math.h: "right-handed, Y up, camera looks down -Z".',
    ],
    links: [
      { title: 'Scratchapixel — geometry', url: 'https://www.scratchapixel.com/lessons/mathematics-physics-for-computer-graphics/geometry/points-vectors-and-normals.html', why: 'Points vs vectors, normals vs directions.' },
      { title: '3Blue1Brown — Essence of linear algebra', url: 'https://www.3blue1brown.com/topics/linear-algebra', why: 'Bases as a picture. Watch once if the algebra is rusty.' },
      { title: 'Evans / Akenine-Möller — Real-Time Rendering math appendix', url: 'https://www.realtimerendering.com/', why: 'The conventions a renderer actually uses.' },
      { title: 'glTF coordinate system', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#coordinate-system-and-units', why: 'Y up, right-handed, metres. Match it and assets Just Work.' },
    ],
    reveal: {
      notes: 'A tiny vec3 module. This is the competitive inner loop later — keep it header-only in C++.',
      python: `from math import sqrt
from typing import NamedTuple

class V3(NamedTuple):
    x: float
    y: float
    z: float

def add(a: V3, b: V3) -> V3: return V3(a.x+b.x, a.y+b.y, a.z+b.z)
def sub(a: V3, b: V3) -> V3: return V3(a.x-b.x, a.y-b.y, a.z-b.z)
def scale(a: V3, s: float) -> V3: return V3(a.x*s, a.y*s, a.z*s)
def dot(a: V3, b: V3) -> float: return a.x*b.x + a.y*b.y + a.z*b.z
def cross(a: V3, b: V3) -> V3:
    return V3(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x)
def normalize(a: V3) -> V3:
    l2 = dot(a, a)
    if l2 < 1e-20: return V3(0, 0, 0)
    inv = 1.0 / sqrt(l2)
    return scale(a, inv)
`,
      c: `typedef struct { float x,y,z; } V3;
static V3 v3(float x,float y,float z){ return (V3){x,y,z}; }
static V3 vadd(V3 a,V3 b){ return v3(a.x+b.x,a.y+b.y,a.z+b.z); }
static V3 vsub(V3 a,V3 b){ return v3(a.x-b.x,a.y-b.y,a.z-b.z); }
static V3 vscale(V3 a,float s){ return v3(a.x*s,a.y*s,a.z*s); }
static float vdot(V3 a,V3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
static V3 vcross(V3 a,V3 b){ return v3(a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x); }
static V3 vnorm(V3 a){
  float l2=vdot(a,a); if(l2<1e-20f) return v3(0,0,0);
  return vscale(a, 1.f/sqrtf(l2));
}
`,
      cpp: `struct V3 { float x,y,z; };
inline V3 operator+(V3 a, V3 b){ return {a.x+b.x,a.y+b.y,a.z+b.z}; }
inline V3 operator-(V3 a, V3 b){ return {a.x-b.x,a.y-b.y,a.z-b.z}; }
inline V3 operator*(V3 a, float s){ return {a.x*s,a.y*s,a.z*s}; }
inline float dot(V3 a, V3 b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
inline V3 cross(V3 a, V3 b){ return {a.y*b.z-a.z*b.y, a.z*b.x-a.x*b.z, a.x*b.y-a.y*b.x}; }
inline V3 normalize(V3 a){
  float l2 = dot(a,a); if (l2 < 1e-20f) return {0,0,0};
  return a * (1.f / std::sqrt(l2));
}
`,
    },
  },
  {
    id: '2.2-matrices-homogeneous',
    act: 2,
    order: 2,
    title: 'mat4, composition, homogeneous coordinates',
    dek: 'Column-major 4×4, translation in the last column, and why a 4th coordinate exists.',
    minutes: 40,
    schematicNode: 'math',
    objectives: [
      'Store mat4 column-major (GL convention) and multiply M*v as columns.',
      'Build T, R, S and compose as T*R*S for TRS.',
      'Invert an affine transform cheaply (R^T and -R^T t).',
    ],
    glossaryIds: ['matrix', 'homogeneous', 'point', 'vector'],
    prereqs: ['2.1-vectors-bases'],
    body: `## Beginner

A 3×3 matrix can rotate and scale. It cannot **translate** (slide) a point — that would need an add. Trick: add a 4th number w. A {{point}} is (x, y, z, 1); a {{vector}} is (x, y, z, 0). Now a 4×4 {{matrix}} can rotate, scale, *and* translate in one multiply. That 4th coordinate is {{homogeneous}} coordinates.

Foundry stores the 16 numbers **column-major** (OpenGL’s convention). Translation lives in the last column. TRS means: scale the vertex, then rotate, then translate — written as the product T × R × S if the vertex sits on the right.

Projection (Act 3) is also a 4×4. After it, w is no longer 1; you divide by it, and that is perspective.

---

A 4×4 matrix is how we represent **any combination of rotation, scale, translation, and projection** as one multiply. Homogeneous coordinates make translation linear:

$$
\\begin{bmatrix} x' \\\\ y' \\\\ z' \\\\ w' \\end{bmatrix}
=
M
\\begin{bmatrix} x \\\\ y \\\\ z \\\\ 1 \\end{bmatrix}
$$

For a Euclidean transform, \(w' = 1\). For perspective, \(w' \\neq 1\) and the divide happens later (Act 3.4).

## Storage

**Column-major**, 16 floats, index \`col*4 + row\` (or a \`float m[4][4]\` with \`m[col][row]\`). This matches GL, glTF, and our TypeScript engine. Row-major is not wrong; mixing is. Write \`M[12], M[13], M[14]\` as the translation. If you put translation in 3, 7, 11 you are row-major in a column-major world.

## Composition

Matrices apply **right to left** on column vectors: \(P_{clip} = P \\, V \\, M \\, p_{model}\).

Local TRS for a node: first scale in local axes, then rotate, then translate:

$$
M = T \\, R \\, S
$$

Parent \\(\\times\\) local for world. If your cube scales about the world origin instead of its centre, you multiplied in the wrong order.

## Affine inverse

If \(M = \\begin{bmatrix} L & t \\\\ 0 & 1 \\end{bmatrix}\) with \(L\) a 3×3 rotation (or rotation×uniform scale),

$$
M^{-1} = \\begin{bmatrix} L^{-1} & -L^{-1}t \\\\ 0 & 1 \\end{bmatrix}
$$

and \(L^{-1} = L^{\\top}\) for pure rotation. Do **not** Gauss-Jordan a camera matrix every frame. Inverse-transpose of \(L\) is what transforms **normals** when scale is non-uniform.

## Directions

Transform a direction with \(w=0\): the translation column drops out. Transform a plane/normal with the inverse-transpose. Using \(M\) on a normal under non-uniform scale shears lighting.

> **Failure mode.** \`mvp = model * view * proj\` copied from a row-vector tutorial (HLSL often left-multiplies). Your projection will look like a random affine crush. Print a known point: origin in view should be \((0,0,d,1)\) after V.

Print matrices as 4 rows for humans even if you store columns.`,
    pseudocode: [
      {
        title: 'Column-major mul',
        code: `fn m4_mul(A, B) → C:          # C = A * B, column vectors
    for col in 0..4:
        for row in 0..4:
            C[col*4+row] = Σ_k A[k*4+row] * B[col*4+k]

fn m4_mul_vec4(M, v) → r:
    r.x = M[0]*v.x + M[4]*v.y + M[8]*v.z + M[12]*v.w
    r.y = M[1]*v.x + M[5]*v.y + M[9]*v.z + M[13]*v.w
    r.z = M[2]*v.x + M[6]*v.y + M[10]*v.z + M[14]*v.w
    r.w = M[3]*v.x + M[7]*v.y + M[11]*v.z + M[15]*v.w

fn m4_translate(t):
    I with [12],[13],[14] = t.xyz

fn m4_affine_inverse(M):      # assuming no projection
    L ← 3x3 of M
    t ← translation of M
    Li ← transpose(L)         # if orthonormal; else invert 3x3
    t' ← -Li * t
    return compose(Li, t')
`,
      },
    ],
    checklist: [
      'Identity, mul, mul_vec4, translate, scale, rotateY. Test: T*R of a point matches rotate-then-move.',
      'World = parent * local. A child offset in X moves in the parent’s X after parent rotation.',
      'Normal transform: inverse-transpose of the 3×3. Test with non-uniform scale.',
    ],
    links: [
      { title: 'Scratchapixel — 4×4 matrices', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/transforming-objects-using-matrices/using-4x4-matrices-transform-objects-3D.html', why: 'Homogeneous transforms with pictures.' },
      { title: 'Khronos — clip coordinates', url: 'https://www.khronos.org/opengl/wiki/Clip_Coordinate', why: 'Where M*V*P is going.' },
      { title: 'glTF node transforms', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#transformations', why: 'T * R * S as spec, not folklore.' },
      { title: 'Gribb/Hartmann — extracting planes from a matrix', url: 'https://www.cs.otago.ac.nz/postgrads/graphics/GP/PDF/Gribb-Hartmann-Frustum.pdf', why: 'You will need this for frustum cull in Act 7.' },
    ],
    reveal: {
      notes: 'Column-major mat4. Translation in indices 12,13,14. C++ keeps a 16-float struct.',
      python: `from array import array

def m4_ident():
    m = array('f', [0]*16); m[0]=m[5]=m[10]=m[15]=1; return m

def m4_mul(a, b):
    o = array('f', [0]*16)
    for c in range(4):
        for r in range(4):
            o[c*4+r] = a[0*4+r]*b[c*4+0] + a[1*4+r]*b[c*4+1] + a[2*4+r]*b[c*4+2] + a[3*4+r]*b[c*4+3]
    return o

def m4_mul_v4(m, x, y, z, w=1.0):
    return (
        m[0]*x + m[4]*y + m[8]*z + m[12]*w,
        m[1]*x + m[5]*y + m[9]*z + m[13]*w,
        m[2]*x + m[6]*y + m[10]*z + m[14]*w,
        m[3]*x + m[7]*y + m[11]*z + m[15]*w,
    )

def m4_translate(tx, ty, tz):
    m = m4_ident(); m[12], m[13], m[14] = tx, ty, tz; return m
`,
      c: `typedef float M4[16];
static void m4_ident(M4 m){ memset(m,0,16*4); m[0]=m[5]=m[10]=m[15]=1; }
static void m4_mul(M4 o, const M4 a, const M4 b){
  M4 t;
  for(int c=0;c<4;c++) for(int r=0;r<4;r++)
    t[c*4+r]=a[0*4+r]*b[c*4+0]+a[1*4+r]*b[c*4+1]+a[2*4+r]*b[c*4+2]+a[3*4+r]*b[c*4+3];
  memcpy(o,t,sizeof t);
}
static void m4_mul_v4(const M4 m, float x,float y,float z,float w, float *o){
  o[0]=m[0]*x+m[4]*y+m[8]*z+m[12]*w;
  o[1]=m[1]*x+m[5]*y+m[9]*z+m[13]*w;
  o[2]=m[2]*x+m[6]*y+m[10]*z+m[14]*w;
  o[3]=m[3]*x+m[7]*y+m[11]*z+m[15]*w;
}
`,
      cpp: `struct M4 { float m[16]; };
inline M4 ident(){ M4 o{}; o.m[0]=o.m[5]=o.m[10]=o.m[15]=1; return o; }
inline M4 operator*(const M4& a, const M4& b){
  M4 o{};
  for (int c=0;c<4;++c) for (int r=0;r<4;++r)
    o.m[c*4+r] = a.m[r]*b.m[c*4] + a.m[4+r]*b.m[c*4+1] + a.m[8+r]*b.m[c*4+2] + a.m[12+r]*b.m[c*4+3];
  return o;
}
inline V4 mul(const M4& a, V4 v){
  return { a.m[0]*v.x + a.m[4]*v.y + a.m[8]*v.z + a.m[12]*v.w,
           a.m[1]*v.x + a.m[5]*v.y + a.m[9]*v.z + a.m[13]*v.w,
           a.m[2]*v.x + a.m[6]*v.y + a.m[10]*v.z + a.m[14]*v.w,
           a.m[3]*v.x + a.m[7]*v.y + a.m[11]*v.z + a.m[15]*v.w };
}
`,
    },
  },
  {
    id: '2.3-rotations-quaternions',
    act: 2,
    order: 3,
    title: 'Rotations: matrices, Euler, quaternions',
    dek: 'Euler angles gimbal-lock. Matrices drift. Quaternions are the FPS camera and the animation joint.',
    minutes: 40,
    schematicNode: 'math',
    labId: 'frames',
    objectives: [
      'Convert yaw/pitch (FPS) to a quaternion and to a rotation matrix.',
      'Slerp two quaternions and see why lerp of Euler is not a rotation.',
      'Know when Euler is acceptable (clamped pitch).',
    ],
    glossaryIds: ['quaternion', 'euler-angles', 'gimbal-lock', 'matrix'],
    prereqs: ['2.2-matrices-homogeneous'],
    body: `## Beginner

Turning something in 3D looks easy (yaw, pitch, roll — {{euler-angles}}). Two traps:

- **{{gimbal-lock}}** — two axes line up and you lose a way to turn. FPS cameras dodge this by clamping pitch to ±89°. Free object orientation does not.
- **Matrices drift** — if you integrate a 3×3 rotation every frame, rounding knocks it off “length 1, columns perpendicular.”

A {{quaternion}} is four numbers that represent a rotation without those traps. The FPS camera *can* stay as yaw + clamped pitch (convert to a quat or a matrix when you need one). Animation joints and object spin should be quats. Slerp interpolates orientations; lerp of Euler angles is the wrong arc.

---

A rotation is an element of \(SO(3)\): orthonormal, det = 1. You may represent it as:

- **3×3 matrix** — easy to apply, 9 numbers, drifts off orthonormality if you integrate it.
- **Euler / Tait-Bryan** — three angles. Human, gimbal-locks, horrible to interpolate.
- **Quaternion** \(q = (x,y,z,w)\) with \(\\|q\\|=1\) — 4 numbers, slerp is well-defined, no gimbal lock.

## FPS camera

Yaw about world Y, pitch about the *camera's* X, clamp pitch to \(\\pm 1.2\) rad so you cannot flip. This *is* Euler, and it is the correct UI for a mouse. Convert to a quaternion each frame (or store the quat and apply incremental yaw/pitch as small quats). Never store \`yaw += dy\` *and* a matrix you also increment — two sources of truth.

The lab's orbit control is a yaw/pitch pair. The triad is the camera's \(x,y,z\) axes.

## Quaternion ops

Unit quaternion rotates \(v\) by \(q v q^{-1}\) (vector as a pure quat). Composition is multiplication. Inverse of a unit quat is the conjugate \((-x,-y,-z,w)\).

**Slerp** interpolates at constant angular speed. Nlerp (normalize(\((1-t)q_1 + t q_2\))) is cheaper and usually good enough for games if you keep the short path (\`if dot < 0: q2 = -q2\`).

## Skinning preview

A joint is a quaternion + translation (and sometimes scale). The palette of 4×4 matrices you multiply in the vertex shader in Act 7.5 is *computed from* quats, not stored as Euler.

> **Failure mode.** Renormalizing a matrix with Gram-Schmidt every frame in a random axis order, then wondering why the camera rolls. Use quats for orientation state.

> **Failure mode.** \`wxyz\` vs \`xyzw\` layout. glTF is \`xyzw\`. Document yours in one place.`,
    pseudocode: [
      {
        title: 'Yaw-pitch to quat, rotate vector',
        code: `fn quat_yaw_pitch(yaw, pitch) → q:
    hy ← yaw/2; hp ← pitch/2
    # q = quat_y(yaw) * quat_x(pitch)
    return (
      cos(hy)*sin(hp),
      sin(hy)*cos(hp),
      -sin(hy)*sin(hp),
      cos(hy)*cos(hp)
    )

fn quat_rotate(q, v) → v':
    u ← q.xyz
    t ← 2 * cross(u, v)
    return v + q.w * t + cross(u, t)

fn slerp(a, b, t):
    d ← dot(a,b)
    if d < 0: b ← -b; d ← -d
    if d > 0.9995: return normalize(a + t*(b-a))
    θ ← acos(d)
    return (sin((1-t)θ)*a + sin(tθ)*b) / sin(θ)
`,
      },
    ],
    checklist: [
      'quat from yaw/pitch. Rotate (0,0,-1) — that is camera forward.',
      'Slerp from identity to 180° about Y. Plot a point; it should travel on a circle, not a chord.',
      'Convert quat → mat3 for the vertex path. Do not convert every pixel.',
    ],
    links: [
      { title: '3Blue1Brown / Ben Eater — visual quaternions', url: 'https://eater.net/quaternions', why: 'The picture of a 3-sphere. Optional but clarifying.' },
      { title: 'Shoemake — Animating rotation with quaternion curves', url: 'https://www.cs.cmu.edu/~kiranb/animation/p245-shoemake.pdf', why: 'Slerp.' },
      { title: 'glTF quaternions', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#transformations', why: 'xyzw, Hamilton product.' },
      { title: 'Farzin — Quaternion to matrix', url: 'https://www.euclideanspace.com/maths/geometry/rotations/conversions/quaternionToMatrix/', why: 'The 3×3 you will actually type.' },
    ],
    reveal: {
      notes: 'Yaw-pitch quaternion and rotate. This is the FPS camera kernel.',
      python: `from math import cos, sin, acos
from .v3 import V3, add, cross, scale, dot, normalize  # your 2.1 module

def quat_yaw_pitch(yaw: float, pitch: float):
    hy, hp = yaw * 0.5, pitch * 0.5
    cy, sy, cp, sp = cos(hy), sin(hy), cos(hp), sin(hp)
    return (cy * sp, sy * cp, -sy * sp, cy * cp)  # x,y,z,w

def quat_rotate(q, v: V3) -> V3:
    x, y, z, w = q
    u = V3(x, y, z)
    t = scale(cross(u, v), 2.0)
    return add(add(v, scale(t, w)), cross(u, t))
`,
      c: `typedef struct { float x,y,z,w; } Quat;
static Quat quat_yaw_pitch(float yaw, float pitch){
  float hy=yaw*0.5f, hp=pitch*0.5f;
  float cy=cosf(hy), sy=sinf(hy), cp=cosf(hp), sp=sinf(hp);
  return (Quat){ cy*sp, sy*cp, -sy*sp, cy*cp };
}
static V3 quat_rotate(Quat q, V3 v){
  V3 u = {q.x,q.y,q.z};
  V3 t = vscale(vcross(u,v), 2.f);
  return vadd(vadd(v, vscale(t,q.w)), vcross(u,t));
}
`,
      cpp: `struct Quat { float x,y,z,w; };
inline Quat quat_yaw_pitch(float yaw, float pitch){
  float hy=yaw*0.5f, hp=pitch*0.5f;
  float cy=std::cos(hy), sy=std::sin(hy), cp=std::cos(hp), sp=std::sin(hp);
  return { cy*sp, sy*cp, -sy*sp, cy*cp };
}
inline V3 rotate(Quat q, V3 v){
  V3 u{q.x,q.y,q.z};
  V3 t = cross(u,v) * 2.f;
  return v + t * q.w + cross(u,t);
}
`,
    },
  },
  {
    id: '2.4-simd-math-lib',
    act: 2,
    order: 4,
    title: 'Designing a SIMD-friendly math library',
    dek: 'AoS vs SoA, alignment, and why your pretty Vec3 class becomes the bottleneck in Act 6.',
    minutes: 35,
    schematicNode: 'math',
    objectives: [
      'Choose AoS for gameplay objects and SoA for vertex buffers / raster packets.',
      'Align vertex packets to 32 bytes and keep hot structs ≤ one cache line when possible.',
      'Write a scalar API that can later be implemented with SSE without changing call sites.',
    ],
    glossaryIds: ['simd', 'soa', 'aos'],
    prereqs: ['2.3-rotations-quaternions'],
    body: `## Beginner

You will later transform 64 vertices at a time and test 8 pixels at a time ({{simd}} — one instruction, several floats). A pretty \`class Vec3\` with a virtual destructor makes that impossible.

Two layouts:

- **{{aos}}** (array of structures) — \`{x,y,z} {x,y,z} …\` Natural for one enemy.
- **{{soa}}** (structure of arrays) — all X’s together, all Y’s together. Natural for a packet of vertices.

Gameplay objects stay AoS. Vertex buffers and raster packets want SoA. Write a scalar API now that can grow SSE/AVX later without changing call sites. Align to 32 bytes. No virtuals in the inner ops.

---

Act 6 will transform 64 vertices at a time and test 8 pixels at a time. If your math library is \`class Vec3 { float x,y,z; virtual ... }\` you have already lost. Design now.

## AoS vs SoA

**Array of structures**: \`Vertex { p, n, uv } verts[N]\`. Good for one-off gameplay (an enemy position). Bad for SIMD: a load of 8 x-coordinates is a gather.

**Structure of arrays**: \`float x[N], y[N], z[N]\`. An SSE register is 4 consecutive x's. This is how a competitive software rasterizer stores transformed vertices (see GLimpSW's \`Positions[3][64]\`).

You will have both. Scene nodes: AoS. Mesh vertex buffer for the rasterizer: SoA, or AoS in RAM and **transpose to SoA packets** at the start of a draw.

## Alignment

\`alignas(32)\` on packet structs. \`posix_memalign\` / \`aligned_alloc\` for framebuffers you will stream with AVX. An unaligned \`movaps\` is a fault; \`movups\` is just slow.

Do not put a \`bool\` in the middle of a hot struct. Pack flags. A 64-byte struct that is 65 bytes with padding is a crime.

## API shape

Scalar:

\`\`\`
V3 add(V3, V3);
\`\`\`

Packet (Act 6):

\`\`\`
void add_px8(const float* ax, const float* ay, const float* az,
             const float* bx, ...
             float* ox, float* oy, float* oz);
\`\`\`

Or a \`V3x8\` wrapping \`__m256\`. Keep scalar code working; dispatch with a function pointer or a template \`using Lane = float | __m256\`.

## What not to do

- Eigen / glm in the inner raster loop. Fine for tools. The competitive path is 20 functions you wrote.
- Python \`numpy\` as the *engine*. Allowed as an experiment in the laboratory language, not as the C++ architecture.

> **Failure mode.** Premature SIMD of the game loop. Your 12 enemies do not need AVX. Your 2 million pixels do.

Measure: before Act 6, add a timer around vertex transform. That number is the one SIMD will eat.`,
    pseudocode: [
      {
        title: 'Dual layout',
        code: `struct VertexAoS:   # scene, tools, one-off
    p : v3
    n : v3
    uv : v2

struct VertexSoA:   # draw packet, 64 verts
    x[64], y[64], z[64] : f32   align 32
    nx[64], ny[64], nz[64]
    u[64], v[64]

fn aos_to_soa(src: VertexAoS[n], dst: VertexSoA):
    for i in 0..n:
        dst.x[i] ← src[i].p.x
        ...
`,
      },
    ],
    checklist: [
      'math.h is header-only (C++) or static inline (C). No virtuals.',
      'A VertexSoA packet type exists, even if you still fill triangles from AoS.',
      'Framebuffer colour allocation is 16-byte aligned (you did this in 1.1).',
      'Write one SSE (or NEON) add of four floats as a spike, behind #ifdef, not wired in.',
    ],
    links: [
      { title: 'Fabian Giesen — Fast software rasterizer notes', url: 'https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/', why: 'Setup vs inner loop, and why layout matters.' },
      { title: 'GLimpSW meshlet SoA', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Production-shaped packet layout.' },
      { title: 'Intel Intrinsics Guide', url: 'https://www.intel.com/content/www/us/en/docs/intrinsics-guide/index.html', why: 'You will live here in Act 6.4.' },
      { title: 'Agner Fog — optimizing C++', url: 'https://www.agner.org/optimize/', why: 'Cache, ABI, SIMD without folklore.' },
    ],
    reveal: {
      notes: 'AoS vertex + SoA packet transpose. The SIMD spike is commented; Act 6.4 fills it in.',
      python: `from dataclasses import dataclass
from array import array

@dataclass
class Vertex:
    x: float; y: float; z: float
    nx: float; ny: float; nz: float
    u: float; v: float

class Packet:
    def __init__(self, n: int = 64):
        self.n = n
        self.x = array('f', [0])*n
        self.y = array('f', [0])*n
        self.z = array('f', [0])*n

def transpose(src: list[Vertex], dst: Packet) -> None:
    n = min(len(src), dst.n)
    for i in range(n):
        dst.x[i], dst.y[i], dst.z[i] = src[i].x, src[i].y, src[i].z
`,
      c: `typedef struct { float x,y,z,nx,ny,nz,u,v; } Vertex;
typedef struct { _Alignas(32) float x[64], y[64], z[64]; int n; } Packet;
static void aos_to_soa(const Vertex *src, int count, Packet *p){
  p->n = count < 64 ? count : 64;
  for (int i=0;i<p->n;i++){ p->x[i]=src[i].x; p->y[i]=src[i].y; p->z[i]=src[i].z; }
}
/* Act 6.4:
#include <immintrin.h>
__m256 vx = _mm256_load_ps(p->x + i);
*/
`,
      cpp: `struct alignas(32) Packet {
  float x[64], y[64], z[64];
  int n = 0;
};
struct Vertex { float x,y,z,nx,ny,nz,u,v; };
inline void aos_to_soa(const Vertex* src, int count, Packet& p) {
  p.n = count < 64 ? count : 64;
  for (int i = 0; i < p.n; ++i) { p.x[i]=src[i].x; p.y[i]=src[i].y; p.z[i]=src[i].z; }
}
`,
    },
  },
]

import type { Lesson } from '../types'

export const ACT1: Lesson[] = [
  {
    id: '1.1-framebuffer-memory',
    act: 1,
    order: 1,
    title: 'Framebuffer as a memory problem',
    dek: 'Formats, swizzle, pitch, and why a tiled layout exists before you ever write a triangle.',
    minutes: 30,
    schematicNode: 'fb',
    objectives: [
      'Choose a pixel format and document the swizzle your present path expects.',
      'Implement padded pitch and prove a wrong stride shears the image.',
      'Explain linear vs tiled (Morton/Z-order) layouts and when each wins.',
    ],
    glossaryIds: ['framebuffer', 'pitch', 'pixel', 'depth-buffer'],
    prereqs: ['0.3-platform-contract'],
    body: `## Beginner

Act 0 gave you a grid of colours. This lesson is the same grid treated as **engineering**: a contract (width, height, {{pitch}}, channel order) and a rule for who may write it while the window is reading it.

If one sentence will do: **wrong row length shears the picture and looks like a camera bug.** Prove it with a checkerboard dump.

You also allocate a {{depth-buffer}} now (one float per pixel, cleared to 0). You will not test it until Act 3. Planting it early means you do not reshuffle memory later.

---

A framebuffer is not an image. It is a **memory allocation with a contract**: width, height, pitch, channel order, and a rule for who may write it during present.

## Packed RGBA8

Four bytes per pixel, row-major, origin top-left (we pick this and never mix it with GL's bottom-left without a flip). Byte 0 is R if you own the buffer; X11 on little-endian often wants \`0x00RRGGBB\` in a \`uint32_t\`, which is B, G, R, X in memory. Swizzle **once** at present, not in \`set_pixel\`. Shading stays RGB in registers.

\`pitch\` is the byte distance between row \(y\) and \(y+1\). Align it to 16 or 64 bytes so SIMD stores never split a cache line. Then:

\`\`\`
i = y * pitch + x * 4
\`\`\`

If you use \`y * width + x\` while present uses pitch, the picture shears. That bug looks like a projection error. It is a multiply.

## Depth next to colour — or not

A second allocation of \`float\` per pixel is the simple choice. Interleaving colour+depth in an SoA-of-tiles is faster later (Act 6) because the 8×8 block you are rasterizing stays hot. Do not interleave too early; get addressing right on two linear buffers first.

Reverse-Z lives in the depth buffer: clear to **0**, keep a fragment if \`z >= depth[i]\` (near maps to 1). Allocate it now even if you only clear it.

## Tiling

GPUs and high-performance software rasterizers store colour in **tiles** (e.g. 8×8 or 32×32) in Morton/Z-order so a triangle's footprints hit one cache line instead of one line per row. Address translation:

$$
\\mathrm{idx} = \\mathrm{tileIndex}(x,y)\\cdot 64 + \\mathrm{morton}(x\\bmod 8, y\\bmod 8)
$$

Linear is correct. Tiled is a later optimization you should know exists so you do not "optimize" by switching to SoA of full-screen planes that thrash.

> **Failure mode.** Premature HDR. You do not need \`float\` colour until Bloom/PBR blow the range. 8-bit linear is already wrong; 8-bit sRGB + float working registers is enough through Act 4.

## Ownership

The rasterizer writes. The present path reads. Never let X11 (or anyone) realloc your buffer. Double-buffer if you tear: two colour allocations, swap the pointer you blit. Depth can be single-buffered; you clear it every frame anyway.`,
    pseudocode: [
      {
        title: 'Addressing',
        code: `struct Framebuffer:
    w, h, pitch
    rgba : u8[pitch * h]
    depth : f32[w * h]          # reverse-Z, clear to 0

fn px(fb, x, y) → &fb.rgba[y * fb.pitch + x * 4]
fn dz(fb, x, y) → &fb.depth[y * fb.w + x]

fn present(fb):
    for y in 0..h:
        swizzle_row_to_native(px(fb, 0, y), native_row[y], fb.w)
    blit(native)
`,
      },
    ],
    checklist: [
      'Framebuffer with explicit pitch (align 16). Unit test: write a checker, dump PPM using pitch, then dump using width*4 and see the shear.',
      'Document native present swizzle in a comment next to platform_present.',
      'Depth buffer allocated, cleared to 0. No tests against it yet.',
      'set_pixel rejects x,y outside [0,w)×[0,h). No wrap.',
    ],
    links: [
      { title: 'tinyrenderer lesson 1 — the framebuffer', url: 'https://haqr.eu/tinyrenderer/bresenham/', why: 'TGA origin and packed colour; compare with our top-left RGBA.' },
      { title: 'Abrash — Graphics Programming Black Book ch. 49', url: 'https://www.jagregory.com/abrash-black-book/', why: 'Why cache lines and layout dominate fill rate, still true.' },
      { title: 'Morton codes', url: 'https://en.wikipedia.org/wiki/Z-order_curve', why: 'The function behind tiled framebuffers.' },
      { title: 'Intel: software occlusion culling layouts', url: 'https://www.intel.com/content/www/us/en/developer/articles/technical/masked-software-occlusion-culling.html', why: 'Tiled depth as used in production CPU cullers.' },
    ],
    reveal: {
      notes: 'Padded pitch + checker dump. The second PPM uses a wrong stride on purpose so you can see shear. Delete that path after you believe it.',
      python: `from array import array

class Framebuffer:
    def __init__(self, w: int, h: int, align: int = 16):
        self.w, self.h = w, h
        self.pitch = (w * 4 + align - 1) // align * align
        self.rgba = bytearray(self.pitch * h)
        self.depth = array('f', [0.0]) * (w * h)

    def set(self, x: int, y: int, r: int, g: int, b: int) -> None:
        if x < 0 or y < 0 or x >= self.w or y >= self.h:
            return
        i = y * self.pitch + x * 4
        self.rgba[i:i + 4] = bytes((r, g, b, 255))

def write(path: str, fb: Framebuffer, pitch: int) -> None:
    with open(path, 'wb') as f:
        f.write(f'P6\\n{fb.w} {fb.h}\\n255\\n'.encode())
        for y in range(fb.h):
            row = y * pitch
            for x in range(fb.w):
                i = row + x * 4
                f.write(bytes(fb.rgba[i:i + 3]))

fb = Framebuffer(65, 32)
for y in range(fb.h):
    for x in range(fb.w):
        on = ((x >> 3) + (y >> 3)) & 1
        c = 230 if on else 20
        fb.set(x, y, c, 40, 40 if not on else 180)
write('foundry_1_1.ppm', fb, fb.pitch)
write('foundry_1_1_sheared.ppm', fb, fb.w * 4)
`,
      c: `#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
typedef struct { int w, h, pitch; uint8_t *rgba; float *depth; } FB;
static FB fb_new(int w, int h) {
  FB f = {.w=w,.h=h,.pitch=(w*4+15)&~15};
  f.rgba = calloc((size_t)f.pitch*h,1);
  f.depth = calloc((size_t)w*h,sizeof(float));
  return f;
}
static void set(FB *f,int x,int y,int r,int g,int b){
  if((unsigned)x>=(unsigned)f->w||(unsigned)y>=(unsigned)f->h) return;
  uint8_t *p=f->rgba+y*f->pitch+x*4; p[0]=r;p[1]=g;p[2]=b;p[3]=255;
}
static void dump(const char *path, FB *f, int pitch){
  FILE *fp=fopen(path,"wb"); fprintf(fp,"P6\\n%d %d\\n255\\n",f->w,f->h);
  for(int y=0;y<f->h;y++) for(int x=0;x<f->w;x++) fwrite(f->rgba+y*pitch+x*4,1,3,fp);
  fclose(fp);
}
int main(void){
  FB f=fb_new(65,32);
  for(int y=0;y<f.h;y++) for(int x=0;x<f.w;x++){
    int on=((x>>3)+(y>>3))&1; set(&f,x,y,on?230:20,40,on?180:40);
  }
  dump("foundry_1_1.ppm",&f,f.pitch);
  dump("foundry_1_1_sheared.ppm",&f,f.w*4);
}
`,
      cpp: `#include <cstdint>
#include <fstream>
#include <vector>
struct FB {
  int w, h, pitch;
  std::vector<uint8_t> rgba;
  std::vector<float> depth;
  FB(int w, int h): w(w), h(h), pitch((w * 4 + 15) & ~15),
    rgba(size_t(pitch * h), 0), depth(size_t(w * h), 0.f) {}
  void set(int x, int y, uint8_t r, uint8_t g, uint8_t b) {
    if ((unsigned)x >= (unsigned)w || (unsigned)y >= (unsigned)h) return;
    auto* p = rgba.data() + y * pitch + x * 4;
    p[0]=r; p[1]=g; p[2]=b; p[3]=255;
  }
};
static void dump(const char* path, const FB& f, int pitch) {
  std::ofstream o(path, std::ios::binary);
  o << "P6\\n" << f.w << " " << f.h << "\\n255\\n";
  for (int y = 0; y < f.h; ++y)
    for (int x = 0; x < f.w; ++x)
      o.write(reinterpret_cast<const char*>(f.rgba.data() + y * pitch + x * 4), 3);
}
int main() {
  FB f(65, 32);
  for (int y = 0; y < f.h; ++y)
    for (int x = 0; x < f.w; ++x) {
      bool on = ((x >> 3) + (y >> 3)) & 1;
      f.set(x, y, on ? 230 : 20, 40, on ? 180 : 40);
    }
  dump("foundry_1_1.ppm", f, f.pitch);
  dump("foundry_1_1_sheared.ppm", f, f.w * 4);
}
`,
    },
  },
  {
    id: '1.2-bresenham',
    act: 1,
    order: 2,
    title: 'Lines: DDA then Bresenham',
    dek: 'Integer error terms still matter. A line is the first rasterizer inner loop you can reason about.',
    minutes: 35,
    schematicNode: 'draw2d',
    objectives: [
      'Implement DDA and Bresenham and know why the latter avoids per-pixel division.',
      'Handle all octants, including vertical and one-pixel degenerates.',
      'State the diamond-exit / raster rules at a high level; do not obsess yet.',
    ],
    glossaryIds: ['bresenham', 'dda', 'pixel', 'rasterization'],
    prereqs: ['1.1-framebuffer-memory'],
    body: `## Beginner

A line on graph paper is obvious. On a pixel grid you must **choose which squares it paints**. That choice is {{rasterization}} in one dimension.

Two recipes:

- **{{dda}}** — walk with floats, round to the nearest pixel. Easy. A→B and B→A can light different pixels if you round sloppily (cracks in a wireframe).
- **{{bresenham}}** — stay in integers with an error term. No divide per pixel. GPUs do not run this for triangles, but the error-term idea is hiding inside the next two lessons.

Handle all directions (including straight vertical) and the one-pixel “line.”

---

A line from \((x_0,y_0)\) to \((x_1,y_1)\) in pixel space is an **implicit** object. You must decide which pixels it covers.

## DDA

Parametrize \(t \\in [0,1]\), step by \(1/\\max(|\\Delta x|,|\\Delta y|)\), round. This is one floating add per axis per pixel. Fine. It also produces different pixels depending on who is p0 vs p1 if you are sloppy with rounding — **non-commutative** draws show cracks in wireframes.

## Bresenham

Stay in integers. For the octant \(|\\Delta x| \\ge |\\Delta y|\), \(x\) always increments, \(y\) increments when an error term crosses zero:

$$
e \\leftarrow e + 2\\Delta y,\\quad \\text{if } e \\ge \\Delta x \\text{ then } y \\mathrel{+}= s_y,\\; e \\leftarrow e - 2\\Delta x
$$

No divide, no float. GPU hardware does not run Bresenham for triangles, but the **error-term** idea is the same one hiding inside Pineda edge functions (next two lessons).

All eight octants: swap axes if \(|\\Delta y| > |\\Delta x|\), track \(s_x, s_y \\in \\{-1,+1\\}\).

## Why this is in a 3D course

Wireframe debug views of clip space, bounding boxes, and navmesh edges are how you will *see* bugs in Acts 3–9. If your line function skips endpoints or double-writes the join, your debug overlay lies.

> **Failure mode.** Using \`round(y)\` in DDA and then connecting triangle edges as three lines to "fill". That is not a fill rule. Adjacent triangles will leave holes. Fill is a coverage test, not a stroke.

Wu antialiasing (Act 1.5) is Bresenham with a second pixel and a coverage weight. Do not start there.`,
    pseudocode: [
      {
        title: 'Bresenham, all octants',
        code: `fn line(fb, x0, y0, x1, y1, rgb):
    dx ← abs(x1-x0); sx ← sign(x1-x0)
    dy ← abs(y1-y0); sy ← sign(y1-y0)
    err ← dx - dy
    loop:
        fb.set(x0, y0, rgb)
        if x0==x1 and y0==y1: return
        e2 ← 2*err
        if e2 > -dy: err -= dy; x0 += sx
        if e2 <  dx: err += dx; y0 += sy
`,
      },
    ],
    checklist: [
      'line() covers all octants and the zero-length case (one pixel).',
      'Draw a clock of 16 lines from the centre. No gaps at the origin.',
      'Do not use lines to fill triangles.',
    ],
    links: [
      { title: 'Bresenham 1965', url: 'https://dl.acm.org/doi/10.1145/1465611.1465619', why: 'The original integer algorithm.' },
      { title: 'tinyrenderer — line sweeping', url: 'https://haqr.eu/tinyrenderer/bresenham/', why: 'The teaching derivation we assume you can follow.' },
      { title: 'Rasterization rules (Direct3D / GL)', url: 'https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules', why: 'What "which pixel does a line hit" means in APIs. Read, do not copy yet.' },
      { title: 'Xiaolin Wu line algorithm', url: 'https://en.wikipedia.org/wiki/Xiaolin_Wu%27s_line_algorithm', why: 'Coverage as a second channel; preview of Act 1.5.' },
    ],
    reveal: {
      notes: 'Bresenham into the framebuffer from 1.1. Sixteen rays. PPM out.',
      python: `from math import cos, sin, pi

# assume Framebuffer.set from 1.1
def line(fb, x0, y0, x1, y1, rgb):
    x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
    dx, dy = abs(x1 - x0), abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx - dy
    while True:
        fb.set(x0, y0, *rgb)
        if x0 == x1 and y0 == y1:
            return
        e2 = 2 * err
        if e2 > -dy:
            err -= dy; x0 += sx
        if e2 < dx:
            err += dx; y0 += sy

# fb = Framebuffer(256, 256); cx=cy=128
# for k in range(16):
#     a = k * pi / 8
#     line(fb, cx, cy, cx+int(110*cos(a)), cy+int(110*sin(a)), (62, 224, 197))
`,
      c: `static void line(FB *f, int x0, int y0, int x1, int y1, int r, int g, int b) {
  int dx = abs(x1-x0), sx = x0<x1?1:-1;
  int dy = abs(y1-y0), sy = y0<y1?1:-1;
  int err = dx - dy;
  for (;;) {
    set(f, x0, y0, r, g, b);
    if (x0==x1 && y0==y1) break;
    int e2 = 2*err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 <  dx) { err += dx; y0 += sy; }
  }
}
`,
      cpp: `void line(FB& f, int x0, int y0, int x1, int y1, uint8_t r, uint8_t g, uint8_t b) {
  int dx = std::abs(x1-x0), sx = x0<x1?1:-1;
  int dy = std::abs(y1-y0), sy = y0<y1?1:-1;
  int err = dx - dy;
  for (;;) {
    f.set(x0, y0, r, g, b);
    if (x0==x1 && y0==y1) break;
    int e2 = 2*err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 <  dx) { err += dx; y0 += sy; }
  }
}
`,
    },
  },
  {
    id: '1.3-barycentric',
    act: 1,
    order: 3,
    title: 'Triangles via barycentric coordinates',
    dek: 'A pixel is inside a triangle iff three weights are non-negative and sum to one. Those weights interpolate everything later.',
    minutes: 40,
    schematicNode: 'draw2d',
    labId: 'triangle',
    objectives: [
      'Derive barycentric weights from areas / the 2×2 inverse.',
      'Fill a triangle by testing the bounding box.',
      'Interpolate vertex colours with the same weights.',
    ],
    glossaryIds: ['barycentric', 'triangle', 'rasterization'],
    prereqs: ['1.2-bresenham'],
    body: `## Beginner

A {{triangle}} is three corners. A pixel is inside it if it sits on the “right side” of all three edges.

{{barycentric}} coordinates are three weights (α, β, γ) that say *how much* of each corner you are. They sum to 1. If any weight is negative, you are outside. If they are all ≥ 0, you are inside — paint the pixel.

The same weights mix the corners’ colours (and, later, texture coordinates and normals). One idea, two jobs: inside-test and interpolation.

Recipe: walk every pixel in the triangle’s bounding box, compute the three weights, keep or skip.

---

Any point \(P\) in the plane of triangle \(ABC\) can be written

$$
P = \\lambda_A A + \\lambda_B B + \\lambda_C C,\\qquad \\lambda_A+\\lambda_B+\\lambda_C=1.
$$

The \(\\lambda\) are **barycentric coordinates**. \(P\) is inside (including boundary) iff all \(\\lambda \\ge 0\).

## Computing them

One construction: \(\\lambda_A\) is the signed area of \(PBC\) over signed area of \(ABC\):

$$
\\lambda_A = \\frac{(B_x-P_x)(C_y-P_y)-(C_x-P_x)(B_y-P_y)}{(B_x-A_x)(C_y-A_y)-(C_x-A_x)(B_y-A_y)}.
$$

Cyclic for the others. The denominator is twice the signed area. If it is ~0 the triangle is degenerate — skip it.

Sample at **pixel centres** \((x+0.5,\\,y+0.5)\). Sampling integers puts you on a different grid than GPUs and your later edge functions will disagree.

## Bounding box

Loop \(x,y\) in the integer box of the three vertices, clamped to the framebuffer. Test \(\\lambda\). This is \(O(\\text{bbox pixels})\), which for a needle triangle is almost all rejects. That is why Act 6 exists. For now it is correct.

## Interpolation

Colour, UVs, normals — anything defined at vertices — interpolate with \(\\lambda\). In 2D this is affine and correct. In 3D after perspective, it is **wrong** unless you interpolate \(a/w\) and \(1/w\) (Act 3.7). Do not add perspective yet. Paint vertex colours in 2D until you can see RGB barycentric heat (toggle the lab).

## Fill rules

Shared edges must be drawn by exactly one of two adjacent triangles. The GPU **top-left** rule: a pixel on an edge belongs to the triangle if the edge is a top edge or a left edge. Implementing it now prevents 1-pixel cracks later. Approximate version: use \`>= 0\` on two weights and \`> 0\` on one consistent edge. Precise version: test edge functions with a bias on exclusive edges.

> **Failure mode.** Testing "point in triangle" with three half-plane tests built from *unnormalized* edge equations of different scales, then comparing to 0 with mixed float noise. Use one consistent formula.

Drag the lab vertices. When a weight goes negative you are outside. RGB mode is the three \(\\lambda\) as colour — that picture *is* interpolation.`,
    pseudocode: [
      {
        title: 'Barycentric fill',
        code: `fn bary(A, B, C, P) → (λA, λB, λC):
    area ← edge(A, B, C)
    if abs(area) < eps: return outside
    λA ← edge(P, B, C) / area
    λB ← edge(A, P, C) / area
    λC ← edge(A, B, P) / area
    return (λA, λB, λC)

fn fill(fb, A, B, C, colA, colB, colC):
    box ← intersect(bbox(A,B,C), fb.rect)
    for y in box: for x in box:
        λ ← bary(A,B,C, (x+0.5, y+0.5))
        if λA<0 or λB<0 or λC<0: continue
        rgb ← λA*colA + λB*colB + λC*colC
        fb.set(x,y, to_srgb(rgb))
`,
      },
    ],
    checklist: [
      'edge(a,b,c) = (c-a)×(b-a) in 2D (signed).',
      'Fill with pixel-centre sampling. Vertex colours interpolate.',
      'Degenerate (area ~ 0) triangles are skipped, not NaN-sprayed.',
      'A pair of triangles sharing an edge should not produce a hole (bias or top-left).',
    ],
    links: [
      { title: 'tinyrenderer — barycentric', url: 'https://haqr.eu/tinyrenderer/barycentric/', why: 'The geometric picture and the interpolation argument.' },
      { title: 'Scratchapixel — rasterization', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/rasterization-practical-implementation/overview-rasterization-algorithm.html', why: 'Bbox + inside test, then they move to edge functions.' },
      { title: 'Pineda 1988', url: 'https://www.cs.drexel.edu/~david/Classes/Papers/comp175-06-pineda.pdf', why: 'Read after this lesson; implement in 1.4.' },
      { title: 'Top-left rule', url: 'https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules', why: 'Crack-free meshes.' },
    ],
    reveal: {
      notes: '2D barycentric fill, vertex colours, PPM. Sample at pixel centres.',
      python: `def edge(ax, ay, bx, by, cx, cy):
    return (cx - ax) * (by - ay) - (cy - ay) * (bx - ax)

def fill_tri(fb, a, b, c, ca, cb, cc):
    minx, maxx = max(0, int(min(a[0], b[0], c[0]))), min(fb.w - 1, int(max(a[0], b[0], c[0])))
    miny, maxy = max(0, int(min(a[1], b[1], c[1]))), min(fb.h - 1, int(max(a[1], b[1], c[1])))
    area = edge(*a, *b, *c)
    if abs(area) < 1e-8:
        return
    inv = 1.0 / area
    for y in range(miny, maxy + 1):
        for x in range(minx, maxx + 1):
            px, py = x + 0.5, y + 0.5
            w0 = edge(px, py, *b, *c) * inv
            w1 = edge(*a, px, py, *c) * inv
            w2 = edge(*a, *b, px, py) * inv
            if w0 < 0 or w1 < 0 or w2 < 0:
                continue
            r = w0*ca[0] + w1*cb[0] + w2*cc[0]
            g = w0*ca[1] + w1*cb[1] + w2*cc[1]
            bl = w0*ca[2] + w1*cb[2] + w2*cc[2]
            fb.set(x, y, int(r), int(g), int(bl))
`,
      c: `static float edge(float ax,float ay,float bx,float by,float cx,float cy){
  return (cx-ax)*(by-ay)-(cy-ay)*(bx-ax);
}
static void fill_tri(FB *f, float A[2], float B[2], float C[2], float ca[3], float cb[3], float cc[3]) {
  int minx = (int)fminf(fminf(A[0],B[0]),C[0]), maxx = (int)fmaxf(fmaxf(A[0],B[0]),C[0]);
  int miny = (int)fminf(fminf(A[1],B[1]),C[1]), maxy = (int)fmaxf(fmaxf(A[1],B[1]),C[1]);
  if (minx<0) minx=0; if (miny<0) miny=0; if (maxx>=f->w) maxx=f->w-1; if (maxy>=f->h) maxy=f->h-1;
  float area = edge(A[0],A[1],B[0],B[1],C[0],C[1]);
  if (fabsf(area) < 1e-8f) return;
  float inv = 1.f/area;
  for (int y=miny;y<=maxy;y++) for (int x=minx;x<=maxx;x++) {
    float px=x+0.5f, py=y+0.5f;
    float w0 = edge(px,py,B[0],B[1],C[0],C[1])*inv;
    float w1 = edge(A[0],A[1],px,py,C[0],C[1])*inv;
    float w2 = edge(A[0],A[1],B[0],B[1],px,py)*inv;
    if (w0<0||w1<0||w2<0) continue;
    set(f,x,y,(int)(w0*ca[0]+w1*cb[0]+w2*cc[0]),
              (int)(w0*ca[1]+w1*cb[1]+w2*cc[1]),
              (int)(w0*ca[2]+w1*cb[2]+w2*cc[2]));
  }
}
`,
      cpp: `inline float edge(float ax,float ay,float bx,float by,float cx,float cy){
  return (cx-ax)*(by-ay)-(cy-ay)*(bx-ax);
}
void fill_tri(FB& f, const float A[2], const float B[2], const float C[2],
              const float ca[3], const float cb[3], const float cc[3]) {
  int minx = std::max(0, (int)std::floor(std::min({A[0],B[0],C[0]})));
  int maxx = std::min(f.w-1, (int)std::ceil(std::max({A[0],B[0],C[0]})));
  int miny = std::max(0, (int)std::floor(std::min({A[1],B[1],C[1]})));
  int maxy = std::min(f.h-1, (int)std::ceil(std::max({A[1],B[1],C[1]})));
  float area = edge(A[0],A[1],B[0],B[1],C[0],C[1]);
  if (std::abs(area) < 1e-8f) return;
  float inv = 1.f/area;
  for (int y=miny;y<=maxy;++y) for (int x=minx;x<=maxx;++x) {
    float px=x+0.5f, py=y+0.5f;
    float w0 = edge(px,py,B[0],B[1],C[0],C[1])*inv;
    float w1 = edge(A[0],A[1],px,py,C[0],C[1])*inv;
    float w2 = edge(A[0],A[1],B[0],B[1],px,py)*inv;
    if (w0<0||w1<0||w2<0) continue;
    f.set(x,y, uint8_t(w0*ca[0]+w1*cb[0]+w2*cc[0]),
               uint8_t(w0*ca[1]+w1*cb[1]+w2*cc[1]),
               uint8_t(w0*ca[2]+w1*cb[2]+w2*cc[2]));
  }
}
`,
    },
  },
  {
    id: '1.4-half-space',
    act: 1,
    order: 4,
    title: 'Pineda half-space edge functions',
    dek: 'This is what GPUs actually run: three linear functions of (x,y), incremented by constants as you walk.',
    minutes: 40,
    schematicNode: 'draw2d',
    labId: 'triangle',
    objectives: [
      'Write the edge function E_AB(P) = (P-A)×(B-A) and relate it to barycentrics.',
      'Walk a bounding box incrementing E by (B-A).y and (A-B).x per step.',
      'State how 8×8 blocks reuse the same idea (Act 6).',
    ],
    glossaryIds: ['half-space', 'barycentric', 'rasterization', 'simd'],
    prereqs: ['1.3-barycentric'],
    body: `## Beginner

Last lesson tested “inside” with three weights per pixel. This lesson is the same test written as three **{{half-space}}** (edge) functions of (x, y).

For each edge AB, E(P) tells you which side of the line P is on. Inside = all three E have the same sign.

The reason this is the GPU (and Act 6) inner loop: when you take one step to the right, E changes by a **constant**. You add, you do not recompute a cross product. Eight pixels in a row become eight adds — that is {{simd}} later.

If barycentrics clicked, this is those weights before you divide by the triangle’s area.

---

Barycentric weights *are* normalized edge functions. Define

$$
E_{AB}(P) = (P_x-A_x)(B_y-A_y) - (P_y-A_y)(B_x-A_x).
$$

\(E_{AB}(P) > 0\) on one side of the directed line \(AB\). Inside the triangle (consistent winding) is the conjunction of three such tests. Divide by \(2\\,\\mathrm{area}\) and you have \(\\lambda\).

## Why Pineda (1988)

\(E\) is **affine** in \(P\). Stepping \(x \\mapsto x+1\) adds the constant \((B_y-A_y)\). Stepping \(y\\) adds \(-(B_x-A_x)\). No per-pixel multiply needed after setup. Hardware (and SIMD software) evaluates 8 or 16 pixels by adding a vector of constants.

Setup per triangle:

\`\`\`
E12 at pixel origin, dE12/dx, dE12/dy
E20 ...
E01 ...
\`\`\`

Then the inner loop is three adds and three sign tests.

## Blocks

Evaluate E at the four corners of an 8×8 tile. If all three edges trivially reject the tile, skip 64 pixels. If all trivially accept, fill (still test depth). Mixed: walk pixels. This is the skeleton of Act 6's tiled rasterizer. You can implement the incremental walk now without tiles.

## Fixed point

Float edge functions jitter on large screens. Production software rasterizers use **fixed point** with 4–8 bits of subpixel (e.g. 1/16 pixel) so shared edges land on the same integer. 32-bit integers plus subpixel bits bound the max resolution (GLimpSW notes ~2k² with 4-bit subpixel). Stay in float until Act 6.4, but know why the rewrite exists.

> **Failure mode.** Recomputing the full cross product every pixel "because it's clearer" and then trying to SIMD it. Clarity belongs in setup. The inner loop is adds.

The lab's vertex-colour fill is already a half-space test in the TypeScript engine (\`fillTriangle\`). Read \`src/engine/raster.ts\` as a mirror, not as something to copy into your repo.`,
    pseudocode: [
      {
        title: 'Incremental half-space',
        code: `fn setup(A, B, C):
    # E_AB(P) = (P-A)×(B-A)
    for each edge (U,V) in (A,B), (B,C), (C,A):
        a ← U.y - V.y          # dE/dx =  (V-U).y wait: derive once and freeze
        b ← V.x - U.x          # dE/dy
        c ← U.x*V.y - U.y*V.x  # so E = a x + b y + c
    return coefficients

fn raster(fb, tri):
    (a_i, b_i, c_i) ← setup(tri)   # i = 0,1,2
    for y in bbox:
        for x in bbox:
            e0 ← a0*x + b0*y + c0
            e1 ← a1*x + b1*y + c1
            e2 ← a2*x + b2*y + c2
            if e0>=0 and e1>=0 and e2>=0:
                cover(x,y)
        # better: e += da at x++, e += db at y++
`,
      },
    ],
    checklist: [
      'Reimplement fill using edge functions, not the 2×2 inverse each pixel.',
      'Increment E in x in the inner loop; recompute (or increment) at the start of each row.',
      'Assert that barycentric λ and E/(2Δ) match to 1e-5 on a few pixels.',
    ],
    links: [
      { title: 'Pineda, A Parallel Algorithm for Polygon Rasterization, SIGGRAPH 88', url: 'https://www.cs.drexel.edu/~david/Classes/Papers/comp175-06-pineda.pdf', why: 'The paper. Short. Read it.' },
      { title: 'lisyarus — tiny CPU rasterizer', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'Modern incremental implementation notes.' },
      { title: 'Kristoffer Dyrkorn — fast precise triangle', url: 'https://kristoffer-dyrkorn.github.io/triangle-rasterizer/', why: 'Fixed point and 10× from incremental evaluation.' },
      { title: 'GLimpSW notes', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Where this goes once SIMD and bins exist.' },
    ],
    reveal: {
      notes: 'Incremental edge functions. Coefficients computed once. Inner loop is adds.',
      python: `def raster_halfspace(fb, a, b, c, rgb):
    def coeff(u, v):
        # E(P) = (P-u)×(v-u) = ax + by + c
        ax, ay = u; bx, by = v
        A = ay - by
        B = bx - ax
        C = ax * by - ay * bx
        return A, B, C
    e = [coeff(a, b), coeff(b, c), coeff(c, a)]
    minx, maxx = max(0, int(min(a[0], b[0], c[0]))), min(fb.w - 1, int(max(a[0], b[0], c[0])))
    miny, maxy = max(0, int(min(a[1], b[1], c[1]))), min(fb.h - 1, int(max(a[1], b[1], c[1])))
    area = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    if area < 0:
        return  # backfacing in y-down screen; flip or skip
    for y in range(miny, maxy + 1):
        py = y + 0.5
        x = minx
        px = x + 0.5
        E = [A*px + B*py + C for A, B, C in e]
        dEdx = [A for A, B, C in e]
        for x in range(minx, maxx + 1):
            if E[0] >= 0 and E[1] >= 0 and E[2] >= 0:
                fb.set(x, y, *rgb)
            E[0] += dEdx[0]; E[1] += dEdx[1]; E[2] += dEdx[2]
`,
      c: `typedef struct { float a,b,c; } Edge;
static Edge mk(float ux,float uy,float vx,float vy){
  return (Edge){ uy-vy, vx-ux, ux*vy - uy*vx };
}
static void raster_hs(FB *f, float A[2], float B[2], float C[2], int r,int g,int bl){
  Edge e[3] = { mk(A[0],A[1],B[0],B[1]), mk(B[0],B[1],C[0],C[1]), mk(C[0],C[1],A[0],A[1]) };
  int minx=(int)fminf(fminf(A[0],B[0]),C[0]), maxx=(int)fmaxf(fmaxf(A[0],B[0]),C[0]);
  int miny=(int)fminf(fminf(A[1],B[1]),C[1]), maxy=(int)fmaxf(fmaxf(A[1],B[1]),C[1]);
  if(minx<0)minx=0; if(miny<0)miny=0; if(maxx>=f->w)maxx=f->w-1; if(maxy>=f->h)maxy=f->h-1;
  for(int y=miny;y<=maxy;y++){
    float py=y+0.5f, px=minx+0.5f;
    float E0=e[0].a*px+e[0].b*py+e[0].c;
    float E1=e[1].a*px+e[1].b*py+e[1].c;
    float E2=e[2].a*px+e[2].b*py+e[2].c;
    for(int x=minx;x<=maxx;x++){
      if(E0>=0 && E1>=0 && E2>=0) set(f,x,y,r,g,bl);
      E0+=e[0].a; E1+=e[1].a; E2+=e[2].a;
    }
  }
}
`,
      cpp: `struct Edge { float a,b,c; };
inline Edge mk(float ux,float uy,float vx,float vy){ return {uy-vy, vx-ux, ux*vy-uy*vx}; }
void raster_hs(FB& f, const float A[2], const float B[2], const float C[2], uint8_t r,uint8_t g,uint8_t bl){
  Edge e[3] = { mk(A[0],A[1],B[0],B[1]), mk(B[0],B[1],C[0],C[1]), mk(C[0],C[1],A[0],A[1]) };
  int minx = std::max(0,(int)std::floor(std::min({A[0],B[0],C[0]})));
  int maxx = std::min(f.w-1,(int)std::ceil(std::max({A[0],B[0],C[0]})));
  int miny = std::max(0,(int)std::floor(std::min({A[1],B[1],C[1]})));
  int maxy = std::min(f.h-1,(int)std::ceil(std::max({A[1],B[1],C[1]})));
  for (int y=miny;y<=maxy;++y){
    float py=y+0.5f, px=minx+0.5f;
    float E0=e[0].a*px+e[0].b*py+e[0].c;
    float E1=e[1].a*px+e[1].b*py+e[1].c;
    float E2=e[2].a*px+e[2].b*py+e[2].c;
    for (int x=minx;x<=maxx;++x){
      if (E0>=0 && E1>=0 && E2>=0) f.set(x,y,r,g,bl);
      E0+=e[0].a; E1+=e[1].a; E2+=e[2].a;
    }
  }
}
`,
    },
  },
  {
    id: '1.5-clipping-aa',
    act: 1,
    order: 5,
    title: '2D clipping and coverage AA',
    dek: 'Sutherland–Hodgman against the framebuffer, and why a binary inside-test aliases.',
    minutes: 35,
    schematicNode: 'draw2d',
    objectives: [
      'Clip a polygon to a rectangle with Sutherland–Hodgman.',
      'Explain coverage as the fraction of a pixel occupied by the triangle.',
      'Implement at least 4× supersample or a simple analytic edge coverage.',
    ],
    glossaryIds: ['sutherland-hodgman', 'coverage', 'aliasing', 'triangle'],
    prereqs: ['1.4-half-space'],
    body: `## Beginner

Two separate problems, both about the edge of the picture.

**Clip.** A triangle that is mostly off-screen still has a bounding box the size of the moon if one vertex is at x = −1e6. Walk the box and you die. Cut the triangle to the screen rectangle first ({{sutherland-hodgman}}: clip against one edge of the screen at a time). A triangle can become a pentagon; fan it back into triangles.

**Jaggies ({{aliasing}}).** A pixel is a square, not a point. A binary inside-test makes stair-steps. {{coverage}} is “what fraction of this square is inside the triangle?” — 4× supersample (test four points, average) is enough to see the idea.

3D clip (behind the camera) is Act 3.6. This lesson is the 2D analogue so the algorithm is not new when w goes negative.

---

Triangles that straddle the screen edge must not interpolate from a vertex that is **off-screen and possibly behind the camera** (that is Act 3.6). In 2D, the analogue is: do not loop a bbox that is 10k pixels off to the left. Clip the triangle to the framebuffer rectangle first.

## Sutherland–Hodgman

Clip a polygon against **one infinite half-plane at a time** (left, right, top, bottom). For each edge of the subject polygon, emit 0, 1, or 2 vertices depending on inside/outside of the clip plane. Output is a new polygon, possibly with more vertices. A triangle can become a pentagon. Your rasterizer already fills triangles; either triangulate the output (fan from vertex 0) or feed a convex n-gon to the same half-space tests (more edges).

A point is inside the left plane iff \(x \\ge 0\). Intersection with \(x=0\): lerp by \(x/(x-x_\\mathrm{next})\).

## Aliasing

A binary inside-test at one sample is a box filter of a Dirac. Edges crawl and sparkle under motion. **Coverage** \(\\alpha \\in [0,1]\) is the fraction of the pixel square inside the triangle. Then you either:

- **Supersample:** 4 or 16 sample locations (rotated grid), average binary tests. Easy, slow, correct-ish.
- **MSAA analogue:** several coverage samples, one shading sample. For a software 2D fill, this is "test 4 locations, shade once".
- **Analytic:** integrate the triangle against the pixel square. Painful at corners; used in some CPU path renderers, not in our 3D path.

Wu's line algorithm is analytic coverage for *lines*. For triangles, 4× ordered grid is enough until Act 5's FXAA/TAA discussion.

Blend: \`dst = src * α + dst * (1-α)\` in **linear** space. Premultiplied alpha is the engineer's choice if you composite debug overlays.

> **Failure mode.** Clipping in screen space after perspective divide, using vertices with negative \(w\). You will interpolate through infinity. 2D clip of already-projected vertices is only valid for overlay/UI, not for the 3D pipeline.

Act 3.6 replaces this rectangle clip with homogeneous clip against \(\\pm w\). The algorithm is the same idea in 4D.`,
    pseudocode: [
      {
        title: 'Sutherland–Hodgman against x = 0',
        code: `fn clip_left(poly) → poly':
    out ← []
    for each edge (S, E) in poly:
        S_in ← S.x >= 0
        E_in ← E.x >= 0
        if S_in and E_in: emit E
        else if S_in and not E_in: emit intersect(S,E, x=0)
        else if not S_in and E_in: emit intersect(S,E, x=0); emit E
        # both out: emit nothing
    return out
# repeat for x=w, y=0, y=h
`,
      },
    ],
    checklist: [
      'Clip triangle to the framebuffer rect; a triangle fully outside produces zero pixels.',
      'A triangle crossing x=0 becomes a quad, fanned into two triangles, both filled.',
      '4× supersample (offsets ±0.25) stored as coverage, blended in linear space.',
    ],
    links: [
      { title: 'Sutherland–Hodgman', url: 'https://dl.acm.org/doi/10.1145/360767.360802', why: 'The clipper. Four planes, one at a time.' },
      { title: 'Akenine-Möller — Real-Time Rendering, rasterization chapter', url: 'https://www.realtimerendering.com/', why: 'Coverage, MSAA, and why analytic 3D coverage is rare in games.' },
      { title: 'Jimenez et al. — SMAA / MSAA notes', url: 'https://www.iryoku.com/smaa/', why: 'Where AA goes once you cannot afford 16 samples.' },
      { title: 'tinyrenderer clipping notes', url: 'https://haqr.eu/tinyrenderer/', why: 'They postpone homogeneous clip; we flag that debt here.' },
    ],
    reveal: {
      notes: 'Clip a 2D triangle to [0,w]×[0,h] with Sutherland–Hodgman, fan, fill. 4× coverage optional in the Python path.',
      python: `def intersect_x(s, e, x):
    t = (x - s[0]) / (e[0] - s[0] + 1e-12)
    return (x, s[1] + t * (e[1] - s[1]))

def clip_plane(poly, inside, intersect):
    out = []
    if not poly:
        return out
    s = poly[-1]
    for e in poly:
        si, ei = inside(s), inside(e)
        if si and ei:
            out.append(e)
        elif si and not ei:
            out.append(intersect(s, e))
        elif (not si) and ei:
            out.append(intersect(s, e)); out.append(e)
        s = e
    return out

def clip_rect(poly, w, h):
    poly = clip_plane(poly, lambda p: p[0] >= 0, lambda s,e: intersect_x(s,e,0))
    poly = clip_plane(poly, lambda p: p[0] <= w, lambda s,e: intersect_x(s,e,w))
    poly = clip_plane(poly, lambda p: p[1] >= 0, lambda s,e: (s[0]+(0-s[1])/(e[1]-s[1]+1e-12)*(e[0]-s[0]), 0))
    poly = clip_plane(poly, lambda p: p[1] <= h, lambda s,e: (s[0]+(h-s[1])/(e[1]-s[1]+1e-12)*(e[0]-s[0]), h))
    return poly
`,
      c: `/* clip_rect: Sutherland–Hodgman on float2[N], N<=8, against 0..w, 0..h.
   Then fan from v[0] and call fill_tri. Implementation in your raster.c. */
`,
      cpp: `// ClipPoly against one axis-aligned plane, then fan.
// See the Python reveal for the exact four-plane sequence.
struct V2 { float x, y; };
int clip_left(const V2* in, int n, V2* out); // n' returned
`,
    },
  },
]

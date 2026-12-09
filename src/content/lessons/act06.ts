import type { Lesson } from '../types'

export const ACT6: Lesson[] = [
  {
    id: '6.1-why-naive-dies',
    act: 6,
    order: 1,
    title: 'Why the naive rasterizer dies',
    dek: 'Bandwidth, branches, cache. Profile the bbox walk before you write SIMD.',
    minutes: 30,
    schematicNode: 'tiles',
    objectives: [
      'Instrument vertex transform vs raster vs fragment vs present.',
      'Explain why a screen-size bbox of a needle triangle wastes 90% of the inner loop.',
      'Name the three knobs: less work (cull), denser work (tiles/SIMD), more cores (jobs).',
    ],
    prereqs: ['5.4-deferred-visibility'],
    body: `Act 1–5 are correct. They are also \(O(\\text{bbox pixels} \\times \\text{triangles})\) with a gather per pixel into a linear framebuffer. On a laptop that is a 50×50 mesh at 720p, not a game.

## Where time goes

Measure, do not guess:

1. **Vertex transform** — matrix mul per vertex. SIMD loves this (SoA packets).
2. **Setup / clip** — once per triangle, cheap until the clipper.
3. **Raster walk** — the bbox loop. Dominates for large tris; the empty pixels are the crime.
4. **Fragment** — GGX is hundreds of flops. Overdraw multiplies it. Hi-Z and deferred exist for this.
5. **Present** — \`XPutImage\` of 720p is real; MIT-SHM or a pageflip helps, GL does not.

A 2 px-wide triangle whose bbox is 400×400 will test 160k pixels to plot 200. Half-space incremental adds are cheap; the **branch** and the **cache** of jumping along rows of a 720p buffer are not.

## Cache

A linear framebuffer row is 720×4 ≈ 3 KB. An 8×8 tile is 256 bytes of colour + 256 of depth and stays in L1. That is the entire argument for tiled rasterization.

> **Failure mode.** SIMD-ing the bbox walk without tiling. You go 1.4× faster at being bandwidth-bound.

Print milliseconds. Act 6 is not done until those numbers move.`,
    pseudocode: [
      {
        title: 'Timers',
        code: `t0 ← now()
transform_all()
t1 ← now()
bin_or_raster()
t2 ← now()
present()
t3 ← now()
print("vs", t1-t0, "rs", t2-t1, "pr", t3-t2)
`,
      },
    ],
    checklist: [
      'A HUD or stdout with vs/rs/fs/present ms.',
      'A scene that is raster-bound (few huge tris) vs vertex-bound (many tiny).',
      'No SIMD yet. Numbers on paper.',
    ],
    links: [
      { title: 'Giesen — triangle rasterization in practice', url: 'https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/', why: 'Setup vs inner loop.' },
      { title: 'Abrash Black Book', url: 'https://www.jagregory.com/abrash-black-book/', why: 'Cache and inner loops, still right.' },
      { title: 'Agner Fog — optimizing C++', url: 'https://www.agner.org/optimize/', why: 'How to read a profile.' },
      { title: 'lisyarus — later parts', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'A CPU rasterizer hitting the same wall.' },
    ],
    reveal: {
      notes: 'CLOCK_MONOTONIC around the three phases. Print ms/frame.',
      python: `import time
t0 = time.monotonic()
# transform()
t1 = time.monotonic()
# raster()
t2 = time.monotonic()
print(f'vs {(t1-t0)*1e3:.2f} ms  rs {(t2-t1)*1e3:.2f} ms')
`,
      c: `struct timespec t0,t1;
clock_gettime(CLOCK_MONOTONIC,&t0);
/* work */
clock_gettime(CLOCK_MONOTONIC,&t1);
double ms = (t1.tv_sec-t0.tv_sec)*1e3 + (t1.tv_nsec-t0.tv_nsec)*1e-6;
printf("ms %.2f\\n", ms);
`,
      cpp: `using clock = std::chrono::steady_clock;
auto t0 = clock::now();
// work
auto ms = std::chrono::duration<double, std::milli>(clock::now()-t0).count();
`,
    },
  },
  {
    id: '6.2-tiled-binning',
    act: 6,
    order: 2,
    title: 'Sort-middle tiled rasterizer',
    dek: '64×64 bins, 8×8 blocks, trivial accept/reject. This is how a competitive CPU rasterizer is shaped.',
    minutes: 50,
    schematicNode: 'tiles',
    labId: 'tiles',
    objectives: [
      'Bin triangles into screen tiles (sort-middle).',
      'Per tile, walk 8×8 blocks with trivial reject/accept using edge functions.',
      'Rasterize one tile at a time so colour+depth stay hot.',
    ],
    prereqs: ['6.1-why-naive-dies'],
    body: `**Immediate** mode (what you have): for each triangle, walk its bbox. **Sort-middle**: for each triangle, record it in every tile it overlaps; then for each tile, walk its list. Benefits:

- A tile’s framebuffer working set fits in L1.
- One thread per tile later (6.5) with no RMW on colour.
- Alpha blend stays ordered **inside** a tile if you keep submission order in the bin.

## Binning

Tile size 64×64 is a common start. For each triangle, bbox in tile coords, then for each overlapped tile run a coarse edge test (evaluate E at the four corners). Trivial reject: skip. Else append triangle id to \`bin[ty][tx]\`.

## 8×8 blocks

Inside a tile, walk 8×8. Four-corner (or conservative) edge tests: reject, accept (fill with depth still tested), or mixed (pixel walk / SIMD). This is Pineda’s algorithm at two scales. The lab draws the bin grid over a moving cube.

> **Failure mode.** Sharing one giant triangle list without per-tile storage, then locking. You have not tiled; you have contended.

> **Failure mode.** 8×8 tiles at 720p: too many bins, binning dominates. 64×64 bins, 8×8 blocks inside.

GLimpSW and Kayhan’s Tyler are this design. Copy the *shape*, not the AVX512.`,
    pseudocode: [
      {
        title: 'Sort-middle',
        code: `bins[nTiles] ← empty lists
for tri in triangles:
    for tile in overlapped(tri.bbox):
        if not trivial_reject(tri, tile):
            bins[tile].push(tri)

for tile in tiles:
    bind colour+depth subrects
    for tri in bins[tile]:
        for block in 8x8 of tile:
            s ← corner_test(tri, block)
            if s == REJECT: continue
            if s == ACCEPT: fill_block(tri, block)
            else: walk_pixels(tri, block)
`,
      },
    ],
    checklist: [
      'Bins populated; a HUD can count triangles per tile (the lab’s overlay).',
      'Raster walks only pixels inside the current tile.',
      'Picture matches the naive path (diff a PPM).',
    ],
    links: [
      { title: 'Kayhan — Chasing triangles in a tile-based rasterizer', url: 'https://web.archive.org/web/20190729050107/https://tayfunkayhan.wordpress.com/2019/07/26/chasing-triangles-in-a-tile-based-rasterizer/', why: 'Binning and trivial accept/reject, taught well.' },
      { title: 'GLimpSW', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'A fast AVX path with the same bones.' },
      { title: 'Molnar et al. — Pixel-planes / sort-middle', url: 'https://dl.acm.org/doi/10.1145/142920.134065', why: 'The taxonomy: sort-first/middle/last.' },
      { title: 'Dyrkorn — precise triangle', url: 'https://kristoffer-dyrkorn.github.io/triangle-rasterizer/', why: 'Incremental + fixed point, pairs with tiling.' },
    ],
    reveal: {
      notes: 'A 64×64 bin of triangle indices. Coarse bbox overlap is enough to start; add corner tests next.',
      python: `TILE = 64
def bin_triangles(tris, W, H):
    nx, ny = (W+TILE-1)//TILE, (H+TILE-1)//TILE
    bins = [[[] for _ in range(nx)] for _ in range(ny)]
    for i, t in enumerate(tris):
        minx = int(min(p[0] for p in t)//TILE); maxx = int(max(p[0] for p in t)//TILE)
        miny = int(min(p[1] for p in t)//TILE); maxy = int(max(p[1] for p in t)//TILE)
        for ty in range(max(0,miny), min(ny-1,maxy)+1):
            for tx in range(max(0,minx), min(nx-1,maxx)+1):
                bins[ty][tx].append(i)
    return bins
`,
      c: `enum { TILE = 64, MAX_BIN = 4096 };
/* uint32_t bins[ny][nx][MAX_BIN]; uint16_t count[ny][nx]; */
`,
      cpp: `constexpr int TILE = 64;
// vector<vector<uint32_t>> bins(ny*nx);
`,
    },
  },
  {
    id: '6.3-hierarchical-z',
    act: 6,
    order: 3,
    title: 'Hierarchical-Z',
    dek: 'A pyramid of tile max-depth. Reject whole tiles that cannot win the Z-test.',
    minutes: 35,
    schematicNode: 'tiles',
    objectives: [
      'Maintain per-tile nearest (max, reverse-Z) depth.',
      'Trivial-reject a triangle against that value before walking pixels.',
      'Update the pyramid after a tile is rasterized.',
    ],
    prereqs: ['6.2-tiled-binning'],
    body: `If a triangle’s nearest point is still **behind** everything already in a tile, skip the tile. Reverse-Z: stored depth is the nearest (largest z). If \`tri_z_max < tile_z_max\` wait — nearest is largest. If the triangle’s **closest** z is still **less** than the tile’s **farthest**? Careful.

Tile stores \`z_near_tile = max(depth in tile)\` (closest surface) and optionally \`z_far_tile = min(depth)\`.

A triangle can be rejected for a tile if its **farthest-toward-camera** wait.

Reverse-Z: larger z = closer. Occluder in the tile has \`z_tile_near = max(z)\`. Triangle’s closest point in that tile is \`z_tri_near\`. If \`z_tri_near < z_tile_far\` it might still show in holes… The conservative reject used in practice:

- Store \`z_tile_min\` (farthest, smallest reverse-Z) after the tile is fully drawn for opaque.
- If the triangle’s **nearest** (max z of its three verts, conservative) is **less** than \`z_tile_min\`, every pixel of the triangle is farther than the farthest thing in the tile? That's wrong.

Simpler conservative test used by many software Hi-Z:

Store \`hiZ[tile] = max depth written\` (nearest surface). For a triangle, compute a conservative **upper** bound on its z in the tile (\`z_tri_max\`). If \`z_tri_max < hiZ[tile]\` you **cannot** reject (triangle might be closer). If we also store \`loZ = min depth\` (farthest surface) and the triangle’s nearest \`z_tri_max < loZ\` — the whole triangle is behind the farthest pixel, only if the tile is fully covered.

**Full coverage** is the key. Hi-Z reject is safe when the tile is completely filled with opaque pixels and \`z_tri_nearest < z_tile_farthest\` (reverse-Z: \`z_tri_max < z_tile_min\`). Until you track coverage, only use Hi-Z as a **hint** or implement a conservative “tile fully covered” bit set when an ACCEPT 8×8 writes every pixel.

Do that bit. Then reject.

> **Failure mode.** Rejecting without a full-coverage bit. You punch holes in foliage and call it a Z bug.

Software occlusion culling (rasterize occluders into a small Hi-Z, test AABBs) is the same pyramid at scene level. Act 7 uses it.`,
    pseudocode: [
      {
        title: 'Tile Hi-Z',
        code: `struct TileZ: z_min, z_max, full : bool

fn consider(tri, tile):
    if tile.full and tri.z_nearest < tile.z_min:   # reverse-Z
        reject
    rasterize...
    update tile.z_min, z_max, full
`,
      },
    ],
    checklist: [
      'Per-tile z_min/z_max and a full-coverage bit.',
      'A huge floor behind a wall: the floor’s tiles behind the wall skip the walk (count rejects).',
      'No holes versus the naive path on a closed mesh.',
    ],
    links: [
      { title: 'Greene et al. — Hierarchical Z-buffer', url: 'https://dl.acm.org/doi/10.1145/166117.166147', why: 'The idea.' },
      { title: 'Intel masked software occlusion culling', url: 'https://www.intel.com/content/www/us/en/developer/articles/technical/masked-software-occlusion-culling.html', why: 'A modern CPU Hi-Z for occlusion, not just raster.' },
      { title: 'Kayhan — Tyler', url: 'https://web.archive.org/web/20190729050107/https://tayfunkayhan.wordpress.com/2019/07/26/chasing-triangles-in-a-tile-based-rasterizer/', why: 'Trivial reject at tile level.' },
      { title: 'GLimpSW', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Hi-Z in a real software path.' },
    ],
    reveal: {
      notes: 'TileZ with full bit. Conservative: never reject unless full==true.',
      python: `class TileZ:
    def __init__(self):
        self.z_min = 1.0   # farthest (reverse-Z)
        self.z_max = 0.0
        self.full = False
    def reject(self, z_tri_nearest: float) -> bool:
        return self.full and z_tri_nearest < self.z_min
`,
      c: `typedef struct { float zmin, zmax; int full; } TileZ;
static int hiz_reject(TileZ t, float z_near) { return t.full && z_near < t.zmin; }
`,
      cpp: `struct TileZ { float zmin=1, zmax=0; bool full=false;
  bool reject(float z_near) const { return full && z_near < zmin; } };
`,
    },
  },
  {
    id: '6.4-simd-edge',
    act: 6,
    order: 4,
    title: 'SIMD edge tests',
    dek: '8-wide coverage masks, fixed-point subpixel edges, immintrin.h. Scalar fallback remains.',
    minutes: 50,
    schematicNode: 'simd',
    objectives: [
      'Evaluate 8 pixel centres’ edge functions in one `__m256` add.',
      'Convert a mask to a coverage bitmask and plot the live lanes.',
      'Know why fixed-point (4–8 subpixel bits) exists; optional to ship.',
    ],
    prereqs: ['6.3-hierarchical-z'],
    body: `An 8×1 span of pixels has E values that differ by a constant \`dE/dx\`. Load 8 copies of E at pixel 0, add \`{0,1,2,…,7}*dEdx\`, compare to 0, get a mask.

AVX: \`__m256\`, 8 floats. SSE: 4. NEON: 4. The API in math from 2.4 should now have a real body.

Inner loop of a mixed 8×8 block: 8 rows of this. Depth test can be 8-wide too (\`_mm256_cmp_ps\` against 8 depths). Scatter-writing colour is the annoying part: scalar store of live lanes, or a small lookup.

## Fixed point

Float E jitters for large coordinates. 32-bit int with 8 subpixel bits: positions as \`x_i = (int)(x*256)\`. Max screen size is bounded (GLimpSW: ~2k with 4 bits). Implement float SIMD first; add fixed point when you see cracks on a spinning mesh.

> **Failure mode.** \`_mm256_load_ps\` on an unaligned packet. Align 32 or use \`loadu\`.

> **Failure mode.** Premature AVX-512. Ship SSE/AVX2 + scalar. Dispatch with a function pointer chosen at startup.

Python does not get real SIMD here. The Python reveal is the scalar equivalent of the mask loop. C++ is the point of this lesson.`,
    pseudocode: [
      {
        title: '8-wide edge',
        code: `e0 ← splat(E0_at_x) + dEdx0 * {0,1,2,3,4,5,6,7}
e1 ← ...
e2 ← ...
mask ← (e0>=0) & (e1>=0) & (e2>=0)
for lane in 0..8:
    if mask bit lane: plot(x+lane, y, …)
`,
      },
    ],
    checklist: [
      'AVX (or SSE) path produces a PPM identical to scalar on a test triangle.',
      'Scalar fallback compiles with \`#else\`.',
      'Packet structs aligned 32.',
    ],
    links: [
      { title: 'Intel Intrinsics Guide', url: 'https://www.intel.com/content/www/us/en/docs/intrinsics-guide/index.html', why: 'The manual.' },
      { title: 'GLimpSW raster', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Coverage masks in anger.' },
      { title: 'Dyrkorn — 10× from incremental + fixed point', url: 'https://kristoffer-dyrkorn.github.io/triangle-rasterizer/', why: 'Why you will leave float.' },
      { title: 'Agner Fog — vectorclass', url: 'https://www.agner.org/optimize/#vectorclass', why: 'A sane C++ wrapper if you refuse raw intrinsics.' },
    ],
    reveal: {
      notes: 'AVX 8-wide compare. Fallback scalar. Compile with -mavx2.',
      python: `# Laboratory: emulate 8 lanes with lists. The C++ is the real work.
def span8(e0, e1, e2, de0, de1, de2):
    mask = 0
    for i in range(8):
        if e0 >= 0 and e1 >= 0 and e2 >= 0:
            mask |= 1 << i
        e0 += de0; e1 += de1; e2 += de2
    return mask
`,
      c: `#include <immintrin.h>
#if defined(__AVX__)
static int span8(float e0,float e1,float e2,float d0,float d1,float d2) {
  __m256 lane = _mm256_setr_ps(0,1,2,3,4,5,6,7);
  __m256 m0 = _mm256_cmp_ps(_mm256_add_ps(_mm256_set1_ps(e0), _mm256_mul_ps(lane,_mm256_set1_ps(d0))), _mm256_setzero_ps(), _CMP_GE_OQ);
  __m256 m1 = _mm256_cmp_ps(_mm256_add_ps(_mm256_set1_ps(e1), _mm256_mul_ps(lane,_mm256_set1_ps(d1))), _mm256_setzero_ps(), _CMP_GE_OQ);
  __m256 m2 = _mm256_cmp_ps(_mm256_add_ps(_mm256_set1_ps(e2), _mm256_mul_ps(lane,_mm256_set1_ps(d2))), _mm256_setzero_ps(), _CMP_GE_OQ);
  return _mm256_movemask_ps(_mm256_and_ps(_mm256_and_ps(m0,m1), m2));
}
#endif
`,
      cpp: `#include <immintrin.h>
// Same as C. #else: scalar for-loop. Dispatch once in rasterizer ctor.
`,
    },
  },
  {
    id: '6.5-jobs-meshlets',
    act: 6,
    order: 5,
    title: 'Jobs and meshlets',
    dek: 'One thread per tile after a barrier. Vertices in SoA packets of 64. The competitive shape.',
    minutes: 45,
    schematicNode: 'jobs',
    objectives: [
      'Write a work-stealing or ticket job queue for “raster this tile”.',
      'Keep binning single-threaded or fork it; never two threads on one tile’s colour.',
      'Pack meshes into meshlets of ≤64 verts / ≤126 tris.',
    ],
    prereqs: ['6.4-simd-edge'],
    body: `After bins are full, tiles are independent for opaque rendering. Spawn \`N = hw_concurrency\` workers; each takes the next tile index. No lock on the framebuffer. Blend/transparents are a later pass, still per-tile in submission order.

**Barrier**: all binning done → raster jobs → all raster done → present. Do not overlap present with raster on the same buffer; double-buffer colour.

## Meshlets

A meshlet is a cache-sized chunk of a mesh (64 verts, 126 tris is the NVIDIA-ish default). Cull at meshlet grain (frustum, cone backface) **before** vertex shading. Transform 64 verts as a SoA packet (Act 2.4). This is the CPU analogue of mesh shaders.

meshoptimizer can cluster for you in a tool; in this course, greedily pack by spatial buckets.

> **Failure mode.** \`std::thread\` per triangle. You will spend the frame on futexes.

> **Failure mode.** Sharing the depth buffer across tiles without splitting. Tiles must own their pixels; overlapping triangles live in multiple bins, which is why binning duplicates ids.

Python: a \`ThreadPoolExecutor\` over tiles is the laboratory. C++: a ticket \`atomic<uint32_t>\` and a thread pool you own. That pool is also Act 7’s job system for AI and animation.`,
    pseudocode: [
      {
        title: 'Tile jobs',
        code: `bin_all_triangles()          # maybe parallel over meshlets
barrier
next ← atomic 0
spawn workers:
    loop:
        i ← next++
        if i >= nTiles: return
        raster_tile(i)
join
present()
`,
      },
    ],
    checklist: [
      'N-thread tile raster, picture identical to 1 thread (opaque).',
      'Meshlets of 64; a cone cull skips back-facing clusters.',
      'The job queue is a reusable module, not buried in raster.c.',
    ],
    links: [
      { title: 'GLimpSW threading notes', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'Scoreboard vs static bin assignment, the stalls they hit.' },
      { title: 'meshoptimizer', url: 'https://github.com/zeux/meshoptimizer', why: 'Clustering. Use as a tool, or reimplement a greedy packer.' },
      { title: 'Effective static bin patterns (Steinberger)', url: 'https://www.tugraz.at/fileadmin/user_upload/Institute/ICG/Downloads/team_steinberger/Publications/EffectiveStaticBinPatternsForSortMiddleRendering.pdf', why: 'How to assign tiles to threads.' },
      { title: 'Gregory — job systems', url: 'https://www.gameenginebook.com/', why: 'The engine-wide queue you are growing.' },
    ],
    reveal: {
      notes: 'Atomic ticket over tiles. C++ threads. Python ThreadPoolExecutor.',
      python: `from concurrent.futures import ThreadPoolExecutor
def raster_all(bins, n_tiles, raster_tile):
    with ThreadPoolExecutor() as ex:
        list(ex.map(raster_tile, range(n_tiles)))
`,
      c: `#include <threads.h>
#include <stdatomic.h>
static atomic_uint next_tile;
static int worker(void *arg) {
  (void)arg;
  for (;;) {
    unsigned i = atomic_fetch_add(&next_tile, 1);
    if (i >= n_tiles) return 0;
    raster_tile(i);
  }
}
`,
      cpp: `#include <atomic>
#include <thread>
#include <vector>
void raster_parallel(int n_tiles, int n_threads) {
  std::atomic<int> next{0};
  std::vector<std::thread> pool;
  for (int t=0;t<n_threads;++t)
    pool.emplace_back([&]{
      for (;;) { int i = next.fetch_add(1); if (i>=n_tiles) return; raster_tile(i); }
    });
  for (auto& th : pool) th.join();
}
`,
    },
  },
]

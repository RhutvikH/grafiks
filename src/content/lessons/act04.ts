import type { Lesson } from '../types'

export const ACT4: Lesson[] = [
  {
    id: '4.1-textures',
    act: 4,
    order: 1,
    title: 'Textures, sampling, perspective UVs',
    dek: 'A texture is an array. Sampling is a filter. UVs already ride on 1/w.',
    minutes: 40,
    schematicNode: 'texture',
    labId: 'material',
    objectives: [
      'Load or generate an RGBA image and sample with wrap modes.',
      'Implement nearest and bilinear filters.',
      'Bind UVs to the 1/w interpolator from 3.7.',
    ],
    prereqs: ['3.7-depth-reversez'],
    body: `A texture is a 2D array of texels. A shader asks for a colour at \((u,v) \\in \\mathbb{R}^2\). Everything else is policy.

## Wrap

- **Repeat**: \`u - floor(u)\` (and handle negatives: \`u -= floor(u)\`).
- **Clamp**: \`u = clamp(u, 0, 1)\` then scale to \`[0, w-1]\`.
- **Mirror**: fold odd integer parts.

glTF's default is repeat. A UI atlas wants clamp. Pick per sampler, not per engine.

## Filter

**Nearest**: round to the nearest texel. Pixelated, aliases under minification.

**Bilinear**: four texels, lerp in u then v. Cheap. Still aliases when a pixel covers many texels — that is mips (4.2).

Sample in **sRGB → linear** if the texture is colour (albedo). Normal maps and roughness are linear already. The teaching lab's checker is sRGB bytes decoded at sample time.

## Perspective UVs

You already interpolate \`u/w\` and \`1/w\`. Do not interpolate \`u\` in screen space. A floor plane to the horizon is the test: affine UVs squash; correct UVs keep squares.

> **Failure mode.** Sampling with \`u * width\` instead of \`u * (width-1)\` and then wrapping with \`&\` on a non-power-of-two. Off-by-one seams on every repeat.

> **Failure mode.** Premultiplying bilinear weights in sRGB bytes. Filter in linear.`,
    pseudocode: [
      {
        title: 'Bilinear, repeat, linear',
        code: `fn frac(t): return t - floor(t)
fn sample_bilinear(tex, u, v):
    u ← frac(u); v ← frac(v)
    x ← u * (tex.w - 1); y ← v * (tex.h - 1)
    x0 ← floor(x); y0 ← floor(y)
    tx, ty ← x-x0, y-y0
    c00 ← srgb_to_linear(tex[x0,y0])
    c10 ← srgb_to_linear(tex[x0+1,y0])
    ...
    return lerp(lerp(c00,c10,tx), lerp(c01,c11,tx), ty)
`,
      },
    ],
    checklist: [
      'Checker (or PPM) sampled bilinear with repeat on a perspective plane.',
      'Nearest vs bilinear toggle.',
      'Albedo goes through srgb_to_linear.',
    ],
    links: [
      { title: 'tinyrenderer — textures', url: 'https://haqr.eu/tinyrenderer/textures/', why: 'The first textured triangle, affine then correct.' },
      { title: 'Scratchapixel — texturing', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/introduction-to-texturing/introduction-to-texturing.html', why: 'Wrap and filter as ideas.' },
      { title: 'glTF samplers', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#_sampler_magfilter', why: 'The enum you will parse in Act 7.' },
      { title: 'Heckbert — survey of texture mapping', url: 'https://www.cs.cmu.edu/~ph/texsurvey.pdf', why: 'The old, still-right taxonomy.' },
    ],
    reveal: {
      notes: 'Bilinear sample + 1/w UVs. Generate a checker if you do not want a file.',
      python: `def sample_bilinear(tex, u, v):
    u -= u.__class__(u.__floor__() if False else __import__('math').floor(u))
    import math
    u -= math.floor(u); v -= math.floor(v)
    if u < 0: u += 1
    if v < 0: v += 1
    x = u * (tex['w'] - 1); y = v * (tex['h'] - 1)
    x0, y0 = int(x), int(y)
    x1 = min(x0+1, tex['w']-1); y1 = min(y0+1, tex['h']-1)
    tx, ty = x-x0, y-y0
    def px(ix, iy):
        i = (iy*tex['w']+ix)*3
        return tex['rgb'][i:i+3]
    c00,c10,c01,c11 = px(x0,y0), px(x1,y0), px(x0,y1), px(x1,y1)
    def lerp(a,b,t): return [a[k]+(b[k]-a[k])*t for k in range(3)]
    return lerp(lerp(c00,c10,tx), lerp(c01,c11,tx), ty)
`,
      c: `static void sample_bilinear(const uint8_t *rgb, int w, int h, float u, float v, float *out) {
  u -= floorf(u); v -= floorf(v); if (u<0) u+=1; if (v<0) v+=1;
  float x=u*(w-1), y=v*(h-1);
  int x0=(int)x, y0=(int)y, x1=x0+1<w?x0+1:x0, y1=y0+1<h?y0+1:y0;
  float tx=x-x0, ty=y-y0;
  /* lerp four texels, srgb_to_linear each */
  (void)rgb; (void)out; (void)tx; (void)ty; (void)x1; (void)y1;
}
`,
      cpp: `// Texture {w,h, rgba[]}. sampleBilinear as in src/engine/framebuffer.ts.
`,
    },
  },
  {
    id: '4.2-mipmaps',
    act: 4,
    order: 2,
    title: 'Aliasing, mipmaps, filtering',
    dek: 'A pixel that covers 16 texels must not pick one. Build a mip chain; trilinear is two bilinears.',
    minutes: 35,
    schematicNode: 'texture',
    objectives: [
      'Build a box-filter mip chain down to 1×1.',
      'Estimate λ from screen-space UV derivatives (or a cheap proxy).',
      'Trilinear sample; know what anisotropy would add.',
    ],
    prereqs: ['4.1-textures'],
    body: `When a polygon is far, one pixel covers many texels. Nearest/bilinear then **aliases** (sparkle under motion). A **mipmap** is the texture prefiltered at every power-of-two size.

## Build

Level 0 is the image. Level \(k+1\) is half the size; each texel is the box average of 2×2 parents **in linear space**. Odd sizes: floor, or pad. Stop at 1×1.

## Select

The honest GPU path uses the 2×2 Jacobian of \((u,v)\) w.r.t. \((x,y)\):

$$
\\lambda = \\log_2 \\max\\left(\\sqrt{u_x^2+v_x^2},\\, \\sqrt{u_y^2+v_y^2}\\right)
$$

On a CPU software rasterizer you can approximate: \(\\lambda = \\log_2 (\\text{texels per pixel})\) from triangle area vs UV area, constant per triangle. Better: compute \(\\partial u/\\partial x\) from the same plane equations as 1/w (Giesen). Start with the constant-per-triangle proxy; it already kills sparkle.

Trilinear: bilinear at \(\\lfloor\\lambda\\rfloor\) and \(\\lfloor\\lambda\\rfloor+1\), lerp by the fraction.

Anisotropy: several samples along the longer axis of the pixel footprint. Expensive on CPU; mention it, skip it until you profile a ground plane.

> **Failure mode.** Averaging sRGB bytes to build mips. Distant surfaces go muddy-dark. Linear, then encode if you store 8-bit levels.

Colour-by-mip in the lab is the debug view you want in your engine: each level a tint. If the floor is one colour, λ is stuck.`,
    pseudocode: [
      {
        title: 'Box mip + trilinear',
        code: `fn build_mips(tex0):
    levels ← [tex0]
    while last.w > 1 or last.h > 1:
        nxt.w ← max(1, last.w//2)
        nxt.h ← max(1, last.h//2)
        nxt[x,y] ← average 2x2 of last in linear
        levels.append(nxt)
    return levels

fn sample_tri(levels, u, v, λ):
    λ ← clamp(λ, 0, len-1)
    lo ← floor(λ)
    return lerp(bilinear(levels[lo],u,v), bilinear(levels[lo+1],u,v), λ-lo)
`,
      },
    ],
    checklist: [
      'Mip chain for the checker; dump level 2 as a PPM.',
      'λ from triangle UV/screen area. Distant floor uses high levels.',
      'Trilinear; no banding between levels when you move the camera slowly.',
    ],
    links: [
      { title: 'Williams — Pyramidal parametrics (mipmaps)', url: 'https://dl.acm.org/doi/10.1145/800250.807505', why: 'The original.' },
      { title: 'Fatahalian / Lefohn — anisotropy notes', url: 'https://www.cs.cmu.edu/afs/cs/academic/class/15869-f11/www/lectures/06_texturing.pdf', why: 'Why trilinear is not enough for grazing floors.' },
      { title: 'glTF minFilter', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#_sampler_minfilter', why: 'LINEAR_MIPMAP_LINEAR is trilinear.' },
      { title: 'Giesen — derivatives', url: 'https://fgiesen.wordpress.com/2013/02/08/triangle-rasterization-in-practice/', why: 'How to get ∂u/∂x from setup.' },
    ],
    reveal: {
      notes: 'Box-filter mips in linear. Per-triangle λ proxy is enough for the checklist.',
      python: `def build_mips(w, h, linear_rgb):
    levels = [(w, h, linear_rgb)]
    while w > 1 or h > 1:
        nw, nh = max(1, w//2), max(1, h//2)
        nxt = [0.0]*(nw*nh*3)
        for y in range(nh):
            for x in range(nw):
                acc = [0.0, 0.0, 0.0]; n = 0
                for oy in (0,1):
                    for ox in (0,1):
                        sx, sy = min(x*2+ox, w-1), min(y*2+oy, h-1)
                        i = (sy*w+sx)*3
                        for k in range(3): acc[k] += linear_rgb[i+k]
                        n += 1
                j = (y*nw+x)*3
                for k in range(3): nxt[j+k] = acc[k]/n
        levels.append((nw, nh, nxt)); w, h, linear_rgb = nw, nh, nxt
    return levels
`,
      c: `/* mip[k] allocated w>>k. Box in linear. λ = 0.5*log2(tex_area / screen_area). */
`,
      cpp: `// vector<Texture> mips; build as Python. sample_trilinear(u,v,lambda).
`,
    },
  },
  {
    id: '4.3-shader-model',
    act: 4,
    order: 3,
    title: 'The shader model on the CPU',
    dek: 'Vertex and fragment as function pointers (C) or templates (C++). This is your GL programmable pipeline.',
    minutes: 35,
    schematicNode: 'shader',
    objectives: [
      'Define a VertexIn / VertexOut / FragmentIn record.',
      'Call a vertex function per vertex and a fragment function per pixel.',
      'Pass varyings through the 1/w interpolator.',
    ],
    prereqs: ['4.2-mipmaps'],
    body: `OpenGL’s programmable pipeline is two functions you do not write in GLSL here. You write them in C++ and the rasterizer calls them.

## Vertex shader

Input: attributes (position, normal, uv) + uniforms (MVP, model, light). Output: clip position + varyings. You already did the transform; wrap it so a later skinning shader can replace it without touching the rasterizer.

## Fragment shader

Input: interpolated varyings + uniforms + \`dFdx\` if you have them. Output: linear RGB (and optionally depth). The rasterizer does the Z-test and sRGB encode.

## C vs C++

C: function pointers \`void (*vs)(const VsIn*, VsOut*, const Uniforms*)\`. C++: templates \`template<class S> void draw(…)\` so the fragment function inlines. That is the competitive path. Do not virtual-dispatch per pixel.

Uniforms are a struct you bind once per draw: \`P, V, M, light_dir, albedo_tex, …\`. This is \`glUniform\` without GL.

> **Failure mode.** Putting texture sampling inside the rasterizer as a special case. The fragment shader samples. The rasterizer interpolates and plots.

A “Hello GL” on this engine is \`DrawIndexed(vao, shader, uniforms)\` — Act 7 wraps it. Today, two callbacks.`,
    pseudocode: [
      {
        title: 'Programmable draw',
        code: `struct VsOut: clip: vec4, uv, n_world, ...
struct FsIn:  uv, n_world, ...          # interpolated

fn draw(verts, idx, vs, fs, uniforms):
    for v in verts: vs(v, vsout[i], uniforms)
    clip_assemble_rasterize:
        varyings ← persp_correct_lerp(vsouts, λ)
        colour ← fs(varyings, uniforms)
        plot(colour, z)
`,
      },
    ],
    checklist: [
      'Vertex callback outputs clip + uv + normal. Fragment callback returns linear RGB.',
      'Swapping the fragment function changes the picture without editing the rasterizer.',
      'C++: the fragment function is a template parameter, not a pointer, in the hot path.',
    ],
    links: [
      { title: 'Khronos — Vertex Shader', url: 'https://www.khronos.org/opengl/wiki/Vertex_Shader', why: 'The contract you are honouring.' },
      { title: 'Khronos — Fragment Shader', url: 'https://www.khronos.org/opengl/wiki/Fragment_Shader', why: 'Same, later stage.' },
      { title: 'GLimpSW shader packets', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'How a fast CPU path templates this.' },
      { title: 'lisyarus — shading', url: 'https://lisyarus.github.io/blog/posts/implementing-a-tiny-cpu-rasterizer.html', why: 'A small CPU API.' },
    ],
    reveal: {
      notes: 'Two function pointers and a Uniforms struct. C++ sketch uses a template.',
      python: `from typing import Callable, Any
def draw(verts, indices, vs: Callable, fs: Callable, uniforms: Any, raster):
    outs = [vs(v, uniforms) for v in verts]
    raster(outs, indices, fs, uniforms)
`,
      c: `typedef struct { float mvp[16]; float light[3]; } Uniforms;
typedef void (*VS)(const Vertex *in, VsOut *out, const Uniforms *u);
typedef void (*FS)(const FsIn *in, float rgb[3], const Uniforms *u);
`,
      cpp: `template<class Shader>
void draw_indexed(const Vertex* v, const uint32_t* idx, int n, const typename Shader::Uniforms& u) {
  // vs / fs are Shader::vertex / Shader::fragment, inlined
}
`,
    },
  },
  {
    id: '4.4-phong',
    act: 4,
    order: 4,
    title: 'Lambert, Phong, Blinn-Phong',
    dek: 'Diffuse cosine, specular lobe, and why Blinn’s half-vector is the one you type.',
    minutes: 35,
    schematicNode: 'light',
    labId: 'material',
    objectives: [
      'Shade Lambert in linear space with a directional light.',
      'Add a Blinn-Phong specular term; know why Phong’s reflection vector is worse at grazing.',
      'Separate ambient as a hack you will replace in Act 5.',
    ],
    prereqs: ['4.3-shader-model'],
    body: `Light is not a colour you add. For a directional light with irradiance \(E\) on an unshadowed facing surface:

**Lambert** (ideal diffuse):

$$
L = \\frac{c_{\\mathrm{albedo}}}{\\pi} E \\max(n\\cdot l, 0)
$$

The \(1/\\pi\) is energy conservation (Act 5). Many engines hide it in the albedo. Pick one and stay consistent. Evaluate in **linear**, encode sRGB at plot.

**Phong specular**: \((r \\cdot v)^p\) where \(r = 2(n\\cdot l)n - l\). **Blinn-Phong**: \((n \\cdot h)^p\) with \(h = \\mathrm{normalize}(l+v)\). Blinn is cheaper (no reflect) and behaves better at glancing angles for the same exponent. Use Blinn.

Ambient: a constant \(k_a c\). It is a lie that keeps unlit faces from going black until IBL.

> **Failure mode.** \`n·l\` with unnormalized n after interpolation. Specular sparkles die. Normalize in the fragment shader.

> **Failure mode.** Specular on top of sRGB albedo bytes. Highlights tint wrong and crush.

The lab’s roughness slider is a remapped exponent. Act 5 replaces the whole lobe with GGX.`,
    pseudocode: [
      {
        title: 'Blinn-Phong fragment',
        code: `fn fs(n, uv, uniforms) → rgb:
    n ← normalize(n)
    l ← uniforms.light_dir
    v ← normalize(uniforms.cam_pos - world_pos)
    ndotl ← max(dot(n,l), 0)
    h ← normalize(l+v)
    spec ← ndotl>0 ? pow(max(dot(n,h),0), uniforms.shininess) : 0
    albedo ← sample(uniforms.tex, uv)          # linear
    return albedo/π * E * ndotl + spec * E * uniforms.spec_colour
`,
      },
    ],
    checklist: [
      'Rotating cube, directional light, Lambert only — dark side is black plus ambient.',
      'Blinn specular moves with the camera. Phong vs Blinn compared on a sphere.',
      'All of this in the fragment callback from 4.3.',
    ],
    links: [
      { title: 'Scratchapixel — Phong / BRDF', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/phong-shader-BRDF/phong-illumination-models-brdf.html', why: 'The pictures.' },
      { title: 'Blinn 1977', url: 'https://dl.acm.org/doi/10.1145/563858.563893', why: 'The half-vector.' },
      { title: 'Real-Time Rendering — lighting', url: 'https://www.realtimerendering.com/', why: 'Where this sits before PBR.' },
      { title: 'Learn the math, skip LearnOpenGL’s GL calls', url: 'https://learnopengl.com/Lighting/Basic-Lighting', why: 'The formulas are right; you will not use their API.' },
    ],
    reveal: {
      notes: 'Blinn-Phong in linear. Directional light. Ambient as a constant.',
      python: `def blinn(n, l, v, albedo, E, shininess, ka=0.08):
    import math
    ndotl = max(n[0]*l[0]+n[1]*l[1]+n[2]*l[2], 0.0)
    h = [l[i]+v[i] for i in range(3)]
    hl = math.sqrt(h[0]*h[0]+h[1]*h[1]+h[2]*h[2]) or 1.0
    ndoth = max((n[0]*h[0]+n[1]*h[1]+n[2]*h[2])/hl, 0.0)
    spec = ndoth ** shininess if ndotl > 0 else 0.0
    return [albedo[i]/math.pi * E * ndotl + spec * E + ka*albedo[i] for i in range(3)]
`,
      c: `static void blinn(const float n[3], const float l[3], const float v[3],
                  const float albedo[3], float E, float shin, float rgb[3]) {
  float ndotl = fmaxf(n[0]*l[0]+n[1]*l[1]+n[2]*l[2], 0.f);
  float h[3] = {l[0]+v[0], l[1]+v[1], l[2]+v[2]};
  float hl = sqrtf(h[0]*h[0]+h[1]*h[1]+h[2]*h[2]); if (hl<1e-8f) hl=1;
  float ndoth = fmaxf((n[0]*h[0]+n[1]*h[1]+n[2]*h[2])/hl, 0.f);
  float spec = ndotl>0 ? powf(ndoth, shin) : 0.f;
  for (int i=0;i<3;i++) rgb[i] = albedo[i]*(float)M_1_PI*E*ndotl + spec*E + 0.08f*albedo[i];
}
`,
      cpp: `// Same as C. Call from Shader::fragment after normalize(n).
`,
    },
  },
  {
    id: '4.5-normals-shadows',
    act: 4,
    order: 5,
    title: 'Normal maps and shadow maps',
    dek: 'TBN for tangent-space normals. Projected depth for shadows, with bias and a 3×3 PCF.',
    minutes: 45,
    schematicNode: 'light',
    objectives: [
      'Build a TBN from mesh tangents (or a triangle fallback) and apply a normal map.',
      'Render a shadow map (depth from the light) and sample it with bias.',
      'Filter visibility with 3×3 PCF.',
    ],
    prereqs: ['4.4-phong'],
    body: `## TBN

A normal map stores \(\\hat{n}\) in **tangent space**: X along the UV u-direction, Y along v, Z out of the surface. Bind:

$$
n_{\\mathrm{world}} = \\mathrm{normalize}(T t_x + B t_y + N t_z)
$$

where \((t_x,t_y,t_z)\) is the sampled normal remapped from [0,1] to [-1,1]. \(T,B,N\) are world-space tangent, bitangent, geometric normal. If the mesh has no tangents, compute \(T,B\) from the triangle’s UV Jacobian. Orthogonalize T against N (Gram-Schmidt) or you will get seams.

Normal maps are **linear**. Do not sRGB them.

## Shadow maps

Render the scene from the light into a depth buffer (ortho for directional, perspective for spot). At the camera fragment, project world position with the light’s \`P_L V_L\`, obtain \`ndc\` in light space, sample that depth. If the camera fragment is farther from the light than the stored depth, it is in shadow.

**Bias**: \`if (z_cam > z_shadow + bias) shadowed\`. Too small: acne. Too large: peter-panning. Slope-scaled bias helps. PCF: 3×3 taps in the shadow map, average binary tests.

The shadow map is reverse-Z too if you are consistent. Use the same compare convention.

> **Failure mode.** Sampling the shadow map with camera UVs. Light space is a different matrix.

> **Failure mode.** A too-small shadow frustum that clips the scene, so everything outside is “in shadow” or “lit” depending on your wrap mode. Clamp and treat out-of-frustum as lit (or cascaded later).

This is the last of Act 4. Act 5 replaces Lambert/Blinn with Cook-Torrance; shadows stay.`,
    pseudocode: [
      {
        title: 'Shadow test + PCF',
        code: `fn shadow(world_pos, light_P, light_V, smap, bias) → [0,1]:
    clip ← light_P * light_V * (world_pos,1)
    ndc ← clip.xyz / clip.w
    uv ← ndc.xy * 0.5 + 0.5
    if uv outside [0,1]: return 1        # lit
    z ← ndc.z                            # reverse-Z: larger = nearer to light
    vis ← 0
    for tap in 3x3:
        z_s ← sample(smap, uv + tap)
        vis += (z + bias <= z_s) ? 0 : 1 # farther than stored → shadowed
    return vis / 9
`,
      },
    ],
    checklist: [
      'A bump on a plane from a normal map, light moving — the bump’s shade moves.',
      'A cube casts a shadow on the floor. Acne controlled with bias.',
      'PCF softens the edge. Out-of-map = lit.',
    ],
    links: [
      { title: 'Mikkelsen — tangent space', url: 'https://mikktspace.com/', why: 'The tangent space glTF uses. Match it or seams appear.' },
      { title: 'Williams — shadow mapping (1978)', url: 'https://dl.acm.org/doi/10.1145/965139.807402', why: 'Projected depth as visibility.' },
      { title: 'GPU Gems — shadow acne', url: 'https://developer.nvidia.com/gpugems/gpugems/part-ii-lighting-and-shadows/chapter-11-shadows', why: 'Bias and filtering, API-agnostic.' },
      { title: 'tinyrenderer — normals / shadows', url: 'https://haqr.eu/tinyrenderer/normals/', why: 'A small CPU version of both ideas.' },
    ],
    reveal: {
      notes: 'TBN apply + a 2D shadow-map compare. PCF is a 9-tap loop.',
      python: `def apply_normal_map(T, B, N, sampled_rgb):
    tx, ty, tz = sampled_rgb[0]*2-1, sampled_rgb[1]*2-1, sampled_rgb[2]*2-1
    wx = T[0]*tx + B[0]*ty + N[0]*tz
    wy = T[1]*tx + B[1]*ty + N[1]*tz
    wz = T[2]*tx + B[2]*ty + N[2]*tz
    l = (wx*wx+wy*wy+wz*wz)**0.5 or 1.0
    return (wx/l, wy/l, wz/l)
`,
      c: `/* apply_normal_map as Python. shadow_pcf(): 9 samples, reverse-Z compare with bias. */
`,
      cpp: `// Same. Shadow map is a Framebuffer rendered with the light’s P*V, colour ignored.
`,
    },
  },
]

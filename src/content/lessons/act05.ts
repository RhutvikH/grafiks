import type { Lesson } from '../types'
import { WRITE_PPM } from '../snippets'

export const ACT5: Lesson[] = [
  {
    id: '5.1-radiometry-brdf',
    act: 5,
    order: 1,
    title: 'Radiometry and the BRDF',
    dek: 'Radiance, irradiance, and the contract a reflectance model must keep: energy conservation and Helmholtz reciprocity.',
    minutes: 45,
    schematicNode: 'pbr',
    objectives: [
      'Name radiance, irradiance, and intensity with units, and write the rendering equation as a hemisphere integral.',
      'State the BRDF as outgoing radiance per incoming irradiance, including the cosine in the measure.',
      'Prove (or disprove) energy conservation and Helmholtz reciprocity for Lambert and a naive Phong lobe.',
    ],
    prereqs: ['4.5-normals-shadows'],
    body: `Act 4 shaded. Act 5 asks what the shade *means*. Blinn–Phong with a hand-tuned exponent is a drawing trick. A **BRDF** is a function with units, two conservation laws, and a place in an integral you will evaluate with one light, then many, then an environment.

## Radiometric quantities

**Radiant flux** \(\\Phi\) is power (W). **Intensity** \(I\) is flux per solid angle (W/sr) — a point light, no area. **Irradiance** \(E\) is flux per unit *receiving* area (W/m²). **Radiance** \(L\) is flux per unit area per unit solid angle, *projected* (W/m²/sr). Radiance is what a ray carries and what a pixel wants: it is invariant along a ray in vacuum, which is why we store \(L\) in the framebuffer until we tone-map.

A directional light is specified by irradiance on an unshadowed surface facing the light, \(E_L\). A point light is intensity \(I\); irradiance at \(p\) is \(I / r^2\) times the cosine once you form the BRDF product. An area light has radiance on its surface; the integral over its solid angle is the next act's IBL, not this lesson's job.

The cosine is not decoration. Flux through a surface from direction \(\\omega\) scales with \(n \\cdot \\omega\). Forget it and a glancing directional light is as bright as a head-on one.

## The rendering equation

For a point \(p\) with outward unit normal \(n\), outgoing radiance toward \(\\omega_o\) is

$$
L_o(p,\\omega_o) = L_e(p,\\omega_o) + \\int_{\\Omega} f_r(p,\\omega_i,\\omega_o)\\, L_i(p,\\omega_i)\\, (n \\cdot \\omega_i)\\, d\\omega_i
$$

\(\\Omega\) is the hemisphere around \(n\). \(L_e\) is emission. \(L_i\) is incoming radiance (light, or the rest of the scene). \(f_r\) is the **bidirectional reflectance distribution function**: outgoing radiance per unit incoming *irradiance*. Rearranged, \(f_r = dL_o / dE_i\), and \(dE_i = L_i (n \\cdot \\omega_i)\\, d\\omega_i\). Units of \(f_r\) are sr⁻¹.

A **directional** evaluation with one light collapses the integral to a product:

$$
L_o = f_r(\\omega_L, \\omega_o)\\, E_L\\, (n \\cdot \\omega_L)
$$

That is the inner loop of a real-time shader. Everything else in this act is a better \(f_r\) and a better *after*.

## Lambert, written correctly

A perfectly diffuse surface reflects equally in all outgoing directions. The only energy-conserving isotropic choice is

$$
f_r = \\frac{\\rho}{\\pi}
$$

where \(\\rho \\in [0,1]^3\) is albedo (unitless). The \(\\pi\) is the projected-hemisphere integral \(\\int (n \\cdot \\omega)\\, d\\omega = \\pi\). Drop it and a white Lambert surface reflects \(\\pi\) times too much light; you will "fix" it by darkening the light and then every other material is wrong.

$$
L_o = \\frac{\\rho}{\\pi} E_L (n \\cdot \\omega_L)
$$

is Lambert shading. The \(1/\\pi\) is not a fudge. It is the BRDF.

## Two laws

**Energy conservation.** A passive surface cannot reflect more power than it receives. For every outgoing \(\\omega_o\),

$$
\\int_{\\Omega} f_r(\\omega_i,\\omega_o)\\, (n \\cdot \\omega_i)\\, d\\omega_i \\le 1
$$

(per colour channel, in a spectral or RGB model that pretends channels are independent). Equality is a lossless reflector. Lambert with \(\\rho \\le 1\) saturates at 1. A Phong specular term \(k_s (n \\cdot h)^n\) added on top of Lambert with \(k_d + k_s > 1\) does not. Artists then turn the lights down and the next material looks like plastic.

**Helmholtz reciprocity.** \(f_r(\\omega_i, \\omega_o) = f_r(\\omega_o, \\omega_i)\). Swap camera and light, the reflectance is unchanged. This is not optional physics; it is why path tracers can connect paths in either direction. A BRDF that fails reciprocity will disagree with a path tracer and with photographs under swapped rigs. Blinn–Phong as commonly written is not reciprocal. Cook–Torrance, done honestly, is.

> **Failure mode.** Treating \((n \\cdot L)^+\) as a BRDF. That is the cosine of the *measure*, not the material. If you bake the cosine into \(f_r\), the next light that is not a directional delta double-counts it. Keep \(f_r\) and the cosine in separate slots of the integral.

## What you store

Until Act 5.3 the framebuffer is 8-bit sRGB. Lighting is linear radiance, loosely scaled. That lie has a lifespan of two lessons. From here, **shade in linear radiance** (float RGB), and treat the mapping to bytes as a separate operator: exposure, tone map, sRGB encode. Do not invent a "light colour" in gamma space.

A directional light is \((\\omega_L, E_L)\) with \(E_L\) in linear units where \(1\) is "roughly a well-exposed white Lambert under that light." An HDR pipeline will replace that 1 with a value that can be 4, or 80, or 120000 (nits). The BRDF does not change.

## Numerical checks you will actually run

Monte Carlo the conservation integral: sample the hemisphere, accumulate \(f_r (n \\cdot \\omega) / \\mathrm{pdf}\). For Lambert the pdf can be cosine-weighted (\( \\mathrm{pdf} = (n \\cdot \\omega)/\\pi \)) and the estimator collapses to \(\\rho\) — a one-line unit test. For a Phong lobe the same integral is often \(> 1\) near grazing if you did not include the Jacobian of the half-vector.

Reciprocity is a pointwise test: pick two directions, evaluate both ways, assert equality within ulp noise. If you have a Fresnel term that uses only \(\\omega_i \\cdot n\) and not \(\\omega_i \\cdot h\), you will fail this test.

The reveal renders a Lambert disk next to a non-conserving Phong disk under the same light. The Phong disk blows out. That is the picture you should refuse to ship.

You do not need a path tracer to take this lesson seriously. You need an \(f_r\) function, a cosine, and a test that the integral does not exceed 1. Lesson 5.2 puts a microfacet model in that slot.`,
    pseudocode: [
      {
        title: 'Rendering equation, one directional light',
        code: `fn shade(n, v, light, fr):
    l ← normalize(-light.direction)          # ω_i, toward the light
    ndotl ← max(dot(n, l), 0)
    if ndotl == 0: return black
    return fr(l, v, n) * light.irradiance * ndotl

# Lambert
fn fr_lambert(l, v, n, albedo):
    return albedo / π                        # sr⁻¹, cosine is NOT here
`,
      },
      {
        title: 'Energy conservation, cosine-weighted MC',
        code: `fn reflected_fraction(fr, n, v, albedo_probe, N=4096):
    acc ← 0
    for i in 1..N:
        ω, pdf ← sample_cosine_hemisphere(n)
        acc += fr(ω, v, n) * max(dot(n, ω), 0) / pdf
    return acc / N                           # ≤ 1 per channel if conservative
`,
      },
    ],
    checklist: [
      'Write fr_lambert(albedo) = albedo/π. Unit-test that a white Lambert under E=1, n·L=1 yields 1/π radiance.',
      'Monte Carlo the conservation integral for Lambert (expect ρ) and for your Act 4 Blinn–Phong (expect overshoot).',
      'Assert Helmholtz reciprocity on random direction pairs for Lambert. Note the Blinn–Phong failure.',
      'Render a diagnostic disk: Lambert left, naive Phong right, same light. Phong should blow.',
    ],
    links: [
      { title: 'PBR Book §4: Radiometry', url: 'https://www.pbr-book.org/4ed/Radiometry_Spectra_and_Color/Radiometry.html', why: 'Definitions of flux, irradiance, radiance, and the projected solid-angle measure.' },
      { title: 'PBR Book §9: BSDFs', url: 'https://www.pbr-book.org/4ed/Reflection_Models/BSDFs.html', why: 'The BRDF as an operator, with energy and reciprocity stated as theorems.' },
      { title: 'Scratchapixel: What is a BRDF?', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/introduction-to-shading/what-is-a-brdf.html', why: 'Hemisphere picture and the cosine you will otherwise drop.' },
      { title: 'Filament: Material system', url: 'https://google.github.io/filament/Filament.md.html#materialsystem', why: 'Industrial restatement of the same integral, with the real-time constraints we adopt in 5.2.' },
      { title: 'Nicodemus et al., Geometrical Considerations and Nomenclature for Reflectance (NBS, 1977)', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/MONO/nbsmonograph160.pdf', why: 'The original BRDF definition. One sitting with §1–2 is enough.' },
      { title: 'SIGGRAPH 2013: Physically Based Shading course', url: 'https://blog.selfshadow.com/publications/s2013-shading-course/', why: 'How the film/game industry collapsed radiometry into a shader model.' },
    ],
    reveal: {
      notes:
        'Lambert vs a non-conserving Phong, plus a cosine-weighted MC check. python3 this.py  |  cc -O2 this.c -lm -o this  |  c++ -O2 this.cpp -o this',
      python: `from __future__ import annotations
import math, random
${WRITE_PPM}

PI = math.pi

def fr_lambert(albedo: float) -> float:
    return albedo / PI

def fr_phong(n, l, v, ks=0.8, exp=32.0) -> float:
    h = (l[0] + v[0], l[1] + v[1], l[2] + v[2])
    hl = math.sqrt(h[0] * h[0] + h[1] * h[1] + h[2] * h[2]) or 1.0
    ndoth = max((n[0] * h[0] + n[1] * h[1] + n[2] * h[2]) / hl, 0.0)
    return ks * ndoth ** exp  # no 1/π, no energy split: illegal BRDF

def cosine_sample() -> tuple[tuple[float, float, float], float]:
    u1, u2 = random.random(), random.random()
    r = math.sqrt(u1)
    phi = 2 * PI * u2
    x, y = r * math.cos(phi), r * math.sin(phi)
    z = math.sqrt(max(0.0, 1.0 - u1))
    pdf = z / PI
    return (x, y, z), pdf

def mc_energy(fr, n_samples=4096) -> float:
    n = (0.0, 0.0, 1.0)
    v = (0.0, 0.2, 0.98)
    acc = 0.0
    for _ in range(n_samples):
        w, pdf = cosine_sample()
        ndotw = max(w[2], 0.0)
        acc += fr(n, w, v) * ndotw / pdf
    return acc / n_samples

random.seed(0)
print("Lambert energy (expect 0.7):", round(mc_energy(lambda n, l, v: fr_lambert(0.7)), 4))
print("Phong energy (often > 1):   ", round(mc_energy(lambda n, l, v: fr_phong(n, l, v)), 4))

W, H, E = 256, 128, 2.5
rgb = bytearray(W * H * 3)
Ldir = (0.35, 0.45, 0.82)
inv = 1.0 / math.sqrt(sum(c * c for c in Ldir))
Ldir = (Ldir[0] * inv, Ldir[1] * inv, Ldir[2] * inv)
V = (0.0, 0.0, 1.0)

def to_srgb(x: float) -> int:
    x = 0.0 if x < 0.0 else 1.0 if x > 1.0 else x
    cs = 12.92 * x if x <= 0.0031308 else 1.055 * (x ** (1 / 2.4)) - 0.055
    return int(cs * 255 + 0.5)

for y in range(H):
    for x in range(W):
        side = 0 if x < W // 2 else 1
        cx = (x % (W // 2) + 0.5) / (W // 2) * 2 - 1
        cy = 1 - (y + 0.5) / H * 2
        r2 = cx * cx + cy * cy
        if r2 >= 1.0:
            r = g = b = 8
        else:
            n = (cx, cy, math.sqrt(1 - r2))
            ndotl = max(n[0] * Ldir[0] + n[1] * Ldir[1] + n[2] * Ldir[2], 0.0)
            if side == 0:
                Lo = fr_lambert(0.7) * E * ndotl
            else:
                Lo = (0.2 / PI + fr_phong(n, Ldir, V)) * E * ndotl
            s = to_srgb(Lo)
            r = g = b = s
        i = (y * W + x) * 3
        rgb[i : i + 3] = bytes((r, g, b))
write_ppm("foundry_5_1.ppm", W, H, bytes(rgb))
print("wrote foundry_5_1.ppm")
`,
      c: `#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static float fr_lambert(float albedo) { return albedo / (float)M_PI; }

static float mc_lambert(float albedo, int n) {
  double acc = 0;
  for (int i = 0; i < n; i++) {
    float u1 = (i + 0.5f) / n, u2 = fmodf(i * 0.754877f, 1.f);
    float r = sqrtf(u1), phi = 6.2831853f * u2, z = sqrtf(fmaxf(0.f, 1.f - u1));
    float pdf = z / (float)M_PI;
    acc += fr_lambert(albedo) * z / pdf;
  }
  return (float)(acc / n);
}

static unsigned char to_srgb(float x) {
  if (x < 0) x = 0; if (x > 1) x = 1;
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * powf(x, 1.f / 2.4f) - 0.055f;
  return (unsigned char)(cs * 255.f + 0.5f);
}

int main(void) {
  printf("Lambert energy (expect 0.70): %.4f\\n", mc_lambert(0.7f, 4096));
  const int W = 256, H = 128;
  FILE *f = fopen("foundry_5_1.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", W, H);
  float lx = 0.35f, ly = 0.45f, lz = 0.82f;
  float inv = 1.f / sqrtf(lx * lx + ly * ly + lz * lz);
  lx *= inv; ly *= inv; lz *= inv;
  const float E = 2.5f;
  for (int y = 0; y < H; y++) {
    for (int x = 0; x < W; x++) {
      int side = x >= W / 2;
      float cx = ((x % (W / 2)) + 0.5f) / (W / 2) * 2.f - 1.f;
      float cy = 1.f - (y + 0.5f) / H * 2.f;
      float r2 = cx * cx + cy * cy;
      unsigned char px[3] = {8, 8, 8};
      if (r2 < 1.f) {
        float nz = sqrtf(1.f - r2);
        float ndotl = fmaxf(cx * lx + cy * ly + nz * lz, 0.f);
        float Lo;
        if (!side) Lo = fr_lambert(0.7f) * E * ndotl;
        else {
          float hx = lx, hy = ly, hz = lz + 1.f;
          float hl = sqrtf(hx * hx + hy * hy + hz * hz);
          float ndoth = fmaxf((cx * hx + cy * hy + nz * hz) / hl, 0.f);
          Lo = (0.2f / (float)M_PI + 0.8f * powf(ndoth, 32.f)) * E * ndotl;
        }
        px[0] = px[1] = px[2] = to_srgb(Lo);
      }
      fwrite(px, 1, 3, f);
    }
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <vector>

static float fr_lambert(float albedo) { return albedo / static_cast<float>(M_PI); }

static float mc_lambert(float albedo, int n) {
  double acc = 0;
  for (int i = 0; i < n; ++i) {
    float u1 = (i + 0.5f) / n, u2 = std::fmod(i * 0.754877f, 1.f);
    float z = std::sqrt(std::max(0.f, 1.f - u1));
    float pdf = z / static_cast<float>(M_PI);
    acc += fr_lambert(albedo) * z / pdf;
  }
  return static_cast<float>(acc / n);
}

static std::uint8_t to_srgb(float x) {
  x = std::clamp(x, 0.f, 1.f);
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * std::pow(x, 1.f / 2.4f) - 0.055f;
  return static_cast<std::uint8_t>(cs * 255.f + 0.5f);
}

int main() {
  std::cout << "Lambert energy (expect 0.70): " << mc_lambert(0.7f, 4096) << "\\n";
  constexpr int W = 256, H = 128;
  std::vector<std::uint8_t> rgb(static_cast<size_t>(W * H * 3));
  float lx = 0.35f, ly = 0.45f, lz = 0.82f;
  float inv = 1.f / std::sqrt(lx * lx + ly * ly + lz * lz);
  lx *= inv; ly *= inv; lz *= inv;
  const float E = 2.5f;
  for (int y = 0; y < H; ++y) {
    for (int x = 0; x < W; ++x) {
      bool phong = x >= W / 2;
      float cx = ((x % (W / 2)) + 0.5f) / (W / 2) * 2.f - 1.f;
      float cy = 1.f - (y + 0.5f) / H * 2.f;
      float r2 = cx * cx + cy * cy;
      std::uint8_t s = 8;
      if (r2 < 1.f) {
        float nz = std::sqrt(1.f - r2);
        float ndotl = std::max(cx * lx + cy * ly + nz * lz, 0.f);
        float Lo = fr_lambert(0.7f) * E * ndotl;
        if (phong) {
          float hx = lx, hy = ly, hz = lz + 1.f;
          float hl = std::sqrt(hx * hx + hy * hy + hz * hz);
          float ndoth = std::max((cx * hx + cy * hy + nz * hz) / hl, 0.f);
          Lo = (0.2f / static_cast<float>(M_PI) + 0.8f * std::pow(ndoth, 32.f)) * E * ndotl;
        }
        s = to_srgb(Lo);
      }
      auto i = static_cast<size_t>((y * W + x) * 3);
      rgb[i] = rgb[i + 1] = rgb[i + 2] = s;
    }
  }
  std::ofstream out("foundry_5_1.ppm", std::ios::binary);
  out << "P6\\n" << W << " " << H << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), static_cast<std::streamsize>(rgb.size()));
}
`,
    },
  },
  {
    id: '5.2-cook-torrance',
    act: 5,
    order: 2,
    title: 'Cook–Torrance and metallic-roughness',
    dek: 'Microfacet BRDF: GGX/Trowbridge–Reitz D, Smith G, Schlick F. Then the glTF 2.0 metallic-roughness parameterisation.',
    minutes: 50,
    schematicNode: 'pbr',
    labId: 'pbr',
    objectives: [
      'Write the Cook–Torrance specular term D G F / 4 (n·l)(n·v) and evaluate GGX D, Smith-GGX G, Schlick F.',
      'Map glTF roughness to α = roughness², F0 = lerp(0.04, baseColor, metallic), and diffuse = (1 − metallic) baseColor / π.',
      'Render a material disk that interpolates dielectric ↔ metal and smooth ↔ rough without energy explosions.',
    ],
    prereqs: ['5.1-radiometry-brdf'],
    body: `A **microfacet** surface is a statistical soup of tiny mirrors. Each mirror is a perfectly specular conductor or dielectric. The BRDF is the chance that a facet is oriented to reflect \(\\omega_i\) into \(\\omega_o\), times Fresnel, times the fraction of facets not shadowed or masked, divided by a Jacobian that converts facet-area measure into the macrosurface measure.

Cook and Torrance wrote that down in 1982. Real-time engines use the same skeleton with a different normal distribution. The skeleton is

$$
f_s(\\omega_i, \\omega_o) = \\frac{F(\\omega_i, h)\\, D(h)\\, G(\\omega_i, \\omega_o)}{4\\, (n \\cdot \\omega_i)\\, (n \\cdot \\omega_o)}
$$

where \(h = \\mathrm{normalize}(\\omega_i + \\omega_o)\) is the **halfway vector** — the facet normal that reflects \(i\) into \(o\). The 4 in the denominator is that Jacobian. If you drop it, roughness no longer conserves energy.

## D — Trowbridge–Reitz / GGX

\(D(h)\) is the distribution of facet normals. Beckmann (Gaussian in slope) was the film default. Walter et al. (EGSR 2007) re-derived Trowbridge–Reitz (1975) while fitting ground glass and named it **GGX**. It has heavier tails than Beckmann: the long glints that make rough metal look like metal instead of velvet.

$$
D(h) = \\frac{\\alpha^2}{\\pi\\, ((n \\cdot h)^2 (\\alpha^2 - 1) + 1)^2}
$$

\(\\alpha\) is **RMS slope**, not the artist slider. Disney and glTF set \(\\alpha = \\mathrm{roughness}^2\). Linear roughness in \(D\) bunches all the interesting highlights into the bottom 20% of the slider. Square it.

At \(\\alpha \\to 0\), \(D\) is a delta at \(n\) (a perfect mirror). Numerically you clamp \(\\alpha\) to something like \(10^{-4}\) or the denominator vanishes.

## G — Smith masking-shadowing

Facets occlude each other. \(G\) is the fraction visible to both light and camera. The **Smith** form factorises \(G(\\omega_i, \\omega_o) = G_1(\\omega_i) G_1(\\omega_o)\), each \(G_1\) derived from the same \(D\) (Heitz, JCGT 2014). For GGX,

$$
G_1(\\omega) = \\frac{2\\, (n \\cdot \\omega)}{(n \\cdot \\omega) + \\sqrt{\\alpha^2 + (1 - \\alpha^2)(n \\cdot \\omega)^2}}
$$

Schlick-GGX (Karis, SIGGRAPH 2013 notes) is a cheaper fit used in many engines:

$$
k = \\frac{(\\mathrm{roughness} + 1)^2}{8}, \\quad G_1(\\omega) = \\frac{n \\cdot \\omega}{(n \\cdot \\omega)(1 - k) + k}
$$

Note the \(+1\): that k is for *analytic* directional lights. Image-based lighting uses \(k = \\alpha^2 / 2\) (no +1). Mixing them is a common energy bug.

The **height-correlated** Smith form (Heitz) is slightly tighter than the separable product. Filament uses it. For a first implementation, separable Smith-GGX is correct enough and matches most glTF viewers.

## F — Schlick Fresnel

Real Fresnel for a dielectric is the polarisation-averaged equations in \(\\eta\). Schlick's approximation

$$
F = F_0 + (1 - F_0)(1 - \\omega_i \\cdot h)^5
$$

is the industry default. \(F_0\) is reflectance at normal incidence. For a dielectric of IOR 1.5 against air, \(F_0 = ((1.5-1)/(1.5+1))^2 \\approx 0.04\). That 0.04 is the glTF dielectric F0. Metals have coloured \(F_0\) (the albedo of the metal) and no diffuse.

Use \(\\omega_i \\cdot h\), not \(\\omega_i \\cdot n\). The facet that reflects is oriented along \(h\). Using \(n\) breaks reciprocity.

## Metallic-roughness, as glTF 2.0 writes it

glTF's core material is not "a pile of floats you invent." It is this mix:

- \`baseColor\` — albedo of the dielectric, or \(F_0\) of the metal. sRGB in the file, linear in the shader.
- \`metallic\` \(\\in [0,1]\) — interpolates dielectric ↔ conductor.
- \`roughness\` \(\\in [0,1]\) — artist slope; \(\\alpha = \\mathrm{roughness}^2\).

$$
F_0 = (1 - m)\\, \\cdot\\, 0.04 + m \\, \\cdot\\, \\mathrm{baseColor}
$$

$$
f_d = (1 - m)\\, \\frac{\\mathrm{baseColor}}{\\pi}
$$

$$
f_r = f_d\\, (1 - F) + f_s
$$

Metals have no Lambert term. Dielectrics have a 4% specular lobe on top of coloured diffuse. The \((1-F)\) on diffuse is a cheap energy accounting; a proper multiple-scattering term (Kulla/Conty, Filament) puts energy back into the lobe at high roughness. Skip multiple scattering until the single-scatter model is unit-tested — then expect darkening in the rough-metal corner of the lab.

glTF packs metallic in B and roughness in G of the same texture (\`metallicRoughnessTexture\`), occlusion often in R. Base colour is sRGB; the metal-rough texture is linear. Sampling the wrong transfer function is the #1 "why is my glTF too shiny" bug.

## Evaluating without NaNs

Clamp \(n \\cdot \\omega_i\) and \(n \\cdot \\omega_o\) to a small epsilon *after* the visibility test (if \(n \\cdot \\omega_i \\le 0\), the light is below the horizon — return black, do not divide). The \(4(n\\cdot l)(n\\cdot v)\) denominator needs the same epsilon. GGX \(D\) at grazing with tiny \(\\alpha\) produces huge values; they are physical (a delta) but will NaN a float if you let \(\\alpha = 0\).

> **Failure mode.** Multiplying by \(n \\cdot L\) *again* after \(f_s\) already divided by \(n \\cdot L\). The rendering equation supplies one cosine. Cook–Torrance's denominator already cancelled one Jacobian cosine, not the measure. The shade is \(f_r \\cdot E \\cdot (n \\cdot L)\).

The lab is a schematic Cook–Torrance: metal takes albedo as F0, roughness opens the lobe. Match it with the real \(D, G, F\) in your repo, then replace Act 4's Blinn. Same lights, same mesh, suddenly a material.`,
    pseudocode: [
      {
        title: 'GGX D, Smith G1, Schlick F',
        code: `fn D_ggx(ndoth, α):
    a2 ← α * α
    d ← ndoth * ndoth * (a2 - 1) + 1
    return a2 / (π * d * d)

fn G1_smith_ggx(ndotx, α):
    a2 ← α * α
    return 2 * ndotx / (ndotx + sqrt(a2 + (1 - a2) * ndotx * ndotx))

fn F_schlick(f0, vdot h):
    return f0 + (1 - f0) * (1 - vdot h)^5
`,
      },
      {
        title: 'glTF metallic-roughness, one light',
        code: `fn fr_gltf(n, l, v, base, metallic, roughness):
    h ← normalize(l + v)
    α ← max(roughness * roughness, 1e-4)
    f0 ← lerp(vec3(0.04), base, metallic)
    F ← F_schlick(f0, max(dot(v, h), 0))
    D ← D_ggx(max(dot(n, h), 0), α)
    G ← G1_smith_ggx(max(dot(n, l), 0), α) * G1_smith_ggx(max(dot(n, v), 0), α)
    spec ← D * G * F / (4 * max(dot(n, l), ε) * max(dot(n, v), ε))
    diffuse ← (1 - metallic) * base / π * (1 - F)
    return diffuse + spec

fn shade(...) = fr_gltf(...) * E * max(dot(n, l), 0)
`,
      },
    ],
    checklist: [
      'Implement D_ggx, G1_smith_ggx, F_schlick. Dump a 1D plot of D for α = 0.1, 0.4, 0.9.',
      'Wire metallic-roughness: F0 mix, α = roughness², diffuse scaled by (1 − metallic)(1 − F).',
      'Render a 2×2 of disks: dielectric-smooth, dielectric-rough, metal-smooth, metal-rough. Metals have no Lambert tint on the body.',
      'Clamp α and the N·L / N·V denominators. Fuzz with α = 0 and grazing vectors; no NaNs.',
    ],
    links: [
      { title: 'PBR Book §9.6: Roughness using microfacet theory', url: 'https://www.pbr-book.org/4ed/Reflection_Models/Roughness_Using_Microfacet_Theory.html', why: 'Trowbridge–Reitz derived, not copied. Read D and G here once.' },
      { title: 'glTF 2.0: metallic-roughness material', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#metallic-roughness-material', why: 'The parameterisation your asset pipeline will actually emit.' },
      { title: 'Walter et al., Microfacet Models for Refraction (EGSR 2007)', url: 'https://www.cs.cornell.edu/~srm/publications/EGSR07-btdf.pdf', why: 'GGX named and fitted. Appendix has the Smith G1 for GGX.' },
      { title: 'Karis, Real Shading in Unreal Engine 4 (SIGGRAPH 2013)', url: 'https://cdn2.unrealengine.com/Resources/files/2013SiggraphPresentationsNotes-26915738.pdf', why: 'Schlick-GGX, the roughness remap, and the split that every engine cloned.' },
      { title: 'Heitz, Understanding the Masking-Shadowing Function (JCGT 2014)', url: 'https://jcgt.org/published/0003/02/03/', why: 'Why Smith is the G that matches D, and the height-correlated form.' },
      { title: 'Filament: Standard model summary', url: 'https://google.github.io/filament/Filament.md.html#materialsystem/standardmodelsummary', why: 'Production equations, including the energy-compensation term you will add later.' },
      { title: 'glTF 2.0 Appendix B: BRDF implementation', url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#appendix-b-brdf-implementation', why: 'Normative mix of dielectric and metal BRDFs. Match this and viewers agree.' },
    ],
    reveal: {
      notes:
        'A 2×2 of GGX disks: dielectric/metal × smooth/rough. python3 this.py  |  c++ -O2 this.cpp -o this. cc -O2 this.c -lm.',
      python: `from __future__ import annotations
import math
${WRITE_PPM}

PI = math.pi

def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)

def D_ggx(ndoth: float, a: float) -> float:
    a2 = a * a
    d = ndoth * ndoth * (a2 - 1.0) + 1.0
    return a2 / (PI * d * d)

def G1(ndotx: float, a: float) -> float:
    a2 = a * a
    return 2.0 * ndotx / (ndotx + math.sqrt(a2 + (1.0 - a2) * ndotx * ndotx))

def F_schlick(f0, vdh: float):
    u = (1.0 - vdh) ** 5
    return (f0[0] + (1 - f0[0]) * u, f0[1] + (1 - f0[1]) * u, f0[2] + (1 - f0[2]) * u)

def shade(n, l, v, base, metallic, roughness, E):
    ndotl = max(n[0] * l[0] + n[1] * l[1] + n[2] * l[2], 0.0)
    ndotv = max(n[0] * v[0] + n[1] * v[1] + n[2] * v[2], 1e-4)
    if ndotl <= 0.0:
        return (0.0, 0.0, 0.0)
    h = (l[0] + v[0], l[1] + v[1], l[2] + v[2])
    hl = math.sqrt(h[0] ** 2 + h[1] ** 2 + h[2] ** 2) or 1.0
    h = (h[0] / hl, h[1] / hl, h[2] / hl)
    ndoth = max(n[0] * h[0] + n[1] * h[1] + n[2] * h[2], 0.0)
    vdh = max(v[0] * h[0] + v[1] * h[1] + v[2] * h[2], 0.0)
    a = max(roughness * roughness, 1e-4)
    f0 = lerp((0.04, 0.04, 0.04), base, metallic)
    F = F_schlick(f0, vdh)
    spec_s = D_ggx(ndoth, a) * G1(ndotl, a) * G1(ndotv, a) / (4.0 * max(ndotl, 1e-4) * ndotv)
    spec = (F[0] * spec_s, F[1] * spec_s, F[2] * spec_s)
    kd = (1.0 - metallic) * (1.0 - F[0]), (1.0 - metallic) * (1.0 - F[1]), (1.0 - metallic) * (1.0 - F[2])
    diff = (kd[0] * base[0] / PI, kd[1] * base[1] / PI, kd[2] * base[2] / PI)
    return ((diff[0] + spec[0]) * E * ndotl, (diff[1] + spec[1]) * E * ndotl, (diff[2] + spec[2]) * E * ndotl)

def to_srgb(x: float) -> int:
    x = 0.0 if x < 0.0 else 1.0 if x > 1.0 else x
    cs = 12.92 * x if x <= 0.0031308 else 1.055 * (x ** (1 / 2.4)) - 0.055
    return int(cs * 255 + 0.5)

W, H, E = 256, 256, 3.5
L = (0.35, 0.5, 0.79)
inv = 1.0 / math.sqrt(sum(c * c for c in L))
L = (L[0] * inv, L[1] * inv, L[2] * inv)
V = (0.0, 0.15, 0.99)
base = (0.72, 0.55, 0.35)
rgb = bytearray(W * H * 3)
for y in range(H):
    for x in range(W):
        col, row = (0 if x < W // 2 else 1), (0 if y < H // 2 else 1)
        cx = ((x % (W // 2)) + 0.5) / (W // 2) * 2 - 1
        cy = 1 - ((y % (H // 2)) + 0.5) / (H // 2) * 2
        r2 = cx * cx + cy * cy
        if r2 >= 1.0:
            c = (0.02, 0.02, 0.025)
        else:
            n = (cx, cy, math.sqrt(1 - r2))
            c = shade(n, L, V, base, metallic=float(col), roughness=0.15 + 0.7 * row, E=E)
        i = (y * W + x) * 3
        rgb[i : i + 3] = bytes(to_srgb(ch) for ch in c)
write_ppm("foundry_5_2.ppm", W, H, bytes(rgb))
print("wrote foundry_5_2.ppm  (L: dielectric, R: metal; top: smooth, bottom: rough)")
`,
      c: `#include <math.h>
#include <stdio.h>

static float lerp(float a, float b, float t) { return a + (b - a) * t; }
static float D_ggx(float ndoth, float a) {
  float a2 = a * a, d = ndoth * ndoth * (a2 - 1.f) + 1.f;
  return a2 / ((float)M_PI * d * d);
}
static float G1(float ndotx, float a) {
  float a2 = a * a;
  return 2.f * ndotx / (ndotx + sqrtf(a2 + (1.f - a2) * ndotx * ndotx));
}
static unsigned char to_srgb(float x) {
  if (x < 0) x = 0; if (x > 1) x = 1;
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * powf(x, 1.f / 2.4f) - 0.055f;
  return (unsigned char)(cs * 255.f + 0.5f);
}

int main(void) {
  const int W = 256, H = 256;
  FILE *f = fopen("foundry_5_2.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", W, H);
  float lx = 0.35f, ly = 0.5f, lz = 0.79f, il = 1.f / sqrtf(lx * lx + ly * ly + lz * lz);
  lx *= il; ly *= il; lz *= il;
  float vx = 0.f, vy = 0.15f, vz = 0.99f, E = 3.5f;
  float bx = 0.72f, by = 0.55f, bz = 0.35f;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int metal = x >= W / 2, rough = y >= H / 2;
    float cx = ((x % (W / 2)) + 0.5f) / (W / 2) * 2.f - 1.f;
    float cy = 1.f - ((y % (H / 2)) + 0.5f) / (H / 2) * 2.f;
    float r2 = cx * cx + cy * cy;
    float r = 0.02f, g = 0.02f, b = 0.025f;
    if (r2 < 1.f) {
      float nz = sqrtf(1.f - r2);
      float ndotl = fmaxf(cx * lx + cy * ly + nz * lz, 0.f);
      float ndotv = fmaxf(cx * vx + cy * vy + nz * vz, 1e-4f);
      float hx = lx + vx, hy = ly + vy, hz = lz + vz;
      float hl = sqrtf(hx * hx + hy * hy + hz * hz);
      hx /= hl; hy /= hl; hz /= hl;
      float ndoth = fmaxf(cx * hx + cy * hy + nz * hz, 0.f);
      float vdh = fmaxf(vx * hx + vy * hy + vz * hz, 0.f);
      float a = fmaxf((0.15f + 0.7f * rough) * (0.15f + 0.7f * rough), 1e-4f);
      float m = (float)metal;
      float f0x = lerp(0.04f, bx, m), f0y = lerp(0.04f, by, m), f0z = lerp(0.04f, bz, m);
      float u = powf(1.f - vdh, 5.f);
      float Fx = f0x + (1.f - f0x) * u, Fy = f0y + (1.f - f0y) * u, Fz = f0z + (1.f - f0z) * u;
      float spec_s = D_ggx(ndoth, a) * G1(ndotl, a) * G1(ndotv, a) / (4.f * fmaxf(ndotl, 1e-4f) * ndotv);
      float kd = (1.f - m);
      r = (kd * (1.f - Fx) * bx / (float)M_PI + Fx * spec_s) * E * ndotl;
      g = (kd * (1.f - Fy) * by / (float)M_PI + Fy * spec_s) * E * ndotl;
      b = (kd * (1.f - Fz) * bz / (float)M_PI + Fz * spec_s) * E * ndotl;
    }
    unsigned char p[3] = { to_srgb(r), to_srgb(g), to_srgb(b) };
    fwrite(p, 1, 3, f);
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <vector>

static float D_ggx(float ndoth, float a) {
  float a2 = a * a, d = ndoth * ndoth * (a2 - 1.f) + 1.f;
  return a2 / (static_cast<float>(M_PI) * d * d);
}
static float G1(float ndotx, float a) {
  float a2 = a * a;
  return 2.f * ndotx / (ndotx + std::sqrt(a2 + (1.f - a2) * ndotx * ndotx));
}
static std::uint8_t to_srgb(float x) {
  x = std::clamp(x, 0.f, 1.f);
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * std::pow(x, 1.f / 2.4f) - 0.055f;
  return static_cast<std::uint8_t>(cs * 255.f + 0.5f);
}

int main() {
  constexpr int W = 256, H = 256;
  std::vector<std::uint8_t> rgb(static_cast<size_t>(W * H * 3));
  float lx = 0.35f, ly = 0.5f, lz = 0.79f, il = 1.f / std::sqrt(lx * lx + ly * ly + lz * lz);
  lx *= il; ly *= il; lz *= il;
  const float vx = 0.f, vy = 0.15f, vz = 0.99f, E = 3.5f;
  const float bx = 0.72f, by = 0.55f, bz = 0.35f;
  for (int y = 0; y < H; ++y) for (int x = 0; x < W; ++x) {
    int metal = x >= W / 2, rough = y >= H / 2;
    float cx = ((x % (W / 2)) + 0.5f) / (W / 2) * 2.f - 1.f;
    float cy = 1.f - ((y % (H / 2)) + 0.5f) / (H / 2) * 2.f;
    float r2 = cx * cx + cy * cy, r = 0.02f, g = 0.02f, b = 0.025f;
    if (r2 < 1.f) {
      float nz = std::sqrt(1.f - r2);
      float ndotl = std::max(cx * lx + cy * ly + nz * lz, 0.f);
      float ndotv = std::max(cx * vx + cy * vy + nz * vz, 1e-4f);
      float hx = lx + vx, hy = ly + vy, hz = lz + vz;
      float hl = std::sqrt(hx * hx + hy * hy + hz * hz);
      hx /= hl; hy /= hl; hz /= hl;
      float ndoth = std::max(cx * hx + cy * hy + nz * hz, 0.f);
      float vdh = std::max(vx * hx + vy * hy + vz * hz, 0.f);
      float rr = 0.15f + 0.7f * rough, a = std::max(rr * rr, 1e-4f), m = float(metal);
      auto Fch = [&](float f0) { return f0 + (1.f - f0) * std::pow(1.f - vdh, 5.f); };
      float Fx = Fch(std::lerp(0.04f, bx, m)), Fy = Fch(std::lerp(0.04f, by, m)), Fz = Fch(std::lerp(0.04f, bz, m));
      float spec_s = D_ggx(ndoth, a) * G1(ndotl, a) * G1(ndotv, a) / (4.f * std::max(ndotl, 1e-4f) * ndotv);
      float kd = 1.f - m;
      r = (kd * (1.f - Fx) * bx / static_cast<float>(M_PI) + Fx * spec_s) * E * ndotl;
      g = (kd * (1.f - Fy) * by / static_cast<float>(M_PI) + Fy * spec_s) * E * ndotl;
      b = (kd * (1.f - Fz) * bz / static_cast<float>(M_PI) + Fz * spec_s) * E * ndotl;
    }
    auto i = static_cast<size_t>((y * W + x) * 3);
    rgb[i] = to_srgb(r); rgb[i + 1] = to_srgb(g); rgb[i + 2] = to_srgb(b);
  }
  std::ofstream out("foundry_5_2.ppm", std::ios::binary);
  out << "P6\\n" << W << " " << H << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), static_cast<std::streamsize>(rgb.size()));
}
`,
    },
  },
  {
    id: '5.3-hdr-aces',
    act: 5,
    order: 3,
    title: 'HDR, exposure, ACES',
    dek: 'Float framebuffer, an exposure knob, a filmic curve (ACES fitted), then the sRGB OETF. Bytes are a present-time concern.',
    minutes: 40,
    schematicNode: 'post',
    objectives: [
      'Store shade output as linear float RGB; keep 8-bit sRGB out of the lighting loop.',
      'Apply exposure as a multiply, then a filmic tone map (Narkowicz ACES fit), then linear-to-sRGB.',
      'Show that two exposures of the same HDR buffer are two photographs, not two lighting setups.',
    ],
    prereqs: ['5.2-cook-torrance'],
    body: `An 8-bit channel holds 256 values. GGX with a tight \(\\alpha\) under a light of irradiance 8 will happily produce radiance 40 in the highlight and 0.02 in the terminator. If you clamp to 1 before you are done, the highlight is a white plate and bloom (next lesson) has nothing to bloom. **HDR** means the colour buffer is float (or half) *through shading and post*, and becomes bytes only at present.

## The buffer

\`\`\`
hdr[y * width + x] : vec3 f32     # linear radiance, unbounded
depth[y * width + x] : f32
\`\`\`

Clear HDR to the linear sky, not to \`srgb_to_linear(18)\`. Additive lights **add**. Emissive surfaces **write** \(L_e\). Bloom later reads values \(> 1\). If you tone-map in the shader, bloom cannot see the sun.

Working in half (\`f16\`) is a GPU habit. On the CPU, \`float\` is the default; you are not bandwidth-bound on the colour buffer until Act 6. Do not invent a packed 11-11-10 until a profiler names it.

## Exposure

A camera has an aperture, a shutter, and an ISO. All three multiply the sensor. In a renderer they collapse to one number:

$$
L_{\\mathrm{exp}} = L \\cdot 2^{\\mathrm{EV}}
$$

or, equivalently, \(L \\cdot \\mathrm{exposure}\) with \`exposure\` a float the artist drags. Auto-exposure is a 20th-percentile luminance of the frame, smoothed exponentially across frames so a muzzle flash does not slam the iris. You do not need auto-exposure to take this lesson. You need to *not* bake exposure into light intensities.

Light intensity is a scene property (the sun is ~100000 lx of illuminance; a living room is 100). Exposure is a camera property. Mixing them is why your next scene is "too dark" and someone scales the sun.

## ACES, the curve you will actually ship

Academy Color Encoding System is a colour-management *system*: AP0/AP1 spaces, a reference rendering transform (RRT), an output display transform (ODT). You will not implement the full RRT in a CPU rasterizer this week. You will implement the **fitted approximation** everyone means when they say "ACES" in a game engine (Krzysztof Narkowicz, 2016), applied per-channel in a space close to Rec.709/sRGB primaries:

$$
\\mathrm{ACES}(x) = \\frac{x(2.51x + 0.03)}{x(2.43x + 0.59) + 0.14}
$$

with \(x = \\max(L_{\\mathrm{exp}}, 0)\). The curve is filmic: a long highlight shoulder, a toe in the blacks, a mid-slope near the sRGB photographic average. It maps \([0, \\infty)\) toward \([0, 1)\) without a hard clip at 1. A white Lambert under \(E = 1, n\\cdot L = 1\) should sit near middle grey *after* exposure, not after the BRDF.

Two cautions.

1. **Per-channel** filmic curves shift hue in the highlights (the classic orange sunset blowout). A slightly better operator applies the curve to luminance and scales the rgb, or uses a matrix into AP1, the RRT fit, and back (the "ACES fitted with input matrix" variant in the same blog post). Start per-channel; look at a saturated red emissive; then decide.
2. **This is not the ACES standard.** Shipping the fit is honest if you name it \`aces_narkowicz\`. Claiming "ACES colour managed" while skipping the IDT is how studios start arguments.

Reinhard (\(x / (1+x)\)), Uncharted 2 (Hable), and AgX are other operators. Reinhard never quite reaches 1 and looks milky. Hable has a white point you must bake. AgX is the current Blender default and is a fine second implementation. Pick ACES-fit as the course default so your PPMs match the lab.

## Then sRGB

Tone-map output is still **linear display-referred** in \([0, 1]\). The panel wants sRGB bytes (or Rec.709 with a different OETF, or PQ if you actually have an HDR display). Apply the OETF from Act 0.2 *last*:

1. shade → linear scene-referred radiance (HDR)
2. multiply exposure
3. ACES (or other) → linear display-referred
4. OETF → bytes
5. present / PPM

Invert any step and you get banding, grey that is not grey, or a tone map that fights the encoding.

Dither after the OETF if you see banding in gradients: add a triangular-PDF noise of 1/255 before quantising. One line. Do it.

> **Failure mode.** Tone-mapping in the material, then adding bloom, then converting from sRGB as if the bytes were linear. The operator is a camera. It sees the whole frame, once, at the end.

## Range tests

Render three exposures of the same HDR buffer as a triptych: EV −2, 0, +2. The *lights did not change*. If your pipeline cannot do this without re-shading, the tone map is in the wrong place. A sun disk that is 80 in HDR should be a small white core at EV 0 and a readable disc at EV −4. If it is already 1 in HDR, you have no photograph left to take.

NaNs: negative radiance from a BRDF bug, passed through ACES, becomes a dark speck that moves. \`max(L, 0)\` at the tone-map gate is a seatbelt, not a fix. Inf: a divide-by-zero GGX at \(\\alpha = 0\). Clamp \(\\alpha\), then clamp the tone-map input to something like \(10^4\) so a single firefly does not dominate auto-exposure later.

The reveal writes an HDR strip, runs three exposures through ACES plus sRGB, and dumps one PPM. That file is the contract for every later present path.`,
    pseudocode: [
      {
        title: 'Present chain',
        code: `fn aces_narkowicz(x):
    x ← max(x, 0)
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)

fn present(hdr, exposure):
    for each pixel:
        c ← hdr[p] * exposure          # still linear, scene-referred
        c ← aces_narkowicz(c)          # per channel, display-referred linear
        rgb8[p] ← linear_to_srgb(c)    # OETF + quantise, optional dither
`,
      },
    ],
    checklist: [
      'Add Framebuffer.hdr: vec3 f32[]. Shade writes hdr, not bytes.',
      'Implement aces_narkowicz and a present(hdr, exposure) that ends in linear_to_srgb.',
      'Dump a triptych PPM of the same HDR at EV −2 / 0 / +2. Lights are identical.',
      'Unit-test ACES(0)=0, ACES(∞)→~1, and that a mid-grey (0.18) lands in a reasonable toe/slope region after EV 0.',
    ],
    links: [
      { title: 'Narkowicz: ACES filmic tone mapping curve', url: 'https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/', why: 'The fitted operator, including the input/output matrices if you outgrow per-channel.' },
      { title: 'ACES: aces-dev', url: 'https://github.com/ampas/aces-dev', why: 'The real RRT/ODT. Skim so you know what the fit is approximating.' },
      { title: 'GPUOpen: Tone mapping', url: 'https://gpuopen.com/learn/tonemapping/', why: 'Why 8-bit lighting fails, and where the operator sits relative to colour space.' },
      { title: 'Hable: Filmic tonemapping operators', url: 'http://filmicworlds.com/blog/filmic-tonemapping-operators/', why: 'Uncharted 2 / Hable curve, white point, and the comparison you will be asked for.' },
      { title: 'PBR Book: Color', url: 'https://www.pbr-book.org/4ed/Radiometry_Spectra_and_Color/Color.html', why: 'Scene-referred vs display-referred, and why primaries matter once you leave Rec.709.' },
      { title: 'Academy ACES documentation', url: 'https://docs.acescentral.com/', why: 'Vocabulary (IDT, RRT, ODT, AP1) so "we do ACES" has a meaning.' },
    ],
    reveal: {
      notes:
        'HDR strip of a GGX disk, presented at three exposures through ACES + sRGB. python3 this.py  |  cc -O2 this.c -lm  |  c++ -O2 this.cpp',
      python: `from __future__ import annotations
import math
${WRITE_PPM}

def aces(x: float) -> float:
    x = max(x, 0.0)
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)

def to_srgb(x: float) -> int:
    x = 0.0 if x < 0.0 else 1.0 if x > 1.0 else x
    cs = 12.92 * x if x <= 0.0031308 else 1.055 * (x ** (1 / 2.4)) - 0.055
    return int(cs * 255 + 0.5)

def shade_disk(cx: float, cy: float) -> tuple[float, float, float]:
    r2 = cx * cx + cy * cy
    if r2 >= 1.0:
        return (0.04, 0.05, 0.08)  # linear sky, already > a dark LDR grey
    n = (cx, cy, math.sqrt(1 - r2))
    l = (0.25, 0.55, 0.8)
    inv = 1.0 / math.sqrt(sum(c * c for c in l))
    l = (l[0] * inv, l[1] * inv, l[2] * inv)
    ndotl = max(n[0] * l[0] + n[1] * l[1] + n[2] * l[2], 0.0)
    # two lights: fill + a hot key that will clip without HDR
    fill = 0.25 / math.pi * ndotl
    h = (l[0], l[1], l[2] + 1.0)
    hl = math.sqrt(sum(c * c for c in h))
    ndoth = max((n[0] * h[0] + n[1] * h[1] + n[2] * h[2]) / hl, 0.0)
    a, a2 = 0.12, 0.12 * 0.12
    d = ndoth * ndoth * (a2 - 1.0) + 1.0
    D = a2 / (math.pi * d * d)
    spec = D * 8.0 * ndotl  # hot highlight, lives in HDR
    return (fill * 0.7 + spec, fill * 0.55 + spec, fill * 0.35 + spec)

CELL, H = 128, 128
W = CELL * 3
hdr = [shade_disk((x % CELL + 0.5) / CELL * 2 - 1, 1 - (y + 0.5) / H * 2)
       for y in range(H) for x in range(CELL)]
evs = (-2.0, 0.0, 2.0)
rgb = bytearray(W * H * 3)
for panel, ev in enumerate(evs):
    exp = 2.0 ** ev
    for y in range(H):
        for x in range(CELL):
            r, g, b = hdr[y * CELL + x]
            i = (y * W + panel * CELL + x) * 3
            rgb[i] = to_srgb(aces(r * exp))
            rgb[i + 1] = to_srgb(aces(g * exp))
            rgb[i + 2] = to_srgb(aces(b * exp))
write_ppm("foundry_5_3.ppm", W, H, bytes(rgb))
print("wrote foundry_5_3.ppm  (EV -2 / 0 / +2, same HDR)")
print("ACES(0)=", aces(0.0), " ACES(1)=", round(aces(1.0), 3), " ACES(8)=", round(aces(8.0), 3))
`,
      c: `#include <math.h>
#include <stdio.h>

static float aces(float x) {
  if (x < 0) x = 0;
  return (x * (2.51f * x + 0.03f)) / (x * (2.43f * x + 0.59f) + 0.14f);
}
static unsigned char to_srgb(float x) {
  if (x < 0) x = 0; if (x > 1) x = 1;
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * powf(x, 1.f / 2.4f) - 0.055f;
  return (unsigned char)(cs * 255.f + 0.5f);
}
static void shade(float cx, float cy, float *r, float *g, float *b) {
  float r2 = cx * cx + cy * cy;
  if (r2 >= 1.f) { *r = 0.04f; *g = 0.05f; *b = 0.08f; return; }
  float nx = cx, ny = cy, nz = sqrtf(1.f - r2);
  float lx = 0.25f, ly = 0.55f, lz = 0.8f, il = 1.f / sqrtf(lx * lx + ly * ly + lz * lz);
  lx *= il; ly *= il; lz *= il;
  float ndotl = fmaxf(nx * lx + ny * ly + nz * lz, 0.f);
  float fill = 0.25f / (float)M_PI * ndotl;
  float hx = lx, hy = ly, hz = lz + 1.f, hl = sqrtf(hx * hx + hy * hy + hz * hz);
  float ndoth = fmaxf((nx * hx + ny * hy + nz * hz) / hl, 0.f);
  float a2 = 0.12f * 0.12f, d = ndoth * ndoth * (a2 - 1.f) + 1.f;
  float spec = (a2 / ((float)M_PI * d * d)) * 8.f * ndotl;
  *r = fill * 0.7f + spec; *g = fill * 0.55f + spec; *b = fill * 0.35f + spec;
}

int main(void) {
  const int CELL = 128, H = 128, W = CELL * 3;
  float hdr[128 * 128][3];
  for (int y = 0; y < H; y++) for (int x = 0; x < CELL; x++)
    shade((x + 0.5f) / CELL * 2.f - 1.f, 1.f - (y + 0.5f) / H * 2.f,
          &hdr[y * CELL + x][0], &hdr[y * CELL + x][1], &hdr[y * CELL + x][2]);
  FILE *f = fopen("foundry_5_3.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", W, H);
  float evs[3] = {-2.f, 0.f, 2.f};
  for (int y = 0; y < H; y++) for (int p = 0; p < 3; p++) for (int x = 0; x < CELL; x++) {
    float e = powf(2.f, evs[p]);
    float *c = hdr[y * CELL + x];
    unsigned char px[3] = { to_srgb(aces(c[0] * e)), to_srgb(aces(c[1] * e)), to_srgb(aces(c[2] * e)) };
    fwrite(px, 1, 3, f);
  }
  fclose(f);
  printf("ACES(0)=%.3f ACES(1)=%.3f ACES(8)=%.3f\\n", aces(0), aces(1), aces(8));
  return 0;
}
`,
      cpp: `#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <vector>

static float aces(float x) {
  x = std::max(x, 0.f);
  return (x * (2.51f * x + 0.03f)) / (x * (2.43f * x + 0.59f) + 0.14f);
}
static std::uint8_t to_srgb(float x) {
  x = std::clamp(x, 0.f, 1.f);
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * std::pow(x, 1.f / 2.4f) - 0.055f;
  return static_cast<std::uint8_t>(cs * 255.f + 0.5f);
}

int main() {
  constexpr int CELL = 128, H = 128, W = CELL * 3;
  std::vector<float> hdr(static_cast<size_t>(CELL * H * 3));
  for (int y = 0; y < H; ++y) for (int x = 0; x < CELL; ++x) {
    float cx = (x + 0.5f) / CELL * 2.f - 1.f, cy = 1.f - (y + 0.5f) / H * 2.f, r2 = cx * cx + cy * cy;
    float r = 0.04f, g = 0.05f, b = 0.08f;
    if (r2 < 1.f) {
      float nz = std::sqrt(1.f - r2);
      float lx = 0.25f, ly = 0.55f, lz = 0.8f, il = 1.f / std::sqrt(lx * lx + ly * ly + lz * lz);
      lx *= il; ly *= il; lz *= il;
      float ndotl = std::max(cx * lx + cy * ly + nz * lz, 0.f);
      float fill = 0.25f / static_cast<float>(M_PI) * ndotl;
      float hx = lx, hy = ly, hz = lz + 1.f, hl = std::sqrt(hx * hx + hy * hy + hz * hz);
      float ndoth = std::max((cx * hx + cy * hy + nz * hz) / hl, 0.f);
      float a2 = 0.12f * 0.12f, d = ndoth * ndoth * (a2 - 1.f) + 1.f;
      float spec = (a2 / (static_cast<float>(M_PI) * d * d)) * 8.f * ndotl;
      r = fill * 0.7f + spec; g = fill * 0.55f + spec; b = fill * 0.35f + spec;
    }
    auto i = static_cast<size_t>((y * CELL + x) * 3);
    hdr[i] = r; hdr[i + 1] = g; hdr[i + 2] = b;
  }
  std::vector<std::uint8_t> rgb(static_cast<size_t>(W * H * 3));
  const float evs[3] = {-2.f, 0.f, 2.f};
  for (int p = 0; p < 3; ++p) {
    float e = std::pow(2.f, evs[p]);
    for (int y = 0; y < H; ++y) for (int x = 0; x < CELL; ++x) {
      auto s = static_cast<size_t>((y * CELL + x) * 3);
      auto d = static_cast<size_t>((y * W + p * CELL + x) * 3);
      rgb[d] = to_srgb(aces(hdr[s] * e));
      rgb[d + 1] = to_srgb(aces(hdr[s + 1] * e));
      rgb[d + 2] = to_srgb(aces(hdr[s + 2] * e));
    }
  }
  std::ofstream out("foundry_5_3.ppm", std::ios::binary);
  out << "P6\\n" << W << " " << H << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), static_cast<std::streamsize>(rgb.size()));
  std::cout << "ACES(1)=" << aces(1.f) << " ACES(8)=" << aces(8.f) << "\\n";
}
`,
    },
  },
  {
    id: '5.4-deferred-visibility',
    act: 5,
    order: 4,
    title: 'Deferred and the visibility buffer',
    dek: 'Forward, deferred, and vis-buffer as CPU algorithms. Then SSAO, bloom, and FXAA as loops over arrays you own.',
    minutes: 48,
    schematicNode: 'post',
    objectives: [
      'Contrast forward (shade at raster), deferred (G-buffer then lights), and vis-buffer (ID then resolve) as memory layouts.',
      'Implement a G-buffer {albedo, normal, rough, metal} and a vis-buffer {triangle_id} on the CPU.',
      'Write SSAO, bloom, and FXAA as serial full-screen passes over HDR / depth / LDR.',
    ],
    prereqs: ['5.3-hdr-aces'],
    body: `Forward shading evaluates \(f_r\) at every rasterised fragment, including those later covered. That is the pipeline you have. It is the right pipeline for a handful of lights and a cheap BRDF. It is the wrong pipeline once Cook–Torrance meets three point lights and a directional, and it is a disaster once you add SSAO that wants a stable depth and normal of the *visible* surface.

On a GPU this argument is about bandwidth and G-buffer packing. On a **CPU** it is the same argument with worse constants: GGX is hundreds of scalar flops. You want to run it once per pixel, not once per overdrawn fragment.

## Three algorithms, no hardware

**Forward.** Raster loop writes HDR. Lights are in the inner shade. Overdraw = wasted BRDF. Transparency is easy (you still have the triangle in hand). MSAA is natural.

**Deferred.** Raster loop writes a **G-buffer**: albedo, world (or view) normal, roughness, metallic, maybe depth if you did not keep it. A second pass, one fullscreen quad's worth of pixels, reads the G-buffer and *adds* each light. Overdraw wastes *bandwidth* (the G-buffer write) but not GGX. Many lights are a loop over pixels, not over triangles. Transparency is miserable (one surface per pixel). On CPU a G-buffer at 1280×720 with 24 bytes/pixel is 21 MB you will walk twice; that is fine. At 4K it is the next act's problem.

A practical CPU G-buffer:

\`\`\`
albedo   : rgb8 or rgb16f     # linear
normal   : encoded octahedral, 2×f16, or 3×f32 while you debug
rough    : u8
metal    : u8
depth    : f32 (you already have this)
\`\`\`

Octahedral encoding can wait. Three floats for the normal is honest.

**Visibility buffer** (Burns & Hunt, JCGT 2013). Raster writes a 32-bit packed \`instance_id << 24 | triangle_id\` (or two uints). No attributes interpolated. A resolve pass, for each pixel, looks up the triangle, **re-derives barycentrics** from the three screen-space vertices, interpolates UVs/normals, samples textures, then shades. Shade runs once. Attribute bandwidth runs once. The raster inner loop is an integer ID plus depth — the cheapest inner loop you can write, and the one SIMD (Act 6) loves.

The cost moves to resolve: you need the triangle's positions in a form you can barycentric. Meshlets (Act 6.5) make that fetch local. GLimpSW's CPU vis-buffer does exactly this: raster IDs, resolve barycentrics, shade.

On a CPU rasterizer the vis-buffer is the competitive default. Deferred is the teaching default (you can inspect albedo and normals as PPMs). Forward stays for alpha-blended decals and particles.

## SSAO as a software pass

Screen-space ambient occlusion: for each pixel, sample \(N\) (8–16) offsets in a hemisphere around the view-space normal, reconstruct sample depth from the depth buffer, and accumulate how many samples are *behind* occluders. Divide. Multiply the indirect term (or the whole shade, if you have no split).

It is not lighting. It is a contact-darkening heuristic. Crytek's original is a depth-only kernel; normal-oriented hemispheres (McGuire / Alchemy) look less like a dirty halo. Half-resolution, then bilinear upsample with a depth-aware filter, is the CPU budget. Do not sample 64 taps at full res.

Failure: applying SSAO after tone-map. The kernel wants linear depth and linear colour. Failure: using world-space radii without scaling by depth — distant pixels get a continent-sized AO.

## Bloom

1. Extract: \`prefilter = max(luma(hdr) - threshold, 0) * hdr / luma\` (or a soft knee).
2. Downsample a pyramid (box or Karis average — Karis reduces fireflies).
3. Upsample, additively, Gaussian-ish.
4. Composite: \`hdr + bloom_strength * upsampled\`.

Then exposure, ACES, sRGB. Bloom that reads tone-mapped LDR cannot bloom a sun; the sun is already 1.

Kawase bloom is a cheaper pyramid. For a CPU 720p frame, one downsample to 1/4 and a 5-tap blur is visible and cheap. Do not cargo-cult a 6-level compute-shader pyramid.

## FXAA

Timothy Lottes' FXAA is a luma-edge detector plus a blend along the detected edge, in **LDR after tone-map**. It does not need a neighbourhood of depths. It will blur textures you wanted crunchy; that is the trade. SMAA is better and heavier. MSAA in a vis-buffer is "raster more samples of IDs," which Act 6 can do with coverage masks. FXAA is the one-pass insurance policy.

A 10-line FXAA: compute luma, detect horizontal vs vertical edge by neighbour contrast, blend toward the neighbour on the dark side. It removes the worst stairsteps on a 720p present. It is not a substitute for 4× coverage.

> **Failure mode.** Shading in the vis-buffer resolve *and* also shading in the raster path "for now." You now have two lighting models. Pick a shade function. Raster writes IDs or G-buffer. Resolve or the deferred pass is the only caller.

## A CPU frame, in order

1. Clear depth, vis-buffer (0 = empty), HDR.
2. Raster all opaque: depth test, write vis ID (or G-buffer).
3. Resolve / deferred: for each pixel with ID ≠ 0, reconstruct, shade into HDR.
4. SSAO from depth+normal, multiply onto HDR (or onto a separate AO term).
5. Bloom from HDR.
6. Exposure, ACES, sRGB into the present buffer.
7. FXAA on the present buffer.
8. Transparent forward, if any, on top — they do not write vis IDs.

That is a modern-ish frame without a GPU. Act 6 makes steps 2–3 fast. Do not add cascaded shadow maps until this order is a function list you can point at.`,
    pseudocode: [
      {
        title: 'Vis-buffer raster and resolve',
        code: `fn raster_vis(tri, id):
    for pixel in bbox(tri):
        if inside(tri, pixel) and depth_ok(pixel, z):
            vis[pixel] ← id            # packed instance|triangle
            depth[pixel] ← z

fn resolve(vis, mesh):
    for pixel:
        id ← vis[pixel]
        if id == 0: continue
        tri ← mesh.triangle(id)
        b ← barycentric(pixel, tri.p0, tri.p1, tri.p2)   # redo, in screen space
        n ← normalize(b.u * tri.n0 + b.v * tri.n1 + b.w * tri.n2)
        uv ← b.u * tri.uv0 + ...
        hdr[pixel] ← shade(n, sample(albedo, uv), lights)
`,
      },
      {
        title: 'Post: SSAO, bloom, FXAA',
        code: `fn ssao(depth, normal, r=0.35, N=12):
    for p:
        acc ← 0
        for i in 1..N:
            q ← p + rotate(hemisphere_tap(i), rand(p)) * r / depth[p]
            acc += 1 if depth[q] < depth[p] - bias else 0
        ao[p] ← 1 - acc / N

fn bloom(hdr):
    bright ← extract(hdr, threshold=1.0)
    small ← downsample_box(bright, 4)
    return upsample(blur(small))

fn fxaa(ldr):
    for p: blend along luma edge if contrast > eps
`,
      },
    ],
    checklist: [
      'Add a vis-buffer (u32) and a G-buffer (albedo+normal). Raster a few triangles into both. Dump each as a PPM.',
      'Resolve vis IDs to HDR with the 5.2 BRDF. Confirm overdraw no longer multiplies shade cost (count shade calls).',
      'SSAO on depth, multiply. Bloom extract+blur+add before ACES. FXAA after sRGB.',
      'Document the pass list in your renderer README. Transparency is listed as forward-only.',
    ],
    links: [
      { title: 'Burns & Hunt, The Visibility Buffer (JCGT 2013)', url: 'https://jcgt.org/published/0002/02/04/', why: 'IDs instead of attributes. The paper the vis-buffer name comes from.' },
      { title: 'GLimpSW — CPU vis-buffer + tiled SIMD', url: 'https://github.com/dubiousconst282/GLimpSW', why: 'A real-time CPU PBR renderer: vis-buffer, Hi-Z, meshlets. The existence proof for Acts 5–6.' },
      { title: 'Engel: Light pre-pass / deferred', url: 'https://diaryofagraphicsprogrammer.blogspot.com/2008/03/light-pre-pass-renderer.html', why: 'Why G-buffers happened, and the light-prepass variant if 24 bytes/pixel bothers you.' },
      { title: 'McGuire, Alchemy SSAO / HBAO notes', url: 'https://casual-effects.com/research/McGuire2012Alchemy/index.html', why: 'A hemisphere SSAO that does not look like a dirty vignette.' },
      { title: 'Lottes, FXAA white paper', url: 'https://developer.download.nvidia.com/assets/gamedev/files/sdk/11/FXAA_WhitePaper.pdf', why: 'The LDR edge blend. Read the pictures, then write 30 lines, not a port of the 600-line shader.' },
      { title: 'Karis: Bloom (presentation notes)', url: 'https://www.iryoku.com/next-generation-post-processing-in-call-of-duty-advanced-warfare/', why: 'Threshold, Karis average, upsample. Bloom as a pyramid, not a Gaussian on 1080p.' },
      { title: 'Real-Time Rendering, post-processing chapters', url: 'https://www.realtimerendering.com/', why: 'Survey of SSAO/SSGI/AA with the citations you will chase next.' },
    ],
    reveal: {
      notes:
        'Synthetic G-buffer (albedo, normal) + vis IDs, deferred three-light shade, cheap SSAO and bloom, ACES present. python3 / cc -O2 -lm / c++ -O2.',
      python: `from __future__ import annotations
import math
${WRITE_PPM}

W, H = 192, 96
N = W * H
albedo = [(0.08, 0.09, 0.11)] * N
normal = [(0.0, 0.0, 1.0)] * N
depth = [1.0] * N
vis = [0] * N
hdr = [(0.0, 0.0, 0.0)] * N

def plot_sphere(cx, cy, rad, z, alb, vid):
    r2 = rad * rad
    for y in range(H):
        for x in range(W):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            rr = dx * dx + dy * dy
            if rr >= r2:
                continue
            nz = math.sqrt(1.0 - rr / r2)
            zpix = z - nz * 0.15
            i = y * W + x
            if zpix >= depth[i]:
                continue
            depth[i] = zpix
            vis[i] = vid
            nscale = 1.0 / rad
            normal[i] = (dx * nscale, dy * nscale, nz)
            albedo[i] = alb

plot_sphere(64, 52, 36, 0.55, (0.72, 0.55, 0.35), 1)
plot_sphere(120, 58, 28, 0.62, (0.18, 0.32, 0.62), 2)
plot_sphere(150, 40, 22, 0.48, (0.75, 0.75, 0.78), 3)

lights = [((0.4, 0.2, 1.0), (4.0, 3.6, 3.2)), ((-0.8, -0.1, 0.5), (0.6, 0.8, 1.4)), ((0.1, -0.7, 0.4), (1.4, 0.4, 0.3))]

def aces(x):
    x = max(x, 0.0)
    return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)

def srgb(x):
    x = 0.0 if x < 0.0 else 1.0 if x > 1.0 else x
    cs = 12.92 * x if x <= 0.0031308 else 1.055 * (x ** (1 / 2.4)) - 0.055
    return int(cs * 255 + 0.5)

for i in range(N):
    if vis[i] == 0:
        hdr[i] = (0.04, 0.05, 0.08)
        continue
    n, a = normal[i], albedo[i]
    nn = math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) or 1.0
    n = (n[0] / nn, n[1] / nn, n[2] / nn)
    col = [0.0, 0.0, 0.0]
    for L, E in lights:
        ln = math.sqrt(sum(c * c for c in L))
        l = (L[0] / ln, L[1] / ln, L[2] / ln)
        ndotl = max(n[0] * l[0] + n[1] * l[1] + n[2] * l[2], 0.0)
        for c in range(3):
            col[c] += a[c] / math.pi * E[c] * ndotl
    hdr[i] = (col[0], col[1], col[2])

ao = [1.0] * N
for y in range(2, H - 2):
    for x in range(2, W - 2):
        i = y * W + x
        d = depth[i]
        occ = 0
        for dx, dy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -1), (1, 1), (-1, 1), (1, -1)):
            if depth[(y + dy) * W + (x + dx)] < d - 0.01:
                occ += 1
        ao[i] = 1.0 - occ / 8.0 * 0.7
        h = hdr[i]
        hdr[i] = (h[0] * ao[i], h[1] * ao[i], h[2] * ao[i])

bloom = [(0.0, 0.0, 0.0)] * N
for i, h in enumerate(hdr):
    lum = 0.2126 * h[0] + 0.7152 * h[1] + 0.0722 * h[2]
    if lum > 1.0:
        s = (lum - 1.0) / lum
        bloom[i] = (h[0] * s, h[1] * s, h[2] * s)
# 1/4 box downsample then splat back (cheap bloom)
for y in range(0, H, 4):
    for x in range(0, W, 4):
        acc = [0.0, 0.0, 0.0]
        for oy in range(4):
            for ox in range(4):
                b = bloom[(y + oy) * W + (x + ox)]
                acc[0] += b[0]; acc[1] += b[1]; acc[2] += b[2]
        acc = (acc[0] / 16, acc[1] / 16, acc[2] / 16)
        for oy in range(4):
            for ox in range(4):
                i = (y + oy) * W + (x + ox)
                h = hdr[i]
                hdr[i] = (h[0] + acc[0] * 0.8, h[1] + acc[1] * 0.8, h[2] + acc[2] * 0.8)

rgb = bytearray(N * 3)
for i, h in enumerate(hdr):
    rgb[i * 3 : i * 3 + 3] = bytes((srgb(aces(h[0])), srgb(aces(h[1])), srgb(aces(h[2]))))
write_ppm("foundry_5_4.ppm", W, H, bytes(rgb))
print("wrote foundry_5_4.ppm  vis ids", set(vis))
`,
      c: `#include <math.h>
#include <stdio.h>
#include <string.h>

enum { W = 192, H = 96, N = W * H };
static float albedo[N][3], normal[N][3], depth[N], hdr[N][3];
static int vis[N];

static float aces(float x) {
  if (x < 0) x = 0;
  return (x * (2.51f * x + 0.03f)) / (x * (2.43f * x + 0.59f) + 0.14f);
}
static unsigned char srgb(float x) {
  if (x < 0) x = 0; if (x > 1) x = 1;
  float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * powf(x, 1.f / 2.4f) - 0.055f;
  return (unsigned char)(cs * 255.f + 0.5f);
}
static void sphere(float cx, float cy, float rad, float z, float r, float g, float b, int id) {
  float r2 = rad * rad;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float dx = x + 0.5f - cx, dy = y + 0.5f - cy, rr = dx * dx + dy * dy;
    if (rr >= r2) continue;
    float nz = sqrtf(1.f - rr / r2), zpix = z - nz * 0.15f;
    int i = y * W + x;
    if (zpix >= depth[i]) continue;
    depth[i] = zpix; vis[i] = id;
    normal[i][0] = dx / rad; normal[i][1] = dy / rad; normal[i][2] = nz;
    albedo[i][0] = r; albedo[i][1] = g; albedo[i][2] = b;
  }
}

int main(void) {
  for (int i = 0; i < N; i++) { depth[i] = 1.f; albedo[i][0] = 0.08f; albedo[i][1] = 0.09f; albedo[i][2] = 0.11f; }
  sphere(64, 52, 36, 0.55f, 0.72f, 0.55f, 0.35f, 1);
  sphere(120, 58, 28, 0.62f, 0.18f, 0.32f, 0.62f, 2);
  sphere(150, 40, 22, 0.48f, 0.75f, 0.75f, 0.78f, 3);
  float lights[3][6] = {{0.4f,0.2f,1.f, 4.f,3.6f,3.2f},{-0.8f,-0.1f,0.5f, 0.6f,0.8f,1.4f},{0.1f,-0.7f,0.4f, 1.4f,0.4f,0.3f}};
  for (int i = 0; i < N; i++) {
    if (!vis[i]) { hdr[i][0] = 0.04f; hdr[i][1] = 0.05f; hdr[i][2] = 0.08f; continue; }
    float *n = normal[i], nn = sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]); if (nn < 1e-6f) nn = 1;
    float nx = n[0]/nn, ny = n[1]/nn, nz = n[2]/nn;
    for (int L = 0; L < 3; L++) {
      float *l = lights[L]; float il = 1.f / sqrtf(l[0]*l[0]+l[1]*l[1]+l[2]*l[2]);
      float ndotl = fmaxf(nx*l[0]*il + ny*l[1]*il + nz*l[2]*il, 0.f);
      for (int c = 0; c < 3; c++) hdr[i][c] += albedo[i][c] / (float)M_PI * l[3+c] * ndotl;
    }
  }
  FILE *f = fopen("foundry_5_4.ppm", "wb");
  fprintf(f, "P6\\n%d %d\\n255\\n", W, H);
  for (int i = 0; i < N; i++) {
    unsigned char p[3] = { srgb(aces(hdr[i][0])), srgb(aces(hdr[i][1])), srgb(aces(hdr[i][2])) };
    fwrite(p, 1, 3, f);
  }
  fclose(f);
  return 0;
}
`,
      cpp: `#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <vector>

int main() {
  constexpr int W = 192, H = 96, N = W * H;
  std::vector<float> albedo(N * 3, 0.f), normal(N * 3, 0.f), depth(N, 1.f), hdr(N * 3, 0.f);
  std::vector<int> vis(N, 0);
  auto sphere = [&](float cx, float cy, float rad, float z, float r, float g, float b, int id) {
    float r2 = rad * rad;
    for (int y = 0; y < H; ++y) for (int x = 0; x < W; ++x) {
      float dx = x + 0.5f - cx, dy = y + 0.5f - cy, rr = dx * dx + dy * dy;
      if (rr >= r2) continue;
      float nz = std::sqrt(1.f - rr / r2), zpix = z - nz * 0.15f;
      int i = y * W + x;
      if (zpix >= depth[static_cast<size_t>(i)]) continue;
      depth[static_cast<size_t>(i)] = zpix; vis[static_cast<size_t>(i)] = id;
      auto o = static_cast<size_t>(i * 3);
      normal[o] = dx / rad; normal[o + 1] = dy / rad; normal[o + 2] = nz;
      albedo[o] = r; albedo[o + 1] = g; albedo[o + 2] = b;
    }
  };
  sphere(64, 52, 36, 0.55f, 0.72f, 0.55f, 0.35f, 1);
  sphere(120, 58, 28, 0.62f, 0.18f, 0.32f, 0.62f, 2);
  sphere(150, 40, 22, 0.48f, 0.75f, 0.75f, 0.78f, 3);
  const float lights[3][6] = {{0.4f,0.2f,1.f,4.f,3.6f,3.2f},{-0.8f,-0.1f,0.5f,0.6f,0.8f,1.4f},{0.1f,-0.7f,0.4f,1.4f,0.4f,0.3f}};
  auto aces = [](float x) {
    x = std::max(x, 0.f);
    return (x * (2.51f * x + 0.03f)) / (x * (2.43f * x + 0.59f) + 0.14f);
  };
  auto srgb = [](float x) {
    x = std::clamp(x, 0.f, 1.f);
    float cs = x <= 0.0031308f ? 12.92f * x : 1.055f * std::pow(x, 1.f / 2.4f) - 0.055f;
    return static_cast<std::uint8_t>(cs * 255.f + 0.5f);
  };
  for (int i = 0; i < N; ++i) {
    auto o = static_cast<size_t>(i * 3);
    if (!vis[static_cast<size_t>(i)]) { hdr[o] = 0.04f; hdr[o+1] = 0.05f; hdr[o+2] = 0.08f; continue; }
    float nx = normal[o], ny = normal[o+1], nz = normal[o+2];
    float nn = std::sqrt(nx*nx+ny*ny+nz*nz); if (nn < 1e-6f) nn = 1;
    nx /= nn; ny /= nn; nz /= nn;
    for (auto& L : lights) {
      float il = 1.f / std::sqrt(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]);
      float ndotl = std::max(nx*L[0]*il + ny*L[1]*il + nz*L[2]*il, 0.f);
      for (int c = 0; c < 3; ++c) hdr[o+static_cast<size_t>(c)] += albedo[o+static_cast<size_t>(c)] / static_cast<float>(M_PI) * L[3+c] * ndotl;
    }
  }
  std::vector<std::uint8_t> rgb(static_cast<size_t>(N * 3));
  for (int i = 0; i < N; ++i) {
    auto o = static_cast<size_t>(i * 3);
    rgb[o] = srgb(aces(hdr[o])); rgb[o+1] = srgb(aces(hdr[o+1])); rgb[o+2] = srgb(aces(hdr[o+2]));
  }
  std::ofstream out("foundry_5_4.ppm", std::ios::binary);
  out << "P6\\n" << W << " " << H << "\\n255\\n";
  out.write(reinterpret_cast<const char*>(rgb.data()), static_cast<std::streamsize>(rgb.size()));
}
`,
    },
  },
]

import type { Lesson, StudyLink } from './types'

export const SOURCE_CATEGORIES = [
  'Beginner',
  'Math',
  'Pipeline',
  'Shading',
  'Performance',
  'Engine',
  'AI',
  'Audio',
  'Netcode',
  'Maps',
] as const

export type SourceCategory = (typeof SOURCE_CATEGORIES)[number]

export type CanonicalSource = {
  title: string
  url: string
  why: string
  category: SourceCategory
}

/** Always listed, even if no lesson cites them yet. */
export const CANONICAL: CanonicalSource[] = [
  {
    title: 'tinyrenderer (ssloy)',
    url: 'https://github.com/ssloy/tinyrenderer',
    why: 'The canonical “no libraries” software renderer. Spiritual parent of Foundry’s engine track.',
    category: 'Beginner',
  },
  {
    title: 'Computer Graphics from Scratch — Gambetta',
    url: 'https://gabrielgambetta.com/computer-graphics-from-scratch/',
    why: 'Canvas-as-array mental model. Language-agnostic. Start here if 3D still feels like magic.',
    category: 'Beginner',
  },
  {
    title: 'Scratchapixel',
    url: 'https://www.scratchapixel.com/',
    why: 'Long-form lessons on rasterization, geometry, colour, and the pinhole camera.',
    category: 'Beginner',
  },
  {
    title: 'Khronos: Rendering Pipeline Overview',
    url: 'https://www.khronos.org/opengl/wiki/Rendering_Pipeline_Overview',
    why: 'The map of stages you implement on the CPU. Read once in Act 0, again after Act 3.',
    category: 'Pipeline',
  },
  {
    title: '3Blue1Brown — Essence of linear algebra',
    url: 'https://www.3blue1brown.com/topics/linear-algebra',
    why: 'Bases as a picture. Watch once if vectors-as-arrows is rusty.',
    category: 'Math',
  },
  {
    title: 'Physically Based Rendering (pbr-book)',
    url: 'https://www.pbr-book.org/',
    why: 'The reference for radiometry, BRDFs, and why PBR is not a Photoshop filter.',
    category: 'Shading',
  },
  {
    title: 'Real-Time Rendering',
    url: 'https://www.realtimerendering.com/',
    why: 'Industrial encyclopaedia: conventions, algorithms, and the math appendix.',
    category: 'Pipeline',
  },
  {
    title: 'Game Engine Architecture — Jason Gregory',
    url: 'https://www.gameenginebook.com/',
    why: 'Loop, memory, scene, renderer as a product. Foundry follows this decomposition from Act 7.',
    category: 'Engine',
  },
  {
    title: 'Handmade Hero — Casey Muratori',
    url: 'https://handmadehero.org/',
    why: 'OS as a blit + input device. The platform-layer attitude of Act 0.3.',
    category: 'Engine',
  },
  {
    title: 'Abrash — Graphics Programming Black Book',
    url: 'https://www.jagregory.com/abrash-black-book/',
    why: 'Cache lines and layout dominate fill rate. Still true on a CPU rasterizer.',
    category: 'Performance',
  },
  {
    title: 'GPUOpen — tone mapping',
    url: 'https://gpuopen.com/learn/tonemapping/',
    why: 'Why 8-bit lighting looks wrong, and where tone-mapping sits.',
    category: 'Shading',
  },
  {
    title: 'sRGB (W3C / IEC)',
    url: 'https://www.w3.org/Graphics/Color/sRGB',
    why: 'The transfer function you implement in lesson 0.2.',
    category: 'Beginner',
  },
  {
    title: 'Xlib Programming Manual',
    url: 'https://tronche.com/gui/x/xlib/',
    why: 'Window, GC, XImage. You need about four calls.',
    category: 'Engine',
  },
  {
    title: 'Recast & Detour',
    url: 'https://github.com/recastnavigation/recastnavigation',
    why: 'Production navmesh. Foundry’s grid A* is the laboratory; Recast is what you graduate to.',
    category: 'AI',
  },
  {
    title: 'Reynolds — Steering Behaviors',
    url: 'https://www.red3d.com/cwr/steer/',
    why: 'Desired velocity, not a second character controller.',
    category: 'AI',
  },
  {
    title: 'Gaffer on Games — networking',
    url: 'https://gafferongames.com/',
    why: 'UDP, snapshots, jitter buffers, and why the sim is a tick, not a frame.',
    category: 'Netcode',
  },
  {
    title: 'Gambetta — Fast-paced multiplayer',
    url: 'https://www.gabrielgambetta.com/client-server-game-architecture.html',
    why: 'Client-server, prediction, interpolation in diagrams you can implement.',
    category: 'Netcode',
  },
  {
    title: 'Valve — Source multiplayer networking',
    url: 'https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking',
    why: 'Lag compensation / rewind hitscan. The model Act 16.4 copies.',
    category: 'Netcode',
  },
  {
    title: 'PPM format (Netpbm)',
    url: 'https://netpbm.sourceforge.net/doc/ppm.html',
    why: 'The file your first renderer writes. P6, then raw RGB.',
    category: 'Beginner',
  },
  {
    title: 'glTF 2.0 specification',
    url: 'https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html',
    why: 'The mesh/material/skin format you parse after OBJ.',
    category: 'Engine',
  },
  {
    title: 'Fabian Giesen — Optimizing software occlusion culling',
    url: 'https://fgiesen.wordpress.com/2013/02/17/optimizing-sw-occlusion-culling-index/',
    why: 'Tiles, Hi-Z, and why a CPU rasterizer still cares about cache.',
    category: 'Performance',
  },
  {
    title: 'Pineda — A parallel algorithm for polygon rasterization (1988)',
    url: 'https://dl.acm.org/doi/10.1145/378456.378457',
    why: 'Edge functions. This is what GPUs (and Act 1.4) actually run.',
    category: 'Pipeline',
  },
  {
    title: 'Colyseus docs (state sync)',
    url: 'https://docs.colyseus.io/',
    why: 'A real-time room/state model to compare with “fake in-process server” in Act 16.',
    category: 'Netcode',
  },
  {
    title: 'Learn OpenGL (comparison, after the course)',
    url: 'https://learnopengl.com/',
    why: 'Read after Act 10.4 so the API is a thin wrapper around a pipeline you already own.',
    category: 'Pipeline',
  },
]

export type CompiledSource = CanonicalSource & {
  lessons: Array<{ id: string; title: string }>
}

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '')
}

function categoryForLesson(act: number): SourceCategory {
  if (act <= 1) return 'Beginner'
  if (act === 2) return 'Math'
  if (act === 3) return 'Pipeline'
  if (act === 4 || act === 5) return 'Shading'
  if (act === 6) return 'Performance'
  if (act === 9) return 'AI'
  if (act === 12) return 'Audio'
  if (act === 16) return 'Netcode'
  if (act === 17) return 'Maps'
  return 'Engine'
}

export function compileSources(lessons: Lesson[]): CompiledSource[] {
  const map = new Map<string, CompiledSource>()
  for (const c of CANONICAL) {
    map.set(normalizeUrl(c.url), { ...c, lessons: [] })
  }
  for (const l of lessons) {
    for (const link of l.links) {
      const key = normalizeUrl(link.url)
      const lessonRef = { id: l.id, title: l.title }
      const existing = map.get(key)
      if (existing) {
        if (!existing.lessons.some((x) => x.id === l.id)) existing.lessons.push(lessonRef)
        continue
      }
      map.set(key, {
        title: link.title,
        url: link.url,
        why: link.why,
        category: categoryForLesson(l.act),
        lessons: [lessonRef],
      })
    }
  }
  return [...map.values()]
}

export function sourceUrlOk(url: string): boolean {
  return (
    url.startsWith('https:') ||
    url.startsWith('/learn/') ||
    url.startsWith('/docs/') ||
    url.startsWith('/start') ||
    url.startsWith('/glossary') ||
    url.startsWith('/sources') ||
    url.startsWith('/play')
  )
}

export type { StudyLink }

export type Box = {
  cx: number
  cy: number
  cz: number
  sx: number
  sy: number
  sz: number
  color: number
}

export const FLOOR_Y = 0
export const ARENA = 18

function w(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, color: number): Box {
  return { cx, cy, cz, sx, sy, sz, color }
}

export const MAP: Box[] = [
  w(0, -0.25, 0, ARENA * 2 + 2, 0.5, ARENA * 2 + 2, 0x3d4a3a),
  w(0, 2, -ARENA, ARENA * 2 + 2, 4, 1.4, 0x8a8074),
  w(0, 2, ARENA, ARENA * 2 + 2, 4, 1.4, 0x8a8074),
  w(-ARENA, 2, 0, 1.4, 4, ARENA * 2, 0x7a7168),
  w(ARENA, 2, 0, 1.4, 4, ARENA * 2, 0x7a7168),
  w(-6, 1, -4, 5, 2, 1.8, 0x5c4033),
  w(7, 1.2, 5, 1.8, 2.4, 6, 0x4a5560),
  w(0, 1, 8, 6, 2, 1.8, 0x5c4033),
  w(-8, 0.8, 6, 2, 1.6, 2, 0x6b4423),
  w(4, 0.7, -7, 1.6, 1.4, 1.6, 0x6b4423),
  w(-3, 0.55, 2, 1.4, 1.1, 1.4, 0x4a5560),
  w(8, 0.7, -3, 2.2, 1.4, 1.2, 0x5c4033),
]

export const SPAWNS = {
  player: { x: 0, y: 0, z: 12 },
  enemies: [
    { x: -10, z: -10, kind: 'rusher' as const },
    { x: 10, z: 10, kind: 'cover' as const },
    { x: 10, z: -8, kind: 'flank' as const },
    { x: -8, z: 8, kind: 'rusher' as const },
  ],
}

export function aabbOf(b: Box): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } {
  return {
    min: { x: b.cx - b.sx / 2, y: b.cy - b.sy / 2, z: b.cz - b.sz / 2 },
    max: { x: b.cx + b.sx / 2, y: b.cy + b.sy / 2, z: b.cz + b.sz / 2 },
  }
}

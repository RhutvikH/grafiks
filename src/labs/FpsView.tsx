import { PlayArena } from '@/play/PlayArena'

/** Playable destination: GPU arena. CPU rasterizer remains for geometry labs. */
export function FpsView({
  height = 360,
}: {
  ai?: boolean
  debugNav?: boolean
  height?: number
}) {
  return <PlayArena height={height} startIn="playing" />
}

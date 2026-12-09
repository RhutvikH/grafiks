import type { ComponentType } from 'react'
import { PixelLab } from './PixelLab'
import { TriangleLab } from './TriangleLab'
import {
  AiLab,
  CapstoneLab,
  ClipLab,
  FpsLab,
  FrameLab,
  MaterialLab,
  PbrLab,
  TileLab,
  WorkshopLab,
} from './MoreLabs'
import { GameView, MixerLab, WaveformLab } from './GameView'

export const LABS: Record<string, ComponentType> = {
  pixels: PixelLab,
  triangle: TriangleLab,
  frames: FrameLab,
  clip: ClipLab,
  material: MaterialLab,
  pbr: PbrLab,
  tiles: TileLab,
  workshop: WorkshopLab,
  fps: FpsLab,
  ai: AiLab,
  capstone: CapstoneLab,
  solid: GameView,
  waveform: WaveformLab,
  mixer: MixerLab,
}

let ctx: AudioContext | null = null

function ac(): AudioContext | null {
  const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!C) return null
  if (!ctx) ctx = new C()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function beep(freq: number, dur: number, gain: number, type: OscillatorType): void {
  const a = ac()
  if (!a) return
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(gain, a.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur)
  o.connect(g)
  g.connect(a.destination)
  o.start()
  o.stop(a.currentTime + dur)
}

export function resumeAudio(): void {
  ac()
}

export function sfxShoot(): void {
  beep(88, 0.08, 0.09, 'square')
}
export function sfxHit(): void {
  beep(380, 0.05, 0.07, 'sawtooth')
}
export function sfxHurt(): void {
  beep(130, 0.14, 0.08, 'triangle')
}
export function sfxJump(): void {
  beep(220, 0.06, 0.04, 'sine')
}

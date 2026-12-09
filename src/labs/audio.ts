let ctx: AudioContext | null = null

function ac(): AudioContext | null {
  const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!C) return null
  if (!ctx) ctx = new C()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function playBeep(freq = 180, dur = 0.07, gain = 0.08, type: OscillatorType = 'square'): void {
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

export function playHit(): void {
  playBeep(420, 0.05, 0.06, 'sawtooth')
}

export function playShoot(): void {
  playBeep(90, 0.09, 0.1, 'square')
}

export function playHurt(): void {
  playBeep(140, 0.12, 0.07, 'triangle')
}

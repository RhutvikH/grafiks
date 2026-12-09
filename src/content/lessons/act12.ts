import type { Lesson } from '../types'

export const ACT12: Lesson[] = [
  {
    id: '12.1-pcm',
    act: 12,
    order: 1,
    title: 'PCM and the audio device',
    dek: 'Samples in a ring buffer. The OS plays them. Same contract as the framebuffer.',
    minutes: 35,
    schematicNode: 'audio',
    labId: 'waveform',
    objectives: [
      'Write int16 stereo PCM at 48 kHz.',
      'Present via a platform callback or a WAV dump.',
      'Never block the sim on audio I/O.',
    ],
    prereqs: ['11.6-a-place'],
    body: `A speaker is a DAC on a stream of numbers. Your mixer fills a ring buffer; the OS callback copies it out. 48 kHz, 2 channels, s16 is the default.

Linux: write(2) on a Pulse/ALSA pcm, or dump WAV until the device works. Windows: WASAPI. macOS: AudioQueue. Optional convenience: miniaudio, analogue of minifb-without-GL. Forbidden: FMOD/Wwise/Unity Audio as the *engine*.

The callback must not malloc, lock the world, or call your clipper. It reads a lock-free queue of voices the sim submitted.

> **Failure mode.** Opening the device every shot. Open once.

The lab is a waveform. The in-app FPS uses Web Audio oscillators as a stand-in — your C++ path writes PCM.`,
    pseudocode: [
      {
        title: 'Callback',
        code: `fn audio_cb(out_s16, nframes):
    mix(voices, tmp_f32, nframes)
    for i in 0..nframes*2:
        out_s16[i] ← clamp(tmp[i]*32767, -32768, 32767)
`,
      },
    ],
    checklist: [
      'A 440 Hz sine as WAV you can play in a media player.',
      'platform/audio.h: init, submit, shutdown. No mixer types leak.',
      'ldd still has no libGL. libasound/libpulse is fine.',
    ],
    links: [
      { title: 'OpenAL is not required', url: 'https://www.openal.org/', why: 'Know it exists; do not depend on it for Foundry.' },
      { title: 'miniaudio', url: 'https://github.com/mackron/miniaudio', why: 'Optional present path, like minifb.' },
      { title: 'WAV spec', url: 'https://www.mmsp.ece.mcgill.ca/Documents/AudioFormats/WAVE/WAVE.html', why: 'The file you dump first.' },
      { title: 'ALSA pcm', url: 'https://www.alsa-project.org/alsa-doc/alsa-lib/pcm.html', why: 'Linux device.' },
    ],
    reveal: {
      notes: 'Write a 0.5 s 440 Hz stereo WAV. Then replace fwrite with the device.',
      python: `import math, struct, wave
sr, n = 48000, 24000
w = wave.open('foundry_12_1.wav','w')
w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
for i in range(n):
    s = int(32767*0.2*math.sin(2*math.pi*440*i/sr))
    w.writeframes(struct.pack('<hh', s, s))
w.close()
`,
      c: `/* fwrite WAV header + s16le frames. Then pcm_write(). */
`,
      cpp: `// Same. audio::init() owns the device.
`,
    },
  },
  {
    id: '12.2-mixer',
    act: 12,
    order: 2,
    title: 'The mixer',
    dek: 'Voices, gain, pan, a limiter. Voice stealing when you fire too fast.',
    minutes: 30,
    schematicNode: 'mixer',
    labId: 'mixer',
    objectives: [
      'A voice is a cursor into a sample, a gain, a pan, a remaining length.',
      'Mix additively in float, then clip/limit to s16.',
      'Steal the quietest or oldest voice at a cap (32 is plenty).',
    ],
    prereqs: ['12.1-pcm'],
    body: `Sim says \`play(sfx_id, pos, gain)\`. Mixer picks a voice, copies the handle, sets cursor=0. The callback advances cursors.

Pan: \`L = g*(1-p)/2, R = g*(1+p)/2\` with \(p\\in[-1,1]\). Hard pan is rare; 3D will drive this.

Limiter: if \`|acc| > 1\`, scale the frame (or tanh). Clipping square waves is a sound; sometimes you want it on a shot, never on the master.

> **Failure mode.** Mixing in s16 with saturating adds. You lose headroom. Float, then convert.

The lab sliders are the uniforms of this shader.`,
    pseudocode: [
      {
        title: 'Mix',
        code: `fn mix(voices, out, n):
    zero(out)
    for v in voices:
        for i in 0..n:
            s ← v.sample[v.cur++]
            out[2*i]   += s * v.gainL
            out[2*i+1] += s * v.gainR
            if v.cur >= v.len: kill v
    limit(out)
`,
      },
    ],
    checklist: [
      'Two overlapping sines do not wrap to noise (float mix).',
      '33rd shot steals a voice. No crash.',
      'Master limiter keeps peak ≤ 1.',
    ],
    links: [
      { title: 'Pirkle — DSP for audio', url: 'https://www.willpirkle.com/', why: 'Mixing and pan laws.' },
      { title: 'Game Audio Programming (edited volumes)', url: 'https://www.gameaudioprogramming.com/', why: 'Voice stealing, buses.' },
      { title: 'Gregory — audio', url: 'https://www.gameenginebook.com/', why: 'Where the mixer sits vs the resource system.' },
      { title: 'Web Audio is not your engine', url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API', why: 'The teaching app uses it; you write PCM.' },
    ],
    reveal: {
      notes: 'A Voice[32] array. play() finds a free slot or min(gain).',
      python: `class Voice:
    def __init__(self):
        self.active=False; self.cur=0; self.gainL=self.gainR=0.0; self.smp=[]
def steal(voices):
    return min(range(len(voices)), key=lambda i: voices[i].gainL+voices[i].gainR if voices[i].active else -1)
`,
      c: `typedef struct { int active, cur, len; float gL, gR; const int16_t *smp; } Voice;
`,
      cpp: `struct Voice { bool active=false; int cur=0, len=0; float gL=0, gR=0; const int16_t* smp=nullptr; };
`,
    },
  },
  {
    id: '12.3-spatial',
    act: 12,
    order: 3,
    title: '3D listener',
    dek: 'Distance, stereo pan from the camera basis, a cheap occlusion ray.',
    minutes: 35,
    schematicNode: 'mixer',
    labId: 'solid',
    objectives: [
      'Attach the listener to the camera (pos + right vector).',
      'Attenuate with inverse-square clamped, pan by listener.right · to_src.',
      'If a LOS ray hits world before the source, duck the voice (muffle).',
    ],
    prereqs: ['12.2-mixer'],
    body: `The listener is the camera. A shot at world \`p\` is a voice with:

$$
d = \\|p - \\mathrm{eye}\\|,\\quad
g = g_0 / \\max(d, d_{\\min})^2,\\quad
\\mathrm{pan} = \\mathrm{clamp}(\\hat{r}\\cdot\\widehat{p-\\mathrm{eye}}, -1, 1)
$$

Occlusion: the same ray as hitscan. If it hits a wall first, multiply gain by 0.2 and maybe lowpass (a one-pole filter on the voice). Do not raycast in the audio callback — sim writes \`occluded: bool\` onto the play command.

HRTF is a later table. Stereo pan is the checklist.

> **Failure mode.** Panning with world X instead of listener right. Turning around does not move the sound.

The in-app beeps are not spatial. Your engine’s are.`,
    pseudocode: [
      {
        title: 'Play at point',
        code: `fn play_at(sfx, world_pos, listener):
    to ← world_pos - listener.pos
    d ← len(to)
    g ← gain0 / max(d, 1)^2
    pan ← clamp(dot(listener.right, to/d), -1, 1)
    occ ← not los(listener.pos, world_pos)
    if occ: g *= 0.2
    mixer.play(sfx, g, pan)
`,
      },
    ],
    checklist: [
      'A shot to the right is louder in R. Turn 180°, it swaps.',
      'A shot behind a crate is quieter.',
      'No raycast in the audio thread.',
    ],
    links: [
      { title: 'OpenAL distance models (as math, not API)', url: 'https://www.openal.org/documentation/', why: 'Inverse-square vs linear; pick one.' },
      { title: 'Game Audio Programming — occlusion', url: 'https://www.gameaudioprogramming.com/', why: 'Cheap rays vs probes.' },
      { title: 'Act 8.2 hitscan', url: '/learn/8.2-weapons', why: 'Reuse the trace.' },
      { title: 'Act 9.1 LOS', url: '/learn/9.1-perception', why: 'Same ray, different consumer.' },
    ],
    reveal: {
      notes: 'play_at as above. Listener is eye + yaw basis.',
      python: `def pan_from(listener_right, to, d):
    if d<1e-6: return 0.0
    x = listener_right[0]*to[0]/d + listener_right[2]*to[2]/d
    return -1.0 if x<-1 else 1.0 if x>1 else x
`,
      c: `static float pan_from(V3 r, V3 to, float d) {
  if (d<1e-6f) return 0;
  float x = r.x*to.x/d + r.z*to.z/d;
  return x<-1? -1: x>1? 1: x;
}
`,
      cpp: `inline float pan_from(V3 r, V3 to, float d) {
  if (d<1e-6f) return 0;
  return std::clamp(r.x*to.x/d + r.z*to.z/d, -1.f, 1.f);
}
`,
    },
  },
  {
    id: '12.4-audio-content',
    act: 12,
    order: 4,
    title: 'Audio content',
    dek: 'WAV loader, fire/hit/footstep/music, voice stealing you already have.',
    minutes: 25,
    schematicNode: 'audio',
    objectives: [
      'Load PCM from WAV (pcm16, maybe float).',
      'Table of sfx ids. Music is a looping voice on a bus with its own gain.',
      'Footsteps on a timer while grounded and moving.',
    ],
    prereqs: ['12.3-spatial'],
    body: `You may generate sines forever. A game uses **files**. Parse RIFF. Reject compressed formats in v1.

Buses: \`sfx\` vs \`music\` vs \`ui\`. One master. Settings sliders write those floats.

Footstep: if \`grounded && speed > 0.2\` and \`t - last_step > 0.35\`, play a short sample at the player’s feet.

> **Failure mode.** Loading WAV on the audio thread. Load at boot into the resource system (Act 13.1).`,
    pseudocode: [
      {
        title: 'WAV',
        code: `fn load_wav(path) → Sample:
    assert riff/wave/fmt pcm
    return { rate, ch, s16_frames }
`,
      },
    ],
    checklist: [
      'Four samples: fire, hit, step, loop. They play.',
      'Music bus mute does not mute shots.',
      'No fopen in the mix callback.',
    ],
    links: [
      { title: 'RIFF WAVE', url: 'https://www.mmsp.ece.mcgill.ca/Documents/AudioFormats/WAVE/WAVE.html', why: 'The parser.' },
      { title: 'Freesound / CC0 packs', url: 'https://freesound.org/', why: 'Content, not code.' },
      { title: 'Act 13.1 resources', url: '/learn/13.1-resources', why: 'Where samples live after this lesson.' },
      { title: 'docs/YOUR_ENGINE.md', url: '/docs/YOUR_ENGINE.md', why: 'Audio packages on Linux.' },
    ],
    reveal: {
      notes: 'Minimal WAV reader for pcm16. Skip extra chunks.',
      python: `import struct
def load_wav(path):
    b=open(path,'rb').read()
    assert b[0:4]==b'RIFF' and b[8:12]==b'WAVE'
    # scan chunks for fmt and data; return (sr, ch, pcm)
    return 48000, 2, b
`,
      c: `/* wav_load(): malloc s16, fill Sample. */
`,
      cpp: `// Sample { rate, ch, vector<int16_t> pcm; };
`,
    },
  },
  {
    id: '12.5-juice',
    act: 12,
    order: 5,
    title: 'Juice',
    dek: 'Particles, viewmodel kick, HUD, hit feedback. Feel is a system, not a polish pass you skip.',
    minutes: 35,
    schematicNode: 'juice',
    labId: 'solid',
    objectives: [
      'Particle pool: pos, vel, life. Draw as small quads, depth tested.',
      'Viewmodel offset from recoil, decaying.',
      'Damage flash on the HUD. Crosshair is 2D, depth off.',
    ],
    prereqs: ['12.4-audio-content'],
    body: `A correct renderer that feels dead loses to a sloppy one that kicks. Juice is **data**:

- Recoil: add pitch/offset, decay exponentially.
- Muzzle: spawn 8 particles along forward.
- Hit: spawn at the hit point, play the hit sample.
- HUD: hp bar, ammo, pickup text. Second pass.

Particles use the same clip+depth path. They must **occlude**. Sparks behind a wall are a regression to Act 11.

> **Failure mode.** Additive particles without depth. You are back to see-through.

The in-app gun is a box. Yours should kick.`,
    pseudocode: [
      {
        title: 'Recoil',
        code: `fn shoot():
    recoil_p += 0.04
    spawn_particles(forward)
    play_at(sfx_fire, muzzle, listener)
fn tick(dt):
    recoil_p *= exp(-12*dt)
    viewmodel.local = T(0.2, -0.2-recoil_p, -0.4)
`,
      },
    ],
    checklist: [
      'Shot: sound + kick + particles. All three or it is not done.',
      'Particles hide behind crates.',
      'HUD never writes depth.',
    ],
    links: [
      { title: 'Juice it or lose it (GDC)', url: 'https://www.gdcvault.com/', why: 'Search the title. Feel as a checklist.' },
      { title: 'Act 11.5 HUD pass', url: '/learn/11.5-occlusion-holds', why: 'Depth off.' },
      { title: 'GPU Gems particles (as CPU)', url: 'https://developer.nvidia.com/gpugems', why: 'Integrators; ignore the API.' },
      { title: 'Gregory — FX', url: 'https://www.gameenginebook.com/', why: 'Where particles live in the engine.' },
    ],
    reveal: {
      notes: 'Particle pool of 256. Recoil float. HUD blit after 3D.',
      python: `class Particle:
    def __init__(self, p, v):
        self.p=p; self.v=v; self.life=0.4
def tick_fx(ps, dt):
    live=[]
    for q in ps:
        q.life -= dt
        if q.life>0:
            q.p = (q.p[0]+q.v[0]*dt, q.p[1]+q.v[1]*dt, q.p[2]+q.v[2]*dt)
            live.append(q)
    return live
`,
      c: `typedef struct { V3 p,v; float life; } Particle;
`,
      cpp: `struct Particle { V3 p,v; float life=0; };
`,
    },
  },
]

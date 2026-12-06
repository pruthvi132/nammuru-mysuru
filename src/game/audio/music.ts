import { audioCtx, emitter, moveEmitter, mtof, noise, out, replaceSlot, type Emitter } from './engine'
import { active } from '../districts/active'
import { MOTIF } from './sfx'

// A small Mysuru heritage score, synthesized live: 100% original, no samples, no recordings, no licences.
// Mysuru is a Carnatic music city (the palace kept court musicians), so the street hums a little of it:
//   tanpura  — the drone: Pa, upper Sa, upper Sa, Sa, round and round, with the jawari's moving shimmer
//   veena    — plucked phrases in Raga Mohanam (Sa Ri Ga Pa Dha: the same five notes as the game's motif),
//              with gamakas: a slide up into the note, or a shake on it
//   mridangam — tha / ki / nam / dhin / thom strokes in an eight-beat cycle (adi talam), a flourish now and then
// It stays gentle and slow (the city sound leads). The motif (Sa Ga Pa Sa') comes back every few cycles,
// so music and UI still feel like one score (sounddesign.md §14–15, §22).
//
// Modes:  title   — the full ensemble (intro screen)
//         create  — drone and veena, the drum barely there (making your card)
//         explore — it plays from the darshini's radio; the street stays mostly city sound (§20 silence matters)

export type MusicMode = 'off' | 'title' | 'create' | 'explore'

const BPM = 80
const S16 = 60 / BPM / 4
const SA = 62 // D4: the tonic. Mohanam in D = D E F# A B, and MOTIF (D F# A D) sits inside it
/** Raga Mohanam across three octaves, as MIDI (Sa Ri Ga Pa Dha). */
const MOHANAM = [-12, -10, -8, -5, -3, 0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map((n) => SA + n)
const VEENA_LOW = SA
const VEENA_HIGH = SA + 24

/** Phrases a veena player might lean on in Mohanam, as scale steps from Sa (0 = Sa, 1 = Ri, 2 = Ga, 3 = Pa, 4 = Dha, 5 = Sa'). */
const PHRASES: number[][] = [
  [0, 1, 2, 3],
  [3, 4, 5, 4],
  [5, 4, 3, 2],
  [2, 3, 4, 3, 2],
  [5, 6, 7, 6, 5],
  [4, 3, 2, 1, 0],
  [2, 2, 3, 4],
  [3, 2, 1, 2],
]

// one adi talam cycle = 8 beats = 16 steps. Strokes: T thom (bass) · N nam · D dhin · t tha (dry slap) · k ki · - rest
const TALAM = 'T-k-N-kt D-k-tkN-'.replace(/ /g, '')
const TALAM_SOFT = '----N-------D---'
const FLOURISH = 'tktkDtkNtktkTkDN' // tha-ka-dhi-mi run on the last cycle before the motif

let mode: MusicMode = 'off'
let timer: ReturnType<typeof setInterval> | null = null
let next = 0
let step = 0 // 16th index since start
const g = {} as {
  mix: GainNode
  global: GainNode
  radio: GainNode
  radioEm: Emitter
  drum: GainNode
  veena: GainNode
  drone: GainNode
  hiss: GainNode
}
let built = false

function build() {
  const c = audioCtx()!
  g.mix = c.createGain()
  g.global = c.createGain()
  g.mix.connect(g.global).connect(out('music'))

  // The darshini radio: the same music, band-limited like a small speaker, placed in the world.
  const [rx, ry, rz] = active.def.radio ?? [0, -50, 0]
  g.radioEm = emitter(rx, ry, rz, 'music', 6, 1.6)
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 180
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 5200
  g.radio = c.createGain()
  g.radio.gain.value = 0
  g.mix.connect(hp).connect(lp).connect(g.radio).connect(g.radioEm.input)

  // a warm room: everything through a soft lowpass and a short wooden "hall" made of two delays
  const tone = c.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 6500
  tone.connect(g.mix)
  const sum = c.createGain()
  sum.connect(tone)
  const room = c.createGain()
  room.gain.value = 0.16
  for (const [ms, fb] of [
    [53, 0.28],
    [89, 0.22],
  ]) {
    const d = c.createDelay(0.2)
    d.delayTime.value = ms / 1000
    const f = c.createGain()
    f.gain.value = fb
    const damp = c.createBiquadFilter()
    damp.type = 'lowpass'
    damp.frequency.value = 2400
    sum.connect(d)
    d.connect(damp).connect(f).connect(d)
    damp.connect(room)
  }
  room.connect(tone)

  g.drone = c.createGain()
  g.drone.connect(sum)
  g.veena = c.createGain()
  g.veena.connect(sum)
  g.drum = c.createGain()
  g.drum.connect(sum)

  // an old radio's breath: very soft hiss, only on the intro
  const len = c.sampleRate * 3
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.01
  const hs = c.createBufferSource()
  hs.buffer = buf
  hs.loop = true
  const hsBp = c.createBiquadFilter()
  hsBp.type = 'bandpass'
  hsBp.frequency.value = 3000
  hsBp.Q.value = 0.6
  g.hiss = c.createGain()
  g.hiss.gain.value = 0
  hs.connect(hsBp).connect(g.hiss).connect(g.mix)
  hs.start()

  built = true
  replaceSlot('music', () => {
    if (timer) clearInterval(timer)
    timer = null
    mode = 'off'
    try {
      hs.stop()
    } catch {
      // already stopped
    }
    g.mix.disconnect()
    g.radioEm.panner.disconnect()
  })
}

// --- voices --------------------------------------------------------------------

/** One tanpura string: two buzzing saws, a formant that sweeps up as the note rings (the jawari shimmer). */
function tanpura(t: number, midi: number, v: number) {
  const c = audioCtx()!
  const f = mtof(midi)
  const a = c.createOscillator()
  a.type = 'sawtooth'
  a.frequency.value = f
  const b = c.createOscillator()
  b.type = 'sawtooth'
  b.frequency.value = f
  b.detune.value = 4
  const body = c.createBiquadFilter()
  body.type = 'lowpass'
  body.frequency.value = 900
  const shimmer = c.createBiquadFilter()
  shimmer.type = 'bandpass'
  shimmer.Q.value = 5
  shimmer.frequency.setValueAtTime(f * 3, t)
  shimmer.frequency.exponentialRampToValueAtTime(f * 9, t + 2.4)
  const sg = c.createGain()
  sg.gain.value = 0.5
  const env = c.createGain()
  a.connect(body)
  b.connect(body)
  a.connect(shimmer)
  b.connect(shimmer).connect(sg)
  body.connect(env)
  sg.connect(env)
  env.connect(g.drone)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.linearRampToValueAtTime(0.05 * v, t + 0.04)
  env.gain.exponentialRampToValueAtTime(0.03 * v, t + 0.8)
  env.gain.exponentialRampToValueAtTime(0.0001, t + 3.6)
  for (const o of [a, b]) {
    o.start(t)
    o.stop(t + 3.7)
  }
}

type Gamaka = 'none' | 'slide' | 'shake'

/** A veena-like pluck: bright saw + soft sub, the brightness closing fast, with an optional gamaka. */
function veena(t: number, midi: number, v: number, len: number, gamaka: Gamaka, from?: number) {
  const c = audioCtx()!
  const f = mtof(midi)
  const a = c.createOscillator()
  a.type = 'sawtooth'
  const s = c.createOscillator()
  s.type = 'triangle'
  for (const o of [a, s]) o.frequency.value = o === s ? f / 2 : f
  // gamaka: slide (meend) up from the note below, or a shake (kampita) up to the next note and back
  const cents = from !== undefined ? (from - midi) * 100 : -200
  for (const o of [a, s]) {
    if (gamaka === 'slide') {
      o.detune.setValueAtTime(cents, t)
      o.detune.linearRampToValueAtTime(0, t + 0.09)
    } else if (gamaka === 'shake') {
      o.detune.setValueAtTime(0, t + 0.12)
      for (let k = 0; k < 3; k++) {
        o.detune.linearRampToValueAtTime(160, t + 0.2 + k * 0.16)
        o.detune.linearRampToValueAtTime(0, t + 0.28 + k * 0.16)
      }
    }
  }
  const sg = c.createGain()
  sg.gain.value = 0.35
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.Q.value = 3
  lp.frequency.setValueAtTime(5200, t)
  lp.frequency.exponentialRampToValueAtTime(1100, t + 0.25)
  lp.frequency.exponentialRampToValueAtTime(700, t + len)
  const env = c.createGain()
  a.connect(lp)
  s.connect(sg).connect(lp)
  lp.connect(env).connect(g.veena)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.linearRampToValueAtTime(0.11 * v, t + 0.004)
  env.gain.exponentialRampToValueAtTime(0.045 * v, t + 0.22)
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  for (const o of [a, s]) {
    o.start(t)
    o.stop(t + len + 0.05)
  }
  // the pluck's click
  const n = c.createBufferSource()
  n.buffer = noise('white')
  const nb = c.createBiquadFilter()
  nb.type = 'bandpass'
  nb.frequency.value = 3800
  nb.Q.value = 1.2
  const ng = c.createGain()
  n.connect(nb).connect(ng).connect(g.veena)
  ng.gain.setValueAtTime(0.0001, t)
  ng.gain.linearRampToValueAtTime(0.03 * v, t + 0.002)
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.025)
  n.start(t, Math.random() * 2)
  n.stop(t + 0.04)
}

/** Mridangam strokes. The right head is tuned to Sa; the left head is the low bass. */
function stroke(t: number, kind: string, v: number) {
  const c = audioCtx()!
  if (kind === 'T') {
    // thom: the bass head, a thud whose pitch drops (sometimes bends up: the gumki)
    const o = c.createOscillator()
    const up = Math.random() < 0.25
    o.frequency.setValueAtTime(up ? 70 : 125, t)
    o.frequency.exponentialRampToValueAtTime(up ? 115 : 68, t + (up ? 0.22 : 0.16))
    const a = c.createGain()
    o.connect(a).connect(g.drum)
    a.gain.setValueAtTime(0.0001, t)
    a.gain.linearRampToValueAtTime(0.5 * v, t + 0.006)
    a.gain.exponentialRampToValueAtTime(0.0001, t + 0.4)
    o.start(t)
    o.stop(t + 0.42)
    return
  }
  if (kind === 'N' || kind === 'D') {
    // nam: a bright ring on Sa · dhin: open and fuller, a little of the fifth in it
    const f = mtof(SA + 12)
    const partials = kind === 'N' ? [1, 2.01, 3.02] : [1, 1.5, 2.02]
    const gains = kind === 'N' ? [0.16, 0.08, 0.04] : [0.18, 0.07, 0.06]
    const len = kind === 'N' ? 0.5 : 0.7
    partials.forEach((p, i) => {
      const o = c.createOscillator()
      o.frequency.value = f * p
      const a = c.createGain()
      o.connect(a).connect(g.drum)
      a.gain.setValueAtTime(0.0001, t)
      a.gain.linearRampToValueAtTime(gains[i] * v, t + 0.003)
      a.gain.exponentialRampToValueAtTime(0.0001, t + len / (i + 1))
      o.start(t)
      o.stop(t + len + 0.02)
    })
  }
  // tha / ki and the slap inside nam and dhin: a short skin noise
  const n = c.createBufferSource()
  n.buffer = noise('white')
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = kind === 'k' ? 3400 : 1500
  bp.Q.value = kind === 'k' ? 2 : 1.1
  const a = c.createGain()
  n.connect(bp).connect(a).connect(g.drum)
  const len = kind === 't' ? 0.07 : kind === 'k' ? 0.03 : 0.025
  const peak = kind === 't' ? 0.3 : kind === 'k' ? 0.12 : 0.14
  a.gain.setValueAtTime(0.0001, t)
  a.gain.linearRampToValueAtTime(peak * v, t + 0.002)
  a.gain.exponentialRampToValueAtTime(0.0001, t + len)
  n.start(t, Math.random() * 3)
  n.stop(t + len + 0.02)
}

// --- arrangement ---------------------------------------------------------------

let cycle = 0
let phrase: number[] = []
let phraseAt = 0
let lastNote = SA + 12

/** A scale step (0 = Sa) to MIDI, from the veena's home octave. */
const stepToMidi = (s: number) => MOHANAM[5 + s] ?? SA + 24

function scheduleStep(i: number, t: number) {
  const s = i % 16
  const bar = Math.floor(i / 16)
  if (s === 0 && bar > 0) cycle++
  const full = mode === 'title'
  const create = mode === 'create'
  const human = (Math.random() - 0.5) * 0.008

  // tanpura: Pa, Sa', Sa', Sa — one string every two beats, the cycle ringing on and on
  if (s % 4 === 0) {
    const strings = [SA - 5, SA, SA, SA - 12]
    tanpura(t, strings[(i / 4) % 4], s === 0 ? 1 : 0.85)
  }

  // mridangam: the talam, a flourish before the motif comes round, near silence while you make your card
  const motifCycle = cycle % 4 === 3
  const pattern = create ? TALAM_SOFT : cycle % 4 === 2 && full ? FLOURISH : TALAM
  const k = pattern[s]
  if (k && k !== '-') stroke(t + human, k, create ? 0.5 : s === 0 ? 1 : 0.75 + Math.random() * 0.25)

  // veena: the motif (Sa Ga Pa Sa') every fourth cycle, otherwise short phrases with rests between
  if (motifCycle && s % 4 === 0) {
    const m = MOTIF[s / 4] - 12 // the motif an octave down, in the veena's voice
    veena(t + human, m, 1, S16 * 4.5, s === 12 ? 'shake' : s === 0 ? 'slide' : 'none', lastNote)
    lastNote = m
    return
  }
  if (s % 2 !== 0) return
  if (!phrase.length && s % 8 === 0) {
    const rest = full ? 0.35 : create ? 0.5 : 0.6
    if (Math.random() > rest) {
      phrase = [...PHRASES[Math.floor(Math.random() * PHRASES.length)]]
      phraseAt = 0
    }
  }
  if (phrase.length) {
    const note = Math.min(VEENA_HIGH, Math.max(VEENA_LOW, stepToMidi(phrase.shift()!)))
    const last = !phrase.length
    // long notes get the shake; a leap gets the slide; the rest are plain plucks
    const gamaka: Gamaka = last && Math.random() < 0.6 ? 'shake' : Math.abs(note - lastNote) >= 4 && Math.random() < 0.5 ? 'slide' : 'none'
    veena(t + human, note, phraseAt === 0 ? 1 : 0.8, last ? S16 * 6 : S16 * 2.6, gamaka, lastNote)
    lastNote = note
    phraseAt++
  }
}

function tick() {
  const c = audioCtx()
  if (!c || mode === 'off') return
  if (next < c.currentTime - 0.2) next = c.currentTime + 0.05
  while (next < c.currentTime + 0.15) {
    scheduleStep(step, next)
    next += S16
    step++
  }
}

const LEVELS: Record<MusicMode, { global: number; radio: number; hiss: number; drum: number; drone: number }> = {
  off: { global: 0, radio: 0, hiss: 0, drum: 1, drone: 1 },
  title: { global: 1, radio: 0, hiss: 0.5, drum: 1, drone: 1 },
  create: { global: 0.75, radio: 0, hiss: 0.2, drum: 0.6, drone: 0.9 },
  explore: { global: 0.08, radio: 1.5, hiss: 0, drum: 0.9, drone: 0.8 },
}

export function setMusicMode(m: MusicMode) {
  const c = audioCtx()
  if (!c || m === mode) return
  if (!built) build()
  const was = mode
  mode = m
  const L = LEVELS[m]
  const t = c.currentTime
  g.global.gain.setTargetAtTime(L.global, t, 0.6)
  g.radio.gain.setTargetAtTime(active.def.radio ? L.radio : 0, t, 0.6)
  g.hiss.gain.setTargetAtTime(L.hiss, t, 0.4)
  g.drum.gain.setTargetAtTime(L.drum, t, 0.3)
  g.drone.gain.setTargetAtTime(L.drone, t, 0.5)
  if (m === 'off') {
    if (timer) clearInterval(timer)
    timer = null
    return
  }
  if (was === 'off' || !timer) {
    step = 0
    cycle = 0
    phrase = []
    next = c.currentTime + 0.1
    timer = setInterval(tick, 25)
  }
}

export const radioEmitter = () => (built ? g.radioEm : null)

/** Travel: the radio moves to the new district's café (or goes quiet if it has none). */
export function syncRadio() {
  const c = audioCtx()
  if (!c || !built) return
  const r = active.def.radio
  if (r) moveEmitter(g.radioEm, r[0], r[1], r[2])
  g.radio.gain.setTargetAtTime(r ? LEVELS[mode].radio : 0, c.currentTime, 0.6)
}

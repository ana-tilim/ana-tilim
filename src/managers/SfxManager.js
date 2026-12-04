import { unlockContext } from './audioUnlock.js'

const STORAGE_KEY = 'ana-tilim:sfx-muted'

/**
 * Sound effects synthesized with the Web Audio API (no audio files needed).
 * To use recorded files instead, replace the bodies of the play* methods.
 */
export class SfxManager {
  #ctx = null
  #muted = false

  constructor() {
    try {
      this.#muted = localStorage.getItem(STORAGE_KEY) === '1'
    } catch { /* storage unavailable */ }
  }

  isMuted() {
    return this.#muted
  }

  setMuted(muted) {
    this.#muted = muted
    try {
      localStorage.setItem(STORAGE_KEY, muted ? '1' : '0')
    } catch { /* storage unavailable */ }
  }

  /** Lazily created: browsers only allow audio after a user gesture. */
  #context() {
    if (!this.#ctx) {
      const Ctx = window.AudioContext ?? window.webkitAudioContext
      if (!Ctx) { return null }
      this.#ctx = new Ctx()
    }
    if (this.#ctx.state !== 'running') {
      this.#ctx.resume()
    }
    return this.#ctx
  }

  /** Called from a user gesture (see audioUnlock.js) so iOS lets later sounds play. */
  unlock() {
    const ctx = this.#context()
    if (ctx) { unlockContext(ctx) }
  }

  #tone(ctx, { freq, start, duration, gain = 0.2, type = 'sine' }) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    const t0 = ctx.currentTime + start
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    amp.gain.setValueAtTime(0.0001, t0)
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015)
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
    osc.connect(amp).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + duration + 0.05)
  }

  /**
   * Star earned: a quick rising sparkle (C6-E6-G6-C7) as the star pops, then a soft "ding" about
   * a second later when it lands in the star bar (matches the flight animation).
   */
  playStar() {
    if (this.#muted) { return }
    const ctx = this.#context()
    if (!ctx) { return }

    this.#arpeggio(ctx)
    // landing ding
    this.#tone(ctx, { freq: 1568, start: 1.0, duration: 0.5, gain: 0.16 })
    this.#tone(ctx, { freq: 2349, start: 1.0, duration: 0.6, gain: 0.08 })
  }

  /** Just the quick rising sparkle, for stars that appear in place (no flight to the bar). */
  playChime() {
    if (this.#muted) { return }
    const ctx = this.#context()
    if (ctx) { this.#arpeggio(ctx) }
  }

  /**
   * Celebration (3-star trace): a triumphant fanfare with firework bursts (thump + crackle + sparkles).
   */
  playCelebration() {
    if (this.#muted) { return }
    const ctx = this.#context()
    if (!ctx) { return }

    // fanfare: C5 E5 G5, then a bright held C major chord
    const fanfare = [ [ 523.25, 0 ], [ 659.25, 0.12 ], [ 783.99, 0.24 ] ]
    fanfare.forEach(([ freq, start ]) => {
      this.#tone(ctx, { freq, start, duration: 0.25, gain: 0.14, type: 'square' })
    })
    ;[ 1046.5, 1318.5, 1568 ].forEach(freq => {
      this.#tone(ctx, { freq, start: 0.4, duration: 0.9, gain: 0.1, type: 'triangle' })
    })

    // fireworks
    ;[ 0.3, 0.65, 0.95, 1.3 ].forEach((start, i) => this.#firework(ctx, start, i))
  }

  #firework(ctx, start, seed) {
    const t0 = ctx.currentTime + start

    // launch thump
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.frequency.setValueAtTime(180, t0)
    osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.25)
    amp.gain.setValueAtTime(0.35, t0)
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3)
    osc.connect(amp).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + 0.35)

    // crackle: decaying, crackly noise through a high-pass filter
    const length = Math.floor(ctx.sampleRate * 0.6)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      const decay = 1 - i / length
      data[i] = (Math.random() < 0.15 ? Math.random() * 2 - 1 : 0) * decay * decay
    }
    const noise = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const noiseAmp = ctx.createGain()
    noise.buffer = buffer
    filter.type = 'highpass'
    filter.frequency.value = 1500
    noiseAmp.gain.value = 0.5
    noise.connect(filter).connect(noiseAmp).connect(ctx.destination)
    noise.start(t0 + 0.05)

    // falling sparkles
    for (let i = 0; i < 3; i++) {
      const freq = 1800 + ((seed * 3 + i) % 5) * 450
      this.#tone(ctx, { freq, start: start + 0.08 + i * 0.07, duration: 0.2, gain: 0.05 })
    }
  }

  #arpeggio(ctx) {
    const arpeggio = [ 1046.5, 1318.5, 1568, 2093 ]
    arpeggio.forEach((freq, i) => {
      this.#tone(ctx, { freq, start: i * 0.08, duration: 0.35, gain: 0.18, type: 'triangle' })
    })
  }
}

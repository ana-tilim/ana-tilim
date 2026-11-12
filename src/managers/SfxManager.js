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
    if (this.#ctx.state === 'suspended') {
      this.#ctx.resume()
    }
    return this.#ctx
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

  #arpeggio(ctx) {
    const arpeggio = [ 1046.5, 1318.5, 1568, 2093 ]
    arpeggio.forEach((freq, i) => {
      this.#tone(ctx, { freq, start: i * 0.08, duration: 0.35, gain: 0.18, type: 'triangle' })
    })
  }
}

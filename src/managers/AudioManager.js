import { unlockContext } from './audioUnlock.js'

/** Loudest sample after normalising (0 to 1). 0.9 is about -0.9 dBFS: loud, with headroom. */
const TARGET_PEAK = 0.9
/** Never amplify more than this (40 = +32 dB), so a near-silent file isn't turned into hiss. */
const MAX_GAIN = 40

/**
 * Plays recorded audio clips, one at a time, at a consistent loud volume.
 *
 * Recordings are often quiet and uneven, and the browser's volume can't go above 100%, so each
 * clip is decoded once, its loudest peak measured, and it is played through a gain stage that
 * raises that peak to TARGET_PEAK. Because the gain is computed from the peak, it can raise the
 * volume a lot without ever clipping. Decoded clips are cached, and `preload()` can warm the cache.
 *
 * If the Web Audio API is unavailable or a clip can't be decoded, it falls back to a plain
 * <audio> element at full volume.
 */
export class AudioManager {
  #ctx = null
  #clips = new Map() // url -> Promise<{ buffer, gain }>
  #current = null // { stop() } for whatever is playing
  #token = 0 // bumped on every play/stop so a slow load can tell it was superseded

  /** Created lazily: browsers only allow audio output after a user gesture. */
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

  /** Fetches and decodes a clip and works out its gain. Cached per URL. */
  #load(url) {
    if (!this.#clips.has(url)) {
      const loading = (async () => {
        const Offline = window.OfflineAudioContext ?? window.webkitOfflineAudioContext
        if (!Offline) { throw new Error('Web Audio not available') }
        // Decoding doesn't need (or start) a real audio context, so it's allowed before any click
        const bytes = await (await fetch(url)).arrayBuffer()
        const buffer = await new Offline(1, 1, 44100).decodeAudioData(bytes)

        let peak = 0
        for (let c = 0; c < buffer.numberOfChannels; c++) {
          const samples = buffer.getChannelData(c)
          for (let i = 0; i < samples.length; i++) {
            const a = Math.abs(samples[i])
            if (a > peak) { peak = a }
          }
        }
        const gain = peak > 0.001 ? Math.min(MAX_GAIN, TARGET_PEAK / peak) : 1
        return { buffer, gain }
      })()
      loading.catch(() => this.#clips.delete(url)) // allow a retry next time
      this.#clips.set(url, loading)
    }
    return this.#clips.get(url)
  }

  /** Loads clips ahead of time so the first tap plays instantly. Safe to call repeatedly. */
  preload(urls) {
    for (const url of urls) {
      this.#load(url).catch(() => { /* played later via the fallback */ })
    }
  }

  /** @returns {Promise<number|null>} the amplification applied to a clip, in dB (for diagnostics) */
  async getGainDb(url) {
    try {
      return 20 * Math.log10((await this.#load(url)).gain)
    } catch {
      return null
    }
  }

  /**
   * @param {string} url - audio file URL
   * @returns {Promise<boolean>} resolves true when the clip played to its end, false if it was
   * interrupted (another clip started, or stop() was called) or couldn't play
   */
  async play(url) {
    this.stop()
    const token = ++this.#token

    let clip
    try {
      clip = await this.#load(url)
    } catch {
      return this.#playPlain(url, token)
    }
    // A newer play()/stop() happened while this clip was loading
    if (token !== this.#token) { return false }

    const ctx = this.#context()
    if (!ctx) { return this.#playPlain(url, token) }

    return new Promise(resolve => {
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      source.buffer = clip.buffer
      gain.gain.value = clip.gain
      source.connect(gain).connect(ctx.destination)

      let interrupted = false
      source.onended = () => {
        if (this.#current?.source === source) { this.#current = null }
        resolve(!interrupted)
      }
      this.#current = {
        source,
        stop: () => {
          interrupted = true
          try { source.stop() } catch { /* already stopped */ }
        },
      }
      source.start()
    })
  }

  /** Fallback: a plain <audio> element (full browser volume, no boost). */
  #playPlain(url, token) {
    if (token !== this.#token) { return Promise.resolve(false) }
    const audio = new Audio(url)
    audio.volume = 1
    return new Promise(resolve => {
      audio.addEventListener('ended', () => resolve(true), { once: true })
      audio.addEventListener('error', () => resolve(false), { once: true })
      // 'pause' fires just before 'ended' when a clip plays out, so only count it as an
      // interruption if the clip hadn't reached its end
      audio.addEventListener('pause', () => resolve(audio.ended), { once: true })
      this.#current = { stop: () => audio.pause() }
      audio.play().catch(() => resolve(false))
    })
  }

  stop() {
    this.#token++
    if (this.#current) {
      this.#current.stop()
      this.#current = null
    }
  }
}

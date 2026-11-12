/**
 * Plays recorded audio files, one at a time. Starting a new clip stops the previous one.
 */
export class AudioManager {
  #current = null

  /**
   * @param {string} url - audio file URL
   * @returns {Promise<boolean>} resolves true when the clip finished, false if it was interrupted
   * or couldn't play
   */
  play(url) {
    this.stop()
    const audio = new Audio(url)
    this.#current = audio
    return new Promise(resolve => {
      audio.addEventListener('ended', () => resolve(true), { once: true })
      audio.addEventListener('error', () => resolve(false), { once: true })
      // Browsers fire 'pause' just before 'ended' when a clip plays out, so a pause only means
      // "interrupted" if the clip hadn't reached its end.
      audio.addEventListener('pause', () => resolve(audio.ended), { once: true })
      audio.play().catch(() => resolve(false))
    })
  }

  stop() {
    if (this.#current) {
      this.#current.pause()
      this.#current = null
    }
  }
}

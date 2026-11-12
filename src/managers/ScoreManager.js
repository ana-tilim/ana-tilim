import { EventManager } from './EventManager.js'
import { EventType } from '../config/EventType.js'

const STORAGE_KEY = 'ana-tilim:total-stars'

/**
 * Tracks the learner's lifetime star total (1 star per correct answer), saved in localStorage.
 */
export class ScoreManager {
  #totalStars = 0
  #events = new EventManager(document)

  constructor() {
    try {
      this.#totalStars = Number.parseInt(localStorage.getItem(STORAGE_KEY), 10) || 0
    } catch { /* storage unavailable */ }
  }

  getTotalStars() {
    return this.#totalStars
  }

  addStars(count = 1) {
    this.#totalStars += count
    try {
      localStorage.setItem(STORAGE_KEY, String(this.#totalStars))
    } catch { /* storage unavailable */ }
    this.#events.dispatch(EventType.STARS_CHANGED, { total: this.#totalStars })
  }
}

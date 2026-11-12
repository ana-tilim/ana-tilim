const STORAGE_KEY = 'ana-tilim:reading'
const PREFS_KEY = 'ana-tilim:reader-prefs'

/**
 * Remembers where the learner is in each book (so they can pick up where they left off) and which
 * books they have finished, plus the reader's display preferences. Saved in localStorage.
 */
export class ReadingManager {
  #books = {}
  #prefs = { latin: true, english: false }

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
      if (saved && typeof saved === 'object') { this.#books = saved }
    } catch { /* storage unavailable or corrupt: start fresh */ }
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}')
      if (prefs && typeof prefs === 'object') { this.#prefs = { ...this.#prefs, ...prefs } }
    } catch { /* ignore */ }
  }

  #save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#books))
    } catch { /* storage unavailable */ }
  }

  /** @returns {{ page: number, finished: boolean }} zero-based page to resume at */
  getBook(id) {
    return { page: 0, finished: false, ...this.#books[id] }
  }

  setPage(id, page) {
    this.#books[id] = { ...this.getBook(id), page }
    this.#save()
  }

  /** Marks the book read and resets it to page 1 for the next read-through. */
  markFinished(id) {
    this.#books[id] = { page: 0, finished: true }
    this.#save()
  }

  /** Reader display preferences: show the Latin spelling and/or the English meaning. */
  getPrefs() {
    return { ...this.#prefs }
  }

  setPref(name, value) {
    this.#prefs = { ...this.#prefs, [name]: value }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.#prefs))
    } catch { /* storage unavailable */ }
  }
}

import { EventManager } from './EventManager.js'
import { EventType } from '../config/EventType.js'

const STORAGE_KEY = 'ana-tilim:progress'
const KEEP_DAYS = 90

/** Stars (correct answers) needed in one day to meet the daily goal.
 * will add level in the future, and the daily goal will be changed accordingly */
export const DAILY_GOAL_STARS = 30

/** Local calendar date as YYYY-MM-DD (the learner's own "today", not UTC). */
export function dateKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** DST-safe: moves by calendar days rather than 24h blocks. */
function addDays(date, days) {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + days)
  return copy
}

const EMPTY_DAY = Object.freeze({ stars: 0, answered: 0, correct: 0 })

/**
 * Tracks daily learning progress: per-day questions answered / correct / stars, a daily star
 * goal, and a streak of consecutive days on which the goal was met. Saved in localStorage.
 *
 * Streak rule: counts consecutive goal-met days ending today. If today's goal isn't met yet,
 * the streak is still alive and counts back from yesterday (you have until midnight).
 */
export class ProgressManager {
  #days = {}
  #events = new EventManager(document)

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
      if (saved && typeof saved === 'object') {
        this.#days = saved
      }
    } catch { /* storage unavailable or corrupt: start fresh */ }
  }

  #save() {
    // keep only the most recent days
    const keys = Object.keys(this.#days).sort()
    for (const key of keys.slice(0, Math.max(0, keys.length - KEEP_DAYS))) {
      delete this.#days[key]
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#days))
    } catch { /* storage unavailable */ }
  }

  getDay(key = dateKey()) {
    const saved = this.#days[key]
    return {
      ...EMPTY_DAY,
      ...saved,
      letters: [ ...(saved?.letters ?? []) ],
      pages: [ ...(saved?.pages ?? []) ],
    }
  }

  /** Book pages (as "bookId:pageIndex") the learner has already earned a star for today. */
  getReadPages() {
    return new Set(this.getDay().pages)
  }

  /**
   * Record that a book page was read. The first time each distinct page is read on a given day it
   * earns one star toward the daily goal; re-reading it the same day earns nothing.
   * @param {string} pageKey - "bookId:pageIndex"
   * @returns {boolean} true if this earned a star
   */
  recordPageRead(pageKey) {
    const key = dateKey()
    const before = this.getDay(key)
    if (before.pages.includes(pageKey)) { return false }

    const day = { ...before, stars: before.stars + 1, pages: [ ...before.pages, pageKey ] }
    this.#days[key] = day
    this.#save()

    const goalJustReached = before.stars < DAILY_GOAL_STARS && day.stars >= DAILY_GOAL_STARS
    this.#events.dispatch(EventType.PROGRESS_CHANGED, { goalJustReached })
    return true
  }

  /** Alphabet positions the learner has already earned a star for today. */
  getPracticedLetters() {
    return new Set(this.getDay().letters)
  }

  /**
   * Record that a letter was heard to the end. The first time each distinct letter is practiced
   * on a given day it earns one star toward the daily goal; repeats that day earn nothing, so
   * tapping the same card can't be used to farm the goal.
   * @param {number} index - position of the letter in the alphabet
   * @returns {boolean} true if this earned a star
   */
  recordLetterPracticed(index) {
    const key = dateKey()
    const before = this.getDay(key)
    if (before.letters.includes(index)) { return false }

    const day = { ...before, stars: before.stars + 1, letters: [ ...before.letters, index ] }
    this.#days[key] = day
    this.#save()

    const goalJustReached = before.stars < DAILY_GOAL_STARS && day.stars >= DAILY_GOAL_STARS
    this.#events.dispatch(EventType.PROGRESS_CHANGED, { goalJustReached })
    return true
  }

  #goalMet(key) {
    return this.getDay(key).stars >= DAILY_GOAL_STARS
  }

  /**
   * Record one finished quiz question. A correct answer also counts as one star toward the goal.
   * @param {boolean} correct
   */
  recordQuestion(correct) {
    const key = dateKey()
    const before = this.getDay(key)
    const day = { ...before, answered: before.answered + 1 }
    if (correct) {
      day.correct += 1
      day.stars += 1
    }
    this.#days[key] = day
    this.#save()

    const goalJustReached = before.stars < DAILY_GOAL_STARS && day.stars >= DAILY_GOAL_STARS
    this.#events.dispatch(EventType.PROGRESS_CHANGED, { goalJustReached })
  }

  /** @returns {{ stars, answered, correct, goal, goalMet, fraction }} today's numbers */
  getToday() {
    const day = this.getDay()
    return {
      ...day,
      goal: DAILY_GOAL_STARS,
      goalMet: day.stars >= DAILY_GOAL_STARS,
      fraction: Math.min(1, day.stars / DAILY_GOAL_STARS),
    }
  }

  /** @returns {number} consecutive days meeting the goal (see class docs for the rule) */
  getStreak() {
    let cursor = new Date()
    if (!this.#goalMet(dateKey(cursor))) {
      cursor = addDays(cursor, -1)
    }
    let streak = 0
    while (this.#goalMet(dateKey(cursor)) && streak < KEEP_DAYS) {
      streak++
      cursor = addDays(cursor, -1)
    }
    return streak
  }

  /** @returns {Array<{ date: Date, stars: number, met: boolean, fraction: number, isToday: boolean }>} last 7 days, oldest first */
  getWeek() {
    const today = new Date()
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(today, i - 6)
      const { stars } = this.getDay(dateKey(date))
      return {
        date,
        stars,
        met: stars >= DAILY_GOAL_STARS,
        fraction: Math.min(1, stars / DAILY_GOAL_STARS),
        isToday: i === 6,
      }
    })
  }
}

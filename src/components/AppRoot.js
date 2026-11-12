import { EventManager } from '../managers/EventManager.js'
import { EventType } from '../config/EventType.js'

/**
 * Screens that can be navigated to. To add an activity: create a component, import it in
 * main.js, and register its tag here and in AppMenu's ACTIVITIES.
 */
export const SCREENS = {
  welcome: 'welcome-page',
  menu: 'app-menu',
  alphabet: 'alphabet-activity',
  pictureQuiz: 'picture-quiz-activity',
  buildWord: 'build-word-activity',
  books: 'book-reading-activity',
}

/** Identifies a destination (screen plus any extra params such as which book) for comparisons. */
function keyOf({ screen, ...params }) {
  return JSON.stringify([ screen, params ])
}

/**
 * AppRoot - minimal screen router, wired to the browser's history so the browser Back/Forward
 * buttons (and a mouse's back button) move between screens like pages.
 *
 * Call start() once singletons are ready; afterwards dispatch EventType.NAVIGATE with
 * { screen, ...params } to go somewhere. The params are handed to the new screen as
 * `element.params` (for example `{ screen: 'books', book: 'nature' }`).
 *
 * History rules:
 * - Going to a new place pushes a history entry, so the browser Back button returns to the
 *   previous screen.
 * - If the destination is the screen we just came from (an on-screen Back arrow), it uses
 *   history.back() instead of pushing, so history doesn't fill up with repeated entries.
 * - The app always opens on the welcome page; a reload restarts there.
 */
class AppRoot extends HTMLElement {
  #events = null
  #idx = 0 // position of the current screen in this app's history
  #keys = [] // destination key for each history position we know about

  start() {
    this.#events = new EventManager(document)
    this.#events.on(EventType.NAVIGATE, ({ detail }) => this.#navigate(detail))
    window.addEventListener('popstate', this.#onPopState)

    const first = { screen: 'welcome' }
    history.replaceState({ ...first, idx: 0 }, '') // overwrite whatever the reload left behind
    this.#idx = 0
    this.#keys = [ keyOf(first) ]
    this.#render(first)
  }

  disconnectedCallback() {
    this.#events?.dispose()
    window.removeEventListener('popstate', this.#onPopState)
  }

  #navigate(detail) {
    const key = keyOf(detail)
    if (key === this.#keys[this.#idx]) { return } // already here

    if (this.#idx > 0 && this.#keys[this.#idx - 1] === key) {
      history.back() // going back to where we came from: the popstate handler draws it
      return
    }

    this.#idx++
    this.#keys.length = this.#idx // anything "forward" of here is no longer reachable
    this.#keys[this.#idx] = key
    history.pushState({ ...detail, idx: this.#idx }, '')
    this.#render(detail)
  }

  /** Browser Back/Forward (or the mouse's back/forward buttons). */
  #onPopState = event => {
    const state = event.state
    if (!state?.screen) { return }
    const { idx, ...detail } = state
    this.#idx = idx ?? 0
    this.#keys[this.#idx] = keyOf(detail)
    this.#render(detail)
  }

  /** Public so other code can show a screen without touching history. */
  show(screen, params = {}) {
    this.#render({ screen, ...params })
  }

  #render({ screen, ...params }) {
    const tag = SCREENS[screen] ?? SCREENS.menu
    const element = document.createElement(tag)
    element.params = params
    this.replaceChildren(element)
  }
}

customElements.define('app-root', AppRoot)

import { EventManager } from '../managers/EventManager.js'
import { EventType } from '../config/EventType.js'

/**
 * Screens that can be navigated to. To add an activity: create a component, import it in
 * main.js, and register its tag here and in AppMenu's ACTIVITIES.
 */
export const SCREENS = {
  menu: 'app-menu',
  alphabet: 'alphabet-activity',
  pictureQuiz: 'picture-quiz-activity',
}

/**
 * AppRoot - minimal screen router. Call start() once singletons are ready; afterwards dispatch
 * EventType.NAVIGATE with { screen } to switch screens.
 */
class AppRoot extends HTMLElement {
  #events = null

  start() {
    this.#events = new EventManager(document)
    this.#events.on(EventType.NAVIGATE, ({ detail }) => this.show(detail.screen))
    this.show('menu')
  }

  disconnectedCallback() {
    this.#events?.dispose()
  }

  show(screen) {
    const tag = SCREENS[screen] ?? SCREENS.menu
    this.replaceChildren(document.createElement(tag))
  }
}

customElements.define('app-root', AppRoot)

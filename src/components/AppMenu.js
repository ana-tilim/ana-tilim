import { singletons } from '../classes/Singletons.js'
import { EventType } from '../config/EventType.js'
import { EventManager } from '../managers/EventManager.js'

const STYLES = `
  :host {
    position: relative; z-index: 10; width: 100%; height: 100%;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 2em; padding: 1em; overflow-y: auto;
    background: url(/background.jpg) center/cover no-repeat, #f0fdfa;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  header { text-align: center; }
  h1 {
    margin: 0; font-size: clamp(2.5rem, 8vw, 4.5rem);
    font-family: var(--font-uyghur, serif); color: #0f766e;
  }
  .subtitle { margin: 0.25em 0 0; font-size: 1.2em; color: #6b7280; }
  .progress {
    width: 100%; max-width: 900px; background: white; border-radius: 20px; padding: 1em 1.5em;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
  }
  .progress h2 { margin: 0; font-size: 1.15em; color: #0f766e; }
  .goal-text { margin: 0.4em 0; color: #374151; font-weight: 600; }
  .bar { height: 14px; border-radius: 999px; background: #e5e7eb; overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; background: #f59e0b; transition: width 0.4s ease; }
  .progress.met .fill { background: #16a34a; }
  .grid {
    display: grid; gap: 1.5em; width: 100%; max-width: 900px;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }
  .tile {
    background: white; border: none; border-radius: 20px; padding: 1.5em;
    text-align: start; cursor: pointer; font: inherit;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    touch-action: manipulation;
  }
  .tile:hover, .tile:focus-visible { transform: scale(1.04); box-shadow: 0 8px 25px rgba(0, 0, 0, 0.25); outline: none; }
  .tile h2 { margin: 0 0 0.4em; color: #0f766e; font-size: 1.6em; }
  .tile p { margin: 0; color: #4b5563; }
`

/**
 * Activities shown on the menu. To add one: add its key here, add i18n strings under
 * menu.activities.<key>, and register a screen in AppRoot's SCREENS.
 */
const ACTIVITIES = [ 'alphabet', 'pictureQuiz' ]

/**
 * AppMenu - home screen listing the available activities.
 */
class AppMenu extends HTMLElement {
  #events = new EventManager(document)
  #loc = null

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.#loc = singletons.localizationManager
    this.render()
    this.#events.on(EventType.LANGUAGE_CHANGED, () => this.render())
  }

  disconnectedCallback() {
    this.#events.dispose()
  }

  /** Today's progress only: goal text and bar. */
  #progressHtml(t) {
    const today = singletons.progressManager.getToday()
    return `
      <section class="progress ${today.goalMet ? 'met' : ''}" aria-label="${t('progress.title')}">
        <h2>${t('progress.title')}</h2>
        <p class="goal-text">${today.goalMet ?
          `🎉 ${t('progress.goalReached')}` :
          t('progress.todayStars', { done: today.stars, goal: today.goal })}</p>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${today.goal}" aria-valuenow="${Math.min(today.stars, today.goal)}">
          <div class="fill" style="width:${today.fraction * 100}%"></div>
        </div>
      </section>
    `
  }

  render() {
    const t = (key, params) => this.#loc.t(key, params)
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <header>
        <h1>${t('menu.title')}</h1>
        <p class="subtitle">${t('menu.subtitle')}</p>
      </header>
      ${this.#progressHtml(t)}
      <div class="grid">
        ${ACTIVITIES.map(key => `
          <button class="tile" data-screen="${key}">
            <h2>${t(`menu.activities.${key}.title`)}</h2>
            <p>${t(`menu.activities.${key}.description`)}</p>
          </button>`).join('')}
      </div>
    `

    this.shadowRoot.querySelectorAll('.tile').forEach(tile => {
      tile.addEventListener('click', () => {
        this.#events.dispatch(EventType.NAVIGATE, { screen: tile.dataset.screen })
      })
    })

    const settings = document.createElement('app-button')
    settings.setOptions({
      content: '⚙️',
      label: t('buttons.settings'),
      position: 'top-right',
      clickHandler: () => document.body.appendChild(document.createElement('settings-dialog')),
    })
    this.shadowRoot.appendChild(settings)
  }
}

customElements.define('app-menu', AppMenu)

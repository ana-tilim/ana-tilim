import { singletons } from '../classes/Singletons.js'
import { EventType } from '../config/EventType.js'
import { EventManager } from '../managers/EventManager.js'

const STYLES = `
  :host {
    position: relative; z-index: 10; width: 100%; height: 100%;
    display: flex; flex-direction: column; align-items: center;
    gap: 2em; padding: 1em; overflow-y: auto;
    background: url(${import.meta.env.BASE_URL}background.jpg) center/cover no-repeat, #f0fdfa;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  /* Centre the page when it fits. Auto margins (unlike justify-content: center) never push the top
     of the page out of reach when the content is taller than the screen. */
  header { text-align: center; margin-top: auto; }
  .grid { margin-bottom: auto; }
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
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  }
  .tile {
    /* each tile sets its own --from / --to gradient colours and --ink title colour below */
    position: relative; overflow: hidden; min-height: 11rem;
    background: linear-gradient(135deg, var(--from, #fff), var(--to, #fff));
    /* bottom padding leaves a clear strip for the decorations, so they never sit behind the text */
    border: 3px solid rgba(255, 255, 255, 0.85); border-radius: 22px; padding: 1.5em 1.5em 3.6rem;
    text-align: start; cursor: pointer; font: inherit;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15);
    transition: transform 0.2s ease, box-shadow 0.2s ease;
    touch-action: manipulation;
  }
  .tile:hover, .tile:focus-visible { transform: scale(1.04); box-shadow: 0 8px 25px rgba(0, 0, 0, 0.25); outline: none; }
  .tile h2, .tile p { position: relative; z-index: 1; }
  .tile h2 { margin: 0 0 0.4em; color: var(--ink, #0f766e); font-size: 1.6em; }
  .tile p { margin: 0; color: #374151; }

  .tile[data-screen='alphabet'] { --from: #dbeafe; --to: #e9d5ff; --ink: #4338ca; }
  .tile[data-screen='pictureQuiz'] { --from: #fef08a; --to: #fecdd3; --ink: #be185d; }
  .tile[data-screen='buildWord'] { --from: #bbf7d0; --to: #a5f3fc; --ink: #047857; }
  .tile[data-screen='books'] { --from: #fed7aa; --to: #fde68a; --ink: #b45309; }

  /* Faint decorations (letters, animals, tiles, books) that drift gently behind the text */
  .decor {
    position: absolute; z-index: 0; line-height: 1; opacity: 0.4; pointer-events: none;
    font-family: var(--font-uyghur, serif); user-select: none;
    transform: rotate(var(--r, 0deg));
    animation: drift 5s ease-in-out infinite alternate; animation-delay: var(--d, 0s);
  }
  .tile:hover .decor { opacity: 0.6; }
  @keyframes drift {
    from { transform: translateY(-4px) rotate(var(--r, 0deg)); }
    to { transform: translateY(5px) rotate(calc(var(--r, 0deg) + 6deg)); }
  }
  @media (prefers-reduced-motion: reduce) { .decor { animation: none; } }
`

/**
 * Decorations in a strip along the bottom of each tile (clear of the title and description):
 * [text, left %, bottom rem, size rem, tilt deg]. They're faint and drift gently.
 * An activity with no entry here just gets a plain tile.
 */
const DECOR = {
  alphabet: [
    [ 'ئا', 4, 0.3, 2.4, -10 ], [ 'ب', 19, 0.9, 1.8, 8 ], [ 'پ', 34, 0.2, 2.2, -6 ],
    [ 'ت', 50, 0.8, 1.9, 12 ], [ 'ش', 65, 0.2, 2.3, -8 ], [ 'ق', 81, 0.7, 2, 10 ],
  ],
  pictureQuiz: [
    [ '🐘', 4, 0.3, 2.3, -8 ], [ '🌳', 19, 0.9, 1.8, 6 ], [ '🍇', 35, 0.2, 2, -10 ],
    [ '🐱', 51, 0.8, 1.9, 8 ], [ '🪞', 66, 0.2, 2.1, -6 ], [ '⭐', 82, 0.8, 1.8, 12 ],
  ],
  buildWord: [
    [ '🧩', 4, 0.3, 2.3, 10 ], [ 'ك', 19, 0.9, 2, -8 ], [ 'ى', 34, 0.2, 2.2, 8 ],
    [ 'ت', 50, 0.8, 1.9, -12 ], [ '🔤', 65, 0.2, 2, 6 ], [ 'ا', 81, 0.8, 2.1, -6 ],
  ],
  books: [
    [ '📚', 4, 0.3, 2.3, -8 ], [ '📖', 19, 0.9, 1.9, 8 ], [ '✨', 35, 0.2, 1.8, -10 ],
    [ '🔖', 51, 0.8, 1.9, 6 ], [ '🌙', 66, 0.2, 2, -12 ], [ '🦉', 82, 0.8, 1.9, 8 ],
  ],
}

/** The decoration spans for a tile; delays are staggered so they don't all move together. */
function decorHtml(key) {
  return (DECOR[key] ?? []).map(([ text, left, bottom, size, tilt ], i) =>
    `<span class="decor" aria-hidden="true" lang="ug" style="left:${left}%;bottom:${bottom}rem;font-size:${size}rem;--r:${tilt}deg;--d:${-i * 0.8}s">${text}</span>`
  ).join('')
}

/**
 * Activities shown on the menu. To add one: add its key here, add i18n strings under
 * menu.activities.<key>, and register a screen in AppRoot's SCREENS.
 */
const ACTIVITIES = [ 'alphabet', 'pictureQuiz', 'buildWord', 'books' ]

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
            ${decorHtml(key)}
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
      position: 'top-left',
      clickHandler: () => document.body.appendChild(document.createElement('settings-dialog')),
    })
    this.shadowRoot.appendChild(settings)

    const back = document.createElement('app-button')
    back.setOptions({
      content: '←',
      label: t('buttons.backToWelcome'),
      position: 'top-right',
      clickHandler: () => this.#events.dispatch(EventType.NAVIGATE, { screen: 'welcome' }),
    })
    this.shadowRoot.appendChild(back)
  }
}

customElements.define('app-menu', AppMenu)

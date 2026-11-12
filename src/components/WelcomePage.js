import { singletons } from '../classes/Singletons.js'
import { EventType } from '../config/EventType.js'
import { getAvailableLanguages } from '../config/languages.js'
import { EventManager } from '../managers/EventManager.js'

const STYLES = `
  *, *::before, *::after { box-sizing: border-box; }
  :host {
    position: relative; width: 100%; height: 100%; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center; padding: 1.5em 1em;
    background: url(${import.meta.env.BASE_URL}background.jpg) center/cover no-repeat, #f0fdfa;
    font-family: var(--font-ui, system-ui, sans-serif); text-align: center;
  }
  /* Auto margins centre the content when it fits and never cut off the top when it doesn't */
  .content { margin: auto; position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 0.6em; }
  .greeting-ug {
    font-family: var(--font-uyghur, serif); direction: rtl; margin: 0;
    font-size: clamp(1.6rem, 5vw, 2.2rem); color: #b45309;
  }
  h1 {
    margin: 0; font-family: var(--font-uyghur, serif); color: #0f766e;
    font-size: clamp(4rem, 17vw, 8rem); line-height: 1.15;
    text-shadow: 0 4px 0 rgba(255, 255, 255, 0.9), 0 8px 18px rgba(15, 118, 110, 0.25);
  }
  .greeting {
    margin: 0.25em 0 0; max-width: 28em; color: #374151; font-size: clamp(1.4rem, 4.5vw, 1.9rem);
    font-family: var(--font-uyghur, serif); direction: rtl;
  }
  .start {
    margin-top: 0.75em; padding: 0.7em 2.6em; border: none; border-radius: 999px; cursor: pointer;
    font: inherit; font-family: var(--font-uyghur, var(--font-ui, system-ui)); font-size: 1.8rem; font-weight: 700;
    color: white; background: linear-gradient(135deg, #0f766e, #14b8a6);
    box-shadow: 0 6px 0 #115e59, 0 12px 24px rgba(15, 118, 110, 0.35);
    transition: transform 0.15s ease, box-shadow 0.15s ease; touch-action: manipulation;
    animation: pulse 2.2s ease-in-out infinite;
  }
  .start:hover, .start:focus-visible { transform: translateY(-2px); outline: 3px solid #99f6e4; outline-offset: 3px; }
  .start:active { transform: translateY(4px); box-shadow: 0 2px 0 #115e59, 0 6px 12px rgba(15, 118, 110, 0.35); }
  @keyframes pulse { 0%, 100% { scale: 1; } 50% { scale: 1.05; } }
  .langs { display: flex; gap: 0.6em; align-items: center; justify-content: center; margin-top: 1.5em; flex-wrap: wrap; color: #6b7280; }
  .lang {
    padding: 0.4em 1.1em; border: 2px solid #d1d5db; border-radius: 999px; background: white; color: #374151;
    font: inherit; font-weight: 500; cursor: pointer;
  }
  .lang:hover { border-color: #0f766e; }
  .lang.active { background: #0f766e; border-color: #0f766e; color: white; }

  /* Floating letters and emoji around the edges, behind the content. They live in their own
     clipped layer, so they can never make the page scroll sideways. */
  .decor-layer { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
  .decor {
    position: absolute; z-index: 0; line-height: 1; opacity: 0.55; pointer-events: none; user-select: none;
    font-family: var(--font-uyghur, serif); transform: rotate(var(--r, 0deg));
    animation: float 6s ease-in-out infinite alternate; animation-delay: var(--d, 0s);
  }
  @keyframes float {
    from { transform: translateY(-8px) rotate(var(--r, 0deg)); }
    to { transform: translateY(10px) rotate(calc(var(--r, 0deg) + 8deg)); }
  }
  @media (prefers-reduced-motion: reduce) { .decor, .start { animation: none; } }
`

/**
 * Floating decorations: [text, top %, left %, size rem, tilt deg, colour].
 * Kept toward the edges so the title and Start button stay clear.
 */
const DECOR = [
  [ 'ئا', 6, 6, 4, -12, '#6366f1' ], [ 'ب', 14, 86, 3.4, 10, '#ec4899' ], [ '🐘', 76, 3, 3.4, -8, '' ],
  [ '📚', 72, 84, 3.4, 10, '' ], [ 'ت', 40, 3, 3, 14, '#0f766e' ], [ '🌳', 38, 91, 3.2, -6, '' ],
  [ '⭐', 8, 46, 2.4, 12, '' ], [ 'ش', 84, 44, 3, -10, '#f59e0b' ], [ '🧩', 86, 14, 2.8, 8, '' ],
  [ '🍇', 88, 74, 2.8, -12, '' ],
]

/** The Uyghur greeting, shown whatever language the interface is in: it is what is being learned. */
const GREETING_UG = 'خۇش كەلدىڭىز!'

/**
 * WelcomePage - the first screen. A friendly greeting, a big Start button that opens the home
 * page, and a quick language choice.
 */
class WelcomePage extends HTMLElement {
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

  render() {
    const t = (key, params) => this.#loc.t(key, params)
    const current = this.#loc.getCurrentLanguage()

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="decor-layer" aria-hidden="true">
        ${DECOR.map(([ text, top, left, size, tilt, color ], i) =>
          `<span class="decor" lang="ug" style="top:${top}%;left:${left}%;font-size:${size}rem;--r:${tilt}deg;--d:${-i * 0.9}s;${color ? `color:${color};` : ''}">${text}</span>`
        ).join('')}
      </div>
      <div class="content">
        <p class="greeting-ug" lang="ug">${GREETING_UG}</p>
        <h1>${t('menu.title')}</h1>
        <p class="greeting" lang="ug">${t('welcome.greeting')}</p>
        <button class="start">${t('welcome.start')}</button>
        <div class="langs" role="group" aria-label="${t('settings.interfaceLanguage')}">
          ${getAvailableLanguages().map(({ code, name }) =>
            `<button class="lang ${code === current ? 'active' : ''}" data-lang="${code}" lang="${code}" aria-pressed="${code === current}">${name}</button>`
          ).join('')}
        </div>
      </div>
    `

    const start = this.shadowRoot.querySelector('.start')
    start.addEventListener('click', () => {
      // This click is a user gesture, which also lets the browser start playing sound
      singletons.sfxManager.playChime()
      this.#events.dispatch(EventType.NAVIGATE, { screen: 'menu' })
    })
    this.shadowRoot.querySelectorAll('.lang').forEach(btn => {
      btn.addEventListener('click', () => this.#loc.setLanguage(btn.dataset.lang))
    })
    // Pressing Enter or Space starts straight away, unless the language buttons are being used
    if (!this.shadowRoot.activeElement) { start.focus({ preventScroll: true }) }
  }
}

customElements.define('welcome-page', WelcomePage)

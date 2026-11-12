import { singletons } from '../classes/Singletons.js'
import { getAvailableLanguages } from '../config/languages.js'

const STYLES = `
  :host {
    position: fixed; inset: 0; z-index: 100;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0, 0, 0, 0.5); font-family: var(--font-ui, system-ui, sans-serif);
  }
  .modal {
    background: white; border-radius: 20px; padding: 1.5em 2em;
    width: 90%; max-width: 460px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
  }
  .header {
    display: flex; justify-content: space-between; align-items: center;
    border-bottom: 2px solid #0f766e; padding-bottom: 0.75em; margin-bottom: 1em;
  }
  h1 { margin: 0; font-size: 1.6em; color: #0f766e; }
  .close { background: none; border: none; font-size: 1.6em; color: #0f766e; cursor: pointer; }
  h2 { font-size: 1.05em; margin: 0 0 0.75em; color: #374151; }
  .langs { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.75em; }
  .lang {
    padding: 0.9em; border: 2px solid #d1d5db; border-radius: 10px; background: white;
    font: inherit; font-weight: 500; cursor: pointer; touch-action: manipulation;
  }
  .lang:hover { border-color: #0f766e; background: #f0fdfa; }
  .lang.active { background: #0f766e; color: white; border-color: #0f766e; }
  .sfx-title { margin-top: 1.25em; }
  .sfx { min-width: 120px; }
`

/**
 * SettingsDialog - modal for app settings. Currently: interface language.
 */
class SettingsDialog extends HTMLElement {
  #loc = null

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.#loc = singletons.localizationManager
    // Close when clicking the dim backdrop. Events from inside the shadow DOM are retargeted to
    // the host, so check the real origin via composedPath().
    this.addEventListener('click', e => {
      if (e.composedPath()[0] === this) { this.remove() }
    })
    this.render()
  }

  render() {
    const t = key => this.#loc.t(key)
    const current = this.#loc.getCurrentLanguage()
    const sfx = singletons.sfxManager
    const muted = sfx.isMuted()
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="modal" role="dialog" aria-modal="true" aria-label="${t('settings.title')}">
        <div class="header">
          <h1>${t('settings.title')}</h1>
          <button class="close" aria-label="${t('buttons.close')}">✕</button>
        </div>
        <h2>${t('settings.interfaceLanguage')}</h2>
        <div class="langs">
          ${getAvailableLanguages().map(({ code, name }) => `
            <button class="lang ${code === current ? 'active' : ''}" data-lang="${code}" lang="${code}">${name}</button>`).join('')}
        </div>
        <h2 class="sfx-title">${t('settings.soundEffects')}</h2>
        <button class="lang sfx ${muted ? '' : 'active'}" aria-pressed="${!muted}">${muted ? t('settings.off') : t('settings.on')}</button>
      </div>
    `
    this.shadowRoot.querySelector('.sfx').addEventListener('click', () => {
      sfx.setMuted(!muted)
      if (muted) { sfx.playStar() } // preview when turning on
      this.render()
    })
    this.shadowRoot.querySelector('.close').addEventListener('click', () => this.remove())
    this.shadowRoot.querySelectorAll('.lang').forEach(btn => {
      btn.addEventListener('click', () => {
        this.#loc.setLanguage(btn.dataset.lang)
        this.render()
      })
    })
  }
}

customElements.define('settings-dialog', SettingsDialog)

import { EventManager } from './EventManager.js'
import { EventType } from '../config/EventType.js'
import { DEFAULT_LANGUAGE, getLanguageConfig } from '../config/languages.js'
import en from '../config/i18n/en.json'
import ug from '../config/i18n/ug.json'

const STORAGE_KEY = 'ana-tilim:ui-language'

/**
 * Provides translated UI strings and keeps <html lang/dir> in sync (Uyghur is right-to-left).
 */
export class LocalizationManager {
  #translations = { en, ug }
  #currentLanguage = DEFAULT_LANGUAGE
  #eventManager = new EventManager(document)

  constructor() {
    let saved = null
    try {
      saved = localStorage.getItem(STORAGE_KEY)
    } catch { /* storage unavailable */ }
    this.#apply(saved && this.#translations[saved] ? saved : DEFAULT_LANGUAGE)
  }

  #apply(code) {
    this.#currentLanguage = code
    document.documentElement.lang = code
    document.documentElement.dir = getLanguageConfig(code)?.rtl ? 'rtl' : 'ltr'
  }

  setLanguage(code) {
    if (!this.#translations[code] || code === this.#currentLanguage) {
      return
    }
    this.#apply(code)
    try {
      localStorage.setItem(STORAGE_KEY, code)
    } catch { /* storage unavailable */ }
    this.#eventManager.dispatch(EventType.LANGUAGE_CHANGED, { language: code })
  }

  getCurrentLanguage() {
    return this.#currentLanguage
  }

  getEventManager() {
    return this.#eventManager
  }

  /**
   * @param {string} key - dot-notation key, e.g. 'menu.title'
   * @param {Object} [params] - values for {placeholders}
   */
  t(key, params = {}) {
    const value = key.split('.').reduce((obj, k) => obj?.[k], this.#translations[this.#currentLanguage])
    if (typeof value !== 'string') {
      console.warn(`Translation key not found: ${key}`)
      return key
    }
    return value.replace(/\{(\w+)\}/g, (match, k) => params[k] ?? match)
  }
}

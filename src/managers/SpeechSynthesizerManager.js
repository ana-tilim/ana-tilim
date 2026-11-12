import { EventManager } from './EventManager.js'
import { EventType } from '../config/EventType.js'
import { getLanguageConfig } from '../config/languages.js'

/**
 * Wraps the Web Speech API. Picks the best available voice for a language, falling back through
 * `speechLangs` (e.g. ug -> tr -> ar) since Uyghur voices are rare.
 */
export class SpeechSynthesizerManager {
  #voices = []
  #events = new EventManager(document)

  /** Resolves once the browser has loaded its voice list. */
  async initialize() {
    if (!('speechSynthesis' in window)) {
      return
    }
    this.#voices = speechSynthesis.getVoices()
    if (this.#voices.length === 0) {
      await new Promise(resolve => {
        speechSynthesis.addEventListener('voiceschanged', resolve, { once: true })
        setTimeout(resolve, 1500) // some browsers never fire the event
      })
      this.#voices = speechSynthesis.getVoices()
    }
  }

  /**
   * @returns {{ voice: SpeechSynthesisVoice|null, exact: boolean }}
   * `exact` is false when a fallback language voice was used.
   */
  findVoice(langCode) {
    const tags = getLanguageConfig(langCode)?.speechLangs ?? [ langCode ]
    for (const [ i, tag ] of tags.entries()) {
      const prefix = tag.toLowerCase().split('-')[0]
      const voice = this.#voices.find(v => v.lang.toLowerCase() === tag.toLowerCase()) ??
        this.#voices.find(v => v.lang.toLowerCase().startsWith(prefix))
      if (voice) {
        return { voice, exact: i === 0 || prefix === langCode }
      }
    }
    return { voice: null, exact: false }
  }

  speak(text, langCode) {
    if (!('speechSynthesis' in window)) {
      return
    }
    speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    const { voice } = this.findVoice(langCode)
    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang
    } else {
      utterance.lang = langCode
    }
    utterance.onstart = () => this.#events.dispatch(EventType.SYNTHESIZER_START, { text })
    utterance.onend = () => this.#events.dispatch(EventType.SYNTHESIZER_END, { text })
    utterance.onerror = e => this.#events.dispatch(EventType.SYNTHESIZER_ERROR, { text, error: e.error })
    speechSynthesis.speak(utterance)
  }
}

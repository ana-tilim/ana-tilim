/**
 * Language configuration.
 *
 * - `ui`: languages the interface can be displayed in (needs a file in config/i18n)
 * - `rtl`: right-to-left script; the app sets dir="rtl" on <html> when it is active
 * - `speechLangs`: BCP-47 tags to try for speech synthesis, in order. Few browsers ship a
 *   Uyghur ("ug") voice, so we fall back to related languages (Turkish / Arabic) and the UI
 *   tells the user when a fallback is in use.
 */
export const LANGUAGES = {
  en: {
    code: 'en',
    name: 'English',
    rtl: false,
    speechLangs: [ 'en-US', 'en' ],
  },
  ug: {
    code: 'ug',
    name: 'ئۇيغۇرچە',
    rtl: true,
    speechLangs: [ 'ug', 'ug-CN', 'tr-TR', 'ar' ],
  },
}

export const DEFAULT_LANGUAGE = 'en'
export const LEARNING_LANGUAGE = 'ug'

export function getAvailableLanguages() {
  return Object.values(LANGUAGES).map(({ code, name }) => ({ code, name }))
}

export function getLanguageConfig(code) {
  return LANGUAGES[code] ?? null
}

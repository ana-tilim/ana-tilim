import { LocalizationManager } from '../managers/LocalizationManager.js'
import { AudioManager } from '../managers/AudioManager.js'
import { ProgressManager } from '../managers/ProgressManager.js'
import { ReadingManager } from '../managers/ReadingManager.js'
import { ScoreManager } from '../managers/ScoreManager.js'
import { SfxManager } from '../managers/SfxManager.js'
import { SpeechSynthesizerManager } from '../managers/SpeechSynthesizerManager.js'

/**
 * Singleton instance holder. Register new app-wide services here.
 */
export const singletons = {
  localizationManager: null,
  speechSynthesizerManager: null,
  scoreManager: null,
  sfxManager: null,
  audioManager: null,
  progressManager: null,
  readingManager: null,

  async initialize() {
    this.readingManager = new ReadingManager()
    this.progressManager = new ProgressManager()
    this.audioManager = new AudioManager()
    this.sfxManager = new SfxManager()
    this.localizationManager = new LocalizationManager()
    this.scoreManager = new ScoreManager()
    this.speechSynthesizerManager = new SpeechSynthesizerManager()
    // Voices load in the background (can take up to 1.5s or never fire); don't block startup on
    // it. Until they load, findVoice() returns no voice and speak() uses the browser default.
    this.speechSynthesizerManager.initialize()
  },

  get(key) {
    if (!this[key]) {
      throw new Error(`${key} not initialized`)
    }
    return this[key]
  },
}

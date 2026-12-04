import { singletons } from '../classes/Singletons.js'
import { EventType } from '../config/EventType.js'
import { LEARNING_LANGUAGE } from '../config/languages.js'
import { alphabet } from '../config/languageData/alphabets/alphabet.js'
import { getLetterAudio } from '../config/languageData/alphabets/alphabetAudio.js'
import { LetterTracingDialog } from './LetterTracingDialog.js'
import { EventManager } from '../managers/EventManager.js'

const STYLES = `
  :host {
    position: relative; width: 100%; height: 100%; overflow-y: auto;
    display: block; padding: 5.5em 1.5em 2em;
    background: url(${import.meta.env.BASE_URL}background.jpg) center/cover fixed no-repeat, #ffffff;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  h1 { text-align: center; margin: 0 0 0.25em; color: #0f766e; }
  .hint { text-align: center; color: #6b7280; margin: 0 0 1.5em; }
  .warn {
    max-width: 640px; margin: 0 auto 1.5em; padding: 0.75em 1em; border-radius: 10px;
    background: #fef3c7; color: #92400e; font-size: 0.95em;
  }
  .grid {
    /* Uyghur reads right to left: first letter goes top-right, rows continue leftwards */
    direction: rtl;
    display: grid; gap: 1em; max-width: 960px; margin: 0 auto;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  }
  .card {
    background: white; border: 2px solid transparent; border-radius: 16px; padding: 1em 0.5em;
    cursor: pointer; font: inherit; text-align: center; direction: ltr; /* keep romanization/English text in normal order */
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12); transition: transform 0.15s ease, border-color 0.15s ease;
    touch-action: manipulation;
  }
  .card:hover, .card:focus-visible { transform: translateY(-3px); border-color: #0f766e; outline: none; }
  .card.playing { border-color: #f59e0b; }
  .letter { display: block; font-size: 2.6em; line-height: 1.4; color: #0f766e; font-family: var(--font-uyghur, serif); direction: rtl; }
  .card { position: relative; }
  .badge {
    position: absolute; top: 6px; inset-inline-start: 6px; font-size: 1.1rem; display: none;
    filter: drop-shadow(0 0 4px #fbbf24);
  }
  .card.practiced .badge { display: block; }
  .card.just-earned .badge { animation: pop 0.7s ease; }
  @keyframes pop {
    0% { transform: scale(0.2) rotate(-40deg); }
    60% { transform: scale(2) rotate(15deg); }
    100% { transform: scale(1) rotate(0); }
  }
  @media (prefers-reduced-motion: reduce) { .card.just-earned .badge { animation: none; } }
  .today { text-align: center; margin: -0.75em 0 1.25em; font-weight: 600; color: #92400e; }
  .today.met { color: #15803d; }
  .earn-hint { text-align: center; color: #6b7280; font-size: 0.9em; margin: -1em 0 1em; }
  .latin { display: block; color: #374151; font-weight: 600; }
  .example { display: block; margin-top: 0.4em; font-size: 0.8em; color: #6b7280; }
  .example .ug { font-family: var(--font-uyghur, serif); direction: rtl; font-size: 1.3em; }
`

/**
 * AlphabetActivity - grid of letters; tap one to hear its recording (falls back to speech).
 * Use this as the pattern for new activities (vocabulary, phrases, quizzes...).
 */
class AlphabetActivity extends HTMLElement {
  #events = new EventManager(document)
  #loc = null
  #speech = null
  #playId = 0

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.#loc = singletons.localizationManager
    this.#speech = singletons.speechSynthesizerManager
    // Load and level all 32 clips now (about 450 KB) so the first tap plays instantly
    singletons.audioManager.preload(alphabet.map((_, i) => getLetterAudio(i)).filter(Boolean))
    this.render()
    this.#events.on(EventType.LANGUAGE_CHANGED, () => this.render())
    this.#events.on(EventType.SYNTHESIZER_END, () => this.#clearPlaying())
    this.#events.on(EventType.SYNTHESIZER_ERROR, () => this.#clearPlaying())
  }

  disconnectedCallback() {
    singletons.audioManager?.stop()
    this.#events.dispose()
  }

  #clearPlaying() {
    this.shadowRoot.querySelector('.card.playing')?.classList.remove('playing')
  }

  /** Plays the recorded letter; falls back to speech synthesis if there's no recording. */
  async #play(card) {
    const index = Number(card.dataset.index)
    this.#openTracing(index, card)
    this.#clearPlaying()
    card.classList.add('playing')

    const url = getLetterAudio(index)
    if (!url) {
      // No recording: use the browser voice and count the practice right away
      this.#speech.speak(alphabet[index].example, LEARNING_LANGUAGE)
      this.#earnStar(card, index)
      return
    }

    window.speechSynthesis?.cancel()
    const playId = ++this.#playId
    const finished = await singletons.audioManager.play(url)
    // Ignore if a newer tap has started since (it owns the highlight now)
    if (playId !== this.#playId) { return }
    card.classList.remove('playing')
    // Only a clip heard to the end counts; switching letters mid-clip does not
    if (finished) {
      this.#earnStar(card, index)
    }
  }

  #openTracing(index, card) {
    const t = key => this.#loc.t(key)
    LetterTracingDialog.open({
      letter: alphabet[index].letter,
      latin: alphabet[index].latin,
      title: t('alphabet.tracing.title'),
      hint: t('alphabet.tracing.hint'),
      clearLabel: t('alphabet.tracing.clear'),
      closeLabel: t('alphabet.tracing.close'),
      checkLabel: t('alphabet.tracing.check'),
      scoreLabels: {
        retry: t('alphabet.tracing.retry'), ok: t('alphabet.tracing.ok'),
        good: t('alphabet.tracing.good'), great: t('alphabet.tracing.great'),
      },
      // A good trace counts as practice too (still once per letter per day)
      onScore: stars => this.#earnStar(card, index, stars),
    })
  }

  /** First time hearing this letter today: star toward the daily goal (+ lifetime total). */
  #earnStar(card, index, stars) {
    // A perfect 3-star trace always gets the celebratory sound, even if today's star was already earned
    const perfect = stars === 3
    if (!singletons.progressManager.recordLetterPracticed(index)) {
      if (perfect) { singletons.sfxManager.playCelebration() }
      return
    }
    singletons.scoreManager.addStars(1)
    if (perfect) {
      singletons.sfxManager.playCelebration()
    } else if (stars) {
      // Tracing result only; simply tapping/hearing a letter stays silent (just the letter's audio)
      singletons.sfxManager.playChime()
    }
    card.classList.add('practiced', 'just-earned')
    this.#updateToday()
  }

  #updateToday() {
    const el = this.shadowRoot.querySelector('.today')
    if (!el) { return }
    const today = singletons.progressManager.getToday()
    el.classList.toggle('met', today.goalMet)
    el.textContent = today.goalMet ?
      `🎉 ${this.#loc.t('progress.goalReached')}` :
      `⭐ ${this.#loc.t('progress.todayStars', { done: today.stars, goal: today.goal })}`
  }

  render() {
    const t = key => this.#loc.t(key)
    // The voice warning only matters for letters that have no recording
    const hasAllAudio = alphabet.every((_, i) => getLetterAudio(i))
    const { exact } = this.#speech.findVoice(LEARNING_LANGUAGE)
    const showVoiceWarning = !hasAllAudio && !exact
    const practiced = singletons.progressManager.getPracticedLetters()
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <h1>${t('alphabet.title')}</h1>
      <p class="hint">${t('alphabet.hint')}</p>
      <p class="earn-hint">${t('alphabet.earnHint')}</p>
      <p class="today"></p>
      ${showVoiceWarning ? `<div class="warn">${t('alphabet.noVoice')}</div>` : ''}
      <div class="grid">
        ${alphabet.map((l, i) => `
          <button class="card ${practiced.has(i) ? 'practiced' : ''}" data-index="${i}">
            <span class="badge" aria-hidden="true">⭐</span>
            <span class="letter" lang="ug">${l.letter}</span>
            <span class="latin">${l.latin}</span>
            <span class="example"><span class="ug" lang="ug">${l.example}</span><br>${l.exampleLatin} · ${l.exampleEn}</span>
          </button>`).join('')}
      </div>
    `

    this.shadowRoot.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => this.#play(card))
    })
    this.#updateToday()

    const back = document.createElement('app-button')
    back.setOptions({
      content: '←',
      label: t('buttons.backToMenu'),
      position: 'top-left-physical',
      clickHandler: () => this.#events.dispatch(EventType.NAVIGATE, { screen: 'menu' }),
    })
    this.shadowRoot.appendChild(back)
  }
}

customElements.define('alphabet-activity', AlphabetActivity)

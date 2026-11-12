import { singletons } from '../classes/Singletons.js'
import { EventType } from '../config/EventType.js'
import { LEARNING_LANGUAGE } from '../config/languages.js'
import { alphabet } from '../config/languageData/alphabets/alphabet.js'
import { pictureWords, NON_INITIAL_LETTERS } from '../config/languageData/pictureQuiz/pictureWords.js'
import { EventManager } from '../managers/EventManager.js'

const ROUND_LENGTH = 10
const CHOICES = 4
const MAX_ATTEMPTS = 2 // tries per picture before the answer is revealed

const STYLES = `
  :host {
    position: relative; width: 100%; height: 100%; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center;
    padding: 5.5em 1.5em 2em;
    background: url(/background.jpg) center/cover fixed no-repeat, #ffffff;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  h1 { margin: 0 0 0.25em; color: #0f766e; text-align: center; }
  .progress { color: #6b7280; margin: 0 0 1em; }
  .card {
    background: white; border-radius: 24px; padding: 0.5em 2em 0.75em; text-align: center;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15); max-width: 520px; width: 100%;
    margin-top: 0.25em; flex-shrink: 0;
  }
  .picture { font-size: clamp(4.5rem, 16vw, 6.5rem); line-height: 1.2; }
  .picture img { max-width: 100%; max-height: 220px; object-fit: contain; }
  .english { color: #6b7280; margin: 0; font-size: 1.1em; }
  .question { margin: 1em 0 0.5em; color: #374151; font-weight: 600; }
  .listen {
    background: #f0fdfa; border: 2px solid #0f766e; color: #0f766e; border-radius: 999px;
    padding: 0.3em 1em; font: inherit; cursor: pointer; margin-top: 0.5em;
  }
  .choices {
    direction: rtl; /* Uyghur reads right to left: first choice sits top-right */
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 1em;
    max-width: 520px; width: 100%; margin-top: 1em;
  }
  .choice {
    background: white; border: 3px solid #d1d5db; border-radius: 16px; padding: 0.5em;
    cursor: pointer; font: inherit; touch-action: manipulation; direction: ltr;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12); transition: transform 0.15s ease;
  }
  .choice:not(:disabled):hover, .choice:not(:disabled):focus-visible { transform: scale(1.04); border-color: #0f766e; outline: none; }
  .choice .letter { display: block; font-size: 2.6em; line-height: 1.4; color: #0f766e; font-family: var(--font-uyghur, serif); direction: rtl; }
  .choice .latin { display: block; color: #6b7280; font-size: 0.9em; }
  .choice.correct { background: #dcfce7; border-color: #16a34a; }
  .choice.wrong { background: #fee2e2; border-color: #dc2626; }
  .choice:disabled { cursor: default; }
  /* Question / feedback line inside the card. Fixed height so the layout never jumps. */
  .status { margin: 0.6em 0 0.4em; min-height: 2.8em; display: flex; align-items: center; justify-content: center; color: #374151; font-weight: 600; }
  .status.ok { color: #15803d; }
  .status.bad { color: #b91c1c; }
  .status .ug { font-family: var(--font-uyghur, serif); direction: rtl; font-size: 1.4em; margin: 0 0.25em; }
  /* Next sits in the card right under the result; space is reserved so choices don't shift */
  .next-row { min-height: 2.9em; }
  .next-row.reserved { visibility: hidden; }
  .primary {
    background: #0f766e; color: white; border: none; border-radius: 12px;
    padding: 0.75em 2em; font: inherit; font-weight: 600; cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }
  .primary:hover { background: #115e59; }
  .score { font-size: 3em; margin: 0.5em 0; color: #0f766e; }
  .stars { display: flex; gap: 0.15em; justify-content: center; flex-wrap: wrap; font-size: 1.6rem; margin: 0 0 0.75em; }
  .stars .star { filter: grayscale(1); opacity: 0.3; transition: all 0.3s ease; }
  .stars .star.earned { filter: none; opacity: 1; }
  .stars .star.pop { animation: pop 0.6s ease 0.9s backwards; filter: drop-shadow(0 0 8px #fbbf24); }
  .results-stars { font-size: 2.2rem; margin: 0.25em 0 0.5em; }
  .today { margin: 0.75em 0 0.25em; }
  .today-bar { height: 12px; border-radius: 999px; background: #e5e7eb; overflow: hidden; }
  .today-fill { height: 100%; border-radius: 999px; background: #f59e0b; transition: width 0.4s ease; }
  .today.met .today-fill { background: #16a34a; }
  .today-text { margin: 0.5em 0 0; font-size: 0.95em; color: #374151; font-weight: 600; }
  @keyframes pop {
    0% { transform: scale(0.3) rotate(-30deg); }
    60% { transform: scale(1.8) rotate(15deg); }
    100% { transform: scale(1) rotate(0); }
  }
  @media (prefers-reduced-motion: reduce) { .stars .star.pop { animation: none; } }
`

function shuffle(items) {
  const copy = [ ...items ]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ copy[i], copy[j] ] = [ copy[j], copy[i] ]
  }
  return copy
}

/**
 * PictureQuizActivity - shows a picture; the learner picks the letter the word starts with.
 */
class PictureQuizActivity extends HTMLElement {
  #events = new EventManager(document)
  #loc = null
  #speech = null
  #round = []
  #index = 0
  #score = 0
  #choices = []
  #answered = null // final chosen letter once the question is finished
  #wrongPicks = new Set() // letters already tried wrongly on this question
  #justEarned = false // true right after a correct answer, to animate the new star

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.#loc = singletons.localizationManager
    this.#speech = singletons.speechSynthesizerManager
    this.#startRound()
    this.#events.on(EventType.LANGUAGE_CHANGED, () => this.render())
  }

  disconnectedCallback() {
    this.#events.dispose()
  }

  #startRound() {
    this.#round = shuffle(pictureWords).slice(0, ROUND_LENGTH)
    this.#index = 0
    this.#score = 0
    this.#justEarned = false
    this.#prepareQuestion()
    this.render()
  }

  #prepareQuestion() {
    const correct = this.#round[this.#index].startsWith
    const distractors = shuffle(
      alphabet.filter(l => l.letter !== correct && !NON_INITIAL_LETTERS.includes(l.letter))
    ).slice(0, CHOICES - 1)
    const correctEntry = alphabet.find(l => l.letter === correct)
    this.#choices = shuffle([ correctEntry, ...distractors ])
    this.#answered = null
    this.#wrongPicks = new Set()
  }

  #answer(letter) {
    if (this.#answered || this.#wrongPicks.has(letter)) { return }

    if (letter === this.#round[this.#index].startsWith) {
      this.#answered = letter
      this.#score++
      this.#justEarned = true
      singletons.scoreManager.addStars(1)
      singletons.progressManager.recordQuestion(true)
    } else {
      this.#wrongPicks.add(letter)
      if (this.#wrongPicks.size < MAX_ATTEMPTS) {
        // Another chance: grey out the wrong pick, don't reveal the answer or say the word.
        this.render()
        return
      }
      this.#answered = letter // out of attempts: reveal the answer
      singletons.progressManager.recordQuestion(false)
    }

    this.render()
    this.#speech.speak(this.#round[this.#index].word, LEARNING_LANGUAGE)
    if (this.#justEarned) {
      singletons.sfxManager.playStar()
      this.#celebrate()
    }
  }

  /**
   * Star celebration: a big star pops out of the correct card and flies into the star bar,
   * while sparkles burst outward. Uses fixed-position elements removed when they finish.
   */
  #celebrate() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { return }
    const root = this.shadowRoot
    const source = root.querySelector('.choice.correct')?.getBoundingClientRect()
    const target = root.querySelector('.star.pop')?.getBoundingClientRect()
    if (!source || !target) { return }

    const sx = source.left + source.width / 2
    const sy = source.top + source.height / 2
    const make = (text, size) => {
      const el = document.createElement('span')
      el.textContent = text
      el.style.cssText = `position:fixed;left:${sx}px;top:${sy}px;font-size:${size}px;` +
        'pointer-events:none;z-index:50;transform:translate(-50%,-50%);will-change:transform,opacity;'
      root.appendChild(el)
      return el
    }

    // Big star: pop in place, then fly to the bar slot
    const dx = target.left + target.width / 2 - sx
    const dy = target.top + target.height / 2 - sy
    const big = make('⭐', 96)
    big.animate([
      { transform: 'translate(-50%,-50%) scale(0.2) rotate(-40deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.5) rotate(10deg)', opacity: 1, offset: 0.35 },
      { transform: 'translate(-50%,-50%) scale(1.2) rotate(0deg)', opacity: 1, offset: 0.55 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.25)`, opacity: 0.9 },
    ], { duration: 1100, easing: 'ease-in-out' }).onfinish = () => big.remove()

    // Sparkles radiating outward
    const sparkles = [ '✨', '⭐', '✨', '🌟' ]
    const count = 14
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4
      const dist = 90 + Math.random() * 90
      const spark = make(sparkles[i % sparkles.length], 18 + Math.random() * 16)
      spark.animate([
        { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(1.2)`, opacity: 0 },
      ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', delay: 80 })
        .onfinish = () => spark.remove()
    }
  }

  #next() {
    this.#justEarned = false
    this.#index++
    if (this.#index < this.#round.length) {
      this.#prepareQuestion()
    }
    this.render()
  }

  render() {
    const t = (key, params) => this.#loc.t(key, params)
    const finished = this.#index >= this.#round.length

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <h1>${t('pictureQuiz.title')}</h1>
      ${finished ? this.#resultsHtml(t) : this.#questionHtml(t)}
    `

    this.shadowRoot.querySelectorAll('.choice').forEach(btn => {
      btn.addEventListener('click', () => this.#answer(btn.dataset.letter))
    })
    this.shadowRoot.querySelector('.listen')?.addEventListener('click', () => {
      this.#speech.speak(this.#round[this.#index].word, LEARNING_LANGUAGE)
    })
    this.shadowRoot.querySelector('.next')?.addEventListener('click', () => this.#next())
    this.shadowRoot.querySelector('.again')?.addEventListener('click', () => this.#startRound())

    const back = document.createElement('app-button')
    back.setOptions({
      content: '←',
      label: t('buttons.backToMenu'),
      position: 'top-left',
      clickHandler: () => this.#events.dispatch(EventType.NAVIGATE, { screen: 'menu' }),
    })
    this.shadowRoot.appendChild(back)
  }

  #questionHtml(t) {
    const item = this.#round[this.#index]
    const picture = item.imageSrc ? `<img src="${item.imageSrc}" alt="${item.en}">` : item.image
    const answered = this.#answered !== null
    const isCorrect = this.#answered === item.startsWith
    const last = this.#index === this.#round.length - 1

    const retrying = !answered && this.#wrongPicks.size > 0
    let feedback = ''
    if (answered) {
      const word = `<span class="ug" lang="ug">${item.word}</span> (${item.latin})`
      feedback = isCorrect ?
        `${t('pictureQuiz.correct')} ${word}` :
        `${t('pictureQuiz.wrong', { letter: item.startsWith })} ${word}`
    } else if (retrying) {
      feedback = t('pictureQuiz.tryAgain')
    }

    return `
      <p class="progress">${t('pictureQuiz.progress', { current: this.#index + 1, total: this.#round.length })}</p>
      <div class="stars" role="img" aria-label="${t('pictureQuiz.starsEarned', { count: this.#score })}">
        ${this.#round.map((_, i) => {
          const earned = i < this.#score
          const pop = this.#justEarned && i === this.#score - 1
          return `<span class="star ${earned ? 'earned' : ''} ${pop ? 'pop' : ''}">⭐</span>`
        }).join('')}
      </div>
      <div class="card">
        <div class="picture" role="img" aria-label="${item.en}">${picture}</div>
        <p class="english">${item.en}</p>
        <button class="listen">🔊 ${t('pictureQuiz.listen')}</button>
        <p class="status ${answered ? (isCorrect ? 'ok' : 'bad') : (retrying ? 'bad' : '')}">${feedback || t('pictureQuiz.question')}</p>
        <div class="next-row ${answered ? '' : 'reserved'}">
          <button class="primary next" ${answered ? '' : 'tabindex="-1" aria-hidden="true"'}>${last ? t('pictureQuiz.finish') : t('pictureQuiz.next')}</button>
        </div>
      </div>
      <div class="choices">
        ${this.#choices.map(c => {
          let state = ''
          if (answered && c.letter === item.startsWith) { state = 'correct' } else if (this.#wrongPicks.has(c.letter)) { state = 'wrong' }
          return `
            <button class="choice ${state}" data-letter="${c.letter}" ${answered || this.#wrongPicks.has(c.letter) ? 'disabled' : ''}>
              <span class="letter" lang="ug">${c.letter}</span>
              <span class="latin">${c.latin}</span>
            </button>`
        }).join('')}
      </div>
    `
  }

  /** Today's goal progress, shown on the results card. */
  #todayHtml(t) {
    const today = singletons.progressManager.getToday()
    const streak = singletons.progressManager.getStreak()
    return `
      <div class="today ${today.goalMet ? 'met' : ''}">
        <div class="today-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${today.goal}" aria-valuenow="${Math.min(today.stars, today.goal)}">
          <div class="today-fill" style="width:${today.fraction * 100}%"></div>
        </div>
        <p class="today-text">
          ${today.goalMet ? `🎉 ${t('progress.goalReached')}` : t('progress.todayStars', { done: today.stars, goal: today.goal })}
          ${streak > 0 ? ` · 🔥 ${t('progress.streak', { count: streak })}` : ''}
        </p>
      </div>
    `
  }

  #resultsHtml(t) {
    return `
      <div class="card">
        <p class="score">${this.#score} / ${this.#round.length}</p>
        <div class="results-stars" role="img" aria-label="${t('pictureQuiz.starsEarned', { count: this.#score })}">${'⭐'.repeat(this.#score) || '☆'}</div>
        <p class="english">${t('pictureQuiz.totalStars', { count: singletons.scoreManager.getTotalStars() })}</p>
        ${this.#todayHtml(t)}
        <p class="question">${t('pictureQuiz.result', { score: this.#score, total: this.#round.length })}</p>
        <button class="primary again">${t('buttons.playAgain')}</button>
      </div>
    `
  }
}

customElements.define('picture-quiz-activity', PictureQuizActivity)

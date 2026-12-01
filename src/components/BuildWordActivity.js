import { singletons } from '../classes/Singletons.js'
import { celebrateStar } from '../classes/StarEffect.js'
import { EventType } from '../config/EventType.js'
import { LEARNING_LANGUAGE } from '../config/languages.js'
import { buildWords } from '../config/languageData/buildWord/buildWords.js'
import { EventManager } from '../managers/EventManager.js'

const ROUND_LENGTH = 8 // words per round
const MAX_ATTEMPTS = 2 // full tries per word before the answer is revealed

const STYLES = `
  *, *::before, *::after { box-sizing: border-box; }
  :host {
    /* Letter box size: up to 3.4rem, shrinking on narrow screens so a 6-letter word fits one row */
    --box: clamp(2.4rem, 12.5vw, 3.4rem);
    position: relative; width: 100%; height: 100%; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center;
    padding: 5.5em 1.5em 2em;
    background: url(${import.meta.env.BASE_URL}background.jpg) center/cover fixed no-repeat, #ffffff;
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
  .listen {
    background: #f0fdfa; border: 2px solid #0f766e; color: #0f766e; border-radius: 999px;
    padding: 0.3em 1em; font: inherit; cursor: pointer; margin-top: 0.5em;
  }
  /* Result / hint line inside the card. Fixed height so the layout never jumps. */
  .status { margin: 0.6em 0 0.4em; min-height: 2.8em; display: flex; align-items: center; justify-content: center; color: #374151; font-weight: 600; }
  .status.ok { color: #15803d; }
  .status.bad { color: #b91c1c; }
  .status .ug { font-family: var(--font-uyghur, serif); direction: rtl; font-size: 1.4em; margin: 0 0.25em; }
  .next-row { min-height: 2.9em; }
  .next-row.reserved { visibility: hidden; }
  .primary {
    background: #0f766e; color: white; border: none; border-radius: 12px;
    padding: 0.75em 2em; font: inherit; font-weight: 600; cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }
  .primary:hover { background: #115e59; }

  /* Uyghur is written right to left, so slots and tiles flow from the right */
  .slots, .tiles {
    direction: rtl; display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem;
    max-width: 520px; width: 100%;
  }
  .slots { margin-top: 1em; }
  .tiles { margin-top: 1.25em; }
  .slot, .tile {
    min-width: var(--box); height: calc(var(--box) * 1.25); padding: 0 0.3em; border-radius: 14px;
    font-family: var(--font-uyghur, serif); font-size: calc(var(--box) * 0.65); line-height: 1;
    direction: rtl; cursor: pointer; touch-action: manipulation;
    display: flex; align-items: center; justify-content: center;
  }
  .slot {
    background: rgba(255, 255, 255, 0.85); border: 3px dashed #99f6e4; color: #0f766e;
  }
  .slot.filled { background: white; border: 3px solid #0f766e; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12); }
  .slot.locked { background: #dcfce7; border-color: #16a34a; color: #15803d; cursor: default; }
  .slot.ok { background: #dcfce7; border-color: #16a34a; color: #15803d; cursor: default; }
  .slot.revealed { background: #fef3c7; border-color: #f59e0b; color: #92400e; cursor: default; }
  .slot:disabled { cursor: default; }
  .tile {
    background: white; border: 3px solid #d1d5db; color: #0f766e;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15); transition: transform 0.15s ease;
  }
  .tile:not(:disabled):hover, .tile:not(:disabled):focus-visible { transform: translateY(-3px); border-color: #0f766e; outline: none; }
  /* A tile that has been placed keeps its spot (so the others don't move), but is invisible */
  .tile.used { visibility: hidden; }

  .stars { display: flex; gap: 0.15em; justify-content: center; flex-wrap: wrap; font-size: 1.6rem; margin: 0 0 0.75em; }
  .stars .star { filter: grayscale(1); opacity: 0.3; transition: all 0.3s ease; }
  .stars .star.earned { filter: none; opacity: 1; }
  .stars .star.pop { animation: pop 0.6s ease 0.9s backwards; filter: drop-shadow(0 0 8px #fbbf24); }
  @keyframes pop {
    0% { transform: scale(0.3) rotate(-30deg); }
    60% { transform: scale(1.8) rotate(15deg); }
    100% { transform: scale(1) rotate(0); }
  }
  @media (prefers-reduced-motion: reduce) { .stars .star.pop { animation: none; } }
  .score { font-size: 3em; margin: 0.5em 0; color: #0f766e; }
  .results-stars { font-size: 2.2rem; margin: 0.25em 0 0.5em; }
  .question { margin: 1em 0 0.5em; color: #374151; font-weight: 600; }
  .today { margin: 0.75em 0 0.25em; }
  .today-bar { height: 12px; border-radius: 999px; background: #e5e7eb; overflow: hidden; }
  .today-fill { height: 100%; border-radius: 999px; background: #f59e0b; transition: width 0.4s ease; }
  .today.met .today-fill { background: #16a34a; }
  .today-text { margin: 0.5em 0 0; font-size: 0.95em; color: #374151; font-weight: 600; }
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
 * BuildWordActivity - shows a picture; the learner taps scrambled letter tiles into the slots to
 * spell the word.
 *
 * Tapping a tile fills the next empty slot (starting from the right); tapping a placed letter
 * takes it back. When every slot is full the word is checked. A wrong try keeps the letters that
 * are in the right place (locked, green) and returns the rest to the pool, without revealing the
 * answer; after MAX_ATTEMPTS the word is shown. A correct word earns a star, on either try.
 */
class BuildWordActivity extends HTMLElement {
  #events = new EventManager(document)
  #loc = null
  #speech = null
  #round = []
  #index = 0
  #score = 0
  #tiles = [] // [{ id, text }] for the current word; id is the tile's position in word.tiles
  #poolOrder = [] // tile ids in the (scrambled) order shown in the pool
  #slots = [] // tile id placed in each slot, or null
  #locked = new Set() // slot indexes that are correct and fixed after a failed try
  #attempts = 0
  #retry = false // a try just failed and another is allowed
  #result = null // null | 'correct' | 'revealed'
  #justEarned = false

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

  get #word() {
    return this.#round[this.#index]
  }

  #startRound() {
    this.#round = shuffle(buildWords).slice(0, ROUND_LENGTH)
    this.#index = 0
    this.#score = 0
    this.#justEarned = false
    this.#prepareWord()
    this.render()
  }

  #prepareWord() {
    const word = this.#word
    this.#tiles = word.tiles.map((text, id) => ({ id, text }))
    // Scramble, but never show the tiles already in the right order
    let order = shuffle(this.#tiles.map(t => t.id))
    for (let i = 0; i < 5 && order.every((id, pos) => this.#tiles[id].text === word.tiles[pos]); i++) {
      order = shuffle(order)
    }
    this.#poolOrder = order
    this.#slots = Array(word.tiles.length).fill(null)
    this.#locked = new Set()
    this.#attempts = 0
    this.#retry = false
    this.#result = null
  }

  #place(id) {
    if (this.#result || this.#slots.includes(id)) { return }
    const slot = this.#slots.indexOf(null)
    if (slot === -1) { return }
    this.#slots[slot] = id
    this.#retry = false
    if (this.#slots.includes(null)) {
      this.render()
    } else {
      this.#check()
    }
  }

  #remove(slot) {
    if (this.#result || this.#locked.has(slot) || this.#slots[slot] === null) { return }
    this.#slots[slot] = null
    this.render()
  }

  #check() {
    const target = this.#word.tiles
    const right = this.#slots.map((id, i) => this.#tiles[id].text === target[i])

    if (right.every(Boolean)) {
      this.#result = 'correct'
      this.#score++
      this.#justEarned = true
      singletons.scoreManager.addStars(1)
      singletons.progressManager.recordQuestion(true)
      this.render()
      this.#speech.speak(this.#word.word, LEARNING_LANGUAGE)
      singletons.sfxManager.playStar()
      const root = this.shadowRoot
      celebrateStar(root, root.querySelector('.slots'), root.querySelector('.star.pop'))
      return
    }

    this.#attempts++
    if (this.#attempts >= MAX_ATTEMPTS) {
      // Out of tries: fill the slots with the right letters
      const available = this.#tiles.map(t => t.id)
      this.#slots = target.map(text => {
        const at = available.findIndex(id => this.#tiles[id].text === text)
        return available.splice(at, 1)[0]
      })
      this.#result = 'revealed'
      singletons.progressManager.recordQuestion(false)
      this.render()
      this.#speech.speak(this.#word.word, LEARNING_LANGUAGE)
      return
    }

    // Another chance: keep the right letters, send the wrong ones back (answer not revealed)
    right.forEach((ok, i) => {
      if (ok) {
        this.#locked.add(i)
      } else {
        this.#slots[i] = null
      }
    })
    this.#retry = true
    this.render()
  }

  #next() {
    this.#justEarned = false
    this.#index++
    if (this.#index < this.#round.length) {
      this.#prepareWord()
    }
    this.render()
  }

  render() {
    const t = (key, params) => this.#loc.t(key, params)
    const finished = this.#index >= this.#round.length

    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <h1>${t('buildWord.title')}</h1>
      ${finished ? this.#resultsHtml(t) : this.#questionHtml(t)}
    `

    this.shadowRoot.querySelectorAll('.tile').forEach(btn => {
      btn.addEventListener('click', () => this.#place(Number(btn.dataset.id)))
    })
    this.shadowRoot.querySelectorAll('.slot').forEach(btn => {
      btn.addEventListener('click', () => this.#remove(Number(btn.dataset.slot)))
    })
    this.shadowRoot.querySelector('.listen')?.addEventListener('click', () => {
      this.#speech.speak(this.#word.word, LEARNING_LANGUAGE)
    })
    this.shadowRoot.querySelector('.next')?.addEventListener('click', () => this.#next())
    this.shadowRoot.querySelector('.again')?.addEventListener('click', () => this.#startRound())

    const back = document.createElement('app-button')
    back.setOptions({
      content: '←',
      label: t('buttons.backToMenu'),
      position: 'top-left-physical',
      clickHandler: () => this.#events.dispatch(EventType.NAVIGATE, { screen: 'menu' }),
    })
    this.shadowRoot.appendChild(back)
  }

  #questionHtml(t) {
    const item = this.#word
    const picture = item.imageSrc ? `<img src="${item.imageSrc}" alt="${item.en}">` : item.image
    const done = this.#result !== null
    const last = this.#index === this.#round.length - 1
    const wordHtml = `<span class="ug" lang="ug">${item.word}</span> (${item.latin})`

    let status = t('buildWord.hint')
    let statusClass = ''
    if (this.#result === 'correct') {
      status = `${t('buildWord.correct')} ${wordHtml}`
      statusClass = 'ok'
    } else if (this.#result === 'revealed') {
      status = `${t('buildWord.revealed')} ${wordHtml}`
      statusClass = 'bad'
    } else if (this.#retry) {
      status = t('buildWord.tryAgain')
      statusClass = 'bad'
    }

    return `
      <p class="progress">${t('buildWord.progress', { current: this.#index + 1, total: this.#round.length })}</p>
      <div class="stars" role="img" aria-label="${t('buildWord.starsEarned', { count: this.#score })}">
        ${this.#round.map((_, i) => {
          const earned = i < this.#score
          const pop = this.#justEarned && i === this.#score - 1
          return `<span class="star ${earned ? 'earned' : ''} ${pop ? 'pop' : ''}">⭐</span>`
        }).join('')}
      </div>
      <div class="card">
        <div class="picture" role="img" aria-label="${item.en}">${picture}</div>
        <p class="english">${item.en}</p>
        <button class="listen">🔊 ${t('buildWord.listen')}</button>
        <p class="status ${statusClass}">${status}</p>
        <div class="next-row ${done ? '' : 'reserved'}">
          <button class="primary next" ${done ? '' : 'tabindex="-1" aria-hidden="true"'}>${last ? t('buildWord.finish') : t('buildWord.next')}</button>
        </div>
      </div>
      <div class="slots" lang="ug">
        ${this.#slots.map((id, i) => {
          const text = id === null ? '' : this.#tiles[id].text
          const cls = [
            text ? 'filled' : '',
            this.#locked.has(i) ? 'locked' : '',
            this.#result === 'correct' ? 'ok' : '',
            this.#result === 'revealed' ? 'revealed' : '',
          ].join(' ')
          return `<button class="slot ${cls}" data-slot="${i}" ${done || this.#locked.has(i) || !text ? 'disabled' : ''}>${text}</button>`
        }).join('')}
      </div>
      <div class="tiles" lang="ug">
        ${this.#poolOrder.map(id => {
          const used = this.#slots.includes(id)
          return `<button class="tile ${used ? 'used' : ''}" data-id="${id}" ${used || done ? 'disabled' : ''} ${used ? 'tabindex="-1" aria-hidden="true"' : ''}>${this.#tiles[id].text}</button>`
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
        <div class="results-stars" role="img" aria-label="${t('buildWord.starsEarned', { count: this.#score })}">${'⭐'.repeat(this.#score) || '☆'}</div>
        <p class="english">${t('buildWord.totalStars', { count: singletons.scoreManager.getTotalStars() })}</p>
        ${this.#todayHtml(t)}
        <p class="question">${t('buildWord.result', { score: this.#score, total: this.#round.length })}</p>
        <button class="primary again">${t('buttons.playAgain')}</button>
      </div>
    `
  }
}

customElements.define('build-word-activity', BuildWordActivity)

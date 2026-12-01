import { singletons } from '../classes/Singletons.js'
import { celebrateStar } from '../classes/StarEffect.js'
import { EventType } from '../config/EventType.js'
import { LEARNING_LANGUAGE } from '../config/languages.js'
import { books } from '../config/languageData/books/books.js'
import { EventManager } from '../managers/EventManager.js'

const STYLES = `
  *, *::before, *::after { box-sizing: border-box; }
  :host {
    position: relative; width: 100%; height: 100%; overflow-y: auto;
    display: flex; flex-direction: column; align-items: center;
    padding: 5.5em 1.5em 2em;
    background: url(${import.meta.env.BASE_URL}background.jpg) center/cover fixed no-repeat, #ffffff;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  h1 { margin: 0 0 0.25em; color: #0f766e; text-align: center; }
  h1[lang='ug'] { font-family: var(--font-uyghur, serif); direction: rtl; }
  .hint { text-align: center; color: #6b7280; margin: 0 0 1.25em; }
  .ug { font-family: var(--font-uyghur, serif); direction: rtl; }

  /* ---- Library ---- */
  .shelf {
    direction: rtl; /* Uyghur reads right to left: the first book is top-right */
    display: grid; gap: 1.25em; width: 100%; max-width: 900px;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }
  .book {
    direction: ltr; background: white; border: 2px solid transparent; border-radius: 20px;
    padding: 1em; text-align: center; cursor: pointer; font: inherit;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15); touch-action: manipulation;
    transition: transform 0.2s ease, border-color 0.2s ease;
  }
  .book:hover, .book:focus-visible { transform: translateY(-4px); border-color: #0f766e; outline: none; }
  .cover { font-size: 4rem; line-height: 1.1; }
  .cover img { max-width: 100%; max-height: 90px; object-fit: contain; }
  .btitle { display: block; font-family: var(--font-uyghur, serif); direction: rtl; font-size: 1.5rem; color: #0f766e; margin-top: 0.15em; }
  .bsub { display: block; color: #6b7280; font-size: 0.9em; }
  .meta { display: flex; gap: 0.5em; justify-content: center; flex-wrap: wrap; margin-top: 0.6em; }
  .tag { background: #f0fdfa; color: #0f766e; border-radius: 999px; padding: 0.15em 0.7em; font-size: 0.8em; font-weight: 600; }
  .tag.status { background: #fef3c7; color: #92400e; }
  .tag.status.done { background: #dcfce7; color: #15803d; }

  /* ---- Reader ---- */
  .progress { color: #6b7280; margin: 0 0 0.5em; }
  .dots { display: flex; gap: 0.4em; justify-content: center; flex-wrap: wrap; margin: 0 0 0.75em; direction: rtl; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: #d1d5db; }
  .dot.seen { background: #99f6e4; }
  .dot.current { background: #0f766e; transform: scale(1.35); }
  .today { color: #92400e; font-weight: 600; margin: 0 0 0.75em; text-align: center; }
  .today.met { color: #15803d; }
  .page-card {
    background: white; border-radius: 24px; padding: 0.75em 1.5em 1em; text-align: center;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.15); max-width: 560px; width: 100%; flex-shrink: 0;
  }
  .picture { font-size: clamp(5rem, 18vw, 8rem); line-height: 1.2; }
  .picture img { max-width: 100%; max-height: 220px; object-fit: contain; }
  .text { font-family: var(--font-uyghur, serif); direction: rtl; font-size: clamp(1.8rem, 6vw, 2.6rem); line-height: 1.6; color: #0f766e; margin: 0.25em 0; }
  .latin { color: #374151; font-weight: 600; margin: 0.15em 0; min-height: 1.4em; }
  .en { color: #6b7280; margin: 0.15em 0; min-height: 1.4em; }
  .listen {
    background: #f0fdfa; border: 2px solid #0f766e; color: #0f766e; border-radius: 999px;
    padding: 0.3em 1em; font: inherit; cursor: pointer; margin-top: 0.6em;
  }
  .chips { display: flex; gap: 0.6em; justify-content: center; margin: 1em 0 0.25em; }
  .chip {
    background: white; border: 2px solid #d1d5db; color: #374151; border-radius: 999px;
    padding: 0.25em 1em; font: inherit; cursor: pointer;
  }
  .chip[aria-pressed='true'] { background: #0f766e; border-color: #0f766e; color: white; }
  /* Books turn right to left, so Previous is on the right and Next on the left */
  .nav { direction: rtl; display: flex; justify-content: space-between; gap: 1em; max-width: 560px; width: 100%; margin-top: 1em; }
  .nav button { direction: ltr; min-width: 9em; }
  .primary {
    background: #0f766e; color: white; border: none; border-radius: 12px;
    padding: 0.75em 1.5em; font: inherit; font-weight: 600; cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }
  .primary:hover { background: #115e59; }
  .secondary {
    background: white; color: #0f766e; border: 2px solid #0f766e; border-radius: 12px;
    padding: 0.7em 1.5em; font: inherit; font-weight: 600; cursor: pointer;
  }
  .secondary:disabled { opacity: 0.4; cursor: default; }

  /* ---- Finished ---- */
  .party { font-size: 4rem; margin: 0.25em 0; }
  .done-title { margin: 0.25em 0; color: #374151; font-weight: 600; }
  .actions { display: flex; gap: 0.75em; justify-content: center; flex-wrap: wrap; margin-top: 1em; }
`

/**
 * BookReadingActivity - the reading library and the page-by-page reader.
 *
 * Three views in one screen: the library (a shelf of books), the reader (one picture and one
 * sentence per page, with optional Latin spelling and English meaning), and a finished card.
 * Progress per book is remembered, and each page read earns one star the first time that day.
 */
class BookReadingActivity extends HTMLElement {
  #events = new EventManager(document)
  #loc = null
  #speech = null
  #bookId = null // null = library
  #page = 0
  #finished = false // showing the "you finished" card

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.#loc = singletons.localizationManager
    this.#speech = singletons.speechSynthesizerManager
    // Opened on a particular book (from the library, or via the browser's Back/Forward)?
    const requested = this.params?.book
    if (requested && books.some(b => b.id === requested)) {
      this.#openBook(requested)
    } else {
      this.render()
    }
    this.#events.on(EventType.LANGUAGE_CHANGED, () => this.render())
  }

  disconnectedCallback() {
    window.speechSynthesis?.cancel()
    this.#events.dispose()
  }

  get #book() {
    return books.find(b => b.id === this.#bookId) ?? null
  }

  #openBook(id) {
    this.#bookId = id
    this.#finished = false
    const saved = singletons.readingManager.getBook(id).page
    this.#page = Math.min(saved, this.#book.pages.length - 1)
    this.render()
  }

  /** Back to the library. A history step, so the browser's Back button agrees with the screen. */
  #closeBook() {
    window.speechSynthesis?.cancel()
    this.#events.dispatch(EventType.NAVIGATE, { screen: 'books' })
  }

  /** Leaving a page forward counts as reading it: first time that day = one star. */
  #earnPageStar() {
    const key = `${this.#bookId}:${this.#page}`
    if (!singletons.progressManager.recordPageRead(key)) { return false }
    singletons.scoreManager.addStars(1)
    singletons.sfxManager.playChime()
    return true
  }

  #next() {
    const earned = this.#earnPageStar()
    const last = this.#page >= this.#book.pages.length - 1
    if (last) {
      singletons.readingManager.markFinished(this.#bookId)
      this.#finished = true
    } else {
      this.#page++
      singletons.readingManager.setPage(this.#bookId, this.#page)
    }
    window.speechSynthesis?.cancel()
    this.render()
    if (earned) {
      const root = this.shadowRoot
      celebrateStar(root, root.querySelector('.page-card'), root.querySelector('.today'))
    }
  }

  #previous() {
    if (this.#page === 0) { return }
    this.#page--
    singletons.readingManager.setPage(this.#bookId, this.#page)
    window.speechSynthesis?.cancel()
    this.render()
  }

  render() {
    const t = (key, params) => this.#loc.t(key, params)
    let body
    if (!this.#book) {
      body = this.#libraryHtml(t)
    } else if (this.#finished) {
      body = this.#finishedHtml(t)
    } else {
      body = this.#readerHtml(t)
    }

    this.shadowRoot.innerHTML = `<style>${STYLES}</style>${body}`
    this.#wire()

    const back = document.createElement('app-button')
    back.setOptions({
      content: '←',
      label: this.#book ? t('books.backToBooks') : t('buttons.backToMenu'),
      position: 'top-left-physical',
      clickHandler: () => {
        if (this.#book) {
          this.#closeBook()
        } else {
          this.#events.dispatch(EventType.NAVIGATE, { screen: 'menu' })
        }
      },
    })
    this.shadowRoot.appendChild(back)
  }

  #wire() {
    const root = this.shadowRoot
    root.querySelectorAll('.book').forEach(btn => {
      // A history step: the browser's Back button then returns to the library
      btn.addEventListener('click', () => {
        this.#events.dispatch(EventType.NAVIGATE, { screen: 'books', book: btn.dataset.id })
      })
    })
    root.querySelector('.next')?.addEventListener('click', () => this.#next())
    root.querySelector('.prev')?.addEventListener('click', () => this.#previous())
    root.querySelector('.listen')?.addEventListener('click', () => {
      this.#speech.speak(this.#book.pages[this.#page].text, LEARNING_LANGUAGE)
    })
    root.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const name = chip.dataset.pref
        singletons.readingManager.setPref(name, !singletons.readingManager.getPrefs()[name])
        this.render()
      })
    })
    root.querySelector('.again')?.addEventListener('click', () => {
      this.#finished = false
      this.#page = 0
      singletons.readingManager.setPage(this.#bookId, 0)
      this.render()
    })
    root.querySelector('.to-library')?.addEventListener('click', () => this.#closeBook())
  }

  #todayHtml(t) {
    const today = singletons.progressManager.getToday()
    return `<p class="today ${today.goalMet ? 'met' : ''}">${today.goalMet ?
      `🎉 ${t('progress.goalReached')}` :
      `⭐ ${t('progress.todayStars', { done: today.stars, goal: today.goal })}`}</p>`
  }

  #libraryHtml(t) {
    return `
      <h1>${t('books.title')}</h1>
      <p class="hint">${t('books.libraryHint')}</p>
      <div class="shelf">
        ${books.map(book => {
          const state = singletons.readingManager.getBook(book.id)
          const cover = book.coverSrc ? `<img src="${book.coverSrc}" alt="">` : book.cover
          let status = t('books.statusNew')
          let statusClass = ''
          if (state.page > 0) {
            status = t('books.statusContinue', { page: state.page + 1, total: book.pages.length })
          } else if (state.finished) {
            status = t('books.statusDone')
            statusClass = 'done'
          }
          return `
            <button class="book" data-id="${book.id}">
              <div class="cover" aria-hidden="true">${cover}</div>
              <span class="btitle" lang="ug">${book.title}</span>
              <span class="bsub">${book.latinTitle} · ${book.titleEn}</span>
              <div class="meta">
                <span class="tag">${t('books.level', { level: book.level })}</span>
                <span class="tag">${t('books.pages', { count: book.pages.length })}</span>
                <span class="tag status ${statusClass}">${status}</span>
              </div>
            </button>`
        }).join('')}
      </div>
    `
  }

  #readerHtml(t) {
    const book = this.#book
    const page = book.pages[this.#page]
    const prefs = singletons.readingManager.getPrefs()
    const last = this.#page === book.pages.length - 1
    const picture = page.imageSrc ? `<img src="${page.imageSrc}" alt="${page.en}">` : page.image

    return `
      <h1 lang="ug">${book.title}</h1>
      <p class="progress">${t('books.page', { current: this.#page + 1, total: book.pages.length })}</p>
      <div class="dots" aria-hidden="true">
        ${book.pages.map((_, i) => `<span class="dot ${i === this.#page ? 'current' : (i < this.#page ? 'seen' : '')}"></span>`).join('')}
      </div>
      ${this.#todayHtml(t)}
      <div class="page-card">
        <div class="picture" role="img" aria-label="${page.en}">${picture}</div>
        <p class="text" lang="ug">${page.text}</p>
        <p class="latin">${prefs.latin ? page.latin : ''}</p>
        <p class="en">${prefs.english ? page.en : ''}</p>
        <button class="listen">🔊 ${t('books.readToMe')}</button>
        <div class="chips">
          <button class="chip" data-pref="latin" aria-pressed="${prefs.latin}">${t('books.showLatin')}</button>
          <button class="chip" data-pref="english" aria-pressed="${prefs.english}">${t('books.showEnglish')}</button>
        </div>
      </div>
      <div class="nav">
        <button class="secondary prev" ${this.#page === 0 ? 'disabled' : ''}>→ ${t('books.previous')}</button>
        <button class="primary next">${last ? t('books.finish') : `${t('books.next')} ←`}</button>
      </div>
    `
  }

  #finishedHtml(t) {
    const book = this.#book
    return `
      <h1 lang="ug">${book.title}</h1>
      ${this.#todayHtml(t)}
      <div class="page-card">
        <div class="party" aria-hidden="true">🎉</div>
        <p class="done-title">${t('books.finishedMessage')}</p>
        <div class="actions">
          <button class="secondary again">${t('books.readAgain')}</button>
          <button class="primary to-library">${t('books.backToBooks')}</button>
        </div>
      </div>
    `
  }
}

customElements.define('book-reading-activity', BookReadingActivity)

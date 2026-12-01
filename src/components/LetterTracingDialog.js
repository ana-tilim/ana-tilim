const STYLES = `
  :host { display: contents; }
  .overlay {
    position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center;
    background: rgba(0, 0, 0, 0.5); padding: 1em;
  }
  .dialog {
    background: white; border-radius: 20px; padding: 1em; width: min(420px, 100%);
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35); text-align: center;
    font-family: var(--font-ui, system-ui, sans-serif);
  }
  h2 { margin: 0 0 0.1em; color: #0f766e; font-size: 1.1em; }
  .sub { margin: 0 0 0.6em; color: #6b7280; font-size: 0.9em; }
  .board {
    position: relative; width: 100%; aspect-ratio: 1; border-radius: 14px; overflow: hidden;
    background: #fffbeb; border: 2px dashed #fbbf24;
  }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
  canvas.guide { pointer-events: none; }
  .result { min-height: 3.2em; margin: 0.6em 0 0; font-weight: 600; color: #374151; }
  .result .stars { display: block; font-size: 1.6em; letter-spacing: 0.1em; }
  .actions { display: flex; gap: 0.6em; justify-content: center; margin-top: 0.4em; }
  button {
    font: inherit; padding: 0.5em 1.1em; border: none; border-radius: 999px; cursor: pointer;
    background: #e5e7eb; color: #374151; touch-action: manipulation;
  }
  button.primary { background: #0f766e; color: white; }
  button:hover { filter: brightness(0.95); }
`

// Scoring resolution and thresholds (score = coverage * precision, both 0..1)
const SCORE_SIZE = 128
const STAR_THRESHOLDS = [0.2, 0.4, 0.6]

/**
 * LetterTracingDialog - modal popup with a faint guide letter to trace with finger or mouse.
 * "Check" scores the tracing (0-3 stars). Usage:
 *   LetterTracingDialog.open({ letter, latin, title, hint, clearLabel, closeLabel, checkLabel,
 *                              scoreLabels: { retry, ok, good, great }, onScore(stars), onClose })
 */
export class LetterTracingDialog extends HTMLElement {
  #opts = {}
  #guide = null
  #canvas = null
  #ctx = null
  #strokes = [] // arrays of {x, y} in 0..1 coordinates so they survive resizes and any scoring resolution
  #drawing = false
  #resizeObserver = null
  #onKey = e => { if (e.key === 'Escape') { this.close() } }

  static open(opts) {
    document.querySelector('letter-tracing-dialog')?.close()
    const el = document.createElement('letter-tracing-dialog')
    el.#opts = opts
    document.body.appendChild(el)
    return el
  }

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    const { letter, latin, title, hint, clearLabel, closeLabel, checkLabel } = this.#opts
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <div class="overlay" role="dialog" aria-modal="true" aria-label="${title ?? ''}">
        <div class="dialog">
          <h2>${title ?? ''} <span lang="ug">${letter}</span> · ${latin}</h2>
          <p class="sub">${hint ?? ''}</p>
          <div class="board"><canvas class="guide"></canvas><canvas class="ink"></canvas></div>
          <p class="result" aria-live="polite"></p>
          <div class="actions">
            <button class="clear" type="button">${clearLabel ?? 'Clear'}</button>
            <button class="check primary" type="button">${checkLabel ?? 'Check'}</button>
            <button class="close" type="button">${closeLabel ?? 'Close'}</button>
          </div>
        </div>
      </div>
    `
    this.#guide = this.shadowRoot.querySelector('canvas.guide')
    this.#canvas = this.shadowRoot.querySelector('canvas.ink')
    this.#ctx = this.#canvas.getContext('2d')
    this.shadowRoot.querySelector('.clear').addEventListener('click', () => this.#clear())
    this.shadowRoot.querySelector('.check').addEventListener('click', () => this.#check())
    this.shadowRoot.querySelector('.close').addEventListener('click', () => this.close())
    const overlay = this.shadowRoot.querySelector('.overlay')
    overlay.addEventListener('pointerdown', e => { if (e.target === overlay) { this.close() } })

    const c = this.#canvas
    c.addEventListener('pointerdown', e => this.#start(e))
    c.addEventListener('pointermove', e => this.#move(e))
    c.addEventListener('pointerup', () => this.#end())
    c.addEventListener('pointercancel', () => this.#end())
    document.addEventListener('keydown', this.#onKey)

    this.shadowRoot.querySelector('.check').focus()
    requestAnimationFrame(() => this.#layout())
    this.#resizeObserver = new ResizeObserver(() => this.#layout())
    this.#resizeObserver.observe(this.#canvas)
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this.#onKey)
    this.#resizeObserver?.disconnect()
  }

  close() {
    if (!this.isConnected) { return }
    this.remove()
    this.#opts.onClose?.()
  }

  #clear() {
    this.#strokes = []
    this.#redrawInk()
    this.shadowRoot.querySelector('.result').textContent = ''
  }

  /** Draws the guide letter, centered, onto a square canvas context of the given size. */
  #drawLetter(ctx, size, { fill, stroke, strokeWidth } = {}) {
    const family = getComputedStyle(this).getPropertyValue('--font-uyghur') || 'serif'
    ctx.font = `${size * 0.7}px ${family}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.direction = 'rtl'
    if (stroke) {
      ctx.lineWidth = strokeWidth
      ctx.lineJoin = 'round'
      ctx.strokeStyle = stroke
      ctx.strokeText(this.#opts.letter, size / 2, size / 2)
    }
    if (fill) {
      ctx.fillStyle = fill
      ctx.fillText(this.#opts.letter, size / 2, size / 2)
    }
  }

  #drawStrokes(ctx, size, lineWidth) {
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#f59e0b'
    for (const stroke of this.#strokes) {
      ctx.beginPath()
      stroke.forEach((p, i) => {
        const x = p.x * size
        const y = p.y * size
        if (i === 0) { ctx.moveTo(x, y) }
        // A lone tap becomes a dot
        ctx.lineTo(i === 0 && stroke.length === 1 ? x + 0.01 : x, y)
      })
      ctx.stroke()
    }
  }

  #redrawInk() {
    const size = this.#canvas.getBoundingClientRect().width
    this.#ctx.clearRect(0, 0, size, size)
    this.#drawStrokes(this.#ctx, size, Math.max(8, size * 0.035))
  }

  /** Sizes both canvases for device pixel ratio, then redraws the guide and any strokes. */
  #layout() {
    const size = this.#canvas.getBoundingClientRect().width
    if (!size) { return }
    const dpr = window.devicePixelRatio || 1
    for (const c of [this.#guide, this.#canvas]) {
      c.width = Math.round(size * dpr)
      c.height = Math.round(size * dpr)
    }
    const g = this.#guide.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.#drawLetter(g, size, { fill: 'rgba(15, 118, 110, 0.18)' })
    this.#ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.#redrawInk()
  }

  /**
   * Scores at low resolution. coverage = share of the letter's area the pen passed near;
   * precision = share of the pen line that stayed on/near the letter. Score = their product.
   */
  #score() {
    const N = SCORE_SIZE
    const make = () => {
      const c = document.createElement('canvas')
      c.width = N
      c.height = N
      return c.getContext('2d', { willReadFrequently: true })
    }
    const pixels = ctx => ctx.getImageData(0, 0, N, N).data

    const maskCtx = make()
    this.#drawLetter(maskCtx, N, { fill: '#000' })
    const nearCtx = make() // letter plus a forgiving margin
    this.#drawLetter(nearCtx, N, { fill: '#000', stroke: '#000', strokeWidth: N * 0.08 })
    const thickCtx = make() // fat pen: counts letter area as covered
    this.#drawStrokes(thickCtx, N, N * 0.1)
    const thinCtx = make() // thin pen: measures where the line actually went
    this.#drawStrokes(thinCtx, N, N * 0.02)

    const mask = pixels(maskCtx)
    const near = pixels(nearCtx)
    const thick = pixels(thickCtx)
    const thin = pixels(thinCtx)
    let maskPx = 0, covered = 0, inkPx = 0, inkOn = 0
    for (let i = 3; i < mask.length; i += 4) {
      if (mask[i] > 100) {
        maskPx++
        if (thick[i] > 100) { covered++ }
      }
      if (thin[i] > 100) {
        inkPx++
        if (near[i] > 100) { inkOn++ }
      }
    }
    if (!maskPx || !inkPx) { return 0 }
    return (covered / maskPx) * (inkOn / inkPx)
  }

  #check() {
    const t = this.#opts.scoreLabels ?? {}
    const score = this.#score()
    const stars = STAR_THRESHOLDS.filter(min => score >= min).length
    const msg = [t.retry, t.ok, t.good, t.great][stars] ?? ''
    this.shadowRoot.querySelector('.result').innerHTML =
      `<span class="stars" aria-hidden="true">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>${msg}`
    if (stars >= 2) { this.#opts.onScore?.(stars) }
  }

  #point(e) {
    const rect = this.#canvas.getBoundingClientRect()
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }
  }

  #start(e) {
    this.#drawing = true
    this.#canvas.setPointerCapture(e.pointerId)
    this.#strokes.push([this.#point(e)])
    this.#redrawInk()
  }

  #move(e) {
    if (!this.#drawing) { return }
    this.#strokes.at(-1).push(this.#point(e))
    this.#redrawInk()
  }

  #end() {
    this.#drawing = false
  }
}

customElements.define('letter-tracing-dialog', LetterTracingDialog)

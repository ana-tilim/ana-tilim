const STYLES = `
  :host { position: absolute; z-index: 11; display: block; }
  :host([position='top-left']) { top: 20px; inset-inline-start: 20px; }
  :host([position='top-left-physical']) { top: 20px; left: 20px; }
  :host([position='top-right']) { top: 20px; inset-inline-end: 20px; }
  :host([position='bottom-left']) { bottom: 20px; inset-inline-start: 20px; }
  :host([position='bottom-right']) { bottom: 20px; inset-inline-end: 20px; }
  button {
    background: white; border: none; border-radius: 50%;
    width: 50px; height: 50px; font-size: 1.5em; cursor: pointer;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    touch-action: manipulation;
    display: flex; align-items: center; justify-content: center;
    padding: 0; line-height: 1; transition: transform 0.2s ease;
  }
  button:hover { transform: scale(1.1); }
  button:active { transform: scale(0.98); }
`

/**
 * AppButton - round floating icon button.
 * Configure with setOptions({ content, label, position, clickHandler }).
 * position: top-left (default) | top-right | bottom-left | bottom-right.
 * Positions are logical (inline-start/end), so they flip automatically in RTL.
 * top-left-physical always sits at the screen's left edge, even in RTL.
 */
class AppButton extends HTMLElement {
  #content = ''
  #label = ''
  #clickHandler = () => {}

  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    if (!this.hasAttribute('position')) {
      this.setAttribute('position', 'top-left')
    }
    this.shadowRoot.innerHTML = `
      <style>${STYLES}</style>
      <button aria-label="${this.#label}">${this.#content}</button>
    `
    this.shadowRoot.querySelector('button').addEventListener('click', this.#clickHandler)
  }

  setOptions({ content, label, position, clickHandler } = {}) {
    if (content !== undefined) { this.#content = content }
    if (label !== undefined) { this.#label = label }
    if (position !== undefined) { this.setAttribute('position', position) }
    if (clickHandler !== undefined) { this.#clickHandler = clickHandler }
    return this
  }
}

customElements.define('app-button', AppButton)

/**
 * Star celebration: a big star pops out of `sourceEl` and flies to `targetEl` (the new slot in the
 * star bar) while sparkles burst outward. The pieces are fixed-position elements appended to
 * `root` and removed when their animations finish. Does nothing for users who prefer reduced
 * motion, or if either element is missing.
 *
 * @param {ShadowRoot|HTMLElement} root - where to append the animated elements
 * @param {Element|null} sourceEl - where the star appears (e.g. the correct answer)
 * @param {Element|null} targetEl - where it lands (the earned star in the bar)
 */
export function celebrateStar(root, sourceEl, targetEl) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { return }
  const source = sourceEl?.getBoundingClientRect()
  const target = targetEl?.getBoundingClientRect()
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

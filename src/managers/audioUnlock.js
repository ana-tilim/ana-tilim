/**
 * iOS/iPadOS Safari keeps Web Audio suspended until it is started inside a user gesture, and an
 * AudioContext created later (e.g. after awaiting a fetch) stays silent. This makes both audio
 * managers create/resume their contexts on the first touch, and again after the app was
 * backgrounded (iOS leaves contexts "suspended"/"interrupted").
 */
export function installAudioUnlock(managers) {
  // Play through the speaker even when the iPad's side switch is set to silent (Safari 16.4+)
  try {
    if (navigator.audioSession) { navigator.audioSession.type = 'playback' }
  } catch { /* unsupported */ }

  const unlock = () => managers.forEach(m => m.unlock?.())
  const once = [ 'pointerdown', 'touchend', 'click', 'keydown' ]
  const onFirstGesture = () => {
    unlock()
    once.forEach(type => document.removeEventListener(type, onFirstGesture, true))
  }
  once.forEach(type => document.addEventListener(type, onFirstGesture, true))

  // After switching apps / locking the screen, wake the contexts on the next touch
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { unlock() }
  })
  document.addEventListener('pointerdown', unlock, true)
}

/** Creates (if needed) and resumes a context, playing one silent sample to fully unlock iOS. */
export function unlockContext(ctx) {
  if (ctx.state !== 'running') { ctx.resume?.() }
  try {
    const src = ctx.createBufferSource()
    src.buffer = ctx.createBuffer(1, 1, 22050)
    src.connect(ctx.destination)
    src.start(0)
  } catch { /* ignore */ }
}

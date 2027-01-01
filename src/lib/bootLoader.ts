/** The loading screen written into index.html (car, gears and road). */
const SWITCHED_AT = 'gms.lang.switchedAt'
/** A language change shows it at least this long, so it does not just flicker. */
const MIN_SWITCH_MS = 700
const FADE_MS = 250

const loader = () => document.getElementById('boot-loader')

/** Covers the page at once; the reload that follows opens on the same screen. */
export function showBootLoader(): Promise<void> {
  loader()?.classList.remove('bl-off', 'bl-hide')
  try {
    window.sessionStorage.setItem(SWITCHED_AT, String(Date.now()))
  } catch {
    // Without storage it is simply shown for as long as loading takes.
  }
  // Resolves once it has been painted (or shortly after, in a hidden tab).
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    window.setTimeout(resolve, 150)
  })
}

/** Called when the app has drawn its first screen. */
export function hideBootLoader(): void {
  let wait = 0
  try {
    const switchedAt = Number(window.sessionStorage.getItem(SWITCHED_AT))
    window.sessionStorage.removeItem(SWITCHED_AT)
    if (switchedAt) wait = Math.min(MIN_SWITCH_MS, Math.max(0, MIN_SWITCH_MS - (Date.now() - switchedAt)))
  } catch {
    // Hide straight away.
  }
  window.setTimeout(() => {
    loader()?.classList.add('bl-hide')
    window.setTimeout(() => loader()?.classList.add('bl-off'), FADE_MS)
  }, wait)
}

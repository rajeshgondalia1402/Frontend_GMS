/**
 * Meta (Facebook / Instagram) Pixel, so ads can be measured and optimised for
 * real registrations instead of clicks.
 *
 * Off unless `VITE_META_PIXEL_ID` is set at build time: with no id this module
 * loads nothing and every call is a no-op.
 *
 * Scope is deliberately narrow:
 *  - page views are sent only for the public website and the auth screens,
 *    never for `/app/*` or `/admin/*`, whose URLs carry customer and job ids;
 *  - Meta's automatic event collection (`autoConfig`) is switched off, so the
 *    script does not read buttons or form fields on any page;
 *  - the only custom events are the ones this app sends on purpose
 *    (`CompleteRegistration`, `Contact`), with no personal data in them.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: Fbq
  loaded: boolean
  version: string
}

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
  }
}

const PIXEL_ID = (import.meta.env.VITE_META_PIXEL_ID ?? '').trim()

/** Paths whose page views are never sent to Meta. */
const PRIVATE_PREFIXES = ['/app', '/admin', '/plans']

let started = false
let lastTrackedPath: string | null = null

export const metaPixelEnabled = (): boolean => /^\d{6,20}$/.test(PIXEL_ID)

/** Loads Meta's script once (the standard snippet, without document.write). */
export function initMetaPixel(): void {
  if (started || !metaPixelEnabled() || typeof window === 'undefined') return
  started = true

  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args)
      else fbq.queue.push(args)
    } as Fbq
    fbq.queue = []
    fbq.push = fbq
    fbq.loaded = true
    fbq.version = '2.0'
    window.fbq = fbq
    if (!window._fbq) window._fbq = fbq

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(script)
  }

  window.fbq?.('set', 'autoConfig', false, PIXEL_ID)
  window.fbq?.('init', PIXEL_ID)
}

const isPrivatePath = (pathname: string) =>
  PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

/** One PageView per public path, however often the router re-renders it. */
export function trackPageView(pathname: string): void {
  if (!metaPixelEnabled() || isPrivatePath(pathname)) return
  initMetaPixel()
  if (pathname === lastTrackedPath) return
  lastTrackedPath = pathname
  window.fbq?.('track', 'PageView')
}

/** A standard Meta event. Never pass personal data (names, numbers, emails). */
export function trackMetaEvent(name: 'CompleteRegistration' | 'Contact', params?: Record<string, string | number | boolean>): void {
  if (!metaPixelEnabled()) return
  initMetaPixel()
  window.fbq?.('track', name, params ?? {})
}

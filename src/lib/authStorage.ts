import type { AuthSession } from '@/types/auth'

/**
 * Persists the login session (token + expiry + profile) in localStorage so a
 * page refresh keeps the user signed in until the token expires.
 */
export const AUTH_STORAGE_KEY = 'gms.auth.session'

function isValidSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false
  const s = value as Partial<AuthSession>
  return (
    typeof s.token === 'string' &&
    s.token.length > 0 &&
    typeof s.expiresAt === 'string' &&
    !Number.isNaN(Date.parse(s.expiresAt)) &&
    !!s.user &&
    typeof s.user.ownerName === 'string'
  )
}

/** Milliseconds left before the token expires (0 once it has). */
export function millisecondsUntilExpiry(expiresAt: string): number {
  const expiry = Date.parse(expiresAt)
  if (Number.isNaN(expiry)) return 0
  return Math.max(0, expiry - Date.now())
}

export function isSessionExpired(session: { expiresAt: string }): boolean {
  return millisecondsUntilExpiry(session.expiresAt) <= 0
}

/**
 * An admin looking into a garage panel keeps that session in this tab only
 * (sessionStorage): it never replaces a garage's own login in the same browser,
 * two garages can be open in two tabs, and closing the tab ends it.
 */
function adminViewStore(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

function readFrom(store: Storage | null): AuthSession | null {
  if (!store) return null
  try {
    const raw = store.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (!isValidSession(parsed) || isSessionExpired(parsed)) {
      store.removeItem(AUTH_STORAGE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

/** Reads the stored session, discarding anything malformed or already expired. */
export function loadSession(): AuthSession | null {
  // This tab's admin view, when there is one, wins over the browser's login.
  return readFrom(adminViewStore()) ?? readFrom(localStorage)
}

/** True while this tab shows a garage panel opened by an admin. */
export function isAdminViewTab(): boolean {
  return readFrom(adminViewStore()) !== null
}

export function saveSession(session: AuthSession): void {
  try {
    const view = adminViewStore()
    if (session.viewedByAdmin || (view && view.getItem(AUTH_STORAGE_KEY))) {
      view?.setItem(AUTH_STORAGE_KEY, JSON.stringify({ ...session, viewedByAdmin: true }))
      return
    }
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  } catch {
    /* storage full or blocked (private mode) — session stays in memory only */
  }
}

export function clearSession(): void {
  try {
    const view = adminViewStore()
    // Ending an admin view leaves the browser's own garage login alone.
    if (view && view.getItem(AUTH_STORAGE_KEY)) {
      view.removeItem(AUTH_STORAGE_KEY)
      return
    }
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

/** Bearer token for API calls, or `null` when signed out / expired. */
export function getStoredToken(): string | null {
  return loadSession()?.token ?? null
}

import { useEffect, useState } from 'react'
import { DEFAULT_TRIAL_DAYS } from '@/lib/trial'
import { subscriptionService } from '@/services/subscriptionService'

/** The last answer, so a returning visitor sees the right number at once. */
const STORAGE_KEY = 'gms.trialDays'

const isDays = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0

function stored(): number {
  try {
    const value = Number(localStorage.getItem(STORAGE_KEY))
    return isDays(value) ? value : DEFAULT_TRIAL_DAYS
  } catch {
    return DEFAULT_TRIAL_DAYS
  }
}

/** One request per page load, shared by everything that quotes the trial. */
let request: Promise<number> | null = null

function loadTrialDays(): Promise<number> {
  request ??= subscriptionService
    .getTrialDays()
    .then((days) => {
      if (!isDays(days)) return stored()
      try {
        localStorage.setItem(STORAGE_KEY, String(days))
      } catch {
        // Private mode: it is simply asked for again next time.
      }
      return days
    })
    .catch(() => {
      request = null // offline or the API is down: the next page tries again
      return stored()
    })
  return request
}

/**
 * How many days free a garage registering now gets. Not how long a signed-in
 * garage's own trial runs: that is on its subscription (see getSubscriptionView).
 */
export function useTrialDays(): number {
  const [days, setDays] = useState(stored)

  useEffect(() => {
    let active = true
    void loadTrialDays().then((value) => {
      if (active) setDays(value)
    })
    return () => {
      active = false
    }
  }, [])

  return days
}

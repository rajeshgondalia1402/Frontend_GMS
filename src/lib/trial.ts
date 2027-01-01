/**
 * How the free trial's length is worded. The number itself is never written in a
 * page: it is the Free Trial plan's duration, set in Admin → Plans and read with
 * `useTrialDays`, so changing it there changes every page.
 */

/** Quoted only until the API has answered once (or when it cannot be reached). */
export const DEFAULT_TRIAL_DAYS = 7

/** `7` → `7 days`, `1` → `1 day`, `30` → `1 month`, `60` → `2 months`. */
export function trialLength(days: number): string {
  if (days % 30 === 0) return days === 30 ? '1 month' : `${days / 30} months`
  return days === 1 ? '1 day' : `${days} days`
}

/** `7` → `7-day free trial`. */
export function trialName(days: number): string {
  return `${days}-day free trial`
}

/** `7` → `પહેલા 7 દિવસ ફ્રી`, `30` → `પહેલો મહિનો ફ્રી`. */
export function trialFreeGujarati(days: number): string {
  if (days === 30) return 'પહેલો મહિનો ફ્રી'
  return days === 1 ? 'પહેલો દિવસ ફ્રી' : `પહેલા ${days} દિવસ ફ્રી`
}

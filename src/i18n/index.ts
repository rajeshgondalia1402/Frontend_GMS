import { showBootLoader } from '@/lib/bootLoader'
import { registerEnglish } from './registerEnglish'

/**
 * English / Gujarati for the public site and the garage owner's panel.
 *
 * Pages keep writing plain English. Text is swapped as it is drawn (see
 * `jsx-runtime.ts`), so form values, API calls, saved data, and the PDF, Excel
 * and WhatsApp files all keep the original text whatever language is showing.
 *
 * The admin panel is always in English.
 */
export type Lang = 'en' | 'gu'

const STORAGE_KEY = 'gms.lang'

type Dictionary = Record<string, string>

interface Pattern {
  regex: RegExp
  /** Slot numbers in the order they appear in the English text. */
  slots: number[]
  text: string
  /** Too short to trust on its own unless its first value carries a number. */
  weak: boolean
}

let exact: Dictionary | null = null
let patterns: Pattern[] = []
const cache = new Map<string, string | null>()
const CACHE_LIMIT = 4000

/** The language this visitor picked, or `null` when they have not picked one. */
export function getChosenLang(): Lang | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    return stored === 'en' || stored === 'gu' ? stored : null
  } catch {
    return null
  }
}

export const isAdminPath = (path: string = window.location.pathname) => /^\/admin(\/|$)/.test(path)

export const getLang = (): Lang => (getChosenLang() === 'gu' && !isAdminPath() ? 'gu' : 'en')

/**
 * Saves the choice and reloads, so every text — including the ones built once
 * when the app starts — is drawn again in the new language.
 */
export function setLang(lang: Lang): void {
  if (getChosenLang() === lang) return
  if (hasTypedInForm() && !window.confirm(LEAVE_WARNING[lang])) return
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    return
  }
  // The loading screen's own line follows the new language straight away.
  document.documentElement.lang = lang
  void showBootLoader().then(() => window.location.reload())
}

const LEAVE_WARNING: Record<Lang, string> = {
  en: 'ભાષા બદલવાથી આ ફોર્મમાં લખેલું સેવ થયા વગર જતું રહેશે. ભાષા બદલવી છે?',
  gu: 'Changing the language clears what you have typed in this form. Change it?',
}

/** The page on which something was last typed into a form. */
let typedOn: string | null = null

function hasTypedInForm(): boolean {
  return typedOn === window.location.pathname && document.querySelector('form') !== null
}

/** Called once, before the app starts. */
export async function initLanguage(): Promise<void> {
  document.addEventListener('input', (event) => {
    if (event.target instanceof Element && event.target.closest('form')) typedOn = window.location.pathname
  })

  const chosen = getChosenLang()
  if (chosen === 'gu') {
    try {
      useDictionary((await import('./gu')).default)
      document.documentElement.lang = 'gu'
    } catch {
      // The file could not be fetched: the app still opens, in English.
    }
  } else if (chosen === 'en') {
    // The register page mixes both languages until someone picks one.
    useDictionary(registerEnglish)
  }
}

function useDictionary(source: Dictionary): void {
  exact = source
  patterns = Object.keys(source)
    .filter((key) => key.includes('{0}'))
    .map((key) => {
      const parts = key.split(/\{(\d)\}/)
      const literal = parts.filter((_, index) => index % 2 === 0).join('')
      const letters = literal.replace(/[^\p{L}\p{M}]/gu, '').length
      return {
        regex: new RegExp(
          '^' + parts.map((part, index) => (index % 2 ? '(.*?)' : escapeRegex(part))).join('') + '$',
          's',
        ),
        slots: parts.filter((_, index) => index % 2 === 1).map(Number),
        text: source[key],
        weak: letters < 5 || (key.startsWith('{') && letters < 10),
        letters,
      }
    })
    .filter((pattern) => pattern.letters > 1)
    .sort((a, b) => b.letters - a.letters)
  cache.clear()
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** False while nothing needs translating, so the pages skip the work entirely. */
export const isTranslating = (): boolean => exact !== null && !isAdminPath()

/**
 * The text in the current language, or the text itself when there is no
 * translation for it.
 *
 * `sure` says the text is known to be the app's own wording. Without it, a very
 * short pattern such as `For {0}` is only used when the value holds a number,
 * so a garage's own note ("For Ramesh") is left as it was written.
 */
export function t(text: string, sure = true): string {
  return isTranslating() ? (find(text, sure) ?? text) : text
}

/** Like `t`, but `null` when there is no translation. */
export function find(text: string, sure: boolean): string | null {
  if (!exact || !/\p{L}/u.test(text)) return null
  const cacheKey = (sure ? '1' : '0') + text
  const cached = cache.get(cacheKey)
  if (cached !== undefined) return cached

  const core = text.trim()
  const start = text.slice(0, text.length - text.trimStart().length)
  const end = text.slice(text.trimEnd().length)
  const found = findCore(core.replace(/\s+/g, ' '), sure)
  const result = found === null ? null : start + found + end

  if (cache.size >= CACHE_LIMIT) cache.clear()
  cache.set(cacheKey, result)
  return result
}

function findCore(text: string, sure: boolean): string | null {
  const dictionary = exact as Dictionary
  if (Object.prototype.hasOwnProperty.call(dictionary, text)) return dictionary[text]

  // A required field's label: "Buyer Name *".
  const required = /^(.+?)(\s*\*)$/.exec(text)
  if (required) {
    const label = findCore(required[1], sure)
    return label === null ? null : label + required[2]
  }

  // "Free Trial · 5 days left": when every part is known, each is translated alone.
  const pieces = text.includes(' · ') ? text.split(' · ') : null
  const translated = pieces?.map((piece) => (/\p{L}/u.test(piece) ? findCore(piece, sure) : piece))
  if (translated?.every((piece) => piece !== null)) return translated.join(' · ')

  for (const pattern of patterns) {
    const match = pattern.regex.exec(text)
    if (!match) continue
    if (pattern.weak && !sure && !/\d/.test(match[1] ?? '')) continue
    const values: string[] = []
    pattern.slots.forEach((slot, index) => {
      values[slot] = translateValue(match[index + 1] ?? '')
    })
    return pattern.text.replace(/\{(\d)\}/g, (_, slot) => values[Number(slot)] ?? '')
  }

  const date = translateDate(text)
  if (date !== null) return date

  // Otherwise whichever parts are known: "Harshad Patel · Mechanic".
  if (pieces && translated?.some((piece, index) => piece !== pieces[index] && piece !== null)) {
    return translated.map((piece, index) => piece ?? pieces[index]).join(' · ')
  }
  return null
}

/** A value inside a longer text: a status, a date, or a name that stays as it is. */
function translateValue(value: string): string {
  if (!/\p{L}/u.test(value)) return value
  return (
    find(value, false) ?? find(value.charAt(0).toUpperCase() + value.slice(1), false) ?? value
  )
}

const DATE_WORD = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b/g

/** `05-Sept-2026`, `8 Jan 2027, 5:30 pm`, `January 2027`: only the month's name changes. */
function translateDate(text: string): string | null {
  if (text.length > 48 || !/\d/.test(text)) return null
  const rest = text.replace(DATE_WORD, '').replace(/\b(am|pm)\b/gi, '')
  if (rest === text || /\p{L}/u.test(rest)) return null
  return text.replace(DATE_WORD, (month) => (exact as Dictionary)[month] ?? month)
}

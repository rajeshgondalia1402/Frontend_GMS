import { CONTACT_PHONE_DISPLAY } from '@/lib/publicContact'
import { formatDayMonthYear } from '@/lib/utils'
import type { GarageReportRow } from '@/types/admin'

/**
 * The admin's WhatsApp follow-ups to a garage owner. Each template is written
 * twice, once in English and once in Gujarati, and only one language goes out
 * per message, so the owner reads it in one language. Every message is kept
 * short: a greeting, two or three lines, and the sign-off.
 */
export type WhatsappLanguage = 'en' | 'gu'

export type AdminWhatsappTemplateKey =
  | 'welcome'
  | 'renewal'
  | 'trialFeedback'
  | 'lowJobCards'
  | 'expiringSoon'
  | 'expired'

export const WHATSAPP_LANGUAGES: { value: WhatsappLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'gu', label: 'ગુજરાતી' },
]

/** Garage Subscriptions page: following up before and after the end date. */
export const GARAGES_PAGE_TEMPLATES: AdminWhatsappTemplateKey[] = ['expiringSoon', 'expired']

/** Active Garages report: welcome, renewal thank-you and free trial feedback. */
export const ACTIVE_GARAGES_TEMPLATES: AdminWhatsappTemplateKey[] = [
  'welcome',
  'renewal',
  'trialFeedback',
]

/** A garage with fewer job cards than this is offered the usage follow-up. */
export const LOW_JOB_CARDS_BELOW = 10

/**
 * What the Active Garages report offers one garage: the usual three, plus the
 * usage follow-up only while the garage has made fewer than 10 job cards.
 */
export function activeGarageTemplates(row: GarageReportRow): AdminWhatsappTemplateKey[] {
  return row.garage.totalJobs < LOW_JOB_CARDS_BELOW
    ? [...ACTIVE_GARAGES_TEMPLATES, 'lowJobCards']
    : ACTIVE_GARAGES_TEMPLATES
}

/** A garage registered within this many days still gets the welcome by default. */
const NEW_GARAGE_DAYS = 3

const DAY_MS = 24 * 60 * 60 * 1000

interface TemplateMeta {
  label: string
  hint: string
  /** Why it cannot be sent to this garage, or `null` when it can. */
  unavailable: (row: GarageReportRow) => string | null
}

const isEnded = ({ subscription }: GarageReportRow) =>
  subscription.isExpired || subscription.status === 'CANCELLED'

export const ADMIN_WHATSAPP_TEMPLATES: Record<AdminWhatsappTemplateKey, TemplateMeta> = {
  welcome: {
    label: 'Welcome',
    hint: 'For a garage that has just registered',
    unavailable: () => null,
  },
  renewal: {
    label: 'Renewal thank you',
    hint: 'After the garage renews a paid plan',
    unavailable: ({ subscription }) =>
      subscription.plan === 'FREE_TRIAL' ? 'Only for a paid plan' : null,
  },
  trialFeedback: {
    label: 'Free trial feedback',
    hint: 'Ask how the free trial is going',
    unavailable: ({ subscription }) =>
      subscription.plan === 'FREE_TRIAL' ? null : 'Only for a free trial',
  },
  lowJobCards: {
    label: 'Low job cards',
    hint: `Fewer than ${LOW_JOB_CARDS_BELOW} job cards: offer help to get started`,
    unavailable: ({ garage }) =>
      garage.totalJobs < LOW_JOB_CARDS_BELOW ? null : `Already has ${garage.totalJobs} job cards`,
  },
  expiringSoon: {
    label: 'Expiring soon',
    hint: 'Remind the garage to renew before it ends',
    unavailable: (row) => (isEnded(row) ? 'Already expired' : null),
  },
  expired: {
    label: 'Expired',
    hint: 'Ask the garage to renew and continue',
    unavailable: (row) => (isEnded(row) ? null : 'Still active'),
  },
}

/** The template that fits this garage best, from those the page offers. */
export function suggestedTemplate(
  row: GarageReportRow,
  offered: AdminWhatsappTemplateKey[],
): AdminWhatsappTemplateKey {
  const { garage, subscription } = row
  let pick: AdminWhatsappTemplateKey

  if (isEnded(row)) {
    pick = 'expired'
  } else if (offered.includes('expiringSoon')) {
    pick = 'expiringSoon'
  } else if (subscription.plan !== 'FREE_TRIAL') {
    pick = 'renewal'
  } else {
    const registered = Date.parse(garage.registeredAt ?? '')
    const isNew = !Number.isNaN(registered) && Date.now() - registered < NEW_GARAGE_DAYS * DAY_MS
    pick = isNew ? 'welcome' : 'trialFeedback'
  }

  if (offered.includes(pick) && !ADMIN_WHATSAPP_TEMPLATES[pick].unavailable(row)) return pick
  return offered.find((key) => !ADMIN_WHATSAPP_TEMPLATES[key].unavailable(row)) ?? offered[0]
}

const bold = (text: string) => `*${text}*`

/**
 * The live site. Always the real domain — never the page's own origin — so a
 * message sent while testing locally still carries a link the owner can open.
 */
export const GARAGEPILOT_SITE_URL = (
  import.meta.env.VITE_PUBLIC_SITE_URL || 'https://garagepilot.co.in'
).replace(/\/+$/, '')

/** The pages a message points the owner to. */
const SITE_LINKS = {
  /** Sign in; an owner already signed in lands in the app. */
  login: { path: '/login', en: '👉 Login', gu: '👉 લોગિન' },
  /** Step-by-step guide to using the app. */
  guide: { path: '/guide', en: '📘 How to use', gu: '📘 કેવી રીતે વાપરવું' },
  /** Public prices of the Monthly and Yearly plans. */
  plans: { path: '/subscription', en: '💰 Plans & prices', gu: '💰 પ્લાન અને કિંમત' },
  /**
   * Renew: asks the owner to log in first, then shows the plans to pay for;
   * a garage still live is taken to its billing screen to renew early.
   */
  renew: { path: '/plans', en: '👉 Renew now', gu: '👉 હમણાં રિન્યૂ કરો' },
} as const

type SiteLink = keyof typeof SITE_LINKS

/** One line per link, labelled in the message's language. */
function linkLines(links: SiteLink[], lang: WhatsappLanguage): string[] {
  return links.map((key) => `${SITE_LINKS[key][lang]}: ${GARAGEPILOT_SITE_URL}${SITE_LINKS[key].path}`)
}

/** `11-Dec-2026` in English; `11/12/2026` in Gujarati, which reads plainly. */
function dateText(value: string, lang: WhatsappLanguage): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  if (lang === 'en') return formatDayMonthYear(date)
  const dd = String(date.getDate()).padStart(2, '0')
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${date.getFullYear()}`
}

const PLAN_NAMES: Record<string, Record<WhatsappLanguage, string>> = {
  FREE_TRIAL: { en: 'free trial', gu: 'ફ્રી ટ્રાયલ' },
  MONTHLY: { en: 'Monthly plan', gu: 'માસિક પ્લાન' },
  YEARLY: { en: 'Yearly plan', gu: 'વાર્ષિક પ્લાન' },
}

function planName(plan: string, lang: WhatsappLanguage): string {
  return PLAN_NAMES[plan]?.[lang] ?? (lang === 'en' ? 'plan' : 'પ્લાન')
}

const SIGN_OFF: Record<WhatsappLanguage, string> = {
  en: `– Team ${bold('GaragePilot')}`,
  gu: `– ટીમ ${bold('GaragePilot')}`,
}

function greeting(owner: string, lang: WhatsappLanguage): string {
  const hello = lang === 'en' ? 'Namaste' : 'નમસ્તે'
  return owner ? `${hello} ${owner} 🙏` : `${hello} 🙏`
}

function daysLeftText(days: number, lang: WhatsappLanguage): string {
  if (lang === 'en') {
    if (days <= 0) return 'ends today'
    return days === 1 ? '1 day left' : `${days} days left`
  }
  return days <= 0 ? 'આજે પૂરો થાય છે' : `${days} દિવસ બાકી`
}

/** Calendar days from `value` to today, or 0 when it is today or unreadable. */
function daysSince(value: string): number {
  const from = new Date(value)
  if (Number.isNaN(from.getTime())) return 0
  const now = new Date()
  const days =
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
    DAY_MS
  return Math.max(0, days)
}

/** The message body for one template in one language. */
export function adminWhatsappMessage(
  key: AdminWhatsappTemplateKey,
  lang: WhatsappLanguage,
  row: GarageReportRow,
): string {
  const { garage, subscription: sub } = row
  const owner = garage.ownerName?.trim() ?? ''
  const name = bold(garage.garageName?.trim() || (lang === 'en' ? 'your garage' : 'આપનું ગેરેજ'))
  const date = bold(dateText(sub.endDate, lang))
  const plan = planName(sub.plan, lang)
  const en = lang === 'en'
  const lines: string[] = [greeting(owner, lang), '']

  switch (key) {
    case 'welcome':
      if (en) {
        lines.push(`Welcome to ${bold('GaragePilot')}! ${name} is now registered.`)
        lines.push('Manage customers, vehicles, job cards and bills from your phone.')
        if (sub.plan === 'FREE_TRIAL') lines.push(`Your free trial is active till ${date}.`)
        lines.push('Need help? Just reply here.')
      } else {
        lines.push(`${bold('GaragePilot')} માં આપનું સ્વાગત છે! ${name} રજીસ્ટર થઈ ગયું છે.`)
        lines.push('હવે ગ્રાહક, વાહન, જોબ કાર્ડ અને બિલ બધું મોબાઇલથી સંભાળો.')
        if (sub.plan === 'FREE_TRIAL') lines.push(`આપનો ફ્રી ટ્રાયલ ${date} સુધી ચાલુ છે.`)
        lines.push('કોઈ મદદ જોઈએ તો અહીં જવાબ આપો.')
      }
      lines.push('', ...linkLines(['login', 'guide'], lang))
      break

    case 'renewal':
      if (en) {
        lines.push(`Thank you for renewing ${bold('GaragePilot')} for ${name}! ✅`)
        lines.push(`Plan: ${bold(plan)}`)
        lines.push(`Valid till: ${date}`)
        lines.push('Happy to keep working with you. Reply here for any help.')
      } else {
        lines.push(`${name} માટે ${bold('GaragePilot')} રિન્યૂ કરવા બદલ આભાર! ✅`)
        lines.push(`પ્લાન: ${bold(plan)}`)
        lines.push(`માન્ય: ${date} સુધી`)
        lines.push('આપની સાથે કામ કરીને આનંદ થાય છે. કોઈ મદદ માટે અહીં જવાબ આપો.')
      }
      lines.push('', ...linkLines(['login'], lang))
      break

    case 'trialFeedback':
      if (en) {
        lines.push(`Hope you are enjoying the ${bold('GaragePilot')} free trial at ${name}.`)
        lines.push('How is it going? Tell us what you like and what we can improve.')
        lines.push('Just reply to this message. 🙂')
        lines.push(`Your trial ends on ${date}.`)
      } else {
        lines.push(`આશા છે કે ${name} માં ${bold('GaragePilot')} નો ફ્રી ટ્રાયલ આપને ગમી રહ્યો છે.`)
        lines.push('અનુભવ કેવો રહ્યો? શું ગમ્યું અને શું સુધારવું, તે જણાવો.')
        lines.push('આ મેસેજનો જવાબ આપો. 🙂')
        lines.push(`આપનો ટ્રાયલ ${date} એ પૂરો થશે.`)
      }
      lines.push('', ...linkLines(['login', 'plans'], lang))
      break

    case 'lowJobCards': {
      const jobs = garage.totalJobs
      const since = garage.registeredAt ? bold(dateText(garage.registeredAt, lang)) : ''
      const days = garage.registeredAt ? daysSince(garage.registeredAt) : 0
      const phone = bold(CONTACT_PHONE_DISPLAY)
      if (en) {
        const period = days > 0 ? ` (${days} ${days === 1 ? 'day' : 'days'})` : ''
        lines.push(
          since
            ? `${name} has been active on ${bold('GaragePilot')} since ${since}${period}.`
            : `${name} is active on ${bold('GaragePilot')}.`,
        )
        lines.push(
          jobs === 0
            ? 'We noticed that you have not created any job card yet.'
            : `We noticed that you have created only ${bold(`${jobs} job ${jobs === 1 ? 'card' : 'cards'}`)} so far.`,
        )
        lines.push('', 'Please use our web application for your daily work to keep every vehicle, bill and payment in one place.')
        lines.push('', `If you have any question or need help, please message the GaragePilot team: ${phone}`)
      } else {
        const period = days > 0 ? ` (${days} દિવસ)` : ''
        lines.push(
          since
            ? `${name} તારીખ ${since} થી${period} ${bold('GaragePilot')} પર સક્રિય છે.`
            : `${name} ${bold('GaragePilot')} પર સક્રિય છે.`,
        )
        lines.push(
          jobs === 0
            ? 'અમે જોયું કે આપે હજુ સુધી એક પણ જોબ કાર્ડ બનાવ્યું નથી.'
            : `અમે જોયું કે આપે અત્યાર સુધી માત્ર ${bold(`${jobs} જોબ કાર્ડ`)} ${jobs === 1 ? 'બનાવ્યું' : 'બનાવ્યાં'} છે.`,
        )
        lines.push('', 'દરેક વાહન, બિલ અને પેમેન્ટની માહિતી એક જ જગ્યાએ રાખવા રોજના કામમાં અમારી વેબ એપ્લિકેશનનો ઉપયોગ કરવા વિનંતી.')
        lines.push('', `કોઈ પ્રશ્ન હોય કે મદદ જોઈએ, તો GaragePilot ટીમને મેસેજ કરો: ${phone}`)
      }
      lines.push('', ...linkLines(['login', 'guide'], lang))
      break
    }

    case 'expiringSoon':
      if (en) {
        lines.push(
          `Reminder: your ${bold('GaragePilot')} ${plan} for ${name} ends on ${date} (${daysLeftText(sub.pendingDays, lang)}).`,
        )
        lines.push('Please renew in time so your work does not stop. Your data stays safe.')
        lines.push('Renew from the link below, or reply here for any help.')
      } else {
        lines.push(
          `યાદ અપાવીએ: ${name} નો ${bold('GaragePilot')} ${plan} ${date} એ પૂરો થશે (${daysLeftText(sub.pendingDays, lang)}).`,
        )
        lines.push('કામ અટકે નહીં તે માટે સમયસર રિન્યૂ કરો. આપનો ડેટા સુરક્ષિત રહેશે.')
        lines.push('નીચેની લિંકથી રિન્યૂ કરો, અથવા મદદ માટે અહીં જવાબ આપો.')
      }
      lines.push('', ...linkLines(['renew', 'plans'], lang))
      break

    case 'expired':
      if (en) {
        lines.push(
          sub.status === 'CANCELLED'
            ? `Your ${bold('GaragePilot')} subscription for ${name} has been cancelled.`
            : `Your ${bold('GaragePilot')} ${plan} for ${name} ended on ${date}.`,
        )
        lines.push('Your data is safe. Open the link below, log in with your mobile number and choose a Monthly or Yearly plan.')
        lines.push('Need help? Reply here.')
      } else {
        lines.push(
          sub.status === 'CANCELLED'
            ? `${name} નું ${bold('GaragePilot')} સબ્સ્ક્રિપ્શન રદ થયું છે.`
            : `${name} નો ${bold('GaragePilot')} ${plan} ${date} એ પૂરો થયો છે.`,
        )
        lines.push('આપનો બધો ડેટા સુરક્ષિત છે. નીચેની લિંક ખોલી, મોબાઇલ નંબરથી લોગિન કરી માસિક અથવા વાર્ષિક પ્લાન પસંદ કરો.')
        lines.push('મદદ જોઈએ તો અહીં જવાબ આપો.')
      }
      lines.push('', ...linkLines(['renew'], lang))
      break
  }

  lines.push('', SIGN_OFF[lang])
  return lines.join('\n')
}

import { formatMoney } from '@/lib/jobCard'
import { paymentMethodLabel } from '@/lib/payment'
import { formatDayMonthYear } from '@/lib/utils'
import type { JobCardMoney, PaymentMethod } from '@/types/payment'

/**
 * India. Every number the app stores is the ten digits after it — the customer
 * form will not take anything else — so that is what is put in front.
 */
const COUNTRY_CODE = '91'

const MOBILE_DIGITS = 10

/**
 * A number in the form `wa.me` wants: digits only, country code included, no
 * `+`. `null` for anything that could not be one, which is what hides the
 * send button rather than opening a chat with nobody.
 */
export function toWhatsappNumber(raw: string | null | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (digits.length === MOBILE_DIGITS) return `${COUNTRY_CODE}${digits}`
  // Already carries a country code — 91 followed by the ten, or another
  // country's. Left as it is rather than guessed at.
  if (digits.length > MOBILE_DIGITS && digits.length <= 15) return digits
  return null
}

/**
 * The customer's own WhatsApp number, falling back to the mobile one. Both are
 * asked for on the customer form, and the WhatsApp field is usually a mirror of
 * the mobile, so either will do.
 */
export function customerWhatsappNumber(customer?: {
  whatsappNumber?: string | null
  mobileNumber?: string | null
}): string | null {
  return (
    toWhatsappNumber(customer?.whatsappNumber) ?? toWhatsappNumber(customer?.mobileNumber)
  )
}

/** Everything the receipt message says, gathered from the screen sending it. */
export interface PaymentReceiptMessageInput {
  garageName?: string | null
  /** Printed at the bottom so the customer can call back on it. */
  garageMobile?: string | null
  customerName?: string | null
  /** `Hyundai Creta`, for the line that thanks them for the vehicle. */
  vehicleName?: string | null
  vehicleNumber?: string | null
  jobNumber: string
  /** The receipt being sent — what was taken, how, and when. */
  amount: number
  paymentMethod: PaymentMethod
  paymentDate: string
  /** The card as it stands after that receipt. */
  money: Pick<JobCardMoney, 'totalAmount' | 'remainingAmount'>
}

/** `*bold*` is WhatsApp's own markup; the figures are what carry the message. */
function bold(text: string): string {
  return `*${text}*`
}

function receiptDate(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? formatDayMonthYear(new Date()) : formatDayMonthYear(date)
}


/**
 * The receipt as the customer reads it on their phone: who it is from, thanks
 * for the visit, then the three figures that matter — what was taken just now,
 * what the bill came to, and what is still owing.
 *
 * Written to be sent as it stands. The owner can still edit it in WhatsApp
 * before hitting send, which is the point of handing it over prefilled rather
 * than sending it behind their back.
 */
export function paymentReceiptMessage(input: PaymentReceiptMessageInput): string {
  const garage = input.garageName?.trim() || 'our garage'
  const customer = input.customerName?.trim()
  const vehicle = input.vehicleName?.trim()
  const settled = input.money.remainingAmount <= 0

  const lines: string[] = []

  lines.push(customer ? `Namaste ${customer} 🙏` : 'Namaste 🙏')
  lines.push('')
  lines.push(
    vehicle
      ? `Welcome to ${garage}, and thank you for trusting us with your ${vehicle}.`
      : `Welcome to ${garage}, and thank you for choosing us.`,
  )
  lines.push('')
  lines.push(
    'Your service is complete and the vehicle has been checked over before handover. We are grateful for your business.',
  )
  lines.push('')

  lines.push(bold('PAYMENT RECEIPT'))
  lines.push(`Job Card: ${input.jobNumber}`)
  if (input.vehicleNumber?.trim()) lines.push(`Vehicle: ${input.vehicleNumber.trim()}`)
  lines.push(`Date: ${receiptDate(input.paymentDate)}`)
  lines.push('')

  // Three figures and no more: what the job came to, what was handed over
  // just now, and what is left. A list of every receipt ever taken on the
  // card is a statement, not a receipt, and it buried these three.
  lines.push(`Total Amount: ${formatMoney(input.money.totalAmount)}`)
  lines.push(
    `${bold(`Amount Paid Now: ${formatMoney(input.amount)}`)} (${paymentMethodLabel(input.paymentMethod)})`,
  )
  lines.push(bold(`Remaining Amount: ${formatMoney(Math.max(0, input.money.remainingAmount))}`))
  lines.push('')

  lines.push(
    settled
      ? 'Your bill is fully settled — nothing is pending. ✅'
      : `Kindly settle the remaining ${formatMoney(input.money.remainingAmount)} at your convenience.`,
  )
  lines.push('')
  lines.push(
    'Do reply to this message if you have any question about the work done. We look forward to serving you again.',
  )
  lines.push('')
  lines.push(bold(garage))
  if (input.garageMobile?.trim()) lines.push(input.garageMobile.trim())

  return lines.join('\n')
}

/** What the free trial reminder says, from one row of the expiring trials list. */
export interface TrialReminderMessageInput {
  ownerName?: string | null
  garageName?: string | null
  /** When the trial ends, as the API returns it. */
  endDate: string
  /** Whole days still to run; 1 or more for a trial that is still live. */
  daysLeft: number
}

/**
 * The platform admin's reminder to a garage whose free trial is about to end:
 * when it ends, what they keep by subscribing, the plans on offer, and how to
 * go ahead. No prices — those live on the plans and change; the reply is where
 * the conversation about them starts.
 *
 * Handed over prefilled for the admin to read and send, like the receipt.
 */
export function trialReminderMessage(input: TrialReminderMessageInput): string {
  const owner = input.ownerName?.trim()
  const garage = input.garageName?.trim() || 'your garage'
  const ends = receiptDate(input.endDate)
  const left = input.daysLeft <= 1 ? 'less than a day' : `${input.daysLeft} days`

  const lines: string[] = []

  lines.push(owner ? `Namaste ${owner} 🙏` : 'Namaste 🙏')
  lines.push('')
  lines.push(`Greetings from ${bold('GaragePilot')}! Thank you for trying GaragePilot at ${bold(garage)}.`)
  lines.push('')
  lines.push(
    `This is a gentle reminder that your ${bold('free trial ends on ' + ends)} — only ${left} to go.`,
  )
  lines.push('')
  lines.push(
    'To keep using GaragePilot without any interruption, please choose a subscription plan before the trial ends. Everything you have set up stays exactly as it is:',
  )
  lines.push('✅ Customers, vehicles and job cards')
  lines.push('✅ Billing, payments and WhatsApp receipts')
  lines.push('✅ Staff, reports and your complete history')
  lines.push('')
  lines.push(bold('Plans available'))
  lines.push('• Monthly — pay as you go')
  lines.push('• Yearly — best value, save more')
  lines.push('')
  lines.push(
    'Simply reply to this message with the plan you prefer, and our team will share the details and activate it for you.',
  )
  lines.push('')
  lines.push('Thank you for being part of GaragePilot. We look forward to supporting your garage.')
  lines.push('')
  lines.push('Warm regards,')
  lines.push(bold('Team GaragePilot'))

  return lines.join('\n')
}

/** The `wa.me` link that opens the chat with the message already typed in. */
export function whatsappLink(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

/**
 * A phone or tablet, where WhatsApp is an installed app. There the chat is
 * opened in the app itself; a browser tab would only be left behind blank.
 */
export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  if (nav.userAgentData?.mobile) return true
  const ua = nav.userAgent || ''
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return true
  // iPadOS reports itself as a Mac; the touch screen gives it away.
  return /Macintosh/.test(ua) && nav.maxTouchPoints > 1
}

/**
 * The app's own address for a `wa.me` link. Android gets an `intent:` that
 * offers WhatsApp or WhatsApp Business, whichever is installed, and falls back
 * to the `wa.me` page when neither is. iPhone gets the `whatsapp:` scheme.
 */
function whatsappAppUrl(link: string): string {
  let phone = ''
  let text = ''
  try {
    const url = new URL(link)
    phone = url.pathname.replace(/\D/g, '')
    text = url.searchParams.get('text') ?? ''
  } catch {
    return link
  }
  const query = [phone && `phone=${phone}`, text && `text=${encodeURIComponent(text)}`]
    .filter(Boolean)
    .join('&')

  if (/Android/i.test(navigator.userAgent)) {
    return `intent://send?${query}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(link)};end`
  }
  return `whatsapp://send?${query}`
}

/**
 * Hands the chat to the WhatsApp app. The page itself stays where it is: the
 * address is an app's, so the browser launches the app and does not navigate.
 */
function launchWhatsappApp(link: string): void {
  window.location.href = whatsappAppUrl(link)
}

/**
 * Opens the chat with the message typed in. On a phone that is the WhatsApp
 * app, and the panel stays open behind it, so coming back lands on the same
 * screen. On a computer it is WhatsApp Web in a new tab.
 *
 * Call it straight out of the click that asked for it — a tab or an app
 * opened long after the click is treated as a pop-up and blocked.
 */
export function openWhatsapp(link: string): void {
  if (isMobileDevice()) {
    launchWhatsappApp(link)
    return
  }
  window.open(link, '_blank', 'noopener,noreferrer')
}

/** What `startWhatsapp` hands back: send the link once it is known, or give up. */
export interface WhatsappLauncher {
  /** Opens the chat; `null` (nothing to send) is the same as `cancel`. */
  send: (link: string | null | undefined) => void
  cancel: () => void
}

/**
 * For a message that is only written after a save comes back. Call it on the
 * click itself, then `send` the link when it is ready.
 *
 * On a computer a tab is claimed on the click — a tab opened after an
 * `await` is a blocked pop-up — and pointed at WhatsApp Web once the link is
 * known. On a phone no tab is opened at all: the app is launched when the link
 * is ready, so there is no blank page left behind to come back to.
 */
export function startWhatsapp(enabled = true): WhatsappLauncher {
  if (!enabled) return { send: () => {}, cancel: () => {} }

  if (isMobileDevice()) {
    let done = false
    return {
      send: (link) => {
        if (done || !link) return
        done = true
        launchWhatsappApp(link)
      },
      cancel: () => {
        done = true
      },
    }
  }

  const tab = window.open('about:blank', '_blank')
  if (tab) tab.opener = null
  return {
    send: (link) => {
      if (!link) {
        tab?.close()
        return
      }
      if (tab && !tab.closed) tab.location.href = link
      else window.open(link, '_blank', 'noopener,noreferrer')
    },
    cancel: () => tab?.close(),
  }
}

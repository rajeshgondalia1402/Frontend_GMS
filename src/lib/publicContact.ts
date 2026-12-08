/**
 * How a visitor reaches the GaragePilot team — one place, so the header, the
 * footer, the Contact page and every call to action show the same details.
 */
export const CONTACT_EMAIL = 'logikshubsolution@gmail.com'

/** Ten-digit Indian mobile number, as it is dialled locally. */
export const CONTACT_PHONE = '7096766373'

/** `70967 66373` — split the way the number is read aloud. */
export const CONTACT_PHONE_DISPLAY = `+91 ${CONTACT_PHONE.slice(0, 5)} ${CONTACT_PHONE.slice(5)}`

export const CONTACT_EMAIL_HREF = `mailto:${CONTACT_EMAIL}`
export const CONTACT_PHONE_HREF = `tel:+91${CONTACT_PHONE}`
export const CONTACT_WHATSAPP_HREF = `https://wa.me/91${CONTACT_PHONE}?text=${encodeURIComponent(
  'Hi, I would like to know more about GaragePilot for my garage.',
)}`

/**
 * For garage owners who would rather see the app before creating an account
 * (used on the register page). Gujarati first, because most of the owners the
 * ads reach in Surat read Gujarati; the English half keeps it clear for anyone else.
 */
export const CONTACT_WHATSAPP_DEMO_HREF = `https://wa.me/91${CONTACT_PHONE}?text=${encodeURIComponent(
  'નમસ્તે, મારું ગેરેજ છે. મારે GaragePilot નો ડેમો જોવો છે. (Hi, I own a garage and would like a GaragePilot demo.)',
)}`

import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PageHero, Section } from '@/components/public'
import { usePageMeta } from '@/hooks/usePageMeta'
import { CONTACT_EMAIL, CONTACT_EMAIL_HREF, CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from '@/lib/publicContact'

/** Shown on the page; change it whenever the policy text changes. */
const LAST_UPDATED = '7 December 2026'

/**
 * Privacy policy for the website and the app. Every statement is meant to
 * match what the product actually does today (see the backend: OTP via 2Factor,
 * OTP records kept 7 days, client IPs stored only as an HMAC, subscription
 * payments through Razorpay). Update it together with the code.
 */
const sections: { id: string; title: string; body: ReactNode }[] = [
  {
    id: 'who',
    title: '1. Who we are',
    body: (
      <p>
        GaragePilot is garage management software operated by LogiksHub Solution, Surat, Gujarat, India (“we”, “us”).
        This policy explains what information we collect through garagepilot.co.in and the GaragePilot app, why we
        collect it and what we do with it.
      </p>
    ),
  },
  {
    id: 'collect',
    title: '2. Information we collect',
    body: (
      <>
        <p className="font-semibold text-slate-800">a) Your account</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Owner name, mobile number, garage name and city — required to create an account.</li>
          <li>Email address, garage address, GST number and logo — only if you choose to add them.</li>
          <li>Your password, which we store only in hashed form; we cannot read it.</li>
        </ul>
        <p className="mt-3 font-semibold text-slate-800">b) Your garage’s records</p>
        <p>
          Customers, vehicles, job cards, payments and receipts, staff, salaries and used car sales that you enter in
          the app. This data belongs to your garage; we store it so the app can show it back to you.
        </p>
        <p className="mt-3 font-semibold text-slate-800">c) Mobile verification</p>
        <p>
          When you register or reset a password we send a one-time password (OTP) to your mobile number. We keep OTP
          records for about 7 days to prevent misuse. Your IP address is not stored in readable form — only a one-way
          code used to stop repeated abuse.
        </p>
        <p className="mt-3 font-semibold text-slate-800">d) Subscription payments</p>
        <p>
          Paid plans are processed by Razorpay. We receive the payment status and reference numbers; we do not
          receive or store your card, UPI PIN or bank login details.
        </p>
        <p className="mt-3 font-semibold text-slate-800">e) Website and advertising measurement</p>
        <p>
          Our public website may use the Meta (Facebook) Pixel to measure our own advertisements — for example, that
          someone who saw our ad later opened the registration page or created an account. It is not used inside the
          logged-in app, and we do not send your name, mobile number, email or garage records to Meta.
        </p>
      </>
    ),
  },
  {
    id: 'use',
    title: '3. How we use it',
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>To create and secure your account and let you sign in.</li>
        <li>To run the app’s features for your garage — job cards, receipts, invoices, reports.</li>
        <li>To manage your free trial and subscription.</li>
        <li>To contact you about your account, your trial or a support request (by phone, SMS, WhatsApp or email).</li>
        <li>To measure and improve our website and advertising.</li>
      </ul>
    ),
  },
  {
    id: 'share',
    title: '4. Who we share it with',
    body: (
      <>
        <p>We do not sell your information. We share it only with service providers we need to run GaragePilot:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>2Factor — to deliver OTP messages to your mobile number.</li>
          <li>Razorpay — to process subscription payments.</li>
          <li>Our hosting provider — to store and serve the app and its data.</li>
          <li>Meta — website and advertising measurement only, as described above.</li>
        </ul>
        <p className="mt-2">We may also disclose information when required by Indian law or a lawful order.</p>
      </>
    ),
  },
  {
    id: 'customers',
    title: '5. Your customers’ information',
    body: (
      <p>
        When you add your customers’ names, mobile numbers and vehicle details, you decide what to enter and we
        process it on your behalf to provide the app. We do not contact your customers or use their details for our
        own marketing. Messages such as WhatsApp receipts are sent from your own phone.
      </p>
    ),
  },
  {
    id: 'security',
    title: '6. Security and retention',
    body: (
      <p>
        Access to your garage’s data requires your mobile number and password, and connections to the app are
        encrypted (HTTPS). We keep your account and garage records while your account exists. If you ask us to
        delete your account, we will delete or anonymise your data, except records we must keep by law.
      </p>
    ),
  },
  {
    id: 'rights',
    title: '7. Your choices',
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>You can view and update most of your details inside the app.</li>
        <li>You can download your records (Excel and PDF) from the app at any time.</li>
        <li>You can ask us for a copy of your data, a correction, or deletion of your account by contacting us below.</li>
      </ul>
    ),
  },
  {
    id: 'contact',
    title: '8. Contact and grievances',
    body: (
      <p>
        For any privacy question or complaint, contact LogiksHub Solution at{' '}
        <a href={CONTACT_EMAIL_HREF} className="font-semibold text-primary-700 underline">
          {CONTACT_EMAIL}
        </a>{' '}
        or{' '}
        <a href={CONTACT_PHONE_HREF} className="font-semibold text-primary-700 underline">
          {CONTACT_PHONE_DISPLAY}
        </a>
        . We aim to reply within 7 working days. We may update this policy; the date at the top shows the latest
        version.
      </p>
    ),
  },
]

export function Privacy() {
  usePageMeta({
    title: 'Privacy Policy — GaragePilot',
    description:
      'How GaragePilot collects, uses and protects your account and garage data, OTP verification, payments and website measurement.',
    type: 'article',
  })

  return (
    <>
      <PageHero
        id="privacy-title"
        eyebrow="Privacy"
        title="Privacy"
        highlight="Policy"
        lead={`What we collect, why, and what we do with it. Last updated ${LAST_UPDATED}.`}
      />

      <Section labelledBy="privacy-title">
        <div className="mx-auto max-w-3xl space-y-8 text-[15px] leading-relaxed text-slate-600">
          {sections.map((section) => (
            <section key={section.id} aria-labelledby={`privacy-${section.id}`} className="space-y-2">
              <h2 id={`privacy-${section.id}`} className="text-lg font-bold text-primary-950">
                {section.title}
              </h2>
              {section.body}
            </section>
          ))}
          <p className="border-t border-slate-200 pt-6 text-sm">
            <Link to="/contact" className="font-semibold text-primary-700 hover:text-primary-800">
              Contact us
            </Link>{' '}
            with any question about this policy.
          </p>
        </div>
      </Section>
    </>
  )
}

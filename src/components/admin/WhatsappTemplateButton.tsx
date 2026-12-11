import { useState } from 'react'
import { Check } from 'lucide-react'
import { Modal, WhatsappIcon } from '@/components/ui'
import {
  ADMIN_WHATSAPP_TEMPLATES,
  WHATSAPP_LANGUAGES,
  adminWhatsappMessage,
  suggestedTemplate,
} from '@/lib/adminWhatsappTemplates'
import type { AdminWhatsappTemplateKey, WhatsappLanguage } from '@/lib/adminWhatsappTemplates'
import { cn } from '@/lib/utils'
import { openWhatsapp, toWhatsappNumber, whatsappLink } from '@/lib/whatsapp'
import type { GarageReportRow } from '@/types/admin'

/** The admin's last language, so a run of follow-ups keeps it. */
const LANGUAGE_KEY = 'gms.admin.whatsappLanguage'

function savedLanguage(): WhatsappLanguage {
  try {
    return localStorage.getItem(LANGUAGE_KEY) === 'gu' ? 'gu' : 'en'
  } catch {
    return 'en'
  }
}

/** WhatsApp's `*bold*` shown as bold, so the preview reads like the chat. */
function Preview({ text }: { text: string }) {
  return (
    <div className="whitespace-pre-wrap break-words rounded-xl bg-[#e7fcd9] p-3.5 text-sm leading-relaxed text-slate-800 ring-1 ring-inset ring-[#25D366]/20">
      {text.split(/(\*[^*\n]+\*)/g).map((part, i) =>
        part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
          <strong key={i}>{part.slice(1, -1)}</strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </div>
  )
}

interface WhatsappTemplateButtonProps {
  row: GarageReportRow
  /** The templates this page offers, in the order they are listed. */
  templates: AdminWhatsappTemplateKey[]
  /** Full-width labelled button for the mobile cards; round icon otherwise. */
  wide?: boolean
}

/**
 * Opens a picker with the page's WhatsApp templates in English or Gujarati,
 * shows the message, and opens WhatsApp with it typed in for the admin to
 * send. Nothing is rendered for a number WhatsApp could not open.
 */
export function WhatsappTemplateButton({ row, templates, wide = false }: WhatsappTemplateButtonProps) {
  const { garage } = row
  const number = toWhatsappNumber(garage.mobileNumber)
  const [open, setOpen] = useState(false)
  const [template, setTemplate] = useState<AdminWhatsappTemplateKey>(() =>
    suggestedTemplate(row, templates),
  )
  const [language, setLanguage] = useState<WhatsappLanguage>(savedLanguage)

  if (!number) return null

  const label = `Send ${garage.ownerName} a WhatsApp message`
  const message = adminWhatsappMessage(template, language, row)

  const show = () => {
    // Each opening starts on the template that fits the garage now.
    setTemplate(suggestedTemplate(row, templates))
    setOpen(true)
  }

  const pickLanguage = (value: WhatsappLanguage) => {
    setLanguage(value)
    try {
      localStorage.setItem(LANGUAGE_KEY, value)
    } catch {
      // Private mode: the choice just is not remembered.
    }
  }

  const send = () => {
    // Opened straight from the click, so the browser does not block the tab.
    openWhatsapp(whatsappLink(number, message))
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={show}
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-2 bg-[#25D366] text-white shadow-md shadow-[#25D366]/30 transition-all duration-200 hover:bg-[#1ebe5b] hover:shadow-lg hover:shadow-[#25D366]/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/30',
          wide ? 'h-9 w-full rounded-lg text-sm font-semibold' : 'h-8 w-8 rounded-full hover:scale-110',
        )}
      >
        <WhatsappIcon className="h-4 w-4" />
        {wide && <span>Send WhatsApp message</span>}
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Send WhatsApp message"
        size="lg"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={send}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white shadow-md shadow-[#25D366]/30 hover:bg-[#1ebe5b]"
            >
              <WhatsappIcon className="h-4 w-4" />
              Open in WhatsApp
            </button>
          </div>
        }
      >
        <p className="mb-4 text-sm text-slate-500">
          To <span className="font-semibold text-slate-800">{garage.ownerName}</span>
          {' · '}
          {garage.garageName} · {garage.mobileNumber}
        </p>

        <p className="mb-2 text-sm font-medium text-slate-700">Template</p>
        <div role="radiogroup" aria-label="Template" className="mb-4 grid gap-2 sm:grid-cols-2">
          {templates.map((key) => {
            const meta = ADMIN_WHATSAPP_TEMPLATES[key]
            const blocked = meta.unavailable(row)
            const active = template === key
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={Boolean(blocked)}
                onClick={() => setTemplate(key)}
                className={cn(
                  'flex items-start gap-2 rounded-xl border p-3 text-left transition-colors',
                  active
                    ? 'border-[#25D366] bg-[#25D366]/5 ring-1 ring-[#25D366]'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50',
                  blocked && 'cursor-not-allowed opacity-50 hover:border-slate-200 hover:bg-transparent',
                )}
              >
                <span
                  className={cn(
                    'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                    active ? 'border-[#25D366] bg-[#25D366] text-white' : 'border-slate-300',
                  )}
                >
                  {active && <Check className="h-3 w-3" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-800">{meta.label}</span>
                  <span className="block text-xs text-slate-500">{blocked ?? meta.hint}</span>
                </span>
              </button>
            )
          })}
        </div>

        <p className="mb-2 text-sm font-medium text-slate-700">Language</p>
        <div
          role="radiogroup"
          aria-label="Language"
          className="mb-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
        >
          {WHATSAPP_LANGUAGES.map((option) => {
            const active = language === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => pickLanguage(option.value)}
                className={cn(
                  'rounded-lg px-4 py-1.5 text-sm font-medium transition-colors',
                  active ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <p className="mb-2 text-sm font-medium text-slate-700">Message</p>
        <Preview text={message} />
        <p className="mt-2 text-xs text-slate-400">You can still edit it in WhatsApp before sending.</p>
      </Modal>
    </>
  )
}

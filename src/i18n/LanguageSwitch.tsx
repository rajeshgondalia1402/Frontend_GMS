import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { getChosenLang, getLang, setLang } from '.'
import type { Lang } from '.'

const OPTIONS: { lang: Lang; label: string; short: string }[] = [
  { lang: 'en', label: 'English', short: 'EN' },
  { lang: 'gu', label: 'ગુજરાતી', short: 'ગુજ' },
]

interface LanguageSwitchProps {
  /** `dark` sits on the navy brand panels, `light` on white. */
  tone?: 'light' | 'dark'
  className?: string
}

/** English / ગુજરાતી. The choice is remembered on this device. */
export function LanguageSwitch({ tone = 'light', className }: LanguageSwitchProps) {
  const { pathname } = useLocation()
  // The register page shows both languages until one is picked, so neither
  // button is lit there before that.
  const current = getChosenLang() === null && pathname === '/register' ? null : getLang()
  const dark = tone === 'dark'

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        'inline-flex shrink-0 items-center rounded-full p-0.5 text-xs font-semibold',
        dark ? 'bg-white/10 ring-1 ring-white/20' : 'bg-slate-100 ring-1 ring-slate-200',
        className,
      )}
    >
      {OPTIONS.map(({ lang, label, short }) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-pressed={current === lang}
          aria-label={label}
          onClick={() => setLang(lang)}
          className={cn(
            'flex h-7 items-center rounded-full px-2.5 transition-colors focus:outline-none focus-visible:ring-2',
            dark ? 'focus-visible:ring-amber-300' : 'focus-visible:ring-primary-500',
            current === lang
              ? 'bg-white text-primary-800 shadow-sm'
              : dark
                ? 'text-blue-100 hover:text-white'
                : 'text-slate-600 hover:text-slate-900',
          )}
        >
          <span className="sm:hidden">{short}</span>
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  )
}

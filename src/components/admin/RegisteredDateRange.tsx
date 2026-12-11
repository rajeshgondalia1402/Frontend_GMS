import { CalendarDays, X } from 'lucide-react'
import { cn, formatDate } from '@/lib/utils'

/** Today in India as YYYY-MM-DD — the latest day a garage can have registered. */
function istToday(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)
}

/** `19-Aug-2026 to 25-Aug-2026`, `from 19-Aug-2026`, `up to 25-Aug-2026`, or ''. */
export function registeredRangeLabel(fromDate: string, toDate: string): string {
  const day = (value: string) => formatDate(`${value}T00:00:00+05:30`)
  if (fromDate && toDate) return fromDate === toDate ? day(fromDate) : `${day(fromDate)} to ${day(toDate)}`
  if (fromDate) return `from ${day(fromDate)}`
  if (toDate) return `up to ${day(toDate)}`
  return ''
}

function DateInput({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: string
  min?: string
  max?: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="relative flex items-center">
        <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'h-11 w-full rounded-lg border bg-white pl-9 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-100',
            value ? 'border-primary-300 text-slate-900' : 'border-slate-200 text-slate-500',
          )}
        />
      </span>
    </label>
  )
}

interface RegisteredDateRangeProps {
  fromDate: string
  toDate: string
  onChange: (range: { fromDate: string; toDate: string }) => void
  className?: string
}

/**
 * Registered From / To — narrows an admin garage list to the garages that
 * signed up between two days (Indian time, both days included). Either end may
 * be left empty. Picking a From after the To moves the To along, so the range
 * can never run backwards.
 */
export function RegisteredDateRange({ fromDate, toDate, onChange, className }: RegisteredDateRangeProps) {
  const today = istToday()
  const active = Boolean(fromDate || toDate)

  return (
    <div className={cn('flex items-end gap-2', className)}>
      <DateInput
        label="Registered from"
        value={fromDate}
        max={toDate || today}
        onChange={(value) => onChange({ fromDate: value, toDate: toDate && value > toDate ? value : toDate })}
      />
      <DateInput
        label="To date"
        value={toDate}
        min={fromDate || undefined}
        max={today}
        onChange={(value) => onChange({ fromDate: fromDate && value && value < fromDate ? value : fromDate, toDate: value })}
      />
      {active && (
        <button
          type="button"
          onClick={() => onChange({ fromDate: '', toDate: '' })}
          title="Clear the registered dates"
          aria-label="Clear the registered dates"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

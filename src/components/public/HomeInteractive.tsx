import { useEffect, useState } from 'react'
import {
  CarFront,
  ClipboardList,
  IndianRupee,
  Package,
  ReceiptIndianRupee,
  Store,
  TrendingUp,
  Users,
  Wrench,
  Zap,
} from 'lucide-react'
import type { HowItWorksStep } from '@/lib/publicContent'
import { cn, formatCurrency } from '@/lib/utils'
import { useInView } from './Reveal'

const reducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/* ------------------------------------------------------------ rotating word */

/**
 * Cycles through `words` in place, each sliding up into view. Screen readers
 * get the whole list once instead of a changing word.
 */
export function RotatingWord({ words, interval = 2400, className }: { words: string[]; interval?: number; className?: string }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (reducedMotion() || words.length < 2) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % words.length), interval)
    return () => window.clearInterval(timer)
  }, [words.length, interval])

  return (
    <span className={cn('relative inline-block', className)}>
      <span className="sr-only">{words.join(', ')}</span>
      <span aria-hidden="true" key={index} className="animate-word-in inline-block">
        {words[index]}
      </span>
    </span>
  )
}

/* -------------------------------------------------------------- task picker */

const TASKS = [
  {
    id: 'service',
    icon: Wrench,
    label: 'Service a car',
    steps: [
      'Type the customer’s mobile number — their cars come up',
      'Open a job card, add the work and parts',
      'Mark it delivered when the car goes home',
    ],
    result: 'Every car on the ramp, in one list',
  },
  {
    id: 'payment',
    icon: IndianRupee,
    label: 'Take a payment',
    steps: [
      'Open the bill from the job card',
      'Enter what was paid — cash, UPI, card or part payment',
      'Send the receipt on WhatsApp in one tap',
    ],
    result: 'Nothing owed is ever forgotten',
  },
  {
    id: 'profit',
    icon: TrendingUp,
    label: 'Know my profit',
    steps: [
      'Add an expense: tap what it was for, type the amount',
      'Salaries come in from the staff register by themselves',
      'Open the dashboard — profit for 7 days to a year',
    ],
    result: 'Real profit, not just revenue',
  },
  {
    id: 'car',
    icon: CarFront,
    label: 'Sell a used car',
    steps: [
      'List the car with its papers and price',
      'Record the buyer and what it sold for',
      'Collect the balance and print the sale receipt',
    ],
    result: 'Every sale and its balance in one place',
  },
] as const

/**
 * "What do you want to do?" — pick a job you do every day and see the three
 * taps it takes in the app. The quickest way to explain the product.
 */
export function TaskPicker() {
  const [active, setActive] = useState<(typeof TASKS)[number]['id']>('service')
  const task = TASKS.find((t) => t.id === active) ?? TASKS[0]

  return (
    <div className="mx-auto mt-10 max-w-4xl">
      <div role="tablist" aria-label="Pick a task" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {TASKS.map((item) => {
          const selected = item.id === active
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="task-panel"
              onClick={() => setActive(item.id)}
              className={cn(
                'group flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-sm font-semibold transition-all duration-300',
                selected
                  ? 'scale-[1.03] border-transparent bg-brand-navy text-white shadow-xl shadow-primary-900/25'
                  : 'border-slate-200 bg-white text-primary-950 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lg',
              )}
            >
              <span
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110',
                  selected ? 'bg-brand-flame text-primary-950' : 'bg-primary-50 text-primary-600',
                )}
              >
                <item.icon className="h-5 w-5" />
              </span>
              {item.label}
            </button>
          )
        })}
      </div>

      <div
        id="task-panel"
        role="tabpanel"
        key={task.id}
        className="animate-card-in mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6"
      >
        <ol className="grid gap-4 sm:grid-cols-3">
          {task.steps.map((step, index) => (
            <li
              key={step}
              className="animate-card-in flex gap-3 sm:flex-col sm:gap-2"
              style={{ animationDelay: `${index * 120}ms` }}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                {index + 1}
              </span>
              <p className="text-sm leading-relaxed text-slate-700">{step}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <ClipboardList className="h-4 w-4 shrink-0" /> {task.result}
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ expense demo */

const DEMO_RANGES = [
  { id: '7d', label: '7 Days', scale: 0.25 },
  { id: '30d', label: '30 Days', scale: 1 },
  { id: '3m', label: '3 Months', scale: 2.9 },
  { id: '1y', label: '1 Year', scale: 11.4 },
] as const

const DEMO_ROWS = [
  { icon: Package, label: 'Spare Parts', amount: 18400, color: 'bg-blue-500' },
  { icon: Store, label: 'Rent', amount: 12000, color: 'bg-violet-500' },
  { icon: Zap, label: 'Electricity', amount: 5600, color: 'bg-amber-500' },
  { icon: Users, label: 'Staff Salaries', amount: 4000, color: 'bg-pink-500' },
]

const DEMO_REVENUE = 96500

/**
 * A clickable sample of the dashboard's "Money In & Out" card: switch the
 * period and the figures and bars move. Illustrative figures only.
 */
export function ExpenseDemo() {
  const [range, setRange] = useState<(typeof DEMO_RANGES)[number]['id']>('30d')
  const { ref, inView } = useInView<HTMLDivElement>(0.3)
  const scale = DEMO_RANGES.find((r) => r.id === range)?.scale ?? 1

  const rows = DEMO_ROWS.map((row) => ({ ...row, amount: Math.round((row.amount * scale) / 100) * 100 }))
  const costs = rows.reduce((sum, row) => sum + row.amount, 0)
  const revenue = Math.round((DEMO_REVENUE * scale) / 100) * 100
  const profit = revenue - costs
  const biggest = Math.max(...rows.map((row) => row.amount))

  return (
    <div
      ref={ref}
      className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-primary-950/10 transition-transform duration-500 hover:-translate-y-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <ReceiptIndianRupee className="h-4 w-4 text-accent-500" /> Money In &amp; Out
        </p>
        <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Tap a period
        </span>
      </div>

      <div role="tablist" aria-label="Sample period" className="mt-3 grid grid-cols-4 rounded-lg bg-slate-100 p-1">
        {DEMO_RANGES.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={range === option.id}
            onClick={() => setRange(option.id)}
            className={cn(
              'h-8 rounded-md text-xs font-semibold transition-all',
              range === option.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-emerald-50 px-2 py-2.5">
          <p className="text-[11px] text-slate-500">Revenue</p>
          <p key={`r${range}`} className="animate-card-in text-sm font-bold text-emerald-700 sm:text-base">
            {formatCurrency(revenue)}
          </p>
        </div>
        <div className="rounded-lg bg-red-50 px-2 py-2.5">
          <p className="text-[11px] text-slate-500">Costs</p>
          <p key={`c${range}`} className="animate-card-in text-sm font-bold text-red-600 sm:text-base">
            {formatCurrency(costs)}
          </p>
        </div>
        <div className="rounded-lg bg-primary-50 px-2 py-2.5">
          <p className="flex items-center justify-center gap-1 text-[11px] text-slate-500">
            <TrendingUp className="h-3 w-3" /> Profit
          </p>
          <p key={`p${range}`} className="animate-card-in text-sm font-bold text-primary-700 sm:text-base">
            {formatCurrency(profit)}
          </p>
        </div>
      </div>

      <p className="mt-5 text-xs font-semibold text-slate-500">Where the money went</p>
      <ul className="mt-2 space-y-3">
        {rows.map((row, index) => (
          <li key={row.label}>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-700">
                <row.icon className="h-4 w-4 text-slate-400" /> {row.label}
              </span>
              <span className="font-semibold text-slate-900">{formatCurrency(row.amount)}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn('h-1.5 rounded-full transition-[width] duration-700 ease-out', row.color)}
                style={{
                  width: inView ? `${(row.amount / biggest) * 100}%` : '0%',
                  transitionDelay: `${index * 90}ms`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[11px] text-slate-400">Sample figures — your own appear once you add expenses.</p>
    </div>
  )
}

/* ---------------------------------------------------------- steps showcase */

/**
 * The sign-up journey as a stepper that walks itself — one step lit at a time,
 * a progress road filling between them. Tap or hover a step to stop on it.
 */
export function StepsShowcase({ steps }: { steps: HowItWorksStep[] }) {
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const { ref, inView } = useInView<HTMLOListElement>(0.3)

  useEffect(() => {
    if (!inView || paused || reducedMotion()) return
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % steps.length), 2800)
    return () => window.clearTimeout(timer)
  }, [active, paused, inView, steps.length])

  const progress = steps.length > 1 ? (active / (steps.length - 1)) * 100 : 100

  return (
    <div onMouseLeave={() => setPaused(false)}>
      <ol ref={ref} className="relative mt-14 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
        {/* The road between the steps on desktop, filling as the steps advance. */}
        <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-7 hidden h-[3px] rounded-full bg-slate-200 lg:block">
          <span
            className="block h-full rounded-full bg-gradient-to-r from-primary-600 via-accent-500 to-amber-400 transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </span>
        {steps.map((step, index) => {
          const on = index === active
          const done = index < active
          return (
            <li key={step.title} className="relative">
              <button
                type="button"
                onClick={() => {
                  setActive(index)
                  setPaused(true)
                }}
                onMouseEnter={() => {
                  setActive(index)
                  setPaused(true)
                }}
                aria-current={on ? 'step' : undefined}
                className={cn(
                  'flex h-full w-full flex-col items-center rounded-2xl border px-5 pb-5 text-center transition-all duration-500 lg:px-3',
                  on
                    ? 'border-primary-200 bg-white shadow-xl shadow-primary-900/10 lg:-translate-y-1'
                    : 'border-slate-200 bg-white shadow-card lg:border-transparent lg:bg-transparent lg:shadow-none',
                )}
              >
                <span
                  className={cn(
                    '-mt-7 flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-extrabold ring-4 ring-white transition-all duration-500 lg:mt-0',
                    on
                      ? 'animate-pulse-ring bg-brand-flame scale-110 text-primary-950'
                      : done
                        ? 'bg-primary-600 text-white'
                        : 'bg-brand-navy text-amber-300',
                  )}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="mt-4 text-sm font-bold text-primary-950">{step.title}</span>
                <span
                  className={cn(
                    'mt-1.5 text-xs leading-relaxed transition-colors duration-500',
                    on ? 'text-slate-700' : 'text-slate-500',
                  )}
                >
                  {step.description}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {/* Dots under the steps, so the phone shows where the walk-through is. */}
      <div className="mt-8 flex justify-center gap-2" aria-hidden="true">
        {steps.map((step, index) => (
          <span
            key={step.title}
            className={cn('h-2 rounded-full transition-all duration-500', index === active ? 'w-8 bg-accent-500' : 'w-2 bg-slate-300')}
          />
        ))}
      </div>
    </div>
  )
}

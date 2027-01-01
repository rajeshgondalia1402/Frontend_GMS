import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, Plus, RefreshCw } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipProps } from 'recharts'
import { Skeleton } from '@/components/ui'
import { t } from '@/i18n'
import { expenseService } from '@/services/expenseService'
import { ApiError } from '@/services/httpClient'
import { COST_RANGES, compactCurrency, expenseCategoryInfo, signedCurrency } from '@/lib/expense'
import { cn, formatCurrency } from '@/lib/utils'
import type { CostBucket, CostChart, CostRange } from '@/types/expense'

const COLORS = { revenue: '#10b981', expenses: '#ef4444', salaries: '#f472b6' }

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload as CostBucket
  const line = (color: string, label: string, value: number) => (
    <p className="flex items-center justify-between gap-4 text-xs text-slate-600">
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
        {label}
      </span>
      <span className="font-semibold text-slate-900">{formatCurrency(value)}</span>
    </p>
  )
  return (
    <div className="min-w-[11rem] space-y-1 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-soft">
      <p className="text-xs font-medium text-slate-500">{row.title}</p>
      {line(COLORS.revenue, 'Revenue', row.revenue)}
      {line(COLORS.expenses, 'Expenses', row.expenses)}
      {row.salaries > 0 && line(COLORS.salaries, 'Salaries', row.salaries)}
      <p
        className={cn(
          'flex justify-between gap-4 border-t border-slate-100 pt-1 text-xs font-semibold',
          row.profit < 0 ? 'text-red-600' : 'text-emerald-700',
        )}
      >
        <span>{row.profit < 0 ? 'Loss' : 'Profit'}</span>
        <span>{signedCurrency(row.profit)}</span>
      </p>
    </div>
  )
}

/**
 * Money In & Out: revenue collected against what the garage spent — expenses
 * plus staff salaries — and the profit left, over 7 days, 30 days, 3 months,
 * 6 months or a year. Bars per day, week or month; the costs split by category
 * beside them.
 */
export function CostOverview() {
  const [range, setRange] = useState<CostRange>('30d')
  const [chart, setChart] = useState<CostChart | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    expenseService
      .getCostChart(range)
      .then((data) => {
        if (!cancelled) setChart(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Could not load the money chart.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [range, attempt])

  const shown = chart && chart.range === range ? chart : null
  const totals = shown?.totals
  const costTotal = totals?.totalCosts ?? 0

  const tiles = [
    { label: 'Revenue', value: totals?.revenue, tone: 'text-emerald-700', dot: COLORS.revenue },
    { label: 'Expenses', value: totals?.expenses, tone: 'text-red-600', dot: COLORS.expenses },
    { label: 'Salaries', value: totals?.salaries, tone: 'text-pink-600', dot: COLORS.salaries },
  ]

  return (
    <section>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="text-sm font-semibold text-slate-700">Money In & Out</h2>
          <span className="truncate text-xs text-slate-400">Revenue, garage costs and profit</span>
        </div>
        <div role="tablist" aria-label="Period" className="grid grid-cols-5 rounded-lg bg-slate-100 p-1 sm:inline-grid">
          {COST_RANGES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={range === option.value}
              onClick={() => setRange(option.value)}
              className={cn(
                'h-8 whitespace-nowrap rounded-md px-2 text-xs font-semibold transition-colors sm:px-3',
                range === option.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              )}
            >
              <span className="sm:hidden">{option.short}</span>
              <span className="hidden sm:inline">{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-500" />
          <p className="min-w-0 flex-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          {/* The four figures: what came in, what went out, what is left. */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="rounded-lg bg-slate-50 px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: tile.dot }} />
                  {tile.label}
                </p>
                {loading && !shown ? (
                  <Skeleton className="mt-1 h-6 w-20" />
                ) : (
                  <p className={cn('mt-0.5 text-lg font-bold', tile.tone)}>{formatCurrency(tile.value ?? 0)}</p>
                )}
              </div>
            ))}
            <div
              className={cn(
                'rounded-lg px-3 py-2.5',
                (totals?.profit ?? 0) < 0 ? 'bg-red-50' : 'bg-emerald-50',
              )}
            >
              <p className="text-xs font-semibold text-slate-600">{(totals?.profit ?? 0) < 0 ? 'Loss' : 'Profit'}</p>
              {loading && !shown ? (
                <Skeleton className="mt-1 h-6 w-20" />
              ) : (
                <p className={cn('mt-0.5 text-lg font-bold', (totals?.profit ?? 0) < 0 ? 'text-red-700' : 'text-emerald-700')}>
                  {signedCurrency(totals?.profit ?? 0)}
                </p>
              )}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-5">
            {/* Bars: revenue beside the costs (expenses + salaries stacked). */}
            <div className="min-w-0 lg:col-span-3">
              <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.revenue }} /> Revenue
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.expenses }} /> Expenses
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS.salaries }} /> Salaries
                </span>
                {shown && <span className="ml-auto text-slate-400">{shown.title}</span>}
              </div>
              <div className="h-60">
                {loading && !shown ? (
                  <Skeleton className="h-full w-full rounded-lg" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={shown?.buckets ?? []} margin={{ top: 4, right: 4, bottom: 0, left: 0 }} barGap={2}>
                      <CartesianGrid vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickFormatter={(label: string) => t(label)}
                        interval="preserveStartEnd"
                        minTickGap={12}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: '#94a3b8' }}
                        tickFormatter={compactCurrency}
                        allowDecimals={false}
                        width={52}
                      />
                      <Tooltip cursor={{ fill: '#f8fafc' }} content={<ChartTooltip />} />
                      <Bar dataKey="revenue" name="Revenue" fill={COLORS.revenue} radius={[3, 3, 0, 0]} maxBarSize={22} />
                      <Bar dataKey="expenses" name="Expenses" stackId="cost" fill={COLORS.expenses} maxBarSize={22} />
                      <Bar dataKey="salaries" name="Salaries" stackId="cost" fill={COLORS.salaries} radius={[3, 3, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Where the money went. */}
            <div className="lg:col-span-2">
              <p className="mb-2 text-xs font-semibold text-slate-600">Where the money went</p>
              {loading && !shown ? (
                <div className="space-y-2">
                  {[0, 1, 2].map((n) => (
                    <Skeleton key={n} className="h-8 w-full" />
                  ))}
                </div>
              ) : shown && shown.byCategory.length ? (
                <ul className="space-y-2.5">
                  {shown.byCategory.slice(0, 6).map((row) => {
                    const info = expenseCategoryInfo(row.category)
                    const share = costTotal > 0 ? Math.round((row.amount / costTotal) * 100) : 0
                    return (
                      <li key={row.category}>
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate text-slate-700">{info.label}</span>
                          <span className="shrink-0 font-semibold text-slate-900">
                            {formatCurrency(row.amount)} <span className="text-xs font-normal text-slate-400">{share}%</span>
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                          <div className="h-1.5 rounded-full" style={{ width: `${Math.max(share, 2)}%`, background: info.color }} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
                  No costs in this period yet.
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                  to="/app/expenses"
                  state={{ add: true }}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700"
                >
                  <Plus className="h-4 w-4" /> Add Expense
                </Link>
                <Link
                  to="/app/expenses"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  View All <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

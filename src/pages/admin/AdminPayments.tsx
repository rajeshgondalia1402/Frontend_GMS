import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarRange, CreditCard, IndianRupee, RotateCcw, Store, X } from 'lucide-react'
import {
  DEFAULT_PAGE_SIZE,
  PageHeader,
  PaginationBar,
  ResponsiveList,
  SearchInput,
  SortBar,
  StatCard,
} from '@/components/common'
import type { Column, SortBarField, SortOrder } from '@/components/common'
import { ExportButtons } from '@/components/common/ExportButtons'
import { Badge, EmptyState, ErrorState, Input, LoadingState, Select, useToast } from '@/components/ui'
import type { Tone } from '@/components/ui/Badge'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { planLabel, planTone } from '@/lib/adminReport'
import { downloadReport } from '@/lib/report'
import type { ReportFormat } from '@/lib/report'
import type { ExportColumn } from '@/lib/excel'
import { cn, formatCurrency, formatDate } from '@/lib/utils'
import { adminService } from '@/services/adminService'
import { ApiError } from '@/services/httpClient'
import type {
  AdminPaymentRow,
  AdminPaymentsData,
  AdminPaymentsSortBy,
  PaidPlan,
  PaymentStatusFilter,
  SubscriptionPaymentStatus,
} from '@/types/admin'

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

const STATUS_LABELS: Record<SubscriptionPaymentStatus, string> = {
  SUCCESS: 'Successful',
  PENDING: 'Pending',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
}

const STATUS_TONES: Record<SubscriptionPaymentStatus, Tone> = {
  SUCCESS: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
  REFUNDED: 'neutral',
}

/** Successful first: that is the money received, and the page's default. */
const STATUS_TABS: { value: PaymentStatusFilter; label: string }[] = [
  { value: 'SUCCESS', label: 'Successful' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REFUNDED', label: 'Refunded' },
  { value: 'ALL', label: 'All attempts' },
]

const PLAN_OPTIONS: { value: '' | PaidPlan; label: string }[] = [
  { value: '', label: 'All plans' },
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'YEARLY', label: 'Yearly' },
]

const PURPOSE_LABELS: Record<string, string> = {
  NEW: 'New purchase',
  RENEWAL: 'Renewal',
  PLAN_CHANGE: 'Plan change',
}
const purposeLabel = (purpose: string) => PURPOSE_LABELS[purpose] ?? purpose

/** "02-Dec-2026, 4:05 pm" in Indian time. */
function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const time = new Date(iso).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
  return `${formatDate(iso)}, ${time}`
}

/** The day a payment belongs to: when it was paid, or when it was started. */
const paymentDay = (p: AdminPaymentRow) => p.paidAt ?? p.createdAt

/** Local demo data only — never real Razorpay money. */
const isDemo = (p: AdminPaymentRow) => p.gateway !== 'RAZORPAY'

function DemoTag() {
  return (
    <span
      title="Demo payment from local demo data, not a real Razorpay payment"
      className="rounded bg-slate-100 px-1 font-sans text-[10px] font-semibold uppercase text-slate-500"
    >
      Demo
    </span>
  )
}

// ---------------------------------------------------------------------------
// Date presets
// ---------------------------------------------------------------------------

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Indian financial year: 1 April to 31 March. */
function financialYearStart(now: Date): Date {
  const year = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
  return new Date(year, 3, 1)
}

const PRESETS: { key: string; label: string; range: (now: Date) => [string, string] }[] = [
  {
    key: 'this-month',
    label: 'This month',
    range: (now) => [ymd(new Date(now.getFullYear(), now.getMonth(), 1)), ymd(now)],
  },
  {
    key: 'last-month',
    label: 'Last month',
    range: (now) => [
      ymd(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      ymd(new Date(now.getFullYear(), now.getMonth(), 0)),
    ],
  },
  {
    key: 'last-3-months',
    label: 'Last 3 months',
    range: (now) => [ymd(new Date(now.getFullYear(), now.getMonth() - 2, 1)), ymd(now)],
  },
  {
    key: 'this-fy',
    label: 'This financial year',
    range: (now) => [ymd(financialYearStart(now)), ymd(now)],
  },
]

/** "1-Nov-2026 to 30-Nov-2026", "From 1-Nov-2026", "All time"… */
function periodText(fromDate: string, toDate: string): string {
  if (fromDate && toDate) return `${formatDate(fromDate)} to ${formatDate(toDate)}`
  if (fromDate) return `From ${formatDate(fromDate)}`
  if (toDate) return `Up to ${formatDate(toDate)}`
  return 'All time'
}

// ---------------------------------------------------------------------------
// Sorting and export
// ---------------------------------------------------------------------------

interface SortState {
  field: AdminPaymentsSortBy
  order: SortOrder
}

const DEFAULT_SORT: SortState = { field: 'paymentDate', order: 'desc' }

const SORT_FIELDS: SortBarField[] = [
  { key: 'paymentDate', label: 'Paid on' },
  { key: 'amount', label: 'Amount' },
]

const EXPORT_COLUMNS: ExportColumn<AdminPaymentRow>[] = [
  { header: 'Payment ID', value: (p) => p.paymentId ?? '—', align: 'left', width: 22 },
  { header: 'Garage Name', value: (p) => p.garage?.garageName, width: 24 },
  { header: 'Owner Name', value: (p) => p.garage?.ownerName, width: 20 },
  { header: 'Owner Mobile', value: (p) => p.garage?.mobileNumber, align: 'left', width: 14 },
  { header: 'City', value: (p) => p.garage?.city, width: 14 },
  { header: 'Plan', value: (p) => (p.plan ? planLabel(p.plan) : '—'), width: 10 },
  { header: 'Type', value: (p) => purposeLabel(p.purpose), width: 13 },
  { header: 'Amount', value: (p) => p.amount, align: 'right', width: 11 },
  { header: 'Status', value: (p) => STATUS_LABELS[p.status] ?? p.status, align: 'center', width: 11 },
  { header: 'Paid On', value: (p) => formatDateTime(paymentDay(p)), align: 'center', width: 20 },
  { header: 'Order ID', value: (p) => p.orderId, align: 'left', width: 24 },
  { header: 'Gateway', value: (p) => (isDemo(p) ? `${p.gateway} (demo data)` : p.gateway), width: 16 },
  { header: 'Failure Reason', value: (p) => p.failureReason, wrap: true, width: 26 },
]

/** The PDF is printed on a page, so it keeps the columns an accountant reads. */
const PDF_COLUMNS: ExportColumn<AdminPaymentRow>[] = [
  { header: 'Payment ID', value: (p) => p.paymentId ?? '—', align: 'left' },
  { header: 'Garage', value: (p) => p.garage?.garageName },
  { header: 'Mobile', value: (p) => p.garage?.mobileNumber, align: 'left' },
  { header: 'Plan', value: (p) => (p.plan ? planLabel(p.plan) : '—') },
  { header: 'Paid On', value: (p) => formatDate(paymentDay(p)), align: 'center' },
  { header: 'Status', value: (p) => STATUS_LABELS[p.status] ?? p.status, align: 'center' },
  { header: 'Amount', value: (p) => formatCurrency(p.amount), align: 'right' },
]

const plural = (n: number, word: string) => `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`

/**
 * Admin → Payments: the money garages paid for their GaragePilot plans
 * through Razorpay. This is the platform's revenue, not the garages' own job
 * card takings. The figures always count successful payments only; the status
 * tabs let the admin look into pending, failed and refunded attempts as well.
 */
export function AdminPayments() {
  const { toast } = useToast()

  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 350)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [plan, setPlan] = useState<'' | PaidPlan>('')
  const [status, setStatus] = useState<PaymentStatusFilter>('SUCCESS')

  const [data, setData] = useState<AdminPaymentsData | null>(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE)
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const rangeError = fromDate && toDate && fromDate > toDate ? 'To date is before the from date.' : ''

  // Only the newest request may write to state.
  const latestRequest = useRef(0)

  // Any new filter, size or order starts from page one.
  const queryKey = `${search}|${fromDate}|${toDate}|${plan}|${status}|${limit}|${sort.field}:${sort.order}`
  const [lastQueryKey, setLastQueryKey] = useState(queryKey)
  if (lastQueryKey !== queryKey) {
    setLastQueryKey(queryKey)
    setPage(1)
  }

  const filters = useCallback(
    () => ({
      status,
      sortBy: sort.field,
      sortOrder: sort.order,
      ...(search ? { search } : {}),
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
      ...(plan ? { plan } : {}),
    }),
    [status, sort, search, fromDate, toDate, plan],
  )

  const fetchPage = useCallback(async () => {
    // A reversed range is shown under the field; asking would only be a 400.
    if (rangeError) return
    const requestId = ++latestRequest.current
    setLoading(true)
    setError(null)

    try {
      const result = await adminService.listPayments({ page, limit, ...filters() })
      if (requestId !== latestRequest.current) return
      setData(result)
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load payments.')
      setData(null)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [page, limit, filters, rangeError])

  useEffect(() => {
    void fetchPage()
  }, [fetchPage])

  const handleSort = (sortKey: string) =>
    setSort((current) =>
      current.field === sortKey
        ? { ...current, order: current.order === 'asc' ? 'desc' : 'asc' }
        : { field: sortKey as AdminPaymentsSortBy, order: 'desc' },
    )

  const applyPreset = (range: [string, string]) => {
    setFromDate(range[0])
    setToDate(range[1])
  }
  const activePreset = PRESETS.find((p) => {
    const [from, to] = p.range(new Date())
    return from === fromDate && to === toDate
  })?.key

  const narrowed = Boolean(query.trim() || fromDate || toDate || plan)
  const clearFilters = () => {
    setQuery('')
    setFromDate('')
    setToDate('')
    setPlan('')
  }

  const rows = data?.payments ?? []
  const summary = data?.summary
  const counts = data?.statusCounts
  const period = periodText(fromDate, toDate)
  const statusLabel = STATUS_TABS.find((t) => t.value === status)?.label ?? status

  /**
   * Downloads every payment the filters match, not just the page on screen:
   * the list is asked for once more with a page big enough to hold them all.
   */
  const exportReport = async (format: ReportFormat) => {
    if (!data || data.pagination.total === 0) return
    try {
      const all = await adminService.listPayments({
        page: 1,
        limit: data.pagination.total,
        ...filters(),
      })
      const sum = all.summary
      const filterMeta = [
        { label: 'Period', value: period },
        { label: 'Status', value: statusLabel },
        { label: 'Plan', value: PLAN_OPTIONS.find((o) => o.value === plan)?.label ?? 'All plans' },
        { label: 'Search', value: search || 'None' },
      ]
      const info = {
        title: 'Subscription Payments',
        subtitle: `Money garages paid for GaragePilot plans — ${period}`,
        sheetName: 'Payments',
        includeIndex: true,
      }
      const owner = { garageName: 'GaragePilot Admin', ownerName: 'Platform revenue report' }

      if (format === 'excel') {
        await downloadReport(
          'excel',
          'subscription-payments',
          {
            ...info,
            meta: [
              ...filterMeta,
              { label: 'Total Received', value: formatCurrency(sum.totalAmount) },
              { label: 'Successful Payments', value: sum.paymentCount },
              { label: 'Paying Garages', value: sum.payingGarages },
              {
                label: 'Monthly Plan',
                value: `${formatCurrency(sum.byPlan.MONTHLY.amount)} (${sum.byPlan.MONTHLY.count})`,
              },
              {
                label: 'Yearly Plan',
                value: `${formatCurrency(sum.byPlan.YEARLY.amount)} (${sum.byPlan.YEARLY.count})`,
              },
              ...(sum.refundedCount
                ? [{ label: 'Refunded', value: `${formatCurrency(sum.refundedAmount)} (${sum.refundedCount})` }]
                : []),
            ],
          },
          EXPORT_COLUMNS,
          all.payments,
          owner,
        )
        return
      }

      // The money only adds up when the list is the money received.
      const listTotal = all.payments.reduce((total, p) => total + p.amount, 0)
      await downloadReport(
        'pdf',
        'subscription-payments',
        { ...info, meta: filterMeta },
        PDF_COLUMNS,
        all.payments,
        owner,
        {
          cards: [
            { label: 'Total Received', value: formatCurrency(sum.totalAmount), hint: 'Successful payments only' },
            { label: 'Payments', value: sum.paymentCount.toLocaleString('en-IN'), hint: `From ${plural(sum.payingGarages, 'garage')}` },
            { label: 'Average Payment', value: formatCurrency(sum.averageAmount) },
            { label: 'Highest Payment', value: formatCurrency(sum.highestAmount) },
          ],
          breakdown: {
            title: 'By plan (successful payments)',
            headers: ['Plan', 'Payments', 'Amount', 'Share'],
            rows: (['MONTHLY', 'YEARLY'] as PaidPlan[]).map((p) => [
              planLabel(p),
              String(sum.byPlan[p].count),
              formatCurrency(sum.byPlan[p].amount),
              sum.totalAmount > 0
                ? `${Math.round((sum.byPlan[p].amount / sum.totalAmount) * 100)}%`
                : '0%',
            ]),
          },
          tableTitle: `${statusLabel} payments`,
          totals: {
            label: `Total (${plural(all.payments.length, 'payment')})`,
            values: { Amount: formatCurrency(Math.round(listTotal * 100) / 100) },
          },
        },
      )
    } catch (cause) {
      toast(cause instanceof ApiError ? cause.message : 'Could not download the report.', 'error')
    }
  }

  const statusBadge = (s: SubscriptionPaymentStatus) => (
    <Badge tone={STATUS_TONES[s] ?? 'neutral'}>{STATUS_LABELS[s] ?? s}</Badge>
  )

  const columns: Column<AdminPaymentRow>[] = [
    {
      header: 'Payment ID',
      className: 'min-w-[10rem]',
      accessor: (p) => (
        <div className="min-w-0 max-w-[13rem]">
          <p className="flex items-center gap-1 font-mono text-xs font-semibold text-slate-900">
            <span className="truncate" title={p.paymentId ?? undefined}>
              {p.paymentId ?? '—'}
            </span>
            {isDemo(p) && <DemoTag />}
          </p>
          <p className="truncate font-mono text-[11px] text-slate-400" title={p.orderId}>
            {p.orderId}
          </p>
        </div>
      ),
    },
    {
      header: 'Garage',
      className: 'min-w-[10rem]',
      accessor: (p) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{p.garage?.garageName ?? '—'}</p>
          <p className="whitespace-nowrap text-xs text-slate-500">
            {p.garage ? `${p.garage.ownerName} · ${p.garage.mobileNumber}` : ''}
          </p>
        </div>
      ),
    },
    {
      header: 'Plan',
      accessor: (p) => (
        <div className="flex flex-col items-start gap-0.5">
          {p.plan ? <Badge tone={planTone(p.plan)}>{planLabel(p.plan)}</Badge> : '—'}
          <span className="text-xs text-slate-500">{purposeLabel(p.purpose)}</span>
        </div>
      ),
    },
    {
      header: 'Amount',
      sortKey: 'amount',
      align: 'right',
      accessor: (p) => (
        <span className="whitespace-nowrap font-semibold text-slate-900">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      header: 'Paid On',
      sortKey: 'paymentDate',
      className: 'whitespace-nowrap',
      accessor: (p) => <span className="text-slate-600">{formatDateTime(paymentDay(p))}</span>,
    },
    {
      header: 'Status',
      accessor: (p) => (
        <div className="flex flex-col items-start gap-0.5">
          {statusBadge(p.status)}
          {p.failureReason && (
            <span className="max-w-[12rem] truncate text-xs text-red-500" title={p.failureReason}>
              {p.failureReason}
            </span>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Subscription Payments"
        subtitle="Money garages paid for their GaragePilot plans"
        action={
          <ExportButtons
            onExport={exportReport}
            disabled={!data || data.pagination.total === 0 || Boolean(rangeError)}
          />
        }
      />

      {/* What was received in the window — successful payments only. */}
      <div className="mb-2 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Received"
          value={summary ? formatCurrency(summary.totalAmount) : '—'}
          trend={summary ? `Avg ${formatCurrency(summary.averageAmount)}` : undefined}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          label="Payments"
          value={summary ? summary.paymentCount.toLocaleString('en-IN') : '—'}
          trend={summary ? `From ${plural(summary.payingGarages, 'garage')}` : undefined}
          icon={Store}
          tone="primary"
        />
        <StatCard
          label="Monthly"
          value={summary ? formatCurrency(summary.byPlan.MONTHLY.amount) : '—'}
          trend={summary ? plural(summary.byPlan.MONTHLY.count, 'payment') : undefined}
          icon={CreditCard}
          tone="info"
        />
        <StatCard
          label="Yearly"
          value={summary ? formatCurrency(summary.byPlan.YEARLY.amount) : '—'}
          trend={summary ? plural(summary.byPlan.YEARLY.count, 'payment') : undefined}
          icon={CreditCard}
          tone="success"
        />
      </div>
      <p className="mb-4 text-xs text-slate-500">
        {period} · Counts successful payments only — pending and failed attempts are not revenue.
        {summary && summary.refundedCount > 0 && (
          <span className="ml-1 inline-flex items-center gap-1 text-amber-700">
            <RotateCcw className="h-3 w-3" />
            {formatCurrency(summary.refundedAmount)} refunded ({summary.refundedCount}) is not deducted.
          </span>
        )}
      </p>

      {/* Filters */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-card sm:p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Payment ID, garage name or owner mobile..."
          />
          <Input
            type="date"
            aria-label="From date"
            title="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            type="date"
            aria-label="To date"
            title="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(e) => setToDate(e.target.value)}
            error={rangeError || undefined}
          />
          <Select
            aria-label="Plan"
            options={PLAN_OPTIONS}
            value={plan}
            onChange={(e) => setPlan(e.target.value as '' | PaidPlan)}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <CalendarRange className="h-4 w-4 text-slate-400" />
          {PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyPreset(preset.range(new Date()))}
              aria-pressed={activePreset === preset.key}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                activePreset === preset.key
                  ? 'border-primary-200 bg-primary-50 text-primary-700'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50',
              )}
            >
              {preset.label}
            </button>
          ))}
          {narrowed && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <X className="h-3.5 w-3.5" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Status: what the list shows. The figures above stay on received money. */}
      <div
        role="group"
        aria-label="Payment status"
        className="mb-4 flex w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 sm:w-auto sm:inline-flex"
      >
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value
          const count =
            counts &&
            (tab.value === 'ALL'
              ? Object.values(counts).reduce((a, b) => a + b, 0)
              : counts[tab.value as SubscriptionPaymentStatus])
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={active}
              onClick={() => setStatus(tab.value)}
              className={cn(
                'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {tab.label}
              <span
                className={cn(
                  'rounded-full px-1.5 py-px text-xs font-semibold',
                  active ? 'bg-slate-100 text-slate-700' : 'bg-white/80 text-slate-500',
                )}
              >
                {count ?? '—'}
              </span>
            </button>
          )
        })}
      </div>

      <SortBar
        className="mb-4 lg:hidden"
        fields={SORT_FIELDS}
        sortBy={sort.field}
        sortOrder={sort.order}
        onSort={handleSort}
      />

      {loading && !data ? (
        <LoadingState />
      ) : error ? (
        <ErrorState title="Could not load payments" description={error} onRetry={() => void fetchPage()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No payments found"
          description={
            narrowed || status !== 'SUCCESS'
              ? 'No payments match these filters. Try another period, status or search.'
              : 'Payments appear here once a garage buys a plan through Razorpay.'
          }
        />
      ) : (
        <div className={cn(loading && 'opacity-60 transition-opacity')}>
          <ResponsiveList
            data={rows}
            columns={columns}
            keyField={(p) => p.id}
            sortBy={sort.field}
            sortOrder={sort.order}
            onSort={handleSort}
            renderCard={(p) => (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{p.garage?.garageName ?? '—'}</p>
                    <p className="text-xs text-slate-500">
                      {p.garage ? `${p.garage.ownerName} · ${p.garage.mobileNumber}` : ''}
                    </p>
                  </div>
                  {statusBadge(p.status)}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Payment ID</p>
                    <p className="flex items-center gap-1 font-mono text-xs text-slate-700">
                      <span className="truncate">{p.paymentId ?? '—'}</span>
                      {isDemo(p) && <DemoTag />}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Plan</p>
                    <p className="text-slate-700">
                      {p.plan ? planLabel(p.plan) : '—'} · {purposeLabel(p.purpose)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Paid on</p>
                    <p className="text-slate-700">{formatDateTime(paymentDay(p))}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Amount</p>
                    <p className="text-lg font-bold text-slate-900">{formatCurrency(p.amount)}</p>
                  </div>
                </div>
                {p.failureReason && <p className="mt-2 text-xs text-red-500">{p.failureReason}</p>}
              </div>
            )}
          />

          {data?.pagination && (
            <PaginationBar
              pagination={data.pagination}
              count={rows.length}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
          )}
        </div>
      )}
    </div>
  )
}

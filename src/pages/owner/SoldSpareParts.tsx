import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Boxes, CalendarDays, Car, ClipboardList, IndianRupee, Package, Trophy, User, X } from 'lucide-react'
import {
  DEFAULT_PAGE_SIZE,
  ExportButtons,
  PageHeader,
  PaginationBar,
  ResponsiveList,
  SearchInput,
  StatCard,
} from '@/components/common'
import type { Column } from '@/components/common'
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, useToast } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { sparePartService } from '@/services/sparePartService'
import { ApiError } from '@/services/httpClient'
import { formatServiceDate } from '@/lib/jobCard'
import { paymentStatusLabel, paymentStatusTone } from '@/lib/payment'
import { downloadReport } from '@/lib/report'
import type { ReportFormat } from '@/lib/report'
import type { ExportColumn } from '@/lib/excel'
import { currentMonthRange, formatSalaryDay, todayValue } from '@/lib/salary'
import { qtyWithUnit } from '@/lib/sparePart'
import { cn, formatCurrency } from '@/lib/utils'
import type { Pagination } from '@/types/auth'
import type { SoldPartRow, SoldPartTotal, SoldPartsSummary } from '@/types/sparePart'

type Period = 'month' | 'lastMonth' | '3m' | 'year' | 'all' | 'custom'

/** The from / to days a quick period chip stands for ('' = open). */
function periodRange(period: Exclude<Period, 'custom'>, now = new Date()): { fromDate: string; toDate: string } {
  const year = now.getFullYear()
  const month = now.getMonth()
  switch (period) {
    case 'lastMonth':
      return {
        fromDate: todayValue(new Date(year, month - 1, 1)),
        toDate: todayValue(new Date(year, month, 0)),
      }
    case '3m':
      return {
        fromDate: todayValue(new Date(year, month - 2, 1)),
        toDate: todayValue(now),
      }
    case 'year':
      return { fromDate: `${year}-01-01`, toDate: todayValue(now) }
    case 'all':
      return { fromDate: '', toDate: '' }
    default:
      return currentMonthRange(now)
  }
}

const PERIODS: { value: Exclude<Period, 'custom'>; label: string }[] = [
  { value: 'month', label: 'This Month' },
  { value: 'lastMonth', label: 'Last Month' },
  { value: '3m', label: '3 Months' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
]

function periodLabel(fromDate: string, toDate: string): string {
  const month = currentMonthRange()
  if (fromDate === month.fromDate && toDate === month.toDate) {
    return new Date().toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    })
  }
  if (fromDate && toDate) return `${formatSalaryDay(fromDate)} to ${formatSalaryDay(toDate)}`
  if (fromDate) return `From ${formatSalaryDay(fromDate)}`
  if (toDate) return `Up to ${formatSalaryDay(toDate)}`
  return 'All time'
}

const vehicleName = (row: SoldPartRow) => [row.vehicle.brand, row.vehicle.model].filter(Boolean).join(' ')
const partName = (row: SoldPartRow) => row.sparePart?.name ?? row.description

const EXPORT_COLUMNS: ExportColumn<SoldPartRow>[] = [
  {
    header: 'Date',
    value: (r) => formatServiceDate(r.serviceJob.serviceDate),
    width: 12,
  },
  { header: 'Job No.', value: (r) => r.serviceJob.jobNumber, width: 16 },
  { header: 'Customer', value: (r) => r.customer.fullName, width: 20 },
  { header: 'Mobile', value: (r) => r.customer.mobileNumber, width: 14 },
  { header: 'Vehicle No.', value: (r) => r.vehicle.vehicleNumber, width: 14 },
  { header: 'Vehicle', value: (r) => vehicleName(r), width: 16 },
  { header: 'Spare Part', value: (r) => partName(r), width: 24 },
  {
    header: 'Qty',
    value: (r) => qtyWithUnit(r.qty, r.sparePart?.unit),
    width: 10,
  },
  { header: 'Rate', value: (r) => r.rate, width: 12 },
  { header: 'Amount', value: (r) => r.amount, width: 14 },
]

/** The PDF drops the make / model so the table fits an A4 page, and shows money as money. */
const PDF_COLUMNS: ExportColumn<SoldPartRow>[] = [
  { header: 'Date', value: (r) => formatServiceDate(r.serviceJob.serviceDate) },
  { header: 'Job No.', value: (r) => r.serviceJob.jobNumber },
  { header: 'Customer', value: (r) => r.customer.fullName },
  { header: 'Mobile', value: (r) => r.customer.mobileNumber },
  { header: 'Vehicle No.', value: (r) => r.vehicle.vehicleNumber },
  { header: 'Spare Part', value: (r) => partName(r), wrap: true },
  {
    header: 'Qty',
    value: (r) => qtyWithUnit(r.qty, r.sparePart?.unit),
    align: 'right',
  },
  { header: 'Rate', value: (r) => formatCurrency(r.rate), align: 'right' },
  { header: 'Amount', value: (r) => formatCurrency(r.amount), align: 'right' },
]

/**
 * Sold Spare Parts: every part that went out of stock on a job card - which
 * part, on which job card, for which customer's car - with what it earned. A
 * line typed by hand (labour, a part bought for that job) is not stock, so it
 * is not listed. The part chips are the per-part totals, and a tap on one
 * narrows the list to it.
 */
export function SoldSpareParts() {
  const { toast } = useToast()
  const { user } = useAuth()

  const [period, setPeriod] = useState<Period>('month')
  const [initialRange] = useState(() => periodRange('month'))
  const [fromDate, setFromDate] = useState(initialRange.fromDate)
  const [toDate, setToDate] = useState(initialRange.toDate)
  const [partId, setPartId] = useState('')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 350)

  const [rows, setRows] = useState<SoldPartRow[]>([])
  const [summary, setSummary] = useState<SoldPartsSummary | null>(null)
  // The per-part split ignores the part chip, so every chip keeps its own total.
  const [split, setSplit] = useState<SoldPartTotal[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const latestRequest = useRef(0)

  const rangeError = fromDate && toDate && fromDate > toDate ? 'To date is before the from date.' : ''

  // A new filter starts from page one.
  const queryKey = `${search}|${fromDate}|${toDate}|${partId}|${limit}`
  const [lastQueryKey, setLastQueryKey] = useState(queryKey)
  if (lastQueryKey !== queryKey) {
    setLastQueryKey(queryKey)
    setPage(1)
  }

  const baseParams = useCallback(
    () => ({
      ...(search ? { search } : {}),
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    }),
    [search, fromDate, toDate],
  )

  const fetchPage = useCallback(async () => {
    if (rangeError) return
    const requestId = ++latestRequest.current
    setLoading(true)
    setError(null)
    try {
      const [data, all] = await Promise.all([
        sparePartService.listSoldParts({
          ...baseParams(),
          ...(partId ? { sparePartId: partId } : {}),
          page,
          limit,
        }),
        // Only needed for the chips' totals when one part is picked.
        partId
          ? sparePartService.listSoldParts({
              ...baseParams(),
              page: 1,
              limit: 1,
            })
          : Promise.resolve(null),
      ])
      if (requestId !== latestRequest.current) return
      setRows(data.rows ?? [])
      setSummary(data.summary ?? null)
      setSplit((all ?? data).summary.byPart ?? [])
      setPagination(data.pagination ?? null)
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load sold spare parts.')
      setRows([])
      setSummary(null)
      setPagination(null)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [page, limit, partId, rangeError, baseParams])

  useEffect(() => {
    void fetchPage()
  }, [fetchPage])

  const pickPeriod = (next: Exclude<Period, 'custom'>) => {
    const range = periodRange(next)
    setPeriod(next)
    setFromDate(range.fromDate)
    setToDate(range.toDate)
  }

  const narrowed = Boolean(search) || Boolean(partId)
  const clearFilters = () => {
    setQuery('')
    setPartId('')
  }

  const exportReport = async (format: ReportFormat) => {
    if (!pagination || pagination.total === 0) return
    try {
      const all = await sparePartService.listSoldParts({
        ...baseParams(),
        ...(partId ? { sparePartId: partId } : {}),
        page: 1,
        limit: pagination.total,
      })
      const picked = split.find((p) => p.sparePartId === partId)
      const info = {
        title: 'Sold Spare Parts',
        subtitle: periodLabel(fromDate, toDate),
        sheetName: 'Sold Spare Parts',
        includeIndex: true,
        meta: [
          { label: 'Period', value: periodLabel(fromDate, toDate) },
          { label: 'Part', value: picked ? picked.name : 'All parts' },
          {
            label: 'Total Sale',
            value: formatCurrency(all.summary.totalAmount),
          },
          { label: 'Job Cards', value: String(all.summary.jobCards) },
          { label: 'Search', value: search || 'None' },
        ],
      }
      if (format === 'excel') {
        await downloadReport('excel', 'sold-spare-parts', info, EXPORT_COLUMNS, all.rows)
        return
      }
      await downloadReport(
        'pdf',
        'sold-spare-parts',
        info,
        PDF_COLUMNS,
        all.rows,
        {
          garageName: user?.garageName,
          ownerName: user?.ownerName,
          mobileNumber: user?.mobileNumber,
          city: user?.city,
          email: user?.email,
        },
        {
          cards: [
            {
              label: 'Total Sale',
              value: formatCurrency(all.summary.totalAmount),
            },
            { label: 'Job Cards', value: String(all.summary.jobCards) },
            { label: 'Parts Sold', value: String(all.summary.lines) },
          ],
          tableTitle: 'Parts sold on job cards',
        },
      )
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not download the report.', 'error')
    }
  }

  const jobLink = (r: SoldPartRow) => (
    <Link
      to={`/app/job-cards/${r.serviceJob.id}`}
      className="font-semibold text-primary-600 hover:text-primary-700"
      onClick={(e) => e.stopPropagation()}
    >
      {r.serviceJob.jobNumber}
    </Link>
  )

  const partCell = (r: SoldPartRow) => (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
        <Package className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{partName(r)}</p>
        <p className="text-xs text-slate-500">
          {qtyWithUnit(r.qty, r.sparePart?.unit)} × {formatCurrency(r.rate)}
        </p>
      </div>
    </div>
  )

  const customerCell = (r: SoldPartRow) => (
    <div className="min-w-0">
      <p className="truncate font-medium text-slate-800">{r.customer.fullName}</p>
      <p className="text-xs text-slate-500">{r.customer.mobileNumber}</p>
    </div>
  )

  const vehicleCell = (r: SoldPartRow) => (
    <div className="min-w-0">
      <p className="whitespace-nowrap font-mono text-sm font-semibold text-slate-800">{r.vehicle.vehicleNumber}</p>
      {vehicleName(r) && <p className="truncate text-xs text-slate-500">{vehicleName(r)}</p>}
    </div>
  )

  const columns: Column<SoldPartRow>[] = [
    { header: 'Spare Part', accessor: partCell },
    {
      header: 'Job Card',
      accessor: (r) => (
        <div className="whitespace-nowrap">
          {jobLink(r)}
          <p className="text-xs text-slate-500">{formatServiceDate(r.serviceJob.serviceDate)}</p>
        </div>
      ),
    },
    { header: 'Customer', accessor: customerCell },
    { header: 'Vehicle', accessor: vehicleCell },
    {
      header: 'Amount',
      align: 'right',
      accessor: (r) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold text-slate-900">{formatCurrency(r.amount)}</p>
          <Badge tone={paymentStatusTone(r.serviceJob.paymentStatus)}>
            {paymentStatusLabel(r.serviceJob.paymentStatus)}
          </Badge>
        </div>
      ),
    },
  ]

  const renderCard = (r: SoldPartRow) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        {partCell(r)}
        <p className="shrink-0 text-base font-semibold text-slate-900">{formatCurrency(r.amount)}</p>
      </div>
      <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
        <p className="flex items-center gap-2 text-slate-700">
          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate font-medium">{r.customer.fullName}</span>
          <span className="shrink-0 text-xs text-slate-500">{r.customer.mobileNumber}</span>
        </p>
        <p className="flex items-center gap-2 text-slate-700">
          <Car className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="font-mono font-semibold">{r.vehicle.vehicleNumber}</span>
          {vehicleName(r) && <span className="truncate text-xs text-slate-500">{vehicleName(r)}</span>}
        </p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="flex items-center gap-1.5">
          <ClipboardList className="h-3.5 w-3.5" /> {jobLink(r)}
        </span>
        <span className="flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5" /> {formatServiceDate(r.serviceJob.serviceDate)}
          <Badge tone={paymentStatusTone(r.serviceJob.paymentStatus)}>
            {paymentStatusLabel(r.serviceJob.paymentStatus)}
          </Badge>
        </span>
      </div>
    </div>
  )

  // Follows the filters, so with one part picked it names that part.
  const top = summary?.byPart[0]

  return (
    <div>
      <PageHeader
        title="Sold Spare Parts"
        subtitle={`${periodLabel(fromDate, toDate)} · parts used on job cards`}
        action={
          <Link to="/app/spare-parts">
            <Button variant="outline" leftIcon={<Boxes className="h-4 w-4" />}>
              <span className="hidden sm:inline">Spare Parts Stock</span>
              <span className="sm:hidden">Stock</span>
            </Button>
          </Link>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          label="Parts Sale"
          value={summary ? formatCurrency(summary.totalAmount) : '—'}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          label="Job Cards"
          value={summary ? String(summary.jobCards) : '—'}
          icon={ClipboardList}
          tone="primary"
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label="Sold Most"
            value={top ? top.name : '—'}
            trend={top ? `${qtyWithUnit(top.qty, top.unit)} · ${formatCurrency(top.amount)}` : undefined}
            icon={Trophy}
            tone="warning"
          />
        </div>
      </div>

      {/* Period chips, search and dates. */}
      <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3 shadow-card">
        <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {PERIODS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => pickPeriod(option.value)}
              className={cn(
                'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors',
                period === option.value
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="md:col-span-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search customer, mobile, vehicle no., job no. or part..."
            />
          </div>
          <Input
            type="date"
            aria-label="From date"
            title="From date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => {
              setPeriod('custom')
              setFromDate(event.target.value)
            }}
          />
          <Input
            type="date"
            aria-label="To date"
            title="To date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => {
              setPeriod('custom')
              setToDate(event.target.value)
            }}
            error={rangeError || undefined}
          />
        </div>

        {/* Per-part totals; a tap narrows the list to that part. */}
        {split.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-medium text-slate-500">By spare part</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setPartId('')}
                className={cn(
                  'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium transition-colors',
                  !partId
                    ? 'border-primary-500 bg-primary-50 text-primary-700'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                All parts
              </button>
              {split.map((part) => (
                <button
                  key={part.sparePartId}
                  type="button"
                  onClick={() => setPartId(part.sparePartId === partId ? '' : part.sparePartId)}
                  className={cn(
                    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors',
                    part.sparePartId === partId
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <span className="font-medium">{part.name}</span>
                  <span className="text-xs text-slate-500">
                    {qtyWithUnit(part.qty, part.unit)} · {formatCurrency(part.amount)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {narrowed && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">The totals count only the parts these filters match.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <X className="h-3.5 w-3.5" /> Clear filters
            </button>
          </div>
        )}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-700">Parts sold{summary ? ` (${summary.lines})` : ''}</h2>
        <ExportButtons onExport={exportReport} disabled={!pagination || pagination.total === 0} />
      </div>

      {loading && rows.length === 0 ? (
        <LoadingState />
      ) : error ? (
        <ErrorState title="Could not load sold spare parts" description={error} onRetry={() => void fetchPage()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Package}
          title={narrowed ? 'No parts match' : 'No spare parts sold in this period'}
          description={
            narrowed
              ? 'Try a different search or part.'
              : 'Parts picked from your stock on a job card show here — with the job card, customer and car. Try another period.'
          }
          action={
            narrowed ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : period !== 'all' ? (
              <Button variant="outline" onClick={() => pickPeriod('all')}>
                Show all time
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className={cn(loading && 'opacity-60')}>
            <ResponsiveList data={rows} columns={columns} keyField={(r) => r.id} renderCard={renderCard} />
          </div>
          {pagination && (
            <PaginationBar
              pagination={pagination}
              count={rows.length}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
          )}
        </>
      )}
    </div>
  )
}

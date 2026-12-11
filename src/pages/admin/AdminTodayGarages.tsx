import { useCallback, useEffect, useRef, useState } from 'react'
import { CalendarDays, Clock, CreditCard, MapPin, Phone, UserPlus, XCircle } from 'lucide-react'
import {
  DEFAULT_PAGE_SIZE,
  PageHeader,
  PaginationBar,
  ResponsiveList,
  SearchInput,
  SortBar,
} from '@/components/common'
import type { Column, SortBarField, SortOrder } from '@/components/common'
import { Badge, EmptyState, ErrorState, LoadingState } from '@/components/ui'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import {
  daysLeftClass,
  daysLeftLabel,
  planLabel,
  planPriceLabel,
  planTone,
  periodPaymentText,
} from '@/lib/adminReport'
import { AdminStatCard } from '@/components/admin/AdminStatCard'
import { PeriodPaymentCell } from '@/components/admin/PeriodPaymentCell'
import { WhatsappTemplateButton } from '@/components/admin/WhatsappTemplateButton'
import { OpenGaragePanelButton } from '@/components/admin/OpenGaragePanelButton'
import { ACTIVE_GARAGES_TEMPLATES } from '@/lib/adminWhatsappTemplates'
import { formatCount } from '@/lib/dashboard'
import { downloadReport } from '@/lib/report'
import type { ReportFormat } from '@/lib/report'
import { ExportButtons } from '@/components/common/ExportButtons'
import type { ExportColumn } from '@/lib/excel'
import { formatDate } from '@/lib/utils'
import { adminService } from '@/services/adminService'
import { ApiError } from '@/services/httpClient'
import type { Pagination } from '@/types/auth'
import type { ActiveGaragesSortBy, GarageReportRow, TodayGaragesReport } from '@/types/admin'

interface SortState {
  field: ActiveGaragesSortBy
  order: SortOrder
}

/** Newest registration first. */
const DEFAULT_SORT: SortState = { field: 'createdAt', order: 'desc' }

const SORT_FIELDS: SortBarField[] = [
  { key: 'createdAt', label: 'Registered' },
  { key: 'garageName', label: 'Garage' },
  { key: 'ownerName', label: 'Owner' },
  { key: 'city', label: 'City' },
]

/** Today in India as YYYY-MM-DD — what the API counts as "today". */
function istToday(): string {
  return new Date(Date.now() + 330 * 60 * 1000).toISOString().slice(0, 10)
}

/** `2:45 PM`, in Indian time. */
function registeredTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
}

/** `11-Dec-2026` for a YYYY-MM-DD day. */
function dayLabel(day: string): string {
  return formatDate(`${day}T00:00:00+05:30`)
}

const EXPORT_COLUMNS: ExportColumn<GarageReportRow>[] = [
  { header: 'Garage Name', value: ({ garage }) => garage.garageName, width: 24 },
  { header: 'Owner Name', value: ({ garage }) => garage.ownerName, width: 22 },
  { header: 'Mobile Number', value: ({ garage }) => garage.mobileNumber, align: 'left', width: 16 },
  { header: 'Email', value: ({ garage }) => garage.email, width: 26 },
  { header: 'City', value: ({ garage }) => garage.city, width: 16 },
  {
    header: 'Registered At',
    value: ({ garage }) => `${formatDate(garage.registeredAt)} ${registeredTime(garage.registeredAt)}`,
    align: 'center',
    width: 20,
  },
  { header: 'Total Jobs', value: ({ garage }) => garage.totalJobs, align: 'right', width: 11 },
  { header: 'Plan', value: ({ subscription }) => planLabel(subscription.plan), width: 14 },
  { header: 'Plan Price', value: ({ subscription }) => Number(subscription.price) || 0, align: 'right', width: 12 },
  { header: 'Payment', value: ({ subscription }) => periodPaymentText(subscription), width: 34 },
  {
    header: 'End Date',
    value: ({ subscription }) => formatDate(subscription.endDate),
    align: 'center',
    width: 14,
  },
  { header: 'Days Left', value: ({ subscription }) => subscription.pendingDays, align: 'right', width: 11 },
]

/**
 * Reports — Today Registered Garages: the garages that signed up today (Indian
 * time), newest first, so the admin can welcome and follow up with them. Any
 * earlier day can be picked; the report always opens on today.
 */
export function AdminTodayGarages() {
  const today = istToday()
  const [day, setDay] = useState(today)

  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 350)

  const [report, setReport] = useState<TodayGaragesReport | null>(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE)
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const latestRequest = useRef(0)

  // A new day, search, size or order starts from page one.
  const queryKey = `${day}|${search}|${limit}|${sort.field}:${sort.order}`
  const [lastQueryKey, setLastQueryKey] = useState(queryKey)
  if (lastQueryKey !== queryKey) {
    setLastQueryKey(queryKey)
    setPage(1)
  }

  const fetchPage = useCallback(async () => {
    const requestId = ++latestRequest.current
    setLoading(true)
    setError(null)

    try {
      const data = await adminService.listTodayGarages({
        date: day,
        page,
        limit,
        sortBy: sort.field,
        sortOrder: sort.order,
        ...(search ? { search } : {}),
      })
      if (requestId !== latestRequest.current) return
      setReport(data)
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load the registered garages.')
      setReport(null)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [day, search, page, limit, sort])

  useEffect(() => {
    void fetchPage()
  }, [fetchPage])

  const handleSort = (sortKey: string) =>
    setSort((current) =>
      current.field === sortKey
        ? { ...current, order: current.order === 'asc' ? 'desc' : 'asc' }
        : { field: sortKey as ActiveGaragesSortBy, order: 'asc' },
    )

  const rows = report?.garages ?? []
  const pagination: Pagination | null = report?.pagination ?? null
  const counts = report?.counts
  const isToday = day === today
  const dayText = isToday ? 'today' : `on ${dayLabel(day)}`

  const exportList = (format: ReportFormat) =>
    downloadReport(
      format,
      `registered-garages-${day}`,
      {
        title: isToday ? 'Today Registered Garages' : 'Registered Garages',
        subtitle: `GaragePilot Admin — garages registered ${dayText}`,
        sheetName: 'Registered Garages',
        includeIndex: true,
        meta: [
          { label: 'Date', value: dayLabel(day) },
          { label: 'Search', value: search || 'All garages' },
        ],
      },
      EXPORT_COLUMNS,
      rows,
      { garageName: 'GaragePilot Admin', ownerName: 'Platform report' },
    )

  const columns: Column<GarageReportRow>[] = [
    {
      header: 'Garage',
      sortKey: 'garageName',
      className: 'min-w-[9rem]',
      accessor: ({ garage }) => (
        <div className="min-w-0">
          <p className="font-medium text-slate-900">{garage.garageName}</p>
          <p className="text-xs text-slate-500">{garage.city || '—'}</p>
        </div>
      ),
    },
    {
      header: 'Owner',
      sortKey: 'ownerName',
      className: 'min-w-[8.5rem]',
      accessor: ({ garage }) => (
        <div className="min-w-0">
          <p className="text-slate-800">{garage.ownerName}</p>
          <p className="whitespace-nowrap text-xs text-slate-500">{garage.mobileNumber}</p>
        </div>
      ),
    },
    {
      header: 'Registered',
      sortKey: 'createdAt',
      className: 'whitespace-nowrap',
      accessor: ({ garage }) => (
        <div>
          <p className="font-medium text-slate-800">{registeredTime(garage.registeredAt)}</p>
          <p className="text-xs text-slate-500">{formatDate(garage.registeredAt)}</p>
        </div>
      ),
    },
    {
      header: 'Plan',
      accessor: ({ subscription }) => (
        <div className="flex flex-col items-start gap-0.5">
          <Badge tone={planTone(subscription.plan)}>{planLabel(subscription.plan)}</Badge>
          <span className="text-xs text-slate-500">{planPriceLabel(subscription.price)}</span>
        </div>
      ),
    },
    {
      header: 'Payment',
      className: 'hidden min-w-[8rem] xl:table-cell',
      accessor: ({ subscription }) => <PeriodPaymentCell subscription={subscription} />,
    },
    {
      header: 'Days left',
      className: 'whitespace-nowrap',
      accessor: ({ subscription }) => (
        <span className={`font-medium ${daysLeftClass(subscription)}`}>{daysLeftLabel(subscription)}</span>
      ),
    },
    {
      header: 'Total Jobs',
      align: 'right',
      className: 'whitespace-nowrap',
      accessor: ({ garage }) => (
        <span className={garage.totalJobs > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'}>
          {formatCount(garage.totalJobs)}
        </span>
      ),
    },
    {
      header: 'Message',
      align: 'center',
      className: 'w-[4.5rem]',
      accessor: (row) => <WhatsappTemplateButton row={row} templates={ACTIVE_GARAGES_TEMPLATES} />,
    },
    {
      header: 'Panel',
      align: 'center',
      className: 'w-[4.5rem] 2xl:w-[6.5rem]',
      accessor: ({ garage }) => <OpenGaragePanelButton garage={garage} />,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Today Registered Garages"
        subtitle={
          isToday
            ? 'Every garage that registered today, newest first'
            : `Every garage that registered on ${dayLabel(day)}`
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStatCard
          icon={UserPlus}
          label={isToday ? 'Registered today' : 'Registered'}
          value={counts ? formatCount(counts.registered) : '—'}
          tone="primary"
          loading={loading && !report}
        />
        <AdminStatCard
          icon={Clock}
          label="On free trial"
          value={counts ? formatCount(counts.freeTrial) : '—'}
          tone="info"
          loading={loading && !report}
        />
        <AdminStatCard
          icon={CreditCard}
          label="Already paid"
          value={counts ? formatCount(counts.paid) : '—'}
          tone="violet"
          loading={loading && !report}
        />
        <AdminStatCard
          icon={XCircle}
          label="Not active"
          value={counts ? formatCount(counts.notActive) : '—'}
          hint="Trial or plan ended"
          tone="danger"
          loading={loading && !report}
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-2">
          <label className="relative flex items-center">
            <span className="sr-only">Registration date</span>
            <CalendarDays className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={day}
              max={today}
              onChange={(event) => setDay(event.target.value || today)}
              className="h-11 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </label>
          {!isToday && (
            <button
              type="button"
              onClick={() => setDay(today)}
              className="h-11 rounded-lg border border-primary-200 bg-primary-50 px-3 text-sm font-medium text-primary-700 hover:bg-primary-100"
            >
              Today
            </button>
          )}
        </div>
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search owner, garage, city, email or mobile..."
          className="lg:flex-1"
        />
        <ExportButtons onExport={exportList} disabled={rows.length === 0} />
      </div>

      <SortBar
        className="mb-4 lg:hidden"
        fields={SORT_FIELDS}
        sortBy={sort.field}
        sortOrder={sort.order}
        onSort={handleSort}
      />

      {loading && !report ? (
        <LoadingState />
      ) : error ? (
        <ErrorState
          title="Could not load the registered garages"
          description={error}
          onRetry={() => void fetchPage()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title={search ? 'No garages found' : `No garage registered ${dayText}`}
          description={
            search
              ? 'Try a different search.'
              : isToday
                ? 'New garages appear here as soon as they register.'
                : 'Pick another date to see who registered then.'
          }
        />
      ) : (
        <>
          <ResponsiveList
            data={rows}
            columns={columns}
            keyField={(row) => row.garage.id}
            sortBy={sort.field}
            sortOrder={sort.order}
            onSort={handleSort}
            renderCard={(row) => {
              const { garage, subscription } = row
              return (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{garage.garageName}</p>
                      <p className="truncate text-sm text-slate-500">{garage.ownerName}</p>
                    </div>
                    <Badge tone={planTone(subscription.plan)} className="shrink-0 whitespace-nowrap">
                      {planLabel(subscription.plan)}
                    </Badge>
                  </div>

                  <div className="mt-2 space-y-1 text-sm text-slate-600">
                    <p className="flex min-w-0 items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{garage.mobileNumber}</span>
                    </p>
                    {garage.city && (
                      <p className="flex min-w-0 items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{garage.city}</span>
                      </p>
                    )}
                    <p className="flex min-w-0 items-center gap-1.5">
                      <UserPlus className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">
                        Registered {registeredTime(garage.registeredAt)}, {formatDate(garage.registeredAt)}
                      </span>
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-slate-100 pt-3">
                    <span className="text-sm text-slate-600">
                      Total jobs: <span className="font-semibold text-slate-900">{formatCount(garage.totalJobs)}</span>
                    </span>
                    <span className={`whitespace-nowrap text-sm font-semibold ${daysLeftClass(subscription)}`}>
                      {daysLeftLabel(subscription)}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2">
                    <WhatsappTemplateButton row={row} templates={ACTIVE_GARAGES_TEMPLATES} wide />
                    <div className="flex">
                      <OpenGaragePanelButton garage={garage} wide />
                    </div>
                  </div>
                </div>
              )
            }}
          />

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

import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Plus, ReceiptText, TrendingUp, Wallet, X } from 'lucide-react'
import {
  ActionButton,
  DEFAULT_PAGE_SIZE,
  ExportButtons,
  PageHeader,
  PaginationBar,
  ResponsiveList,
  SearchInput,
  StatCard,
} from '@/components/common'
import type { Column } from '@/components/common'
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, Input, LoadingState, useToast } from '@/components/ui'
import { ExpenseFormModal } from '@/components/expense'
import { useAuth } from '@/context/AuthContext'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { expenseService } from '@/services/expenseService'
import { ApiError } from '@/services/httpClient'
import { EXPENSE_CATEGORY_KEYS, expenseCategoryInfo, expenseCategoryLabel } from '@/lib/expense'
import { downloadReport } from '@/lib/report'
import type { ReportFormat } from '@/lib/report'
import type { ExportColumn } from '@/lib/excel'
import { currentMonthRange, formatSalaryDay, salaryModeLabel, todayValue } from '@/lib/salary'
import { cn, formatCurrency } from '@/lib/utils'
import type { Pagination } from '@/types/auth'
import type { ExpenseCategory, ExpenseRecord, ExpenseSummary } from '@/types/expense'

type Period = 'month' | 'lastMonth' | '3m' | 'year' | 'custom'

/** The from / to days a quick period chip stands for. */
function periodRange(period: Exclude<Period, 'custom'>, now = new Date()): { fromDate: string; toDate: string } {
  const year = now.getFullYear()
  const month = now.getMonth()
  switch (period) {
    case 'lastMonth':
      return { fromDate: todayValue(new Date(year, month - 1, 1)), toDate: todayValue(new Date(year, month, 0)) }
    case '3m':
      return { fromDate: todayValue(new Date(year, month - 2, 1)), toDate: todayValue(now) }
    case 'year':
      return { fromDate: `${year}-01-01`, toDate: todayValue(now) }
    default:
      return currentMonthRange(now)
  }
}

const PERIODS: { value: Exclude<Period, 'custom'>; label: string }[] = [
  { value: 'month', label: 'This Month' },
  { value: 'lastMonth', label: 'Last Month' },
  { value: '3m', label: '3 Months' },
  { value: 'year', label: 'This Year' },
]

const EXPORT_COLUMNS: ExportColumn<ExpenseRecord>[] = [
  { header: 'Date', value: (r) => formatSalaryDay(r.expenseDate), width: 12 },
  { header: 'Spent On', value: (r) => expenseCategoryLabel(r.category), width: 18 },
  { header: 'Paid By', value: (r) => salaryModeLabel(r.paymentMode), width: 14 },
  { header: 'Note', value: (r) => r.note ?? '', wrap: true, width: 40 },
  { header: 'Amount', value: (r) => r.amount, width: 14 },
]

function periodLabel(fromDate: string, toDate: string): string {
  const month = currentMonthRange()
  if (fromDate === month.fromDate && toDate === month.toDate) {
    return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  }
  if (fromDate && toDate) return `${formatSalaryDay(fromDate)} to ${formatSalaryDay(toDate)}`
  if (fromDate) return `From ${formatSalaryDay(fromDate)}`
  if (toDate) return `Up to ${formatSalaryDay(toDate)}`
  return 'This month'
}

/**
 * Garage Expenses: what the garage spends to run itself, with its report. One
 * tap on "Add Expense" opens the quick form; the list below is searchable and
 * narrowed by period chips and category chips, which double as the totals.
 * Staff salaries are kept on the Salary page and added to the costs on the
 * dashboard, so they are not entered here.
 */
export function Expenses() {
  const { toast } = useToast()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [period, setPeriod] = useState<Period>('month')
  const [initialRange] = useState(() => periodRange('month'))
  const [fromDate, setFromDate] = useState(initialRange.fromDate)
  const [toDate, setToDate] = useState(initialRange.toDate)
  const [category, setCategory] = useState<ExpenseCategory | ''>('')
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 350)

  const [rows, setRows] = useState<ExpenseRecord[]>([])
  const [summary, setSummary] = useState<ExpenseSummary | null>(null)
  // The split by category ignores the category chip, so every chip keeps its total.
  const [split, setSplit] = useState<ExpenseSummary['byCategory']>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // The dashboard's "Add Expense" opens the form on arrival - once.
  const [formOpen, setFormOpen] = useState(Boolean((location.state as { add?: boolean } | null)?.add))
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [editing, setEditing] = useState<ExpenseRecord | null>(null)
  const [deleting, setDeleting] = useState<ExpenseRecord | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const rangeError = fromDate && toDate && fromDate > toDate ? 'To date is before the from date.' : ''
  const latestRequest = useRef(0)

  // A new filter starts from page one.
  const queryKey = `${search}|${fromDate}|${toDate}|${category}|${limit}`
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
        expenseService.listExpenses({
          ...baseParams(),
          ...(category ? { category } : {}),
          page,
          limit,
          sortBy: 'expenseDate',
          sortOrder: 'desc',
        }),
        // Only needed for the chips' totals when one category is picked.
        category ? expenseService.listExpenses({ ...baseParams(), page: 1, limit: 1 }) : Promise.resolve(null),
      ])
      if (requestId !== latestRequest.current) return
      setRows(data.expenses ?? [])
      setSummary(data.summary ?? null)
      setSplit((all ?? data).summary.byCategory ?? [])
      setPagination(data.pagination ?? null)
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load expenses.')
      setRows([])
      setSummary(null)
      setPagination(null)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [page, limit, category, rangeError, baseParams])

  useEffect(() => {
    void fetchPage()
  }, [fetchPage])

  const pickPeriod = (next: Exclude<Period, 'custom'>) => {
    const range = periodRange(next)
    setPeriod(next)
    setFromDate(range.fromDate)
    setToDate(range.toDate)
  }

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (record: ExpenseRecord) => {
    setEditing(record)
    setFormOpen(true)
  }

  const confirmDelete = async (record: ExpenseRecord) => {
    setBusyId(record.id)
    try {
      await expenseService.deleteExpense(record.id)
      toast('Expense deleted', 'success')
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else await fetchPage()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not delete the expense', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const narrowed = Boolean(search) || Boolean(category) || period !== 'month'
  const clearFilters = () => {
    setQuery('')
    setCategory('')
    pickPeriod('month')
  }

  /** Every expense the filters match, not just the page on screen. */
  const exportReport = async (format: ReportFormat) => {
    if (!summary || summary.totalRecords === 0) return
    try {
      const all = await expenseService.listExpenses({
        ...baseParams(),
        ...(category ? { category } : {}),
        page: 1,
        limit: summary.totalRecords,
        sortBy: 'expenseDate',
        sortOrder: 'desc',
      })
      const info = {
        title: 'Garage Expenses',
        subtitle: periodLabel(fromDate, toDate),
        sheetName: 'Expenses',
        includeIndex: true,
        meta: [
          { label: 'Total Spent', value: formatCurrency(all.summary.totalAmount) },
          { label: 'Spent On', value: category ? expenseCategoryLabel(category) : 'All' },
          { label: 'Search', value: search || 'None' },
        ],
      }
      if (format === 'excel') {
        await downloadReport('excel', 'garage-expenses', info, EXPORT_COLUMNS, all.expenses)
        return
      }
      const total = all.summary.totalAmount
      await downloadReport(
        'pdf',
        'garage-expenses',
        info,
        EXPORT_COLUMNS,
        all.expenses,
        { garageName: user?.garageName, ownerName: user?.ownerName, mobileNumber: user?.mobileNumber, city: user?.city, email: user?.email },
        {
          cards: [
            { label: 'Total Spent', value: formatCurrency(total) },
            { label: 'Entries', value: String(all.summary.totalRecords) },
          ],
          breakdown: {
            title: 'By category',
            headers: ['Spent On', 'Entries', 'Amount', 'Share'],
            rows: all.summary.byCategory.map((row) => [
              expenseCategoryLabel(row.category),
              String(row.count),
              formatCurrency(row.amount),
              total > 0 ? `${Math.round((row.amount / total) * 100)}%` : '0%',
            ]),
          },
          tableTitle: 'Expense details',
          totals: { label: 'Total', values: { Amount: formatCurrency(total) } },
        },
      )
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not download the report.', 'error')
    }
  }

  const categoryCell = (r: ExpenseRecord) => {
    const info = expenseCategoryInfo(r.category)
    const Icon = info.icon
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', info.tile)}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{info.label}</p>
          <p className="truncate text-xs text-slate-500">{r.note || salaryModeLabel(r.paymentMode)}</p>
        </div>
      </div>
    )
  }

  const columns: Column<ExpenseRecord>[] = [
    { header: 'Spent On', accessor: categoryCell },
    {
      header: 'Date',
      accessor: (r) => <span className="whitespace-nowrap text-slate-700">{formatSalaryDay(r.expenseDate)}</span>,
    },
    { header: 'Paid By', accessor: (r) => <Badge tone="neutral">{salaryModeLabel(r.paymentMode)}</Badge> },
    {
      header: 'Amount',
      align: 'right',
      accessor: (r) => <span className="whitespace-nowrap font-semibold text-slate-900">{formatCurrency(r.amount)}</span>,
    },
    {
      header: 'Actions',
      align: 'right',
      accessor: (r) => (
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ActionButton tone="primary" className="w-[4.25rem]" onClick={() => openEdit(r)}>
            Edit
          </ActionButton>
          <ActionButton tone="danger" className="w-[4.25rem]" loading={busyId === r.id} onClick={() => setDeleting(r)}>
            Delete
          </ActionButton>
        </div>
      ),
    },
  ]

  const renderCard = (r: ExpenseRecord) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        {categoryCell(r)}
        <p className="shrink-0 text-base font-semibold text-slate-900">{formatCurrency(r.amount)}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <CalendarDays className="h-3.5 w-3.5" /> {formatSalaryDay(r.expenseDate)}
        </span>
        <Badge tone="neutral">{salaryModeLabel(r.paymentMode)}</Badge>
      </div>
      <div className="mt-3 flex items-stretch gap-2 border-t border-slate-100 pt-3">
        <ActionButton layout="card" tone="primary" onClick={() => openEdit(r)}>
          Edit
        </ActionButton>
        <ActionButton layout="card" tone="danger" loading={busyId === r.id} onClick={() => setDeleting(r)}>
          Delete
        </ActionButton>
      </div>
    </div>
  )

  const splitTotal = split.reduce((sum, row) => sum + row.amount, 0)
  const top = split[0]

  return (
    <div>
      <PageHeader
        title="Garage Expenses"
        subtitle={periodLabel(fromDate, toDate)}
        action={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openAdd}>
            <span className="hidden sm:inline">Add Expense</span>
            <span className="sm:hidden">Add</span>
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Total Spent" value={summary ? formatCurrency(summary.totalAmount) : '—'} icon={Wallet} tone="danger" />
        <StatCard label="Entries" value={summary ? String(summary.totalRecords) : '—'} icon={ReceiptText} tone="primary" />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label="Spent Most On"
            value={top ? `${expenseCategoryLabel(top.category)} · ${formatCurrency(top.amount)}` : '—'}
            icon={TrendingUp}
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
            <SearchInput value={query} onChange={setQuery} placeholder="Search note, category, mode or amount..." />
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
        {narrowed && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">The totals count only the expenses these filters match.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:text-primary-700"
            >
              <X className="h-3.5 w-3.5" /> Reset to this month
            </button>
          </div>
        )}
      </div>

      {/* Category chips: a filter and the split by category in one. */}
      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setCategory('')}
          className={cn(
            'h-9 shrink-0 rounded-full border px-3.5 text-sm font-medium',
            category === '' ? 'border-slate-800 bg-slate-800 text-white' : 'border-slate-300 bg-white text-slate-700',
          )}
        >
          All · {formatCurrency(splitTotal)}
        </button>
        {EXPENSE_CATEGORY_KEYS.filter((key) => key === category || split.some((row) => row.category === key)).map((key) => {
          const info = expenseCategoryInfo(key)
          const amount = split.find((row) => row.category === key)?.amount ?? 0
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(category === key ? '' : key)}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium',
                category === key ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-300 bg-white text-slate-700',
              )}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: info.color }} />
              {info.label} · {formatCurrency(amount)}
            </button>
          )
        })}
      </div>

      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-700">Expenses</h2>
        <ExportButtons onExport={exportReport} disabled={!summary || summary.totalRecords === 0} />
      </div>

      {loading && rows.length === 0 ? (
        <LoadingState />
      ) : error ? (
        <ErrorState title="Could not load expenses" description={error} onRetry={() => void fetchPage()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={narrowed ? 'No expenses match' : 'No expenses this month'}
          description={narrowed ? 'Try a different search, category or period.' : 'Add what you spend — parts, rent, electricity — to see your real profit.'}
          action={
            narrowed ? undefined : (
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openAdd}>
                Add Expense
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className={cn(loading && 'opacity-60')}>
            <ResponsiveList data={rows} columns={columns} keyField={(r) => r.id} renderCard={renderCard} />
          </div>
          {pagination && <PaginationBar pagination={pagination} count={rows.length} onPageChange={setPage} onLimitChange={setLimit} />}
        </>
      )}

      <ExpenseFormModal open={formOpen} expense={editing} onClose={() => setFormOpen(false)} onSaved={() => void fetchPage()} />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void confirmDelete(deleting)
        }}
        title="Delete expense?"
        message={
          deleting
            ? `${formatCurrency(deleting.amount)} spent on ${expenseCategoryLabel(deleting.category)} on ${formatSalaryDay(deleting.expenseDate)} will be removed from the report.`
            : ''
        }
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

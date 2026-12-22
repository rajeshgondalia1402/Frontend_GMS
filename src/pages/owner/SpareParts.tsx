import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ClipboardList,
  History,
  IndianRupee,
  Package,
  PackageOpen,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react'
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
import { Badge, Button, ConfirmDialog, EmptyState, ErrorState, LoadingState, useToast } from '@/components/ui'
import { PartFormModal, PartHistoryModal, StockInModal } from '@/components/spareParts'
import { useAuth } from '@/context/AuthContext'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { sparePartService } from '@/services/sparePartService'
import { ApiError } from '@/services/httpClient'
import { STOCK_STATUS, formatQty, qtyWithUnit, unitLabel } from '@/lib/sparePart'
import { downloadReport } from '@/lib/report'
import type { ReportFormat } from '@/lib/report'
import type { ExportColumn } from '@/lib/excel'
import { cn, formatCurrency } from '@/lib/utils'
import type { Pagination } from '@/types/auth'
import type { SparePartFilter, SparePartRecord, SparePartSummary } from '@/types/sparePart'

const FILTERS: { value: SparePartFilter; label: string }[] = [
  { value: 'all', label: 'All parts' },
  { value: 'alert', label: 'Running low' },
  { value: 'out', label: 'Out of stock' },
  { value: 'inactive', label: 'Hidden' },
]

const EXPORT_COLUMNS: ExportColumn<SparePartRecord>[] = [
  { header: 'Part', value: (r) => r.name, width: 28 },
  { header: 'Part No.', value: (r) => r.partNumber ?? '', width: 14 },
  { header: 'Brand', value: (r) => r.brand ?? '', width: 14 },
  { header: 'Unit', value: (r) => unitLabel(r.unit), width: 10 },
  { header: 'In Stock', value: (r) => r.stockQty, width: 10 },
  { header: 'Status', value: (r) => STOCK_STATUS[r.stockStatus].label, width: 12 },
  { header: 'Selling Price', value: (r) => r.sellingPrice, width: 14 },
  { header: 'Purchase Price', value: (r) => r.purchasePrice ?? '', width: 14 },
]

/** The three steps a garage new to stock is shown, in place of an empty table. */
const HOW_IT_WORKS = [
  { icon: Package, title: 'Add your parts', text: 'Name, price and how many you have on the shelf.' },
  { icon: Wrench, title: 'Pick them on job cards', text: 'Type the part name on a job card and pick it from the list.' },
  { icon: ClipboardList, title: 'Stock updates itself', text: 'Used parts are taken out; removed lines put them back.' },
]

type Dialog =
  | { kind: 'form'; part: SparePartRecord | null }
  | { kind: 'stock' | 'history'; part: SparePartRecord }
  | null

/**
 * Spare Parts: the garage's own stock. Optional - a garage that never adds a
 * part keeps writing job card lines as free text, exactly as before. Once parts
 * are here, job cards can pick them and the stock moves by itself.
 */
export function SpareParts() {
  const { toast } = useToast()
  const { user } = useAuth()

  // The dashboard's "View all" opens the page on the parts running low.
  const [searchParams] = useSearchParams()
  const [filter, setFilter] = useState<SparePartFilter>(() => {
    const asked = searchParams.get('filter')
    return FILTERS.some((f) => f.value === asked) ? (asked as SparePartFilter) : 'all'
  })
  const [query, setQuery] = useState('')
  const search = useDebouncedValue(query.trim(), 350)

  const [rows, setRows] = useState<SparePartRecord[]>([])
  const [summary, setSummary] = useState<SparePartSummary | null>(null)
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialog, setDialog] = useState<Dialog>(null)
  const [deleting, setDeleting] = useState<SparePartRecord | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const latestRequest = useRef(0)

  // A new filter or search starts from page one.
  const queryKey = `${search}|${filter}|${limit}`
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
      const data = await sparePartService.listSpareParts({
        ...(search ? { search } : {}),
        filter,
        page,
        limit,
      })
      if (requestId !== latestRequest.current) return
      setRows(data.parts ?? [])
      setSummary(data.summary ?? null)
      setPagination(data.pagination ?? null)
    } catch (err) {
      if (requestId !== latestRequest.current) return
      setError(err instanceof ApiError ? err.message : 'Could not load spare parts.')
      setRows([])
      setPagination(null)
    } finally {
      if (requestId === latestRequest.current) setLoading(false)
    }
  }, [search, filter, page, limit])

  useEffect(() => {
    void fetchPage()
  }, [fetchPage])

  const confirmDelete = async (part: SparePartRecord) => {
    setBusyId(part.id)
    try {
      await sparePartService.deleteSparePart(part.id)
      toast('Part deleted', 'success')
      if (rows.length === 1 && page > 1) setPage(page - 1)
      else await fetchPage()
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not delete the part', 'error')
    } finally {
      setBusyId(null)
    }
  }

  const exportReport = async (format: ReportFormat) => {
    if (!pagination || pagination.total === 0) return
    try {
      const all = await sparePartService.listSpareParts({ ...(search ? { search } : {}), filter, page: 1, limit: pagination.total })
      const info = {
        title: 'Spare Parts Stock',
        subtitle: FILTERS.find((f) => f.value === filter)?.label ?? 'All parts',
        sheetName: 'Spare Parts',
        includeIndex: true,
        meta: [
          { label: 'Stock Value', value: formatCurrency(all.summary.stockValue) },
          { label: 'Running Low', value: String(all.summary.lowCount + all.summary.outCount) },
          { label: 'Search', value: search || 'None' },
        ],
      }
      if (format === 'excel') {
        await downloadReport('excel', 'spare-parts', info, EXPORT_COLUMNS, all.parts)
        return
      }
      await downloadReport(
        'pdf',
        'spare-parts',
        info,
        EXPORT_COLUMNS,
        all.parts,
        { garageName: user?.garageName, ownerName: user?.ownerName, mobileNumber: user?.mobileNumber, city: user?.city, email: user?.email },
        {
          cards: [
            { label: 'Parts', value: String(all.summary.totalParts) },
            { label: 'Stock Value', value: formatCurrency(all.summary.stockValue) },
            { label: 'Running Low', value: String(all.summary.lowCount + all.summary.outCount) },
          ],
          tableTitle: 'Parts',
        },
      )
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not download the report.', 'error')
    }
  }

  const open = (kind: 'stock' | 'history', part: SparePartRecord) => setDialog({ kind, part })

  const stockBadge = (r: SparePartRecord) => {
    if (!r.isActive) return <Badge tone="neutral">Hidden</Badge>
    const status = STOCK_STATUS[r.stockStatus]
    return r.stockStatus === 'OK' ? null : <Badge tone={status.tone}>{status.label}</Badge>
  }

  const partCell = (r: SparePartRecord) => (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
          r.stockStatus === 'OUT' ? 'bg-red-50 text-red-500' : r.stockStatus === 'LOW' ? 'bg-amber-50 text-amber-600' : 'bg-primary-50 text-primary-600',
        )}
      >
        <Package className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium text-slate-900">{r.name}</p>
        <p className="truncate text-xs text-slate-500">
          {[r.partNumber, r.brand].filter(Boolean).join(' · ') || unitLabel(r.unit)}
        </p>
      </div>
    </div>
  )

  const stockCell = (r: SparePartRecord) => (
    <div className="flex flex-wrap items-center gap-2">
      <span className={cn('whitespace-nowrap font-semibold', r.stockStatus === 'OUT' ? 'text-red-600' : 'text-slate-900')}>
        {qtyWithUnit(r.stockQty, r.unit)}
      </span>
      {stockBadge(r)}
    </div>
  )

  const iconButton = (label: string, icon: typeof Pencil, onClick: () => void, danger = false, loading = false) => {
    const Icon = icon
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        disabled={loading}
        onClick={onClick}
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-lg border transition-colors disabled:opacity-50',
          danger
            ? 'border-red-200 text-red-500 hover:bg-red-50'
            : 'border-slate-200 text-slate-600 hover:bg-slate-100',
        )}
      >
        <Icon className="h-4 w-4" />
      </button>
    )
  }

  /** A purchase price is optional; a part without one shows a dash. */
  const priceText = (value: number | null) => (value == null ? '—' : formatCurrency(value))

  const columns: Column<SparePartRecord>[] = [
    { header: 'Part', accessor: partCell },
    { header: 'In Stock', accessor: stockCell },
    {
      // Both prices in one column, so the row still fits beside its actions on a laptop.
      header: 'Price',
      align: 'right',
      accessor: (r) => (
        <div className="whitespace-nowrap">
          <p className="font-medium text-slate-800">
            <span className="mr-1 text-[11px] font-normal text-slate-400">Sell</span>
            {formatCurrency(r.sellingPrice)}
          </p>
          <p className="text-xs text-slate-500">
            <span className="mr-1 text-[11px] text-slate-400">Buy</span>
            {priceText(r.purchasePrice)}
          </p>
        </div>
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      accessor: (r) => (
        <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <ActionButton tone="money" icon={<Plus className="h-3.5 w-3.5" />} className="px-2.5" onClick={() => open('stock', r)}>
            Stock
          </ActionButton>
          {iconButton('Stock history', History, () => open('history', r))}
          {iconButton('Edit part', Pencil, () => setDialog({ kind: 'form', part: r }))}
          {iconButton('Delete part', Trash2, () => setDeleting(r), true, busyId === r.id)}
        </div>
      ),
    },
  ]

  const renderCard = (r: SparePartRecord) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        {partCell(r)}
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold text-slate-700">
            <span className="mr-1 text-[11px] font-normal text-slate-400">Sell</span>
            {formatCurrency(r.sellingPrice)}
          </p>
          <p className="text-xs text-slate-500">
            <span className="mr-1 text-[11px] text-slate-400">Buy</span>
            {priceText(r.purchasePrice)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
        <span className="text-xs text-slate-500">In stock</span>
        {stockCell(r)}
      </div>
      <div className="mt-3 flex items-stretch gap-2 border-t border-slate-100 pt-3">
        <ActionButton layout="card" tone="money" icon={<Plus className="h-4 w-4" />} onClick={() => open('stock', r)}>
          Add Stock
        </ActionButton>
        {iconButton('Stock history', History, () => open('history', r))}
        {iconButton('Edit part', Pencil, () => setDialog({ kind: 'form', part: r }))}
        {iconButton('Delete part', Trash2, () => setDeleting(r), true, busyId === r.id)}
      </div>
    </div>
  )

  const noPartsYet = summary !== null && summary.totalParts === 0 && summary.inactiveCount === 0
  const narrowed = Boolean(search) || filter !== 'all'
  const alertCount = summary ? summary.lowCount + summary.outCount : 0

  return (
    <div>
      <PageHeader
        title="Spare Parts"
        subtitle="Your parts stock — job cards take parts out by themselves"
        action={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setDialog({ kind: 'form', part: null })}>
            <span className="hidden sm:inline">Add Part</span>
            <span className="sm:hidden">Add</span>
          </Button>
        }
      />

      {noPartsYet && !loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
              <PackageOpen className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Keep your spare parts stock here</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Optional. If you keep parts on your shelf, add them once — every job card that uses a
              part takes it out of stock for you. Don&apos;t keep stock? Nothing changes: job cards
              work just as they do today.
            </p>
          </div>
          <ol className="mx-auto mt-6 grid max-w-3xl gap-3 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <li key={step.title} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  {step.title}
                </span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 text-center">
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setDialog({ kind: 'form', part: null })}>
              Add Your First Part
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <StatCard label="Parts" value={summary ? String(summary.totalParts) : '—'} icon={Package} tone="primary" />
            <StatCard
              label="Stock Value"
              value={summary ? formatCurrency(summary.stockValue) : '—'}
              icon={IndianRupee}
              tone="success"
            />
            <button
              type="button"
              onClick={() => setFilter('alert')}
              className="col-span-2 text-left lg:col-span-1"
              aria-label="Show parts running low"
            >
              <StatCard
                label="Running Low"
                value={summary ? String(alertCount) : '—'}
                icon={AlertTriangle}
                tone={alertCount > 0 ? 'warning' : 'info'}
              />
            </button>
          </div>

          <div className="mb-3 rounded-xl border border-slate-200 bg-white p-3 shadow-card">
            <SearchInput value={query} onChange={setQuery} placeholder="Search part name, number or brand..." />
            <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
              {FILTERS.map((option) => {
                const count =
                  option.value === 'alert' ? alertCount : option.value === 'out' ? summary?.outCount : option.value === 'inactive' ? summary?.inactiveCount : undefined
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFilter(option.value)}
                    className={cn(
                      'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors',
                      filter === option.value
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    {option.label}
                    {count !== undefined && count > 0 && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 text-xs font-semibold',
                          option.value === 'inactive' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800',
                        )}
                      >
                        {formatQty(count)}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-700">Parts</h2>
            <ExportButtons onExport={exportReport} disabled={!pagination || pagination.total === 0} />
          </div>

          {loading && rows.length === 0 ? (
            <LoadingState />
          ) : error ? (
            <ErrorState title="Could not load spare parts" description={error} onRetry={() => void fetchPage()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Package}
              title={filter === 'alert' || filter === 'out' ? 'Nothing running low' : 'No parts match'}
              description={
                filter === 'alert' || filter === 'out'
                  ? 'Every part has enough stock.'
                  : narrowed
                    ? 'Try a different search or filter.'
                    : 'Add a part to start.'
              }
              action={
                narrowed ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery('')
                      setFilter('all')
                    }}
                  >
                    Show all parts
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
                <PaginationBar pagination={pagination} count={rows.length} onPageChange={setPage} onLimitChange={setLimit} />
              )}
            </>
          )}
        </>
      )}

      <PartFormModal
        open={dialog?.kind === 'form'}
        part={dialog?.kind === 'form' ? dialog.part : null}
        onClose={() => setDialog(null)}
        onSaved={() => void fetchPage()}
      />
      <StockInModal
        open={dialog?.kind === 'stock'}
        part={dialog?.kind === 'stock' ? dialog.part : null}
        onClose={() => setDialog(null)}
        onSaved={() => void fetchPage()}
      />
      <PartHistoryModal
        open={dialog?.kind === 'history'}
        part={dialog?.kind === 'history' ? dialog.part : null}
        onClose={() => setDialog(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void confirmDelete(deleting)
        }}
        title="Delete this part?"
        message={
          deleting
            ? `"${deleting.name}" will be removed from your parts list${deleting.stockQty > 0 ? ` along with its ${qtyWithUnit(deleting.stockQty, deleting.unit)} stock` : ''}. Old job cards keep it as written. To keep it but stop using it, edit it and untick "Show in job card list" instead.`
            : ''
        }
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

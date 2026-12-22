import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, ClipboardList, PackagePlus, SlidersHorizontal, Undo2 } from 'lucide-react'
import { Button, EmptyState, ErrorState, LoadingState, Modal } from '@/components/ui'
import { sparePartService } from '@/services/sparePartService'
import { ApiError } from '@/services/httpClient'
import { MOVEMENT_LABEL, formatQty, qtyWithUnit } from '@/lib/sparePart'
import { formatSalaryDay } from '@/lib/salary'
import { cn, formatCurrency } from '@/lib/utils'
import type { SparePartRecord, StockMovement, StockMovementType } from '@/types/sparePart'

const ICONS: Record<StockMovementType, typeof PackagePlus> = {
  OPENING: PackagePlus,
  PURCHASE: ArrowDownLeft,
  JOB_USE: ArrowUpRight,
  JOB_RETURN: Undo2,
  ADJUST: SlidersHorizontal,
}

const PAGE_SIZE = 15

interface PartHistoryModalProps {
  open: boolean
  part: SparePartRecord | null
  onClose: () => void
}

/**
 * Everything that moved a part's stock, newest first: opening stock, stock
 * added, job cards that used or returned it, corrections - each with the stock
 * left after it. A job card number opens that card.
 */
export function PartHistoryModal({ open, part, onClose }: PartHistoryModalProps) {
  const [rows, setRows] = useState<StockMovement[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (nextPage: number) => {
      if (!part) return
      setLoading(true)
      setError(null)
      try {
        const data = await sparePartService.listMovements(part.id, nextPage, PAGE_SIZE)
        setRows((prev) => (nextPage === 1 ? data.movements : [...prev, ...data.movements]))
        setPage(nextPage)
        setHasMore(data.pagination.hasNextPage)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load the history.')
      } finally {
        setLoading(false)
      }
    },
    [part],
  )

  useEffect(() => {
    if (!open) return
    setRows([])
    void load(1)
  }, [open, load])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={part ? `Stock history · ${part.name}` : 'Stock history'}
      size="lg"
      footer={
        <Button variant="outline" fullWidth onClick={onClose}>
          Close
        </Button>
      }
    >
      {part && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm">
          <span className="text-slate-500">In stock now</span>
          <span className="font-bold text-slate-900">{qtyWithUnit(part.stockQty, part.unit)}</span>
        </div>
      )}

      {loading && rows.length === 0 ? (
        <LoadingState />
      ) : error && rows.length === 0 ? (
        <ErrorState title="Could not load the history" description={error} onRetry={() => void load(1)} />
      ) : rows.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No stock changes yet" description="Adding stock and job cards that use this part will show here." />
      ) : (
        <>
          <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {rows.map((row) => {
              const Icon = ICONS[row.type]
              const into = row.qty > 0
              return (
                <li key={row.id} className="flex items-start gap-3 px-3.5 py-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                      into ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">
                      {MOVEMENT_LABEL[row.type]}
                      {row.serviceJob && (
                        <>
                          {' '}
                          <Link
                            to={`/app/job-cards/${row.serviceJob.id}`}
                            className="font-semibold text-primary-600 hover:text-primary-700"
                            onClick={onClose}
                          >
                            {row.serviceJob.jobNumber}
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatSalaryDay(row.movementDate)}
                      {row.unitPrice != null && row.type !== 'ADJUST' && ` · ${formatCurrency(row.unitPrice)} each`}
                      {row.garageExpenseId && ' · added to expenses'}
                    </p>
                    {row.note && row.type !== 'OPENING' && <p className="mt-0.5 truncate text-xs text-slate-500">{row.note}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={cn('text-sm font-bold', into ? 'text-emerald-600' : 'text-red-600')}>
                      {into ? '+' : '−'}
                      {formatQty(Math.abs(row.qty))}
                    </p>
                    <p className="text-[11px] text-slate-400">left {formatQty(row.stockAfter)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
          {hasMore && (
            <div className="mt-3 text-center">
              <Button variant="outline" size="sm" loading={loading} onClick={() => void load(page + 1)}>
                Show more
              </Button>
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

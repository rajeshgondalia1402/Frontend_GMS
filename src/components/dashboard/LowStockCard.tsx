import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Plus } from 'lucide-react'
import { ActionButton } from '@/components/common'
import { Badge } from '@/components/ui'
import { StockInModal } from '@/components/spareParts'
import { sparePartService } from '@/services/sparePartService'
import { STOCK_STATUS, qtyWithUnit } from '@/lib/sparePart'
import type { SparePartRecord } from '@/types/sparePart'

const SHOWN = 5

/**
 * Parts running low or out, so the owner can reorder before a job needs them.
 * Shows nothing at all when no part is low - which includes every garage that
 * keeps no stock - and nothing when the list cannot be read: it is a reminder,
 * not something to fail the dashboard over.
 */
export function LowStockCard() {
  const [parts, setParts] = useState<SparePartRecord[]>([])
  const [total, setTotal] = useState(0)
  const [restocking, setRestocking] = useState<SparePartRecord | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await sparePartService.listSpareParts({ filter: 'alert', sortBy: 'stockQty', sortOrder: 'asc', page: 1, limit: SHOWN })
      setParts(data.parts ?? [])
      setTotal(data.pagination?.total ?? 0)
    } catch {
      setParts([])
      setTotal(0)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (parts.length === 0) return null

  return (
    <section className="rounded-xl border border-amber-200 bg-white p-4 shadow-card sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900">Parts running low</h2>
            <p className="truncate text-xs text-slate-500">
              {total} {total === 1 ? 'part needs' : 'parts need'} stock
            </p>
          </div>
        </div>
        <Link
          to="/app/spare-parts?filter=alert"
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
        >
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <ul className="divide-y divide-slate-100">
        {parts.map((part) => (
          <li key={part.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{part.name}</p>
              <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                <span className={part.stockStatus === 'OUT' ? 'font-semibold text-red-600' : 'font-semibold text-amber-700'}>
                  {qtyWithUnit(part.stockQty, part.unit)} left
                </span>
                <Badge tone={STOCK_STATUS[part.stockStatus].tone}>{STOCK_STATUS[part.stockStatus].label}</Badge>
              </p>
            </div>
            <ActionButton tone="money" icon={<Plus className="h-3.5 w-3.5" />} className="px-2.5" onClick={() => setRestocking(part)}>
              Stock
            </ActionButton>
          </li>
        ))}
      </ul>

      <StockInModal
        open={restocking !== null}
        part={restocking}
        onClose={() => setRestocking(null)}
        onSaved={() => void load()}
      />
    </section>
  )
}

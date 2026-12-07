import { Badge } from '@/components/ui'
import { periodPayment } from '@/lib/adminReport'
import type { GarageReportSubscription } from '@/types/admin'

/** What the garage paid for this subscription period, for the admin lists. */
export function PeriodPaymentCell({ subscription }: { subscription: GarageReportSubscription }) {
  const payment = periodPayment(subscription)
  return (
    <div className="flex flex-col items-start gap-0.5">
      <span className="flex items-center gap-1">
        <Badge tone={payment.tone}>{payment.label}</Badge>
        {payment.demo && (
          <span className="rounded bg-slate-100 px-1 text-[10px] font-semibold uppercase text-slate-500">
            Demo
          </span>
        )}
      </span>
      {payment.detail && (
        <span className="max-w-[11rem] truncate font-mono text-[11px] text-slate-400" title={payment.detail}>
          {payment.detail}
        </span>
      )}
    </div>
  )
}

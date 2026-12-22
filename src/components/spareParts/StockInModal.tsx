import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AlertCircle, CalendarDays, Hash, IndianRupee, MessageSquare, ReceiptIndianRupee } from 'lucide-react'
import { Button, ChoiceChips, Input, Modal, useToast } from '@/components/ui'
import { sparePartService } from '@/services/sparePartService'
import { ApiError } from '@/services/httpClient'
import { amountRule, isWholeUnit, qtyWithUnit, unitShort } from '@/lib/sparePart'
import { SALARY_MODE_OPTIONS, todayValue } from '@/lib/salary'
import { cn, formatCurrency } from '@/lib/utils'
import type { SalaryPaymentMode } from '@/types/salary'
import type { SparePartRecord } from '@/types/sparePart'

interface StockInValues {
  qty: string
  unitPrice: string
  date: string
  paymentMode: SalaryPaymentMode
  note: string
  addAsExpense: boolean
}

function yesterdayValue(): string {
  const day = new Date()
  day.setDate(day.getDate() - 1)
  return todayValue(day)
}

interface StockInModalProps {
  open: boolean
  part: SparePartRecord | null
  onClose: () => void
  onSaved: (part: SparePartRecord) => void
}

/**
 * Stock bought and received. The price paid fills in from the last purchase;
 * with "Also add to Garage Expenses" ticked (the default) the money goes into
 * Garage Expenses as Spare Parts, so profit counts it without a second entry.
 */
export function StockInModal({ open, part, onClose, onSaved }: StockInModalProps) {
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<StockInValues>({ mode: 'onTouched' })

  useEffect(() => {
    if (!open || !part) return
    reset({
      qty: '',
      unitPrice: part.purchasePrice != null ? String(part.purchasePrice) : '',
      date: todayValue(),
      paymentMode: 'CASH',
      note: '',
      addAsExpense: true,
    })
    setError(null)
    setSaving(false)
  }, [open, part, reset])

  const qty = Number(watch('qty') || 0)
  const unitPrice = Number(watch('unitPrice') || 0)
  const date = watch('date')
  const paymentMode = watch('paymentMode')
  const addAsExpense = watch('addAsExpense')
  const whole = isWholeUnit(part?.unit)
  const short = unitShort(part?.unit)
  const total = qty > 0 && unitPrice > 0 ? qty * unitPrice : 0
  const today = todayValue()

  const close = () => {
    if (!saving) onClose()
  }

  const save = handleSubmit(async (values) => {
    if (!part) return
    setSaving(true)
    setError(null)
    try {
      const result = await sparePartService.stockIn(part.id, {
        qty: Number(values.qty),
        unitPrice: values.unitPrice.trim() ? Number(values.unitPrice) : null,
        date: values.date,
        note: values.note.trim() || null,
        addAsExpense: values.addAsExpense,
        paymentMode: values.paymentMode,
      })
      toast(
        result.expense
          ? `Stock added and ${formatCurrency(result.expense.amount)} added to expenses`
          : 'Stock added',
        'success',
      )
      onSaved(result.part)
      onClose()
    } catch (err) {
      setSaving(false)
      setError(err instanceof ApiError ? err.message : 'Could not add the stock. Please try again.')
    }
  })

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add Stock"
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button fullWidth loading={saving} disabled={saving} onClick={() => void save()}>
            Add Stock
          </Button>
        </div>
      }
    >
      {part && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3.5 py-2.5">
          <p className="min-w-0 truncate text-sm font-semibold text-slate-800">{part.name}</p>
          <p className="shrink-0 text-xs text-slate-500">
            In stock: <span className="font-semibold text-slate-800">{qtyWithUnit(part.stockQty, part.unit)}</span>
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      )}

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
        noValidate
      >
        <div className="grid grid-cols-2 gap-3">
          <Input
            label={`Quantity received *`}
            type="number"
            inputMode={whole ? 'numeric' : 'decimal'}
            min={0}
            step={whole ? 1 : 0.01}
            placeholder="10"
            autoFocus
            hint={short ? `In ${short}` : undefined}
            className="text-base font-semibold"
            leftIcon={<Hash className="h-4 w-4" />}
            error={errors.qty?.message}
            {...register('qty', { validate: amountRule('Quantity', { required: true, whole, min: 0.01 }) })}
          />
          <Input
            label={`Price paid per ${short || 'unit'}${addAsExpense ? ' *' : ''}`}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="380"
            leftIcon={<IndianRupee className="h-4 w-4" />}
            error={errors.unitPrice?.message}
            {...register('unitPrice', {
              // A price is needed when the purchase also goes into expenses.
              validate: (value, values) =>
                amountRule('Price', { required: values.addAsExpense, min: values.addAsExpense ? 0.01 : 0 })(value),
            })}
          />
        </div>

        {total > 0 && (
          <p className="flex items-center justify-between rounded-lg bg-primary-50 px-3.5 py-2.5 text-sm text-primary-800">
            Total paid
            <span className="text-base font-bold">{formatCurrency(total)}</span>
          </p>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700">Received on</span>
            <div className="flex gap-1.5">
              {[
                { label: 'Today', value: today },
                { label: 'Yesterday', value: yesterdayValue() },
              ].map((choice) => (
                <button
                  key={choice.label}
                  type="button"
                  onClick={() => setValue('date', choice.value, { shouldValidate: true })}
                  className={cn(
                    'h-7 rounded-full border px-2.5 text-xs font-medium',
                    date === choice.value
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
          <Input
            type="date"
            aria-label="Received on"
            max={today}
            leftIcon={<CalendarDays className="h-4 w-4" />}
            error={errors.date?.message}
            {...register('date', {
              required: 'Pick the date.',
              validate: (value) => value <= today || 'Date cannot be in the future.',
            })}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
            {...register('addAsExpense')}
          />
          <span>
            <span className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
              <ReceiptIndianRupee className="h-4 w-4 text-accent-500" /> Also add to Garage Expenses
            </span>
            <span className="block text-xs text-slate-500">
              Saved as a Spare Parts expense, so your profit stays right.
            </span>
          </span>
        </label>

        {addAsExpense && (
          <ChoiceChips label="Paid by" options={SALARY_MODE_OPTIONS} selected={paymentMode} {...register('paymentMode')} />
        )}

        <Input
          label="Note"
          placeholder="e.g. Bought from Shree Auto Parts"
          maxLength={200}
          hint="Optional"
          leftIcon={<MessageSquare className="h-4 w-4" />}
          {...register('note')}
        />
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  )
}

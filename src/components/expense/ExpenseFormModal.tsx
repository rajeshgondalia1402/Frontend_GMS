import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AlertCircle, CalendarDays, IndianRupee, MessageSquare } from 'lucide-react'
import { Button, ChoiceChips, Input, LabelText, Modal, useToast } from '@/components/ui'
import { expenseService } from '@/services/expenseService'
import { ApiError } from '@/services/httpClient'
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_KEYS, EXPENSE_NOTE_MAX_LENGTH } from '@/lib/expense'
import { SALARY_MODE_OPTIONS, todayValue } from '@/lib/salary'
import { cn } from '@/lib/utils'
import type { ExpenseCategory, ExpensePaymentMode, ExpensePayload, ExpenseRecord } from '@/types/expense'

interface ExpenseFormValues {
  category: ExpenseCategory | ''
  amount: string
  expenseDate: string
  paymentMode: ExpensePaymentMode
  note: string
}

const FIELDS: (keyof ExpenseFormValues)[] = ['category', 'amount', 'expenseDate', 'paymentMode', 'note']

/** Yesterday as `YYYY-MM-DD`. */
function yesterdayValue(): string {
  const day = new Date()
  day.setDate(day.getDate() - 1)
  return todayValue(day)
}

function emptyForm(keep?: Partial<ExpenseFormValues>): ExpenseFormValues {
  return { category: '', amount: '', expenseDate: todayValue(), paymentMode: 'CASH', note: '', ...keep }
}

function formFrom(record: ExpenseRecord): ExpenseFormValues {
  return {
    category: record.category,
    amount: String(record.amount),
    expenseDate: record.expenseDate,
    paymentMode: record.paymentMode,
    note: record.note ?? '',
  }
}

function toPayload(values: ExpenseFormValues): ExpensePayload {
  return {
    category: values.category as ExpenseCategory,
    amount: Number(values.amount),
    expenseDate: values.expenseDate,
    paymentMode: values.paymentMode,
    note: values.note.trim() || null,
  }
}

interface ExpenseFormModalProps {
  open: boolean
  onClose: () => void
  /** The expense being changed; left out, the dialog adds a new one. */
  expense?: ExpenseRecord | null
  /** Called after every save — including each one of "Save & Add Another". */
  onSaved: (expense: ExpenseRecord) => void
}

/**
 * Add or edit one expense with as few taps as possible: pick a category tile,
 * type the amount, save. The date starts on today and "paid by" on cash, so
 * most expenses need nothing else. "Save & Add Another" keeps the category,
 * date and mode for the next one — handy for a pile of bills at day end.
 */
export function ExpenseFormModal({ open, onClose, expense, onSaved }: ExpenseFormModalProps) {
  const { toast } = useToast()
  const editing = Boolean(expense)
  const [saving, setSaving] = useState<'close' | 'again' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const amountRef = useRef<HTMLInputElement | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError: setFieldError,
    clearErrors,
    formState: { errors },
  } = useForm<ExpenseFormValues>({ mode: 'onTouched', defaultValues: emptyForm() })

  useEffect(() => {
    if (!open) return
    reset(expense ? formFrom(expense) : emptyForm())
    setError(null)
    setSaving(null)
  }, [open, expense, reset])

  const category = watch('category')
  const expenseDate = watch('expenseDate')
  const paymentMode = watch('paymentMode')

  register('category', { required: 'Pick what the money was spent on.' })

  const pickCategory = (value: ExpenseCategory) => {
    setValue('category', value, { shouldDirty: true })
    clearErrors('category')
    // Straight on to the amount: the next thing to type.
    window.setTimeout(() => amountRef.current?.focus(), 0)
  }

  const close = () => {
    if (saving) return
    onClose()
  }

  const save = (mode: 'close' | 'again') =>
    handleSubmit(async (values) => {
      setSaving(mode)
      setError(null)
      try {
        const saved = expense
          ? await expenseService.updateExpense(expense.id, toPayload(values))
          : await expenseService.createExpense(toPayload(values))
        onSaved(saved)
        toast(expense ? 'Expense updated' : 'Expense added', 'success')
        if (mode === 'again') {
          reset(emptyForm({ category: values.category, expenseDate: values.expenseDate, paymentMode: values.paymentMode }))
          setSaving(null)
          window.setTimeout(() => amountRef.current?.focus(), 0)
          return
        }
        onClose()
      } catch (err) {
        setSaving(null)
        if (!(err instanceof ApiError)) {
          setError('Could not save the expense. Please try again.')
          return
        }
        setError(err.message)
        for (const { field, message } of err.fieldErrors) {
          if ((FIELDS as string[]).includes(field)) {
            setFieldError(field as keyof ExpenseFormValues, { type: 'server', message })
          }
        }
      }
    })()

  const amountField = register('amount', {
    required: 'Enter the amount.',
    validate: (value) => {
      const amount = Number(value)
      if (!Number.isFinite(amount)) return 'Amount must be a number.'
      if (amount <= 0) return 'Amount must be greater than 0.'
      if (amount > 99999999.99) return 'Amount is too large.'
      if (!/^\d+(\.\d{1,2})?$/.test(String(value).trim())) return 'Amount may have at most 2 decimal places.'
      return true
    },
  })

  const today = todayValue()
  const yesterday = yesterdayValue()

  return (
    <Modal
      open={open}
      onClose={close}
      title={editing ? 'Edit Expense' : 'Add Expense'}
      footer={
        <div className="flex gap-3">
          {editing ? (
            <Button variant="outline" fullWidth onClick={close} disabled={Boolean(saving)}>
              Cancel
            </Button>
          ) : (
            <Button variant="outline" fullWidth loading={saving === 'again'} disabled={Boolean(saving)} onClick={() => void save('again')}>
              <span className="sm:hidden">Save & New</span>
              <span className="hidden sm:inline">Save & Add Another</span>
            </Button>
          )}
          <Button fullWidth loading={saving === 'close'} disabled={Boolean(saving)} onClick={() => void save('close')}>
            {editing ? 'Update Expense' : 'Save Expense'}
          </Button>
        </div>
      }
    >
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
          void save('close')
        }}
        noValidate
      >
        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-slate-700">
            <LabelText label="Spent on *" />
          </legend>
          <div className="grid grid-cols-4 gap-2">
            {EXPENSE_CATEGORY_KEYS.map((key) => {
              const info = EXPENSE_CATEGORIES[key]
              const Icon = info.icon
              const active = category === key
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => pickCategory(key)}
                  className={cn(
                    'flex min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center text-[11px] font-medium leading-tight transition-colors sm:text-xs',
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-700 ring-2 ring-primary-100'
                      : errors.category
                        ? 'border-red-300 bg-white text-slate-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', active ? 'bg-primary-100 text-primary-700' : info.tile)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  {info.label}
                </button>
              )
            })}
          </div>
          {errors.category && <p className="mt-1.5 text-xs text-red-600">{errors.category.message}</p>}
        </fieldset>

        <Input
          label="Amount *"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          placeholder="500"
          className="text-base font-semibold"
          leftIcon={<IndianRupee className="h-4 w-4" />}
          error={errors.amount?.message}
          {...amountField}
          ref={(element) => {
            amountField.ref(element)
            amountRef.current = element
          }}
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-slate-700">
              <LabelText label="Date *" />
            </span>
            <div className="flex gap-1.5">
              {[
                { label: 'Today', value: today },
                { label: 'Yesterday', value: yesterday },
              ].map((choice) => (
                <button
                  key={choice.label}
                  type="button"
                  onClick={() => setValue('expenseDate', choice.value, { shouldValidate: true })}
                  className={cn(
                    'h-7 rounded-full border px-2.5 text-xs font-medium',
                    expenseDate === choice.value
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
            aria-label="Expense date"
            max={today}
            leftIcon={<CalendarDays className="h-4 w-4" />}
            error={errors.expenseDate?.message}
            {...register('expenseDate', {
              required: 'Pick the date.',
              validate: (value) => value <= today || 'Date cannot be in the future.',
            })}
          />
        </div>

        <ChoiceChips
          label="Paid by"
          options={SALARY_MODE_OPTIONS}
          selected={paymentMode}
          error={errors.paymentMode?.message}
          {...register('paymentMode')}
        />

        <Input
          label="Note"
          placeholder="e.g. Brake pads from Shree Auto Parts"
          maxLength={EXPENSE_NOTE_MAX_LENGTH}
          hint="Optional"
          leftIcon={<MessageSquare className="h-4 w-4" />}
          error={errors.note?.message}
          {...register('note', {
            maxLength: { value: EXPENSE_NOTE_MAX_LENGTH, message: `Note must be at most ${EXPENSE_NOTE_MAX_LENGTH} characters.` },
          })}
        />
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  )
}

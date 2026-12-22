import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AlertCircle, Bell, ChevronDown, Hash, IndianRupee, Package, Tag } from 'lucide-react'
import { Button, ChoiceChips, Input, Modal, useToast } from '@/components/ui'
import { sparePartService } from '@/services/sparePartService'
import { ApiError } from '@/services/httpClient'
import { SPARE_PART_UNITS, amountRule, isWholeUnit, unitShort } from '@/lib/sparePart'
import { cn } from '@/lib/utils'
import type { SparePartPayload, SparePartRecord, SparePartUnit } from '@/types/sparePart'

interface PartFormValues {
  name: string
  sellingPrice: string
  unit: SparePartUnit
  openingStock: string
  purchasePrice: string
  lowStockAt: string
  partNumber: string
  brand: string
  isActive: boolean
}

const FIELDS: (keyof PartFormValues)[] = [
  'name',
  'sellingPrice',
  'unit',
  'openingStock',
  'purchasePrice',
  'lowStockAt',
  'partNumber',
  'brand',
]

const BLANK: PartFormValues = {
  name: '',
  sellingPrice: '',
  unit: 'PIECE',
  openingStock: '',
  purchasePrice: '',
  lowStockAt: '',
  partNumber: '',
  brand: '',
  isActive: true,
}

const text = (value: number | null | undefined) => (value === null || value === undefined ? '' : String(value))

function formFrom(part: SparePartRecord): PartFormValues {
  return {
    name: part.name,
    sellingPrice: text(part.sellingPrice),
    unit: part.unit,
    openingStock: '',
    purchasePrice: text(part.purchasePrice),
    lowStockAt: text(part.lowStockAt),
    partNumber: part.partNumber ?? '',
    brand: part.brand ?? '',
    isActive: part.isActive,
  }
}

const optionalNumber = (value: string) => (value.trim() === '' ? null : Number(value))

interface PartFormModalProps {
  open: boolean
  onClose: () => void
  /** The part being changed; left out, the dialog adds a new one. */
  part?: SparePartRecord | null
  onSaved: (part: SparePartRecord) => void
}

/**
 * Add or edit a spare part. Only the name and the selling price are needed;
 * the stock already on the shelf goes in "Stock in hand". Part number and brand
 * sit behind "More details" so the form stays short.
 */
export function PartFormModal({ open, onClose, part, onSaved }: PartFormModalProps) {
  const { toast } = useToast()
  const editing = Boolean(part)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [moreOpen, setMoreOpen] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError: setFieldError,
    formState: { errors },
  } = useForm<PartFormValues>({ mode: 'onTouched', defaultValues: BLANK })

  useEffect(() => {
    if (!open) return
    reset(part ? formFrom(part) : BLANK)
    setMoreOpen(Boolean(part?.partNumber || part?.brand))
    setError(null)
    setSaving(false)
  }, [open, part, reset])

  const unit = watch('unit')
  const isActive = watch('isActive')
  const whole = isWholeUnit(unit)
  const short = unitShort(unit)

  const close = () => {
    if (!saving) onClose()
  }

  const save = handleSubmit(async (values) => {
    setSaving(true)
    setError(null)
    const payload: SparePartPayload = {
      name: values.name.trim(),
      sellingPrice: Number(values.sellingPrice),
      unit: values.unit,
      purchasePrice: optionalNumber(values.purchasePrice),
      lowStockAt: optionalNumber(values.lowStockAt),
      partNumber: values.partNumber.trim() || null,
      brand: values.brand.trim() || null,
    }
    try {
      const saved = part
        ? await sparePartService.updateSparePart(part.id, { ...payload, isActive: values.isActive })
        : await sparePartService.createSparePart({ ...payload, openingStock: Number(values.openingStock || 0) })
      toast(part ? 'Part updated' : 'Part added', 'success')
      onSaved(saved)
      onClose()
    } catch (err) {
      setSaving(false)
      if (!(err instanceof ApiError)) {
        setError('Could not save the part. Please try again.')
        return
      }
      setError(err.message)
      for (const { field, message } of err.fieldErrors) {
        if ((FIELDS as string[]).includes(field)) {
          setFieldError(field as keyof PartFormValues, { type: 'server', message })
        }
      }
    }
  })

  return (
    <Modal
      open={open}
      onClose={close}
      title={editing ? 'Edit Part' : 'Add Spare Part'}
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button fullWidth loading={saving} disabled={saving} onClick={() => void save()}>
            {editing ? 'Update Part' : 'Save Part'}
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
          void save()
        }}
        noValidate
      >
        <Input
          label="Part name *"
          placeholder="Engine Oil 5W-30"
          maxLength={120}
          autoFocus={!editing}
          leftIcon={<Package className="h-4 w-4" />}
          error={errors.name?.message}
          {...register('name', {
            validate: (value) => value.trim().length > 0 || 'Enter the part name.',
          })}
        />

        <ChoiceChips
          label="Counted in *"
          options={SPARE_PART_UNITS.map((u) => ({ value: u.value, label: u.label }))}
          selected={unit}
          error={errors.unit?.message}
          {...register('unit')}
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Selling price *"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="450"
            hint={`Per ${short || 'unit'} — fills the job card rate`}
            leftIcon={<IndianRupee className="h-4 w-4" />}
            error={errors.sellingPrice?.message}
            {...register('sellingPrice', { validate: amountRule('Selling price', { required: true }) })}
          />
          <Input
            label="Purchase price"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="380"
            hint="What you pay (optional)"
            leftIcon={<IndianRupee className="h-4 w-4" />}
            error={errors.purchasePrice?.message}
            {...register('purchasePrice', { validate: amountRule('Purchase price') })}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          {editing ? (
            <div>
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Stock in hand</span>
              <p className="flex h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-700">
                {part?.stockQty} {short}
              </p>
              <p className="mt-1 text-xs text-slate-500">Use + Stock to add more</p>
            </div>
          ) : (
            <Input
              label="Stock in hand"
              type="number"
              inputMode={whole ? 'numeric' : 'decimal'}
              min={0}
              step={whole ? 1 : 0.01}
              placeholder="0"
              hint="Already on your shelf"
              leftIcon={<Hash className="h-4 w-4" />}
              error={errors.openingStock?.message}
              {...register('openingStock', { validate: amountRule('Stock', { whole }) })}
            />
          )}
          <Input
            label="Warn me at"
            type="number"
            inputMode={whole ? 'numeric' : 'decimal'}
            min={0}
            step={whole ? 1 : 0.01}
            placeholder="2"
            hint="Low stock alert (optional)"
            leftIcon={<Bell className="h-4 w-4" />}
            error={errors.lowStockAt?.message}
            {...register('lowStockAt', { validate: amountRule('Alert level') })}
          />
        </div>

        <div className="rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => setMoreOpen((value) => !value)}
            aria-expanded={moreOpen}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-medium text-slate-700"
          >
            More details (part no., brand)
            <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', moreOpen && 'rotate-180')} />
          </button>
          {moreOpen && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 p-3.5 sm:grid-cols-2">
              <Input
                label="Part number"
                placeholder="OF-1001"
                maxLength={50}
                leftIcon={<Tag className="h-4 w-4" />}
                error={errors.partNumber?.message}
                {...register('partNumber')}
              />
              <Input label="Brand" placeholder="Bosch" maxLength={60} error={errors.brand?.message} {...register('brand')} />
            </div>
          )}
        </div>

        {editing && (
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              checked={isActive}
              onChange={(event) => setValue('isActive', event.target.checked, { shouldDirty: true })}
            />
            <span>
              <span className="block text-sm font-medium text-slate-800">Show in job card list</span>
              <span className="block text-xs text-slate-500">
                Untick to hide a part you no longer use. Its history is kept.
              </span>
            </span>
          </label>
        )}

        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  )
}

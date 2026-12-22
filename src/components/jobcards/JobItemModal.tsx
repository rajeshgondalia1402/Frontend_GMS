import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Boxes, Hash, IndianRupee, Wrench, X } from 'lucide-react'
import { Button, Input, Modal } from '@/components/ui'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { sparePartService } from '@/services/sparePartService'
import { formatQty, isWholeUnit, qtyWithUnit, unitShort } from '@/lib/sparePart'
import { formatCurrency } from '@/lib/utils'
import type { JobLineItem } from '@/types'
import type { SparePartOption } from '@/types/sparePart'
import { ComboboxInput } from './ComboboxInput'
import type { ComboOption } from './ComboboxInput'

export type JobItemDraft = Omit<JobLineItem, 'id'>

interface JobItemFormValues {
  description: string
  qty: string
  rate: string
}

interface JobItemModalProps {
  open: boolean
  /** The row being edited; `null` adds a new one. */
  item: JobLineItem | null
  onSave: (draft: JobItemDraft) => void
  onClose: () => void
  /**
   * How much of a part this card can take beyond the shelf stock: what the
   * saved card already holds of it, less what the form's OTHER lines use. Lets
   * the dialog say "only 3 left" before the save does.
   */
  stockAdjust?: (sparePartId: string, lineId: string | null) => number
}

const BLANK: JobItemFormValues = { description: '', qty: '1', rate: '' }

/** The part picked for this line, with the stock the dialog checks against. */
interface PickedPart {
  id: string
  name: string
  unit: string
  /** Shelf stock as last read; null for a part the picker no longer lists. */
  stockQty: number | null
}

const optionFor = (part: SparePartOption): ComboOption => ({
  id: part.id,
  title: part.name,
  meta:
    part.stockQty <= 0
      ? `Out of stock · ${formatCurrency(part.sellingPrice)}`
      : `${qtyWithUnit(part.stockQty, part.unit)} left · ${formatCurrency(part.sellingPrice)}`,
})

/**
 * Add or edit one line of the job card.
 *
 * A garage that keeps spare parts gets a searchable Description: pick a part
 * and its name and price fill in, and saving the card takes it out of stock.
 * Typing something that is not in the list (labour, a part bought for this
 * job) still works - it is saved as the garage's own item, as before. A garage
 * with no parts sees the plain text box it always had.
 */
export function JobItemModal({ open, item, onSave, onClose, stockAdjust }: JobItemModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setFocus,
    watch,
    trigger,
    formState: { errors, submitCount },
  } = useForm<JobItemFormValues>({ mode: 'onTouched', defaultValues: BLANK })

  /** null until the first lookup answers; false keeps the plain text box. */
  const [hasParts, setHasParts] = useState<boolean | null>(null)
  const [options, setOptions] = useState<SparePartOption[]>([])
  const [listOpen, setListOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [picked, setPicked] = useState<PickedPart | null>(null)
  const lookupSeq = useRef(0)

  const description = watch('description')
  const qtyValue = watch('qty')
  const search = useDebouncedValue(description.trim(), 250)

  useEffect(() => {
    if (!open) return
    reset(
      item
        ? { description: item.description, qty: String(item.qty), rate: String(item.rate) }
        : BLANK,
    )
    setPicked(
      item?.sparePartId
        ? {
            id: item.sparePartId,
            name: item.part?.name ?? item.description,
            unit: item.part?.unit ?? 'PIECE',
            stockQty: null,
          }
        : null,
    )
    setListOpen(false)
  }, [open, item, reset])

  // Whether this garage keeps stock at all, and - for a line that already uses
  // a part - how much of it is on the shelf now.
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const partId = item?.sparePartId
    sparePartService
      .lookupSpareParts(partId ? (item?.part?.name ?? '') : '', 20)
      .then((data) => {
        if (cancelled) return
        setHasParts(data.hasParts || Boolean(partId))
        setOptions(data.parts)
        const current = partId ? data.parts.find((part) => part.id === partId) : undefined
        if (current) {
          setPicked((prev) =>
            prev && prev.id === current.id ? { ...prev, stockQty: current.stockQty, unit: current.unit } : prev,
          )
        }
      })
      .catch(() => {
        // The picker is a help, never a blocker: without it the box is plain text.
        if (!cancelled) setHasParts(Boolean(partId))
      })
    return () => {
      cancelled = true
    }
  }, [open, item])

  // Search as the desk types - only while the list is open and no part is picked.
  useEffect(() => {
    if (!open || !hasParts || !listOpen || picked) return
    const seq = ++lookupSeq.current
    setSearching(true)
    sparePartService
      .lookupSpareParts(search, 20)
      .then((data) => {
        if (seq === lookupSeq.current) setOptions(data.parts)
      })
      .catch(() => {
        if (seq === lookupSeq.current) setOptions([])
      })
      .finally(() => {
        if (seq === lookupSeq.current) setSearching(false)
      })
  }, [open, hasParts, listOpen, picked, search])

  const whole = picked ? isWholeUnit(picked.unit) : true
  const available =
    picked && picked.stockQty !== null
      ? picked.stockQty + (stockAdjust ? stockAdjust(picked.id, item?.id ?? null) : 0)
      : null

  // The quantity's rules follow the part, so re-check it when the part changes.
  useEffect(() => {
    if (open && (submitCount > 0 || qtyValue !== '1')) void trigger('qty')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked?.id, available])

  const pickPart = (option: ComboOption) => {
    const part = options.find((candidate) => candidate.id === option.id)
    if (!part) return
    setPicked({ id: part.id, name: part.name, unit: part.unit, stockQty: part.stockQty })
    setValue('description', part.name, { shouldValidate: true })
    setValue('rate', String(part.sellingPrice), { shouldValidate: true })
    if (isWholeUnit(part.unit) && !Number.isInteger(Number(qtyValue))) setValue('qty', '1')
    window.setTimeout(() => setFocus('qty'), 0)
  }

  /** Typing over a picked part makes the line the garage's own item again. */
  const onDescriptionChange = (value: string) => {
    setValue('description', value, { shouldValidate: submitCount > 0 })
    if (picked && value.trim() !== picked.name) setPicked(null)
  }

  const unlink = () => {
    setPicked(null)
    setListOpen(false)
  }

  const onSubmit = (values: JobItemFormValues) => {
    onSave({
      description: values.description.trim(),
      qty: Number(values.qty),
      rate: Number(values.rate || 0),
      sparePartId: picked ? picked.id : null,
      part: picked ? { name: picked.name, unit: picked.unit } : null,
    })
    onClose()
  }

  const descriptionField = register('description', {
    required: 'Description is required',
    validate: (v) => v.trim().length > 0 || 'Description is required',
  })

  const qtyField = register('qty', {
    required: 'Qty is required',
    validate: (v) => {
      const qty = Number(v)
      // A free text line keeps the rule it always had: a whole number, 1 or more.
      if (whole) {
        if (!(qty >= 1 && Number.isInteger(qty))) return picked ? 'Qty must be a whole number, 1 or more' : 'Qty must be 1 or more'
      } else {
        if (!(qty > 0)) return 'Qty must be more than 0'
        if (!/^\d+(\.\d{1,2})?$/.test(String(v).trim())) return 'Qty may have at most 2 decimal places'
      }
      if (available !== null && qty > available) {
        return available <= 0
          ? 'None left in stock — add stock first, or type it as your own item'
          : `Only ${qtyWithUnit(available, picked?.unit)} left in stock`
      }
      return true
    },
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit Service / Item' : 'Add Service / Item'}
      footer={
        <div className="flex gap-3">
          <Button variant="outline" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth onClick={handleSubmit(onSubmit)}>
            {item ? 'Update Item' : 'Add Item'}
          </Button>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {hasParts ? (
          <div>
            <ComboboxInput
              label="Description *"
              placeholder="Type a part name, or any service"
              maxLength={120}
              leftIcon={picked ? <Boxes className="h-4 w-4 text-emerald-600" /> : <Wrench className="h-4 w-4" />}
              value={description}
              onValueChange={onDescriptionChange}
              options={picked ? [] : options.map(optionFor)}
              onPick={pickPart}
              open={listOpen && !picked}
              onOpenChange={setListOpen}
              openOnFocus
              loading={searching}
              selected={Boolean(picked)}
              emptyLabel={
                description.trim() ? 'Not in your parts — it will be saved as your own item.' : 'No parts yet.'
              }
              error={errors.description?.message}
            />
            {picked ? (
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                  <Boxes className="h-3 w-3" /> From stock
                  {available !== null && ` · ${formatQty(Math.max(available, 0))} ${unitShort(picked.unit)} left`}
                </span>
                <button
                  type="button"
                  onClick={unlink}
                  className="inline-flex items-center gap-0.5 text-slate-500 hover:text-slate-700"
                >
                  <X className="h-3 w-3" /> Not from stock
                </button>
              </p>
            ) : (
              !errors.description && (
                <p className="mt-1.5 text-xs text-slate-500">
                  Pick a part to take it from stock, or type anything else — labour, a part bought for this job.
                </p>
              )
            )}
          </div>
        ) : (
          <Input
            label="Description *"
            placeholder="Engine Oil Change"
            maxLength={120}
            leftIcon={<Wrench className="h-4 w-4" />}
            error={errors.description?.message}
            {...descriptionField}
          />
        )}

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Qty *"
            type="number"
            inputMode={whole ? 'numeric' : 'decimal'}
            min={whole ? 1 : 0.01}
            step={whole ? '1' : '0.01'}
            placeholder="1"
            hint={picked && !whole ? `In ${unitShort(picked.unit)}` : undefined}
            leftIcon={<Hash className="h-4 w-4" />}
            error={errors.qty?.message}
            {...qtyField}
          />
          <Input
            label="Rate *"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            placeholder="2000"
            leftIcon={<IndianRupee className="h-4 w-4" />}
            error={errors.rate?.message}
            {...register('rate', {
              required: 'Rate is required',
              validate: (v) => Number(v) >= 0 || 'Rate cannot be negative',
            })}
          />
        </div>

        {/* Lets Enter submit the form without a visible duplicate button */}
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  )
}

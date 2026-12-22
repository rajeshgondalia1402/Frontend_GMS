import type {
  SparePartUnit,
  StockMovementType,
  StockStatus,
} from '@/types/sparePart'

/** The unit chips, in the order a garage reaches for them. */
export const SPARE_PART_UNITS: { value: SparePartUnit; label: string; short: string }[] = [
  { value: 'PIECE', label: 'Piece', short: 'pc' },
  { value: 'LITRE', label: 'Litre', short: 'L' },
  { value: 'SET', label: 'Set', short: 'set' },
  { value: 'KG', label: 'Kg', short: 'kg' },
  { value: 'METRE', label: 'Metre', short: 'm' },
]

/** Pieces and sets are whole numbers; litres, kilos and metres may be fractional. */
export const isWholeUnit = (unit: SparePartUnit | string | null | undefined): boolean =>
  unit === 'PIECE' || unit === 'SET'

export function unitShort(unit: SparePartUnit | string | null | undefined): string {
  return SPARE_PART_UNITS.find((u) => u.value === unit)?.short ?? ''
}

export function unitLabel(unit: SparePartUnit | string | null | undefined): string {
  return SPARE_PART_UNITS.find((u) => u.value === unit)?.label ?? 'Piece'
}

/** 12, 2.5 — no trailing zeros. */
export function formatQty(value: number): string {
  return Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

/** "12 L", "5 pc". */
export function qtyWithUnit(value: number, unit: SparePartUnit | string | null | undefined): string {
  return `${formatQty(value)} ${unitShort(unit)}`.trim()
}

export const STOCK_STATUS: Record<StockStatus, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  OK: { label: 'In stock', tone: 'success' },
  LOW: { label: 'Low', tone: 'warning' },
  OUT: { label: 'Out of stock', tone: 'danger' },
}

export const MOVEMENT_LABEL: Record<StockMovementType, string> = {
  OPENING: 'Opening stock',
  PURCHASE: 'Stock added',
  JOB_USE: 'Used on job card',
  JOB_RETURN: 'Returned from job card',
  ADJUST: 'Stock corrected',
}

/**
 * A form rule for a money / quantity box: a number, not negative, at most 2
 * decimals, and whole when the unit is counted in pieces or sets. `min` > 0
 * also refuses 0.
 */
export const amountRule =
  (label: string, { required = false, whole = false, min = 0 } = {}) =>
  (value: string) => {
    const raw = String(value ?? '').trim()
    if (!raw) return required ? `Enter the ${label.toLowerCase()}.` : true
    const amount = Number(raw)
    if (!Number.isFinite(amount)) return `${label} must be a number.`
    if (amount < 0) return `${label} cannot be negative.`
    if (min > 0 && amount < min) return `${label} must be more than 0.`
    if (amount > 99999999.99) return `${label} is too large.`
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return `${label} may have at most 2 decimal places.`
    if (whole && !Number.isInteger(amount)) return `${label} must be a whole number for this part.`
    return true
  }

import type { Pagination } from './auth'
import type { JobPaymentStatus } from './jobCard'
import type { SalaryPaymentMode } from './salary'

/** How a part is counted. PIECE and SET in whole numbers; the rest may be fractional. */
export type SparePartUnit = 'PIECE' | 'LITRE' | 'SET' | 'KG' | 'METRE'

/** Worked out by the API: OUT at or below 0, LOW at or below the alert level. */
export type StockStatus = 'OK' | 'LOW' | 'OUT'

/** One part of `GET /api/auth/spare-part`. */
export interface SparePartRecord {
  id: string
  name: string
  partNumber: string | null
  brand: string | null
  unit: SparePartUnit
  sellingPrice: number
  purchasePrice: number | null
  stockQty: number
  lowStockAt: number | null
  isActive: boolean
  stockStatus: StockStatus
  createdAt: string
  updatedAt: string
}

/** The tiles above the list — always the whole garage, whatever the filter. */
export interface SparePartSummary {
  totalParts: number
  stockValue: number
  lowCount: number
  outCount: number
  inactiveCount: number
}

export type SparePartFilter = 'all' | 'low' | 'out' | 'alert' | 'inactive'

export interface SparePartListParams {
  page?: number
  limit?: number
  search?: string
  filter?: SparePartFilter
  sortBy?: 'name' | 'stockQty' | 'sellingPrice' | 'updatedAt' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface SparePartListData {
  parts: SparePartRecord[]
  summary: SparePartSummary
  pagination: Pagination
}

/** `POST /api/auth/spare-part` (and, without openingStock, the edit). */
export interface SparePartPayload {
  name: string
  partNumber?: string | null
  brand?: string | null
  unit: SparePartUnit
  sellingPrice: number
  purchasePrice?: number | null
  lowStockAt?: number | null
  openingStock?: number
  isActive?: boolean
}

/** One row of the job card's part picker. */
export interface SparePartOption {
  id: string
  name: string
  partNumber: string | null
  brand: string | null
  unit: SparePartUnit
  sellingPrice: number
  stockQty: number
  lowStockAt: number | null
  stockStatus: StockStatus
}

/** `GET /api/auth/spare-part/lookup` — `hasParts` false keeps the job card a plain text box. */
export interface SparePartLookup {
  hasParts: boolean
  parts: SparePartOption[]
}

/** `POST /api/auth/spare-part/:id/stock-in` */
export interface StockInPayload {
  qty: number
  unitPrice?: number | null
  date?: string
  note?: string | null
  addAsExpense: boolean
  paymentMode?: SalaryPaymentMode
}

export interface StockInResult {
  part: SparePartRecord
  expense: { id: string; amount: number; expenseDate: string } | null
}

export type StockMovementType = 'OPENING' | 'PURCHASE' | 'JOB_USE' | 'JOB_RETURN' | 'ADJUST'

/** One row of a part's history. `qty` is signed: + in, - out. */
export interface StockMovement {
  id: string
  type: StockMovementType
  qty: number
  stockAfter: number
  unitPrice: number | null
  movementDate: string
  note: string | null
  createdAt: string
  garageExpenseId: string | null
  serviceJob: { id: string; jobNumber: string } | null
}

export interface StockMovementData {
  part: SparePartRecord
  movements: StockMovement[]
  pagination: Pagination
}

/** The `data` of a 409 when a job card asks for more than is in stock. */
export interface InsufficientStockData {
  code: 'INSUFFICIENT_STOCK'
  sparePartId: string
  available: number
}

/** `GET /api/auth/spare-part/sold` - the Sold Spare Parts report filters. */
export interface SoldPartsParams {
  fromDate?: string
  toDate?: string
  sparePartId?: string
  search?: string
  page?: number
  limit?: number
}

/** One job card line that took a part from stock. */
export interface SoldPartRow {
  id: string
  description: string
  qty: number
  rate: number
  amount: number
  sparePart: { id: string; name: string; unit: SparePartUnit } | null
  serviceJob: {
    id: string
    jobNumber: string
    serviceDate: string
    status: string
    paymentStatus: JobPaymentStatus
  }
  vehicle: { id: string; vehicleNumber: string; brand: string | null; model: string | null }
  customer: { id: string; fullName: string; mobileNumber: string }
}

/** One part's share of what the filters match. */
export interface SoldPartTotal {
  sparePartId: string
  name: string
  unit: SparePartUnit
  qty: number
  amount: number
  lines: number
}

export interface SoldPartsSummary {
  totalAmount: number
  lines: number
  jobCards: number
  partsCount: number
  /** Highest amount first. */
  byPart: SoldPartTotal[]
}

export interface SoldPartsData {
  rows: SoldPartRow[]
  summary: SoldPartsSummary
  filters: { fromDate: string | null; toDate: string | null; sparePartId: string | null; search: string | null }
  pagination: Pagination
}

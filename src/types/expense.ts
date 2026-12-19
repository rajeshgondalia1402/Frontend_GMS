import type { Pagination } from './auth'
import type { SalaryPaymentMode } from './salary'

/** What an expense was spent on — stored canonical, shown with `expenseCategoryLabel`. */
export type ExpenseCategory =
  | 'SPARE_PARTS'
  | 'RENT'
  | 'ELECTRICITY'
  | 'TOOLS'
  | 'FUEL_TRANSPORT'
  | 'TEA_FOOD'
  | 'REPAIRS'
  | 'OTHER'

/** Expenses are paid the same ways salaries are. */
export type ExpensePaymentMode = SalaryPaymentMode

/** One row of `GET /api/auth/garage-expense`. */
export interface ExpenseRecord {
  id: string
  category: ExpenseCategory
  amount: number
  /** The day the money was spent, `YYYY-MM-DD`. */
  expenseDate: string
  paymentMode: ExpensePaymentMode
  note: string | null
  createdAt: string
  updatedAt: string
}

/** Counted over the whole filtered result, not just the page shown. */
export interface ExpenseSummary {
  totalAmount: number
  totalRecords: number
  byCategory: { category: ExpenseCategory; amount: number; count: number }[]
  byPaymentMode: { paymentMode: ExpensePaymentMode; amount: number; count: number }[]
}

export interface ExpenseFilters {
  fromDate: string | null
  toDate: string | null
  defaultedToCurrentMonth: boolean
  search: string | null
  category: ExpenseCategory | null
  paymentMode: ExpensePaymentMode | null
}

export interface ExpenseListData {
  expenses: ExpenseRecord[]
  summary: ExpenseSummary
  filters: ExpenseFilters
  pagination: Pagination
}

export interface ExpenseListParams {
  search?: string
  /** `YYYY-MM-DD`. Leave both dates off for the current month. */
  fromDate?: string
  toDate?: string
  category?: ExpenseCategory
  paymentMode?: ExpensePaymentMode
  page?: number
  limit?: number
  sortBy?: 'expenseDate' | 'amount' | 'createdAt'
  sortOrder?: 'asc' | 'desc'
}

export interface ExpensePayload {
  category: ExpenseCategory
  amount: number
  /** `YYYY-MM-DD` */
  expenseDate: string
  paymentMode: ExpensePaymentMode
  note?: string | null
}

/** Money in, money out and what is left — the same five figures everywhere. */
export interface ProfitFigures {
  /** Collected from customers. */
  revenue: number
  /** Entered on the Garage Expenses page. */
  expenses: number
  /** Paid on the Salary page. */
  salaries: number
  totalCosts: number
  /** revenue − expenses − salaries; may be negative. */
  profit: number
}

export type CostRange = '7d' | '30d' | '3m' | '6m' | '1y'

/** One bar of the money chart. */
export interface CostBucket extends ProfitFigures {
  key: string
  /** Short, for the axis: `05 Dec`, `Dec`. */
  label: string
  /** Long, for the tooltip: `Week of 05 Dec 2026`. */
  title: string
}

/** `GET /api/auth/dashboard/costs?range=` */
export interface CostChart {
  range: CostRange
  unit: 'day' | 'week' | 'month'
  title: string
  period: { fromDate: string; toDate: string }
  totals: ProfitFigures
  buckets: CostBucket[]
  /** Expenses by category, biggest first; staff salaries as `STAFF_SALARY`. */
  byCategory: { category: ExpenseCategory | 'STAFF_SALARY'; amount: number; count: number }[]
}

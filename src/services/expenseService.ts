import { apiRequest } from './httpClient'
import type {
  CostChart,
  CostRange,
  ExpenseListData,
  ExpenseListParams,
  ExpensePayload,
  ExpenseRecord,
} from '@/types/expense'

/** Builds the query tail; anything left unset falls back to the API default. */
function expenseQuery(params: ExpenseListParams): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const tail = query.toString()
  return tail ? `?${tail}` : ''
}

/**
 * `GET /api/auth/garage-expense` — the Expenses report. With neither date the
 * API returns the current month; `summary` covers every row the filters match.
 */
export function listExpenses(params: ExpenseListParams = {}): Promise<ExpenseListData> {
  return apiRequest<ExpenseListData>(`/auth/garage-expense${expenseQuery(params)}`)
}

/** `POST /api/auth/garage-expense` */
export function createExpense(payload: ExpensePayload): Promise<ExpenseRecord> {
  return apiRequest<ExpenseRecord>('/auth/garage-expense', { method: 'POST', body: payload })
}

/** `PUT /api/auth/garage-expense/:id` — partial; send what changed. */
export function updateExpense(id: string, payload: Partial<ExpensePayload>): Promise<ExpenseRecord> {
  return apiRequest<ExpenseRecord>(`/auth/garage-expense/${encodeURIComponent(id)}`, { method: 'PUT', body: payload })
}

/** `DELETE /api/auth/garage-expense/:id` — a soft delete. */
export function deleteExpense(id: string): Promise<{ id: string; isDelete: boolean; deletedAt: string }> {
  return apiRequest(`/auth/garage-expense/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** `GET /api/auth/dashboard/costs` — money in, money out and profit over a window. */
export function getCostChart(range: CostRange): Promise<CostChart> {
  return apiRequest<CostChart>(`/auth/dashboard/costs?range=${range}`)
}

export const expenseService = { listExpenses, createExpense, updateExpense, deleteExpense, getCostChart }

import { apiRequest } from './httpClient'
import type {
  SoldPartsData,
  SoldPartsParams,
  SparePartListData,
  SparePartListParams,
  SparePartLookup,
  SparePartPayload,
  SparePartRecord,
  StockInPayload,
  StockInResult,
  StockMovementData,
} from '@/types/sparePart'

/** Builds the query tail; anything left unset falls back to the API default. */
function toQuery(params: object): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }
  const tail = query.toString()
  return tail ? `?${tail}` : ''
}

const path = (id: string, tail = '') => `/auth/spare-part/${encodeURIComponent(id)}${tail}`

/** `GET /api/auth/spare-part` — the parts list, with the whole-garage summary. */
export function listSpareParts(params: SparePartListParams = {}): Promise<SparePartListData> {
  return apiRequest<SparePartListData>(`/auth/spare-part${toQuery(params)}`)
}

/** `GET /api/auth/spare-part/lookup` — the job card's part picker. */
export function lookupSpareParts(search = '', limit = 20): Promise<SparePartLookup> {
  return apiRequest<SparePartLookup>(`/auth/spare-part/lookup${toQuery({ search, limit })}`)
}

/** `POST /api/auth/spare-part` */
export function createSparePart(payload: SparePartPayload): Promise<SparePartRecord> {
  return apiRequest<SparePartRecord>('/auth/spare-part', { method: 'POST', body: payload })
}

/** `PUT /api/auth/spare-part/:id` — partial; never the stock itself. */
export function updateSparePart(id: string, payload: Partial<SparePartPayload>): Promise<SparePartRecord> {
  return apiRequest<SparePartRecord>(path(id), { method: 'PUT', body: payload })
}

/** `DELETE /api/auth/spare-part/:id` — a soft delete. */
export function deleteSparePart(id: string): Promise<{ id: string }> {
  return apiRequest(path(id), { method: 'DELETE' })
}

/** `POST /api/auth/spare-part/:id/stock-in` */
export function stockIn(id: string, payload: StockInPayload): Promise<StockInResult> {
  return apiRequest<StockInResult>(path(id, '/stock-in'), { method: 'POST', body: payload })
}

/** `GET /api/auth/spare-part/:id/movements` — newest first. */
export function listMovements(id: string, page = 1, limit = 10): Promise<StockMovementData> {
  return apiRequest<StockMovementData>(path(id, `/movements${toQuery({ page, limit })}`))
}

/** `GET /api/auth/spare-part/sold` — parts sold on job cards, newest first. */
export function listSoldParts(params: SoldPartsParams = {}): Promise<SoldPartsData> {
  return apiRequest<SoldPartsData>(`/auth/spare-part/sold${toQuery(params)}`)
}

export const sparePartService = {
  listSpareParts,
  lookupSpareParts,
  createSparePart,
  updateSparePart,
  deleteSparePart,
  stockIn,
  listMovements,
  listSoldParts,
}

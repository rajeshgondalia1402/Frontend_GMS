/** Types mirroring the Node.js API contract for `/api/admin`. */

import type { Pagination } from './auth'
import type { JobCardRecord } from './jobCard'

/**
 * The platform admin behind `POST /api/admin/login`.
 * `id` is a **number** here (the `AdminLogin` table), not the UUID a garage
 * owner gets — which is the clearest signal that this is a different account
 * type on a different token.
 */
export interface AdminUser {
  id: number
  name: string
  mobileNumber: string
}

export interface AdminLoginPayload {
  mobileNumber: string
  password: string
}

/** `POST /api/admin/login` — the same envelope as the garage login. */
export interface AdminLoginData {
  token: string
  /** Human readable token lifetime returned by the API, e.g. `"30d"`. */
  expiresIn: string
  /** ISO timestamp at which the token stops being valid. */
  expiresAt: string
  admin: AdminUser
}

/** What we persist locally so a refresh keeps the admin signed in. */
export interface AdminSession {
  token: string
  expiresIn: string
  expiresAt: string
  admin: AdminUser
}

/** `POST /api/admin/change-password` — the admin id comes from the token. */
export interface AdminChangePasswordPayload {
  currentPassword: string
  newPassword: string
}

export interface AdminChangePasswordData {
  id: number
  mobileNumber: string
  passwordChangedAt: string
}

/** The plans a garage can be on. `?plan=` takes exactly these. */
export type SubscriptionPlan = 'FREE_TRIAL' | 'MONTHLY' | 'YEARLY'

/**
 * The **stored** subscription column. It is not the same thing as "has run
 * out": a row can still read `ACTIVE` after its end date — `isExpired` is the
 * state worked out from the date.
 */
export type SubscriptionRecordStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED'

/** The garage half of a report row. */
export interface GarageReportGarage {
  id: string
  ownerName: string
  mobileNumber: string
  garageName: string
  city: string | null
  email: string | null
  address: string | null
  gstNo: string | null
  workingDays: string | null
  workingHours: string | null
  registeredAt: string
  /** Job cards the garage has made, deleted ones not counted. */
  totalJobs: number
}

/** The subscription half of a report row, with the day counts worked out. */
export interface GarageReportSubscription {
  id: string
  planId: number
  plan: SubscriptionPlan
  price: number
  durationDays: number
  status: SubscriptionRecordStatus
  startDate: string
  endDate: string
  /** Days still to run; `0` once it has run out, never negative. */
  pendingDays: number
  /** How long ago it ran out; `0` while it is still live. */
  expiredDaysAgo: number
  isExpired: boolean
  /** Still live, and runs out within the API's "soon" window (7 days). */
  expiringSoon: boolean
  /**
   * What the garage paid for this period. `null` for a free trial, or for a
   * paid row from before online payment existed.
   */
  payment: SubscriptionPeriodPayment | null
}

export interface SubscriptionPeriodPayment {
  paymentId: string | null
  /** RAZORPAY for real payments; DEMO only in local demo data. */
  gateway: string
  amount: number
  status: SubscriptionPaymentStatus
  paidAt: string | null
}

export interface GarageReportRow {
  garage: GarageReportGarage
  subscription: GarageReportSubscription
}

export type GarageReportSortBy =
  | 'createdAt'
  | 'ownerName'
  | 'garageName'
  | 'city'
  | 'plan'
  | 'status'
  | 'startDate'
  | 'endDate'
  | 'pendingDays'

/**
 * Query for `GET /api/admin/report/garages`; every field falls back to an API
 * default, and every filter combines with `search` and with the others.
 */
export interface GarageReportParams {
  /** 1-based. Default `1`. */
  page?: number
  /** Default `10`. */
  limit?: number
  /** Owner name, garage name, city, email or mobile number, all at once. */
  search?: string
  plan?: SubscriptionPlan
  /** The stored column. */
  status?: SubscriptionRecordStatus
  /** The derived state, from the end date. */
  expired?: boolean
  /**
   * Only what is still live and runs out within N days. The API answers 400 if
   * this is sent with `expired: true`.
   */
  expiringInDays?: number
  /** Default `createdAt` (when the garage registered). */
  sortBy?: GarageReportSortBy
  /** Default `desc`. */
  sortOrder?: 'asc' | 'desc'
  /** Registered on or after this Indian day (YYYY-MM-DD). Narrows the counts too. */
  fromDate?: string
  /** Registered on or before this Indian day (YYYY-MM-DD). */
  toDate?: string
}

export interface GarageReportData {
  garages: GarageReportRow[]
  /**
   * Subscription rows by state, platform wide — they ignore every filter. Each
   * is exactly what its state filter lists; `live + expired = all`.
   */
  counts: {
    all: number
    live: number
    expiring: number
    expired: number
    /** The look-ahead `expiring` uses, in days (7). */
    expiringWindowDays: number
  }
  pagination: Pagination
}

/**
 * Who a garage is, as the admin's job card endpoints return it beside the
 * cards — enough to title the screen reading them, and no password digest:
 * `users.passwordHash` is never selected on an admin route.
 */
export interface GarageIdentity {
  id: string
  ownerName: string
  mobileNumber: string
  garageName: string
  city: string | null
  email: string | null
}

/**
 * `GET /api/admin/garage/:garageId/jobcard` — one garage's job cards, read on
 * the admin token.
 *
 * `jobCards` and `pagination` are byte for byte what that garage's own
 * `GET /auth/jobcard` returns, so a row renders through the same helpers here
 * as it does on the owner's screens.
 */
export interface GarageJobCardsData {
  garage: GarageIdentity
  jobCards: JobCardRecord[]
  pagination: Pagination
}

/**
 * `GET /api/admin/dashboard/summary` — the count tiles of the admin dashboard.
 *
 * "Active" means a live subscription right now: stored `ACTIVE` **and** an end
 * date still ahead, so an expired or cancelled garage is left out.
 * `freeTrial + paidGarages = activeGarages` and
 * `activeGarages + expiredGarages = totalGarages`, always.
 */
export interface AdminDashboardSummary {
  /** Every registered garage, whatever its subscription says. */
  totalGarages: number
  /** Garages with a live subscription on any plan. */
  activeGarages: number
  /** Active garages on the free trial. */
  freeTrial: number
  /** Active garages on a monthly or yearly plan. */
  paidGarages: number
  /** Garages with no live subscription — run out or cancelled. */
  expiredGarages: number
  /** Active garages (any plan) that run out within 7 days. */
  expiringSoon: number
  /** Plan price × every MONTHLY subscription ever taken, in rupees. */
  monthlyRevenue: number
  /** Plan price × every YEARLY subscription ever taken, in rupees. */
  yearlyRevenue: number
}

/** One month of the admin growth chart. */
export interface AdminGrowthMonth {
  /** 1–12. */
  month: number
  /** `Jan` … `Dec`. */
  label: string
  /** Garages that registered that month. */
  newGarages: number
  /** Every garage registered by the end of that month. */
  totalGarages: number
  /** MONTHLY / YEARLY subscriptions bought that month, live or not. */
  newPaidSubscriptions: number
  /** Every paid subscription bought by the end of that month. */
  totalPaidSubscriptions: number
}

/**
 * `GET /api/admin/dashboard/growth?year=2026` — garages and paid subscriptions
 * month by month. Totals carry on from earlier years. The current year runs
 * January to the month running now; a past year is all twelve.
 */
export interface AdminGrowthChart {
  year: number
  /** The years the dropdown offers, newest first. */
  years: number[]
  months: AdminGrowthMonth[]
}

/** What the active garages report sorts on — the garage itself. */
export type ActiveGaragesSortBy = 'createdAt' | 'ownerName' | 'garageName' | 'city'

/** Query for `GET /api/admin/reports/active-garages`; all optional. */
/** What the active garages report filters on: a plan, or `PAID` for monthly and yearly. */
export type ActivePlanFilter = SubscriptionPlan | 'PAID'

export interface ActiveGaragesParams {
  /** 1-based. Default `1`. */
  page?: number
  /** Default `10`. */
  limit?: number
  /** Owner name, garage name, city, email or mobile number. */
  search?: string
  /**
   * The plan the garage is live on now. `FREE_TRIAL` means a live trial and no
   * live paid plan, so the three never overlap. `PAID` is monthly and yearly
   * together — the dashboard's Paid tile.
   */
  plan?: ActivePlanFilter
  /** Default `createdAt` (when the garage registered). */
  sortBy?: ActiveGaragesSortBy
  /** Default `desc`. */
  sortOrder?: 'asc' | 'desc'
  /** Registered on or after this Indian day (YYYY-MM-DD). Narrows the counts too. */
  fromDate?: string
  /** Registered on or before this Indian day (YYYY-MM-DD). */
  toDate?: string
}

/**
 * `GET /api/admin/reports/active-garages` — every garage live on a
 * subscription now, one row per garage with the plan it is on. With no search
 * or plan, `pagination.total` is the dashboard's Active tile.
 */
export interface ActiveGaragesReport {
  garages: GarageReportRow[]
  /** Platform wide; ignores `search` and `plan`. `activeGarages = paidGarages + freeTrial`. */
  counts: {
    activeGarages: number
    paidGarages: number
    freeTrial: number
    /** What `plan=MONTHLY` lists. */
    monthlyGarages: number
    /** What `plan=YEARLY` lists. */
    yearlyGarages: number
  }
  pagination: Pagination
}

/** Query for `GET /api/admin/reports/today-garages`; all optional. */
export interface TodayGaragesParams {
  /** Indian calendar day, YYYY-MM-DD. Default today. */
  date?: string
  page?: number
  limit?: number
  /** Owner name, garage name, city, email or mobile number. */
  search?: string
  /** Default `createdAt` (when the garage registered). */
  sortBy?: ActiveGaragesSortBy
  /** Default `desc` — newest first. */
  sortOrder?: 'asc' | 'desc'
}

/** `GET /api/admin/reports/today-garages` — garages registered on one day. */
export interface TodayGaragesReport {
  /** The day listed, YYYY-MM-DD. */
  date: string
  isToday: boolean
  garages: GarageReportRow[]
  /** The whole day; ignores `search`. registered = freeTrial + paid + notActive. */
  counts: {
    registered: number
    freeTrial: number
    paid: number
    /** Registered that day, but the trial or plan has already ended. */
    notActive: number
  }
  pagination: Pagination
}

/** Query for `GET /api/admin/reports/expiring-trials`; all optional. */
export interface ExpiringTrialsParams {
  /** 1-based. Default `1`. */
  page?: number
  /** Default `10`. */
  limit?: number
  /** Owner name, garage name, city, email or mobile number. */
  search?: string
  /** On the trial's end date. Default `asc` — the one running out first. */
  sortOrder?: 'asc' | 'desc'
}

/**
 * `GET /api/admin/reports/expiring-trials` — free trial garages (no live paid
 * plan) whose trial ends within `windowDays`, soonest first. The call list
 * for converting trials before they lapse.
 */
export interface ExpiringTrialsReport {
  /** The look-ahead window, in days (7). */
  windowDays: number
  garages: GarageReportRow[]
  pagination: Pagination
}

// ---------------------------------------------------------------------------
// Admin — subscription payments (GET /api/admin/payments)
// ---------------------------------------------------------------------------

/** A Razorpay attempt's state. Only SUCCESS is money received. */
export type SubscriptionPaymentStatus = 'SUCCESS' | 'PENDING' | 'FAILED' | 'REFUNDED'

/** `?status=` — one status, or every attempt. */
export type PaymentStatusFilter = SubscriptionPaymentStatus | 'ALL'

export type PaidPlan = 'MONTHLY' | 'YEARLY'

export type AdminPaymentsSortBy = 'paymentDate' | 'amount' | 'createdAt'

export interface AdminPaymentsParams {
  page?: number
  limit?: number
  /** Payment ID / order ID, garage or owner name, or the owner's mobile. */
  search?: string
  /** Inclusive Indian calendar days, `YYYY-MM-DD`. */
  fromDate?: string
  toDate?: string
  /** Defaults to SUCCESS on the API. */
  status?: PaymentStatusFilter
  plan?: PaidPlan
  sortBy?: AdminPaymentsSortBy
  sortOrder?: 'asc' | 'desc'
}

export interface AdminPaymentRow {
  id: string
  /** Razorpay payment ID — `null` for an attempt that never reached payment. */
  paymentId: string | null
  orderId: string
  /** RAZORPAY for real payments; DEMO only in local demo data. */
  gateway: string
  amount: number
  currency: string
  status: SubscriptionPaymentStatus
  purpose: 'NEW' | 'RENEWAL' | 'PLAN_CHANGE' | string
  plan: SubscriptionPlan | null
  planDurationDays: number | null
  failureReason: string | null
  /** When Razorpay confirmed the money; `null` if it never did. */
  paidAt: string | null
  createdAt: string
  garage: {
    id: string
    garageName: string
    ownerName: string
    mobileNumber: string
    city: string
  } | null
}

export interface AdminPaymentsSummary {
  /** Money received (SUCCESS only) under the search, dates and plan. */
  totalAmount: number
  paymentCount: number
  payingGarages: number
  averageAmount: number
  highestAmount: number
  byPlan: Record<PaidPlan, { count: number; amount: number }>
  refundedAmount: number
  refundedCount: number
}

export interface AdminPaymentsData {
  payments: AdminPaymentRow[]
  pagination: Pagination
  summary: AdminPaymentsSummary
  statusCounts: Record<SubscriptionPaymentStatus, number>
  filters: {
    search: string | null
    fromDate: string | null
    toDate: string | null
    status: PaymentStatusFilter
    plan: PaidPlan | null
  }
}

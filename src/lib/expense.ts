import {
  Coffee,
  Fuel,
  Hammer,
  Home,
  MoreHorizontal,
  Package,
  UsersRound,
  Wrench,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { CostRange, ExpenseCategory } from '@/types/expense'

export const EXPENSE_NOTE_MAX_LENGTH = 250

interface CategoryInfo {
  label: string
  icon: LucideIcon
  /** Chart / dot colour. */
  color: string
  /** Icon tile classes. */
  tile: string
}

/** Every category, in the order the form offers them — the most common first. */
export const EXPENSE_CATEGORIES: Record<ExpenseCategory, CategoryInfo> = {
  SPARE_PARTS: { label: 'Spare Parts', icon: Package, color: '#3b82f6', tile: 'bg-blue-50 text-blue-600' },
  RENT: { label: 'Rent', icon: Home, color: '#8b5cf6', tile: 'bg-violet-50 text-violet-600' },
  ELECTRICITY: { label: 'Electricity', icon: Zap, color: '#f59e0b', tile: 'bg-amber-50 text-amber-600' },
  TOOLS: { label: 'Tools', icon: Hammer, color: '#0ea5e9', tile: 'bg-sky-50 text-sky-600' },
  FUEL_TRANSPORT: { label: 'Fuel & Transport', icon: Fuel, color: '#ef4444', tile: 'bg-red-50 text-red-600' },
  TEA_FOOD: { label: 'Tea & Food', icon: Coffee, color: '#a16207', tile: 'bg-yellow-50 text-yellow-700' },
  REPAIRS: { label: 'Repairs', icon: Wrench, color: '#14b8a6', tile: 'bg-teal-50 text-teal-600' },
  OTHER: { label: 'Other', icon: MoreHorizontal, color: '#64748b', tile: 'bg-slate-100 text-slate-600' },
}

/** Salaries are not an expense category, but the money chart lists them beside the others. */
const STAFF_SALARY_INFO: CategoryInfo = {
  label: 'Staff Salaries',
  icon: UsersRound,
  color: '#ec4899',
  tile: 'bg-pink-50 text-pink-600',
}

export const EXPENSE_CATEGORY_KEYS = Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[]

export function expenseCategoryInfo(category: string): CategoryInfo {
  if (category === 'STAFF_SALARY') return STAFF_SALARY_INFO
  return EXPENSE_CATEGORIES[category as ExpenseCategory] ?? EXPENSE_CATEGORIES.OTHER
}

export function expenseCategoryLabel(category: string | null | undefined): string {
  if (!category) return '—'
  return expenseCategoryInfo(category).label
}

/** The money chart's windows, as its tabs name them. */
export const COST_RANGES: { value: CostRange; label: string; short: string }[] = [
  { value: '7d', label: '7 Days', short: '7D' },
  { value: '30d', label: '30 Days', short: '30D' },
  { value: '3m', label: '3 Months', short: '3M' },
  { value: '6m', label: '6 Months', short: '6M' },
  { value: '1y', label: '1 Year', short: '1Y' },
]

/** `₹1.2L`, `₹45K` — short enough for a chart axis; tooltips show the full figure. */
export function compactCurrency(value: number): string {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1_00_00_000) return `${sign}₹${+(abs / 1_00_00_000).toFixed(1)}Cr`
  if (abs >= 1_00_000) return `${sign}₹${+(abs / 1_00_000).toFixed(1)}L`
  if (abs >= 1_000) return `${sign}₹${+(abs / 1_000).toFixed(1)}K`
  return `${sign}₹${abs}`
}

/** `-₹2,500` rather than `₹-2,500` for a loss. */
export function signedCurrency(value: number): string {
  const text = `₹${Math.abs(value).toLocaleString('en-IN')}`
  return value < 0 ? `-${text}` : text
}

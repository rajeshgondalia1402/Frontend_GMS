import {
  UserPlus,
  LayoutDashboard,
  Users,
  Car,
  Wrench,
  UsersRound,
  Wallet,
  BarChart3,
  CreditCard,
  Building2,
  Package,
  IndianRupee,
  CarFront,
  BadgeIndianRupee,
  CheckCircle2,
  HelpCircle,
  ReceiptIndianRupee,
  Boxes,
  PackageCheck,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** Show in the mobile bottom bar (max 4 incl. More) */
  primary?: boolean
  /**
   * Pages filed under this one. A group opens on click — and on its own when
   * one of its pages is the current one — instead of navigating anywhere
   * itself, so `to` is only the path its children live under.
   */
  children?: NavItem[]
}

/** The group and the pages under it, flattened — for a plain list of links. */
export function flattenNav(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => (item.children ? [item, ...item.children] : [item]))
}

/** The item a path is currently on, looked for inside groups as well. */
export function findNavItem(items: NavItem[], path: string): NavItem | undefined {
  return flattenNav(items).find((item) => item.to === path)
}

/**
 * In the order a garage sets up: staff and spare parts first (both optional, but
 * a job card picks from them), then customer, vehicle and job card.
 */
export const ownerNav: NavItem[] = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard, primary: true },
  {
    label: 'Staff',
    to: '/app/staff',
    icon: UsersRound,
    children: [
      { label: 'Manage Staff', to: '/app/staff', icon: UsersRound },
      { label: 'Manage Salary', to: '/app/salary', icon: Wallet },
    ],
  },
  {
    label: 'Spare Parts',
    to: '/app/spare-parts',
    icon: Boxes,
    children: [
      { label: 'Add Spare Parts', to: '/app/spare-parts', icon: Boxes },
      { label: 'Sold Spare Parts', to: '/app/spare-parts/sold', icon: PackageCheck },
    ],
  },
  { label: 'Customers', to: '/app/customers', icon: Users, primary: true },
  { label: 'Vehicles', to: '/app/vehicles', icon: Car },
  { label: 'Job Cards', to: '/app/job-cards', icon: Wrench, primary: true },
  { label: 'Garage Expenses', to: '/app/expenses', icon: ReceiptIndianRupee },
  {
    label: 'Car Selling',
    to: '/app/car-selling',
    icon: CarFront,
    children: [
      { label: 'Car Add For Selling', to: '/app/car-selling', icon: CarFront },
      { label: 'Car Sold Detail', to: '/app/car-sold', icon: BadgeIndianRupee },
    ],
  },
  {
    label: 'Reports',
    to: '/app/reports',
    icon: BarChart3,
    children: [
      { label: 'Total Revenue', to: '/app/reports/total-revenue', icon: Wallet },
      { label: 'Revenue This Month', to: '/app/reports/revenue-this-month', icon: IndianRupee },
    ],
  },
  { label: 'Subscription', to: '/app/subscription', icon: CreditCard },
  { label: 'How to Use', to: '/guide', icon: HelpCircle },
]

export const adminNav: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, primary: true },
  { label: 'Plans', to: '/admin/plans', icon: Package, primary: true },
  { label: 'Payments', to: '/admin/payments', icon: IndianRupee },
  {
    label: 'Reports',
    to: '/admin/reports',
    icon: BarChart3,
    // On the phone bar it opens the reports; the garage list is a tap into More.
    primary: true,
    children: [
      { label: 'Garage Subscriptions', to: '/admin/garages', icon: Building2 },
      { label: 'Active Garages', to: '/admin/reports/active-garages', icon: CheckCircle2 },
      { label: 'Today Registered Garages', to: '/admin/reports/today-garages', icon: UserPlus },
    ],
  },
]

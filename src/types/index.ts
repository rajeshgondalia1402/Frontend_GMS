export type SubscriptionStatus = 'trial' | 'active' | 'expiring' | 'expired'
export type JobStatus = 'pending' | 'in-progress' | 'completed' | 'delivered' | 'cancelled'
export type InvoiceStatus = 'paid' | 'pending' | 'overdue'
export type PaymentStatus = 'successful' | 'pending' | 'failed'
export type StaffStatus = 'active' | 'inactive'
export type SalaryStatus = 'paid' | 'pending'
export type GarageStatus = 'active' | 'trial' | 'expired'

export interface Customer {
  id: string
  name: string
  mobile: string
  email?: string
  address?: string
  vehicleCount: number
  lastVisit: string
}

export interface Vehicle {
  id: string
  number: string
  name: string
  type: string
  brand: string
  model: string
  year: string
  fuelType: string
  ownerName: string
  ownerId: string
  lastService: string
}

export interface JobPart {
  name: string
  qty: number
  price: number
}

/** One billable row on a job card — a service, a part, or labour. */
export interface JobLineItem {
  id: string
  description: string
  qty: number
  rate: number
  /**
   * The spare part this line takes from stock. Absent / null is a free text
   * line — every line of a garage that keeps no stock.
   */
  sparePartId?: string | null
  /** What the form shows about that part. */
  part?: JobLinePart | null
}

/** The stock part on a job card line, as far as the form needs it. */
export interface JobLinePart {
  name: string
  unit: string
}

export interface JobCard {
  id: string
  code: string
  vehicleName: string
  vehicleNumber: string
  customerName: string
  customerMobile: string
  services: string[]
  parts: JobPart[]
  labour: number
  total: number
  status: JobStatus
  date: string
}

export interface Invoice {
  id: string
  code: string
  customerName: string
  amount: number
  status: InvoiceStatus
  date: string
}

export interface StaffMember {
  id: string
  name: string
  role: string
  category: 'Mechanic' | 'Service Advisor' | 'Other'
  mobile: string
  status: StaffStatus
  salary: number
  salaryStatus: SalaryStatus
}

export interface Payment {
  id: string
  garage: string
  plan: string
  amount: number
  date: string
  status: PaymentStatus
}

export interface Plan {
  id: string
  name: string
  price: number
  duration: string
  features: string[]
  active: boolean
  highlight?: boolean
  current?: boolean
}

export interface Garage {
  id: string
  name: string
  owner: string
  mobile: string
  status: GarageStatus
  daysRemaining?: number
  plan: string
  joined: string
}

export interface Stat {
  label: string
  value: string
}

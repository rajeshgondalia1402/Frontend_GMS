import type { CSSProperties, ReactNode } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Banknote,
  Boxes,
  Car,
  CarFront,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Ellipsis,
  FileDown,
  FileSpreadsheet,
  HelpCircle,
  Home as HomeIcon,
  Info,
  KeyRound,
  LayoutDashboard,
  Lock,
  Package,
  PackageCheck,
  Phone,
  Plus,
  ReceiptIndianRupee,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  In,
  MockBadge,
  MockButton,
  MockCard,
  MockChip,
  MockField,
  MockScreen,
  MockSheet,
  MockSteps,
  Tap,
  Typed,
  useAfter,
} from './GuideMock'

export interface GuideStep {
  /** Short headline under the phone. */
  title: string
  /** One or two plain sentences — also what "Read aloud" speaks. */
  say: string
  /** How long the clip plays before the next one, in ms. */
  ms?: number
  screen: () => ReactNode
}

export interface GuideChapter {
  /** Used in the link: /guide?c=<id>. */
  id: string
  /** The real page this lesson is about. */
  to: string
  title: string
  icon: LucideIcon
  /** One line for the chapter list. */
  blurb: string
  /** Marks a lesson about a feature added lately, so returning owners spot it. */
  isNew?: boolean
  steps: GuideStep[]
}

const STEPS_FLOW = ['Customer', 'Vehicle', 'Done']
const SIGNUP_FLOW = ['Mobile', 'OTP', 'Garage details']

/* --------------------------------------------------------------- pieces */

function BottomMenu({ active }: { active: string }) {
  const items: [string, LucideIcon][] = [
    ['Dashboard', LayoutDashboard],
    ['Customers', Users],
    ['Job Cards', Wrench],
    ['More', Ellipsis],
  ]
  return (
    <div className="grid grid-cols-4 gap-1">
      {items.map(([label, Icon]) => (
        <div
          key={label}
          className={cn(
            'flex flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-semibold',
            label === active ? 'bg-primary-50 text-primary-700' : 'text-slate-500',
          )}
        >
          <Icon className="h-4 w-4" />
          {label}
        </div>
      ))}
    </div>
  )
}

function OtpBoxes({ delay }: { delay: number }) {
  const digits = '482916'.split('')
  return (
    <div className="flex justify-between gap-1.5">
      {digits.map((d, i) => (
        <OtpBox key={i} digit={d} at={delay + i * 260} />
      ))}
    </div>
  )
}

function OtpBox({ digit, at }: { digit: string; at: number }) {
  const shown = useAfter(at)
  return (
    <div
      className={cn(
        'flex h-11 w-9 items-center justify-center rounded-lg border-2 bg-white text-lg font-bold transition-colors',
        shown ? 'border-primary-500 text-slate-900' : 'border-slate-300',
      )}
    >
      {shown ? digit : ''}
    </div>
  )
}

/** A number that switches from `from` to `to` at `at` ms. */
function Flip({ from, to, at, className }: { from: ReactNode; to: ReactNode; at: number; className?: string }) {
  const done = useAfter(at)
  return (
    <span
      className={cn('inline-block transition-all', done && 'g-in', className)}
      // Shown at once: without this it would wait again, for the delay of the card it sits in.
      style={{ '--g-delay': '0ms' } as CSSProperties}
    >
      {done ? to : from}
    </span>
  )
}

function Success({ title, text, delay = 0 }: { title: string; text: string; delay?: number }) {
  return (
    <In delay={delay} className="flex flex-col items-center pt-6 text-center">
      <div className="animate-pulse-ring flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white">
        <Check className="h-8 w-8" strokeWidth={3} />
      </div>
      <p className="mt-4 text-base font-extrabold text-slate-900">{title}</p>
      <p className="mt-1 px-2 text-xs leading-relaxed text-slate-500">{text}</p>
    </In>
  )
}

function Toast({ text, delay }: { text: string; delay: number }) {
  return (
    <In delay={delay} className="absolute inset-x-3 bottom-3 z-10">
      <div className="flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-medium text-white shadow-lg">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        {text}
      </div>
    </In>
  )
}

function Stat({ label, value, tone, delay }: { label: string; value: string; tone: string; delay: number }) {
  return (
    <In delay={delay} className="h-full">
      <MockCard className="h-full p-2.5">
        <p className="text-[10px] font-semibold text-slate-500">{label}</p>
        <p className={cn('mt-0.5 text-lg font-extrabold', tone)}>{value}</p>
      </MockCard>
    </In>
  )
}

/** A page's own heading with its blue button, the way every list page starts. */
function PageHead({ title, action, tapAt, small = false }: { title: string; action: string; tapAt?: number; small?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className={cn('font-extrabold text-slate-900', small ? 'text-xs' : 'text-base')}>{title}</p>
      <MockButton tapAt={tapAt} className="shrink-0" icon={<Plus className="h-4 w-4" />}>
        {action}
      </MockButton>
    </div>
  )
}

/** Cancel + save, pinned under a pop-up form. */
function SheetFooter({ save, tapAt, cancel = 'Cancel' }: { save: string; tapAt: number; cancel?: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <MockButton tone="outline">{cancel}</MockButton>
      <MockButton tapAt={tapAt}>{save}</MockButton>
    </div>
  )
}

function CustomerFooter({ tapAt }: { tapAt?: number }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-2">
      <MockButton tone="outline">Save only</MockButton>
      <MockButton tapAt={tapAt}>Next: Add Vehicle</MockButton>
    </div>
  )
}

function VehicleFooter({ tapAt }: { tapAt?: number }) {
  return (
    <div className="grid grid-cols-[auto_1fr] gap-2">
      <MockButton tone="outline">Skip, add later</MockButton>
      <MockButton tapAt={tapAt}>Save Vehicle</MockButton>
    </div>
  )
}

function SameNumber() {
  return (
    <MockCard className="flex items-center gap-2 border-emerald-200 bg-emerald-50 py-2">
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-600 text-white">
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      <span className="text-xs font-semibold text-emerald-800">WhatsApp is on this same mobile number</span>
    </MockCard>
  )
}

function BillBox({ received, due }: { received: string; due: string }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-center">
      {[
        ['Bill', '₹3,050', 'text-slate-900'],
        ['Received', received, 'text-emerald-700'],
        ['Due', due, 'text-red-600'],
      ].map(([l, v, t]) => (
        <div key={l}>
          <p className="text-[10px] text-slate-500">{l}</p>
          <p className={cn('text-sm font-extrabold', t)}>{v}</p>
        </div>
      ))}
    </div>
  )
}

function JobRow({
  no,
  work,
  amount,
  status,
  payment,
  delay,
  collectAt,
}: {
  no: string
  work: string
  amount: string
  status: ReactNode
  payment: ReactNode
  delay: number
  collectAt?: number
}) {
  const small = 'flex h-8 items-center justify-center gap-1 rounded-lg border text-[10px] font-semibold'
  return (
    <In delay={delay}>
      <MockCard className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">{no}</p>
            <p className="truncate text-[11px] text-slate-500">{work}</p>
          </div>
          {status}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-sm font-extrabold text-slate-900">{amount}</p>
          {payment}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <span className={cn(small, 'border-primary-200 bg-primary-50 text-primary-700')}>Invoice</span>
          <span className={cn(small, 'border-emerald-200 bg-emerald-50 text-emerald-700')}>WhatsApp</span>
          <span className={cn(small, 'relative border-emerald-200 bg-emerald-50 text-emerald-700')}>
            {collectAt === undefined ? 'Receipts' : 'Collect'}
            {collectAt !== undefined && <Tap delay={collectAt} />}
          </span>
        </div>
      </MockCard>
    </In>
  )
}

/* ------------------------------------------------------------- chapters */

export const GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'register',
    to: '/register',
    title: 'Create your garage account',
    icon: UserPlus,
    blurb: 'Sign up with your mobile number — free to start.',
    steps: [
      {
        title: 'Open GaragePilot and tap “Start Free Trial”',
        say: 'Open the GaragePilot website on your phone or computer and tap the Start Free Trial button.',
        screen: () => (
          <MockScreen dark title="">
            <In className="pt-2 text-center">
              <p className="text-lg font-extrabold leading-tight text-slate-900">Run your garage from your phone</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">Customers, job cards, payments and reports in one place.</p>
            </In>
            <In delay={500}>
              <MockButton tone="accent" tapAt={1500} icon={<Sparkles className="h-4 w-4" />}>
                Start Free Trial
              </MockButton>
            </In>
            <In delay={700}>
              <MockButton tone="outline">Explore Features</MockButton>
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Type your mobile number and tap “Send OTP”',
        say: 'Type your mobile number. This number becomes your login. Then tap Send OTP.',
        screen: () => (
          <MockScreen dark title="Create your free account">
            <MockSteps steps={SIGNUP_FLOW} current={0} />
            <MockField label="Mobile number" value="9876543210" delay={500} right={<Phone className="h-4 w-4 text-slate-400" />} />
            <p className="text-[11px] text-slate-500">A 6-digit OTP will come to this number by SMS.</p>
            <MockButton tapAt={2200}>Send OTP</MockButton>
            <p className="text-center text-[11px] text-slate-500">Free trial • No payment required</p>
          </MockScreen>
        ),
      },
      {
        title: 'Enter the 6-digit OTP you received',
        say: 'A 6-digit OTP comes to your mobile by SMS. Type it in the boxes — it is checked by itself. If nothing happens, tap Verify.',
        screen: () => (
          <MockScreen dark title="Enter the OTP">
            <MockSteps steps={SIGNUP_FLOW} current={1} />
            <div className="text-center text-xs text-slate-500">
              <p>Enter the 6-digit OTP sent to this number</p>
              <p className="mt-0.5 font-bold text-slate-800">+91 9876543210</p>
            </div>
            <OtpBoxes delay={600} />
            <MockButton>Verify</MockButton>
            <In delay={2500}>
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Mobile number verified
              </p>
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Fill in 3 details and tap “Start free”',
        say: 'Type your garage name and city, and make a password of at least 6 letters or digits. Remember it, you need it to log in. Then tap Start free.',
        ms: 7000,
        screen: () => (
          <MockScreen dark title="Just one last step!">
            <MockSteps steps={SIGNUP_FLOW} current={2} />
            <MockField label="Garage name" value="ABC Auto Garage" delay={400} />
            <MockField label="City" value="Ahmedabad" delay={1900} />
            <MockField label="Create password" value="Garage@123" mask delay={2900} />
            <MockButton tapAt={4400}>Start free</MockButton>
          </MockScreen>
        ),
      },
      {
        title: 'Done — your free trial has started',
        say: 'That is all. Your account is ready, your free trial starts and you are taken to your dashboard.',
        screen: () => (
          <MockScreen title="Dashboard" footer={<BottomMenu active="Dashboard" />}>
            <Success
              title="Welcome to GaragePilot!"
              text="Your free trial has started. Your garage name will show on every bill and report."
            />
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'login',
    to: '/login',
    title: 'Log in every day',
    icon: KeyRound,
    blurb: 'Mobile number and password — no OTP needed to log in.',
    steps: [
      {
        title: 'Type mobile number and password, tap “Login”',
        say: 'Open the login page. Type your registered mobile number and your password, then tap Login. No OTP is needed to log in.',
        ms: 6000,
        screen: () => (
          <MockScreen dark title="Sign in to your garage">
            <MockField label="Mobile Number" value="9876543210" delay={400} />
            <MockField label="Password" value="Garage@123" mask delay={1600} right={<Lock className="h-4 w-4 text-slate-400" />} />
            <p className="text-right text-[11px] font-semibold text-primary-600">Forgot Password?</p>
            <MockButton tapAt={3000}>Login</MockButton>
            <MockButton tone="outline">Create garage account</MockButton>
          </MockScreen>
        ),
      },
      {
        title: 'Forgot your password? Tap “Forgot Password?”',
        say: 'If you forget your password, tap Forgot Password on the login page. Type your registered mobile number and tap Send OTP.',
        ms: 6000,
        screen: () => (
          <MockScreen dark title="Forgot your password?">
            <p className="text-xs leading-relaxed text-slate-500">
              Enter your registered mobile number and we'll send you a verification code.
            </p>
            <MockField label="Mobile Number" value="9876543210" delay={600} />
            <MockButton tapAt={2300}>Send OTP</MockButton>
          </MockScreen>
        ),
      },
      {
        title: 'Type the OTP and make a new password',
        say: 'Type the OTP that came by SMS, type your new password two times and tap Reset Password. Then log in with the new password.',
        ms: 7500,
        screen: () => (
          <MockScreen dark title="Create a new password">
            <OtpBoxes delay={300} />
            <MockField label="New Password" value="Garage@456" mask delay={2200} />
            <MockField label="Confirm Password" value="Garage@456" mask delay={3300} />
            <MockButton tapAt={4700}>Reset Password</MockButton>
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'dashboard',
    to: '/app',
    title: 'Your dashboard and menu',
    icon: LayoutDashboard,
    blurb: 'See today’s work and money at one glance.',
    steps: [
      {
        title: 'The dashboard shows your garage at a glance',
        say: 'The dashboard is your home page. It shows your revenue, the vehicles waiting, the vehicles in service and the bills still unpaid. Tap a box to see its list.',
        ms: 7000,
        screen: () => (
          <MockScreen title="Dashboard" footer={<BottomMenu active="Dashboard" />}>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">R</span>
              <p className="text-base font-extrabold text-slate-900">ABC Auto Garage</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Total Revenue" value="₹4,86,200" tone="text-slate-900" delay={300} />
              <Stat label="Revenue This Month" value="₹62,450" tone="text-slate-900" delay={600} />
              <Stat label="Pending Vehicles" value="3" tone="text-amber-600" delay={1200} />
              <Stat label="In Service" value="6" tone="text-sky-700" delay={1500} />
              <Stat label="Unpaid Bills" value="2" tone="text-red-600" delay={2100} />
              <Stat label="Partially Paid" value="1" tone="text-amber-600" delay={2400} />
            </div>
          </MockScreen>
        ),
      },
      {
        title: 'Use the menu to move around',
        say: 'On a phone, the menu is at the bottom. Tap More to see every page, like Vehicles, Garage Expenses and Spare Parts. On a computer, the same menu is on the left side.',
        ms: 7000,
        screen: () => (
          <div className="flex h-full flex-col bg-slate-900/50 pt-12">
            <In delay={200} className="flex-1 overflow-hidden rounded-t-2xl bg-white p-4">
              <p className="mb-3 text-sm font-extrabold text-slate-900">Menu</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['Dashboard', LayoutDashboard],
                    ['Manage Staff', UsersRound],
                    ['Manage Salary', Wallet],
                    ['Add Spare Parts', Boxes],
                    ['Sold Spare Parts', PackageCheck],
                    ['Customers', Users],
                    ['Vehicles', Car],
                    ['Job Cards', Wrench],
                    ['Garage Expenses', ReceiptIndianRupee],
                    ['Car Add For Selling', CarFront],
                    ['Subscription', CreditCard],
                    ['How to Use', HelpCircle],
                  ] as [string, LucideIcon][]
                ).map(([label, Icon], i) => (
                  <In key={label} delay={400 + i * 130}>
                    <div className="flex h-[68px] flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 px-1 text-center text-[10px] font-medium leading-tight text-slate-700">
                      <Icon className="h-4 w-4 text-slate-500" />
                      {label}
                    </div>
                  </In>
                ))}
              </div>
            </In>
            <div className="border-t border-slate-200 bg-white p-3">
              <BottomMenu active="More" />
            </div>
          </div>
        ),
      },
    ],
  },
  {
    id: 'customer',
    to: '/app/customers',
    title: 'Add a customer',
    icon: Users,
    blurb: 'Name and mobile number — that is all you need.',
    steps: [
      {
        title: 'Go to Customers and tap “Add”',
        say: 'When a customer comes to your garage, open Customers and tap the blue Add button at the top. On a computer the button says Add Customer.',
        ms: 5500,
        screen: () => (
          <MockScreen title="Customers" footer={<BottomMenu active="Customers" />}>
            <PageHead title="Customers" action="Add" tapAt={1300} />
            {['Kiran Desai · 98790 11223', 'Neha Joshi · 99090 44556', 'Vikram Rao · 97230 77889'].map((c, i) => (
              <In key={c} delay={300 + i * 150}>
                <MockCard className="space-y-2 text-xs font-semibold text-slate-800">
                  <p>{c}</p>
                  <p className="rounded-lg border border-primary-200 bg-primary-50 py-1.5 text-center text-[11px] text-primary-700">View Customer</p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Type the name and mobile number',
        say: 'Type the customer name and mobile number. WhatsApp is set to the same number already, so you do not need to type it again.',
        ms: 6000,
        screen: () => (
          <MockScreen title="Add New Customer" back footer={<CustomerFooter />}>
            <MockSteps steps={STEPS_FLOW} current={0} />
            <MockField label="Customer Name *" value="Amit Shah" delay={400} />
            <MockField label="Mobile Number *" value="9825011223" delay={1400} />
            <SameNumber />
            <p className="text-[11px] text-slate-500">Email, city, address and notes — add now or any time later.</p>
          </MockScreen>
        ),
      },
      {
        title: 'Tap “Next: Add Vehicle”',
        say: 'Tap Next, Add Vehicle. If the customer has no vehicle with them today, tap Save only. You can add the vehicle later.',
        screen: () => (
          <MockScreen title="Add New Customer" back footer={<CustomerFooter tapAt={900} />}>
            <MockSteps steps={STEPS_FLOW} current={0} />
            <MockField label="Customer Name *" value="Amit Shah" typed />
            <MockField label="Mobile Number *" value="9825011223" typed />
            <SameNumber />
            <Toast text="Amit Shah saved — now add the vehicle" delay={1900} />
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'vehicle',
    to: '/app/vehicles',
    title: 'Add the vehicle',
    icon: Car,
    blurb: 'Number plate, type and the work needed.',
    steps: [
      {
        title: 'Type the number plate and pick the type',
        say: 'Type the vehicle number as on the plate, then tap the vehicle type, like Car or Bike. You can also note the current kilometre reading.',
        ms: 6500,
        screen: () => (
          <MockScreen title="Add Vehicle" back footer={<VehicleFooter />}>
            <MockSteps steps={STEPS_FLOW} current={1} />
            <MockField label="Vehicle Number *" value="GJ01AB1234" delay={400} />
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-600">Vehicle Type *</p>
              <div className="flex flex-wrap gap-1.5">
                <MockChip label="Car" pickAt={1700} />
                <MockChip label="Bike" />
                <MockChip label="Scooter" />
                <MockChip label="Truck" />
              </div>
            </div>
            <MockField label="Current KM Reading" value="45200" delay={3400} />
          </MockScreen>
        ),
      },
      {
        title: 'Tap the work needed',
        say: 'Tap the work the customer wants, like general service or oil change. You can pick more than one, or type your own.',
        ms: 5500,
        screen: () => (
          <MockScreen title="Add Vehicle" back footer={<VehicleFooter />}>
            <div>
              <p className="text-xs font-bold text-slate-900">Work needed</p>
              <p className="mb-2 text-[11px] text-slate-500">What did the customer ask for? Tap a common job or type your own.</p>
              <div className="flex flex-wrap gap-1.5">
                <MockChip label="General service" pickAt={700} />
                <MockChip label="Oil change" pickAt={1800} />
                <MockChip label="Brake check" />
                <MockChip label="Washing" />
                <MockChip label="AC service" />
              </div>
            </div>
            <In delay={2600}>
              <MockField label="Work / complaint *" value="General service, Oil change" typed />
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Tap “Save Vehicle”',
        say: 'Tap Save Vehicle. The customer and the vehicle are both saved.',
        ms: 4000,
        screen: () => (
          <MockScreen title="Add Vehicle" back footer={<VehicleFooter tapAt={900} />}>
            <MockSteps steps={STEPS_FLOW} current={1} />
            <MockField label="Vehicle Number *" value="GJ01AB1234" typed />
            <MockField label="Work / complaint *" value="General service, Oil change" typed />
            <Toast text="GJ01AB1234 added" delay={1900} />
          </MockScreen>
        ),
      },
      {
        title: 'Go straight to the job card',
        say: 'Now tap Create Job Card for this vehicle. The job card opens with the customer and vehicle already filled in.',
        screen: () => (
          <MockScreen title="All done!" back>
            <MockSteps steps={STEPS_FLOW} current={2} />
            <Success title="Amit Shah" text="The customer and their vehicle are saved." />
            <p className="text-center">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">GJ01AB1234</span>
            </p>
            <MockButton tapAt={1800} icon={<ClipboardList className="h-4 w-4 shrink-0" />}>
              <span className="text-[13px] leading-tight">Create Job Card for this vehicle</span>
            </MockButton>
            <MockButton tone="outline">Add another vehicle</MockButton>
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'stock',
    to: '/app/spare-parts',
    title: 'Spare parts stock',
    icon: Boxes,
    isNew: true,
    blurb: 'Know what is on the shelf — job cards take parts out.',
    steps: [
      {
        title: 'Add each part once, with its stock',
        say: 'Open Add Spare Parts from the menu and tap Add. Type the name, pick how it is counted, like Piece or Litre, the selling price and how many you have. Warn me at tells you when it is running low.',
        ms: 7500,
        screen: () => (
          <div className="relative h-full bg-slate-900/50 pt-10">
            <In className="h-full rounded-t-2xl bg-white p-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-slate-900">Add Spare Part</p>
                  <span className="text-xs text-slate-400">✕</span>
                </div>
                <MockField label="Part name *" value="Engine Oil 5W-30" delay={400} />
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-600">Counted in *</p>
                  <div className="flex gap-1.5">
                    <MockChip label="Piece" />
                    <MockChip label="Litre" pickAt={1700} />
                    <MockChip label="Set" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MockField label="Selling price *" value="₹ 450" delay={2700} />
                  <MockField label="Purchase price" value="₹ 380" delay={3300} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MockField label="Stock in hand" value="20" delay={3900} />
                  <MockField label="Warn me at" value="5" delay={4300} />
                </div>
                <MockButton tapAt={5000} icon={<Check className="h-4 w-4" />}>
                  Save Part
                </MockButton>
              </div>
            </In>
            <Toast text="Part added" delay={5700} />
          </div>
        ),
      },
      {
        title: 'New stock came in? Tap “Add Stock”',
        say: 'When new parts arrive, tap Add Stock on the part. Type how many came and the price you paid. Keep Also add to Garage Expenses ticked, so the purchase counts in your profit too.',
        ms: 7500,
        screen: () => (
          <div className="relative h-full bg-slate-900/50 pt-12">
            <In className="h-full rounded-t-2xl bg-white p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-slate-900">Add Stock</p>
                  <span className="text-xs text-slate-400">✕</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-semibold text-slate-800">Oil Filter</span>
                  <span className="font-extrabold text-slate-900">
                    <Flip from="2 pc" to="12 pc" at={4400} className="text-emerald-700" />
                  </span>
                </div>
                <MockField label="Quantity received *" value="10" delay={600} />
                <MockField label="Price paid per pc *" value="₹ 180" delay={1400} />
                <In delay={2200}>
                  <div className="flex items-start gap-2 rounded-lg border border-slate-200 p-2.5 text-xs">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-primary-600 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span>
                      <span className="flex items-center gap-1 font-semibold text-slate-800">
                        <ReceiptIndianRupee className="h-3.5 w-3.5 text-accent-500" /> Also add to Garage Expenses
                      </span>
                      <span className="text-[10px] text-slate-500">Saved as a Spare Parts expense — ₹1,800</span>
                    </span>
                  </div>
                </In>
                <MockButton tapAt={3500}>
                  Add Stock
                </MockButton>
              </div>
            </In>
            <Toast text="Stock added" delay={4600} />
          </div>
        ),
      },
      {
        title: 'On the job card, pick the part — stock goes down by itself',
        say: 'While adding an item on a job card, type the part name and pick it from the list. It shows how many are left. Save the job card, and the stock goes down by itself.',
        ms: 8000,
        screen: () => (
          <div className="relative h-full bg-slate-900/50 pt-14">
            <In className="h-full rounded-t-2xl bg-white p-4">
              <div className="space-y-3">
                <p className="text-sm font-extrabold text-slate-900">Add Service / Item</p>
                <div>
                  <p className="mb-1 text-[11px] font-semibold text-slate-600">Description *</p>
                  <div className="flex h-9 items-center gap-2 rounded-lg border border-primary-400 bg-white px-3 text-sm text-slate-900">
                    <Boxes className="h-4 w-4 text-emerald-600" />
                    <Typed text="Engine oil" delay={400} />
                  </div>
                </div>
                <In delay={1300}>
                  <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white text-xs shadow-lg">
                    <div className="flex items-center justify-between bg-primary-50 px-3 py-2">
                      <span className="font-semibold text-slate-900">Engine Oil 5W-30</span>
                      <span className="text-[10px] text-slate-500">20 L left · ₹450</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 text-slate-600">
                      <span>Engine Oil 10W-40</span>
                      <span className="text-[10px] text-red-600">Out of stock</span>
                    </div>
                    <Tap delay={1900} className="-bottom-1 right-24" />
                  </div>
                </In>
                <In delay={2600}>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <Boxes className="h-3 w-3" /> From stock · 20 L left
                  </span>
                </In>
                <div className="grid grid-cols-2 gap-2">
                  <MockField label="Qty *" value="3.5" delay={3000} />
                  <MockField label="Rate *" value="₹ 450" />
                </div>
                <In delay={4200}>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-500">After saving the job card</span>
                    <span className="font-extrabold">
                      <Flip from="20 L" to="16.5 L" at={5000} className="text-amber-700" />
                    </span>
                  </div>
                </In>
              </div>
            </In>
          </div>
        ),
      },
      {
        title: 'Running low? The dashboard tells you',
        say: 'Parts at or below your warning level show on the dashboard under Parts running low. Tap plus Stock right there when new stock arrives.',
        screen: () => (
          <MockScreen title="Dashboard" footer={<BottomMenu active="Dashboard" />}>
            <In>
              <div className="rounded-xl border border-amber-200 bg-white p-3 shadow-sm">
                <div className="mb-2 flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">Parts running low</p>
                    <p className="text-[10px] text-slate-500">2 parts need stock</p>
                  </div>
                </div>
                {(
                  [
                    ['Oil Filter', '2 pc left', 'Low', 'amber', 'text-amber-700'],
                    ['Brake Pad Set', '0 set left', 'Out of stock', 'red', 'text-red-600'],
                  ] as [string, string, string, MockToneKey, string][]
                ).map(([name, left, label, tone, text], i) => (
                  <In key={name} delay={500 + i * 400}>
                    <div className="flex items-center justify-between border-t border-slate-100 py-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{name}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 text-[10px]">
                          <span className={cn('font-semibold', text)}>{left}</span>
                          <MockBadge label={label} tone={tone} />
                        </p>
                      </div>
                      <span className="relative inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-2 text-[11px] font-semibold text-white">
                        <Plus className="h-3 w-3" /> Stock
                        {i === 0 && <Tap delay={1800} className="-bottom-5 -right-1" />}
                      </span>
                    </div>
                  </In>
                ))}
              </div>
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Sold Spare Parts: which part went to which car',
        say: 'Open Spare Parts, then Sold Spare Parts. See every part you sold, on which job card, for which customer and which car, with the total. Tap a part to see only that part.',
        ms: 7500,
        screen: () => (
          <MockScreen title="Sold Spare Parts">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Parts Sale" value="₹18,250" tone="text-emerald-700" delay={200} />
              <Stat label="Job Cards" value="23" tone="text-primary-700" delay={400} />
            </div>
            {[
              ['Engine Oil 5W-30', '3.5 L × ₹450', '₹1,575', 'JC-2027-0143', 'Amit Shah', 'GJ01AB1234'],
              ['Oil Filter', '1 pc × ₹250', '₹250', 'JC-2027-0143', 'Amit Shah', 'GJ01AB1234'],
              ['Brake Pad Set', '1 set × ₹1,800', '₹1,800', 'JC-2027-0140', 'Neha Joshi', 'GJ27CD5678'],
            ].map(([part, qty, amount, jc, name, plate], i) => (
              <In key={part + jc} delay={700 + i * 400}>
                <MockCard className="space-y-1.5 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-xs font-bold text-slate-900">
                        <Package className="h-3.5 w-3.5 text-primary-600" /> {part}
                      </p>
                      <p className="text-[10px] text-slate-500">{qty}</p>
                    </div>
                    <p className="text-xs font-extrabold text-slate-900">{amount}</p>
                  </div>
                  <p className="flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-1 text-[10px] text-slate-600">
                    <span className="font-bold text-primary-600">{jc}</span> · {name} ·
                    <span className="font-mono font-semibold">{plate}</span>
                  </p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'jobcard',
    to: '/app/job-cards',
    title: 'Create a job card',
    icon: ClipboardList,
    blurb: 'Write the work and price — the total adds itself.',
    steps: [
      {
        title: 'Customer and vehicle are already filled in',
        say: 'The job card opens with the customer and vehicle already filled in. For an old customer, open Job Cards, tap New and pick the customer. Then pick the staff member doing the work.',
        ms: 7000,
        screen: () => (
          <MockScreen title="JC-2027-0142" back footer={<BottomMenu active="Job Cards" />}>
            <MockField label="Customer Name *" value="Amit Shah" typed />
            <MockField label="Vehicle Number *" value="GJ01AB1234" typed />
            <MockField label="Assigned Staff" value="Suresh · Mechanic" delay={1300} />
            <MockField label="Customer Complaint *" value="General service, Oil change" typed />
          </MockScreen>
        ),
      },
      {
        title: 'Tap “Add Service / Item” and type the work and price',
        say: 'Tap Add Service, Item. Type the work or the part, how many, and the rate. Then tap Add Item.',
        ms: 7000,
        screen: () => (
          <MockSheet title="Add Service / Item" footer={<SheetFooter save="Add Item" tapAt={4000} />}>
            <MockField label="Description *" value="General service" delay={500} />
            <p className="text-[11px] leading-relaxed text-slate-500">
              Pick a part to take it from stock, or type anything else — labour, a part bought for this job.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <MockField label="Qty *" value="1" typed />
              <MockField label="Rate *" value="₹ 1,500" delay={2300} />
            </div>
          </MockSheet>
        ),
      },
      {
        title: 'Add more items — the total adds itself',
        say: 'Add every service and spare part the same way. The total amount is added up for you. You can also give a discount.',
        ms: 6500,
        screen: () => (
          <MockScreen title="JC-2027-0142" back>
            <PageHead title="Services / Job Items" action="Add" small />
            {[
              ['General service', '₹1,500', 200],
              ['Engine oil 3L', '₹1,200', 1500],
              ['Oil filter', '₹350', 2700],
            ].map(([name, price, at]) => (
              <In key={name as string} delay={at as number}>
                <MockCard className="flex items-center justify-between py-2 text-xs">
                  <span className="font-semibold text-slate-800">{name}</span>
                  <span className="font-bold text-slate-900">{price}</span>
                </MockCard>
              </In>
            ))}
            <MockCard className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Total Amount</span>
              <span className="text-lg font-extrabold text-primary-600">
                <Flip from="₹1,500" to={<Flip from="₹2,700" to="₹3,050" at={1200} />} at={1700} />
              </span>
            </MockCard>
          </MockScreen>
        ),
      },
      {
        title: 'Tap “Save & Continue” — the vehicle is now “In Service”',
        say: 'Tap Save and Continue. The vehicle status changes from Pending to In Service, so you always know which vehicles are being worked on.',
        ms: 6000,
        screen: () => (
          <MockScreen title="JC-2027-0142" back>
            <MockCard className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Total Amount</span>
              <span className="text-lg font-extrabold text-primary-600">₹3,050</span>
            </MockCard>
            <MockButton tapAt={700} icon={<ArrowRight className="h-4 w-4" />}>
              Save & Continue
            </MockButton>
            <In delay={1900} className="pt-3">
              <MockCard className="space-y-2 text-center">
                <p className="text-[11px] text-slate-500">Vehicle status</p>
                <p className="font-mono text-sm font-bold text-slate-900">GJ01AB1234</p>
                <p className="text-sm">
                  <Flip
                    at={2700}
                    from={<MockBadge label="Pending" tone="amber" />}
                    to={<MockBadge label="In Service" tone="sky" />}
                  />
                </p>
              </MockCard>
            </In>
            <Toast text="Job card created" delay={1700} />
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'payment',
    to: '/app/job-cards',
    title: 'Collect payment',
    icon: Wallet,
    blurb: 'Full or part payment, with a WhatsApp receipt.',
    steps: [
      {
        title: 'On Job Cards, tap the green “Collect” button',
        say: 'When the customer pays, open Job Cards and tap the green Collect button on their job card.',
        screen: () => (
          <MockScreen title="Job Cards" footer={<BottomMenu active="Job Cards" />}>
            <PageHead title="Job Cards" action="New" />
            <JobRow
              no="JC-2027-0142"
              work="General service, Oil change"
              amount="₹3,050"
              status={<MockBadge label="Pending" tone="amber" />}
              payment={<MockBadge label="Unpaid" tone="red" />}
              delay={0}
              collectAt={1300}
            />
            <JobRow
              no="JC-2027-0141"
              work="Brake pad change"
              amount="₹1,800"
              status={<MockBadge label="Delivered" tone="emerald" />}
              payment={<MockBadge label="Paid" tone="emerald" />}
              delay={250}
            />
          </MockScreen>
        ),
      },
      {
        title: 'Pick full or half, choose Cash / UPI, tap “Receive”',
        say: 'A small window opens. Tap Full due or Half for the amount, or type it. Pick how they paid, like Cash or UPI, and tap Receive.',
        ms: 7000,
        screen: () => (
          <MockSheet
            title="Collect Payment"
            footer={
              <MockButton tone="success" tapAt={3800} icon={<Banknote className="h-4 w-4" />}>
                Receive ₹3,050
              </MockButton>
            }
          >
            <BillBox received="₹0" due="₹3,050" />
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-600">Amount received *</p>
              <div className="flex flex-wrap gap-1.5">
                <MockChip label="Full due · ₹3,050" pickAt={700} tone="emerald" />
                <MockChip label="Half · ₹1,525" />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-600">Payment Method *</p>
              <div className="flex flex-wrap gap-1.5">
                <MockChip label="Cash" />
                <MockChip label="UPI" pickAt={2200} tone="emerald" />
                <MockChip label="Card" />
                <MockChip label="Bank Transfer" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <span className="flex h-4 w-4 items-center justify-center rounded bg-emerald-600 text-white">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
              Send receipt on WhatsApp
            </div>
          </MockSheet>
        ),
      },
      {
        title: 'WhatsApp opens with the receipt ready',
        say: 'If the WhatsApp receipt is ticked, WhatsApp opens with the receipt already written. Just tap send. The customer gets it in a second.',
        ms: 6000,
        screen: () => (
          <div className="flex h-full flex-col bg-[#efe7dd]">
            <div className="flex items-center gap-2 bg-[#075e54] px-4 pb-3 pt-7 text-sm font-bold text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-xs">A</span> Amit Shah
            </div>
            <div className="flex-1 p-4">
              <In delay={1800} className="ml-auto w-[85%] rounded-xl rounded-tr-sm bg-[#dcf8c6] p-3 text-xs leading-relaxed text-slate-800 shadow-sm">
                <p className="font-bold">ABC Auto Garage</p>
                <p>JC-2027-0142 · GJ01AB1234</p>
                <p className="mt-1 font-bold">Received ₹3,050</p>
              </In>
            </div>
            <div className="flex items-center gap-2 p-3">
              <div className="h-10 flex-1 truncate rounded-full bg-white px-4 text-xs leading-10 text-slate-600">
                <Flip from="ABC Auto Garage…" to="" at={1700} />
              </div>
              <div className="relative">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25d366] text-white">
                  <Send className="h-4 w-4" />
                </span>
                <Tap delay={900} className="-bottom-2 right-0" />
              </div>
            </div>
          </div>
        ),
      },
      {
        title: 'See every payment in the same window',
        say: 'The payment history is in the same window. If the customer pays only half, the job card shows Partial Paid until the rest is paid. After full payment the job card becomes Delivered by itself.',
        ms: 7500,
        screen: () => (
          <MockSheet title="Collect Payment">
            <p className="text-xs font-bold text-slate-900">Payment history</p>
            {[
              ['#1 · Cash', '₹1,525', '12-Jan-2027, 10:30 am', 200],
              ['#2 · UPI', '₹1,525', '14-Jan-2027, 6:15 pm', 1900],
            ].map(([a, amount, d, at]) => (
              <In key={a as string} delay={at as number}>
                <MockCard className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{a}</p>
                    <p className="text-[10px] text-slate-500">{d}</p>
                  </div>
                  <span className="text-sm font-extrabold text-emerald-700">{amount}</span>
                </MockCard>
              </In>
            ))}
            <div className="flex items-center justify-center rounded-xl bg-slate-50 py-3">
              <Flip
                at={2600}
                from={<MockBadge label="Partial Paid" tone="amber" />}
                to={<MockBadge label="Paid" tone="emerald" />}
              />
            </div>
            <Toast text="Fully paid — job card marked Delivered" delay={3000} />
          </MockSheet>
        ),
      },
    ],
  },
  {
    id: 'status',
    to: '/app/vehicles',
    title: 'What the colours mean',
    icon: Info,
    blurb: 'Yellow, blue, green — know every status in a second.',
    steps: [
      {
        title: 'Vehicle status',
        say: 'Yellow Pending means no job card yet. Blue In Service means a job card is created and work is going on. Green Completed means the vehicle is delivered and payment is done.',
        ms: 8000,
        screen: () => (
          <MockScreen title="Vehicles">
            {(
              [
                ['Pending', 'amber', 'Vehicle came in — job card not created yet.'],
                ['In Service', 'sky', 'Job card created — work is going on.'],
                ['Completed', 'emerald', 'Vehicle delivered and payment done.'],
              ] as [string, 'amber' | 'sky' | 'emerald', string][]
            ).map(([label, tone, text], i) => (
              <In key={label} delay={300 + i * 1500}>
                <MockCard className="space-y-1.5">
                  <MockBadge label={label} tone={tone} />
                  <p className="text-xs leading-relaxed text-slate-600">{text}</p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Job card and payment status',
        say: 'Unpaid means no payment is recorded. Partial Paid means part of the money is paid. Delivered and Paid means full payment is done and the vehicle has gone home.',
        ms: 8000,
        screen: () => (
          <MockScreen title="Job Cards">
            {(
              [
                [['Pending', 'amber'], ['Unpaid', 'red'], 'Not a single payment recorded yet.'],
                [['Pending', 'amber'], ['Partial Paid', 'amber'], 'Part of the bill is paid — some money is still due.'],
                [['Delivered', 'emerald'], ['Paid', 'emerald'], 'Full payment done and vehicle delivered.'],
              ] as [[string, MockToneKey], [string, MockToneKey], string][]
            ).map(([a, b, text], i) => (
              <In key={text} delay={300 + i * 1500}>
                <MockCard className="space-y-1.5">
                  <div className="flex gap-1">
                    <MockBadge label={a[0]} tone={a[1]} />
                    <MockBadge label={b[0]} tone={b[1]} />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{text}</p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Not sure? Tap the ⓘ on any status',
        say: 'Anywhere in the app, tap a status badge with the small i mark to see what it means in simple words.',
        screen: () => (
          <MockScreen title="Vehicles">
            <MockCard className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">GJ01AB1234</p>
                <p className="text-[11px] text-slate-500">Amit Shah</p>
              </div>
              <span className="relative inline-flex items-center gap-1">
                <MockBadge label="In Service" tone="sky" />
                <Info className="h-3.5 w-3.5 text-slate-400" />
                <Tap delay={700} className="-bottom-6 -right-1" />
              </span>
            </MockCard>
            <In delay={1400}>
              <div className="rounded-xl bg-slate-900 p-3 text-xs leading-relaxed text-white shadow-xl">
                <p className="font-bold">In Service</p>
                <p className="mt-1 text-slate-300">A job card has been created — the vehicle is in the garage and work is going on.</p>
              </div>
            </In>
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'reports',
    to: '/app/reports/revenue-this-month',
    title: 'Reports, Excel and PDF',
    icon: BarChart3,
    blurb: 'Your earnings by day or month, ready to print.',
    steps: [
      {
        title: 'Open Reports to see your earnings',
        say: 'Open Reports, then Total Revenue or Revenue This Month. See how much your garage collected, by Cash, UPI or Card, and day by day.',
        screen: () => (
          <MockScreen title="Revenue This Month">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Total Collected" value="₹62,450" tone="text-emerald-700" delay={200} />
              <Stat label="Payments" value="48" tone="text-primary-700" delay={400} />
            </div>
            <In delay={700}>
              <MockCard>
                <div className="flex h-24 items-end gap-1.5">
                  {[40, 65, 35, 80, 55, 90, 70].map((h, i) => (
                    <div
                      key={i}
                      className="g-in flex-1 rounded-t bg-gradient-to-t from-primary-600 to-primary-400"
                      style={{ height: `${h}%`, ['--g-delay' as string]: `${900 + i * 120}ms` }}
                    />
                  ))}
                </div>
              </MockCard>
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Download as Excel or PDF',
        say: 'Tap Excel or PDF to download. The PDF has your garage name and the GaragePilot logo, ready to print or share.',
        ms: 6000,
        screen: () => (
          <MockScreen title="Revenue This Month">
            <div className="grid grid-cols-2 gap-2">
              <MockButton tone="outline" icon={<FileSpreadsheet className="h-4 w-4 text-emerald-600" />}>
                Excel
              </MockButton>
              <MockButton tone="outline" tapAt={700} icon={<FileDown className="h-4 w-4 text-red-600" />}>
                PDF
              </MockButton>
            </div>
            <In delay={1500}>
              <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
                <div className="flex items-center gap-2 border-b-2 border-primary-600 pb-2">
                  <img src="/brand/garagepilot-logo.png" alt="" className="h-7 w-7 object-contain" />
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">ABC Auto Garage</p>
                    <p className="text-[9px] text-slate-500">Revenue This Month</p>
                  </div>
                </div>
                <div className="mt-2 space-y-1">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className={cn('h-2.5 rounded', i % 2 ? 'bg-slate-100' : 'bg-slate-200')} />
                  ))}
                </div>
              </div>
            </In>
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'expenses',
    to: '/app/expenses',
    title: 'Garage expenses & profit',
    icon: ReceiptIndianRupee,
    isNew: true,
    blurb: 'Note what you spend and see your real profit.',
    steps: [
      {
        title: 'Open Garage Expenses and tap “Add”',
        say: 'Open Garage Expenses from the menu. You see what you spent this month, and on what. Tap the blue Add button to note a new one.',
        screen: () => (
          <MockScreen title="Garage Expenses">
            <PageHead title="Garage Expenses" action="Add" tapAt={2200} />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Total Spent" value="₹38,450" tone="text-red-600" delay={200} />
              <Stat label="Entries" value="14" tone="text-primary-700" delay={400} />
            </div>
            {(
              [
                [Package, 'Spare Parts', 'Shree Auto Parts', '₹18,400', 'bg-blue-50 text-blue-600'],
                [HomeIcon, 'Rent', 'December rent', '₹12,000', 'bg-violet-50 text-violet-600'],
                [Zap, 'Electricity', 'Light bill', '₹5,600', 'bg-amber-50 text-amber-600'],
              ] as [LucideIcon, string, string, string, string][]
            ).map(([CIcon, cat, note, amount, tile], i) => (
              <In key={cat} delay={700 + i * 250}>
                <MockCard className="flex items-center gap-2.5 py-2">
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', tile)}>
                    <CIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">{cat}</p>
                    <p className="truncate text-[10px] text-slate-500">{note}</p>
                  </div>
                  <p className="text-xs font-extrabold text-slate-900">{amount}</p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Tap what it was for, type the amount, tap “Save Expense”',
        say: 'Tap what the money was spent on, like Electricity or Tea and Food. Type the amount, keep the date as Today, and tap Save Expense. That is all.',
        ms: 7000,
        screen: () => (
          <div className="relative h-full bg-slate-900/50 pt-12">
            <In className="h-full rounded-t-2xl bg-white p-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold text-slate-900">Add Expense</p>
                  <span className="text-xs text-slate-400">✕</span>
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-600">Spent on *</p>
                  <div className="flex flex-wrap gap-1.5">
                    <MockChip label="Spare Parts" />
                    <MockChip label="Rent" />
                    <MockChip label="Electricity" pickAt={700} tone="amber" />
                    <MockChip label="Tools" />
                    <MockChip label="Tea & Food" />
                    <MockChip label="Other" />
                  </div>
                </div>
                <MockField label="Amount *" value="₹ 2,450" delay={2000} />
                <div className="flex gap-1.5">
                  <MockChip label="Today" picked />
                  <MockChip label="Yesterday" />
                </div>
                <MockButton tapAt={3900} icon={<Check className="h-4 w-4" />}>
                  Save Expense
                </MockButton>
              </div>
            </In>
            <Toast text="Expense added" delay={4700} />
          </div>
        ),
      },
      {
        title: 'See your real profit on the dashboard',
        say: 'On the dashboard, Money In and Out shows what came in, what went out on expenses and salaries, and the profit left. Switch between 7 days, 30 days, 3 months, 6 months or a year.',
        ms: 7500,
        screen: () => (
          <MockScreen title="Dashboard" footer={<BottomMenu active="Dashboard" />}>
            <In>
              <MockCard className="space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <ReceiptIndianRupee className="h-3.5 w-3.5 text-accent-500" /> Money In & Out
                </p>
                <div className="grid grid-cols-5 gap-0.5 rounded-lg bg-slate-100 p-0.5 text-center text-[10px] font-semibold">
                  {['7D', '30D', '3M', '6M', '1Y'].map((p) => (
                    <span key={p} className={cn('rounded-md py-1', p === '30D' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
                      {p}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['Revenue', '₹96,500', 'bg-slate-50 text-emerald-700', 500],
                      ['Expenses', '₹38,450', 'bg-slate-50 text-red-600', 1200],
                      ['Salaries', '₹24,000', 'bg-slate-50 text-pink-600', 1900],
                      ['Profit', '₹34,050', 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', 2900],
                    ] as [string, string, string, number][]
                  ).map(([label, value, tone, at]) => (
                    <In key={label} delay={at}>
                      <div className={cn('rounded-lg p-2.5', tone)}>
                        <p className="text-[10px] font-semibold text-slate-600">{label}</p>
                        <p className="text-base font-extrabold">{value}</p>
                      </div>
                    </In>
                  ))}
                </div>
                <In delay={3600}>
                  <p className="text-[11px] leading-relaxed text-slate-500">Revenue − Expenses − Salaries = Profit</p>
                </In>
              </MockCard>
            </In>
          </MockScreen>
        ),
      },
      {
        title: 'Search, filter and download',
        say: 'Back in Garage Expenses, pick This Month, Last Month or any dates, search a note, and download the list as Excel or PDF for your accountant.',
        screen: () => (
          <MockScreen title="Garage Expenses">
            <div className="flex flex-wrap gap-1.5">
              <MockChip label="This Month" />
              <MockChip label="Last Month" pickAt={500} />
              <MockChip label="3 Months" />
            </div>
            <In delay={1300}>
              <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <Typed text="rent" delay={1500} />
              </div>
            </In>
            <In delay={2000}>
              <MockCard className="flex items-center gap-2.5 py-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <HomeIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900">Rent</p>
                  <p className="truncate text-[10px] text-slate-500">November rent · 01-Nov-2026</p>
                </div>
                <p className="text-xs font-extrabold text-slate-900">₹12,000</p>
              </MockCard>
            </In>
            <In delay={2400}>
              <div className="grid grid-cols-2 gap-2">
                <MockButton tone="outline" icon={<FileSpreadsheet className="h-4 w-4 text-emerald-600" />}>
                  Excel
                </MockButton>
                <MockButton tone="outline" tapAt={3000} icon={<FileDown className="h-4 w-4 text-red-600" />}>
                  PDF
                </MockButton>
              </div>
            </In>
          </MockScreen>
        ),
      },
    ],
  },
  {
    id: 'more',
    to: '/app/staff',
    title: 'Staff, salary and car sales',
    icon: UsersRound,
    blurb: 'Everything else your garage does, in the same app.',
    steps: [
      {
        title: 'Add your staff',
        say: 'Open Manage Staff and tap Add to add your mechanics and helpers. Then you can pick them on a job card.',
        screen: () => (
          <MockScreen title="Staff" footer={<BottomMenu active="More" />}>
            <PageHead title="Staff" action="Add" tapAt={1300} />
            {['Suresh · Mechanic', 'Ramesh · Helper', 'Kiran · Painter'].map((s, i) => (
              <In key={s} delay={200 + i * 250}>
                <MockCard className="flex items-center justify-between py-2.5 text-xs font-semibold text-slate-800">
                  {s}
                  <MockBadge label="Active" tone="emerald" />
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Note every salary you pay',
        say: 'In Manage Salary, tap Add. Pick the staff member, type the amount and tap Save Salary. It is counted in your profit by itself.',
        ms: 6500,
        screen: () => (
          <MockSheet title="Add Salary" footer={<SheetFooter save="Save Salary" tapAt={3700} />}>
            <MockField label="Staff *" value="Suresh" delay={500} />
            <MockField label="Amount *" value="₹ 15,000" delay={1400} />
            <MockField label="Payment Date *" value="01-01-2027" typed />
            <MockField label="Payment Mode *" value="Cash" typed />
          </MockSheet>
        ),
      },
      {
        title: 'Sell used cars too',
        say: 'If you also sell used cars, add them under Car Add For Selling. When one is sold, record it in Car Sold Detail and print the sale receipt.',
        screen: () => (
          <MockScreen title="Car Selling" footer={<BottomMenu active="More" />}>
            <PageHead title="Car Selling" action="Add" />
            {[
              ['Maruti Swift 2019', '₹4,85,000'],
              ['Honda City 2017', '₹6,20,000'],
            ].map(([n, p], i) => (
              <In key={n} delay={200 + i * 300}>
                <MockCard className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">{n}</p>
                  <p className="text-sm font-extrabold text-slate-900">{p}</p>
                </MockCard>
              </In>
            ))}
          </MockScreen>
        ),
      },
      {
        title: 'Check your plan any time',
        say: 'Open Subscription to see how many days are left in your plan and renew it when needed. Your data stays safe.',
        screen: () => (
          <MockScreen title="Subscription" footer={<BottomMenu active="More" />}>
            <In>
              <MockCard className="space-y-2 text-center">
                <p className="text-[11px] text-slate-500">Current plan</p>
                <p className="text-sm font-extrabold text-slate-900">Free Trial</p>
                <p className="text-2xl font-extrabold text-primary-700">5 days left</p>
              </MockCard>
            </In>
            <In delay={900}>
              <p className="mb-2 text-xs font-bold text-slate-900">Renew or change plan</p>
              <div className="flex gap-1.5">
                <MockChip label="Monthly" />
                <MockChip label="Yearly" pickAt={1500} />
              </div>
            </In>
          </MockScreen>
        ),
      },
    ],
  },
]

type MockToneKey = 'amber' | 'sky' | 'emerald' | 'red' | 'slate' | 'violet'

export const GUIDE_STEP_MS = 5000

import { createBrowserRouter, Navigate } from 'react-router-dom'

import { AuthLayout } from '@/layouts/AuthLayout'
import { PublicLayout } from '@/layouts/PublicLayout'
import { OwnerLayout } from '@/layouts/OwnerLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { AccountRoute, ProtectedRoute, PublicOnlyRoute } from './ProtectedRoute'
import { AdminProtectedRoute, AdminPublicOnlyRoute } from './AdminRoute'

import {
  About as PublicAbout,
  Contact as PublicContact,
  Features as PublicFeatures,
  Guide as PublicGuide,
  Home as PublicHome,
  Privacy as PublicPrivacy,
  Subscription as PublicSubscription,
} from '@/pages/public'

import { Login } from '@/pages/auth/Login'
import { Register } from '@/pages/auth/Register'
import { ForgotPassword } from '@/pages/auth/ForgotPassword'
import { ResetPassword } from '@/pages/auth/ResetPassword'
import { ChoosePlan } from '@/pages/auth/ChoosePlan'

import { Dashboard } from '@/pages/owner/Dashboard'
import { Customers } from '@/pages/owner/Customers'
import { CustomerForm } from '@/pages/owner/CustomerForm'
import { CustomerDetails } from '@/pages/owner/CustomerDetails'
import { Vehicles } from '@/pages/owner/Vehicles'
import { VehicleForm } from '@/pages/owner/VehicleForm'
import { JobCards } from '@/pages/owner/JobCards'
import { JobCardForm } from '@/pages/owner/JobCardForm'
import { JobCardDetails } from '@/pages/owner/JobCardDetails'
import { JobCardPayment } from '@/pages/owner/JobCardPayment'
import { Staff } from '@/pages/owner/Staff'
import { CarSelling } from '@/pages/owner/CarSelling'
import { CarSellingForm } from '@/pages/owner/CarSellingForm'
import { CarSold } from '@/pages/owner/CarSold'
import { CarSoldForm } from '@/pages/owner/CarSoldForm'
import { Salary } from '@/pages/owner/Salary'
import { Expenses } from '@/pages/owner/Expenses'
import { SpareParts } from '@/pages/owner/SpareParts'
import { SoldSpareParts } from '@/pages/owner/SoldSpareParts'
import { MonthRevenueReport, TotalRevenueReport } from '@/pages/owner/RevenueReport'
import { GarageProfile } from '@/pages/owner/GarageProfile'
import { Subscription } from '@/pages/owner/Subscription'

import { AdminLogin } from '@/pages/admin/AdminLogin'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { AdminGarages } from '@/pages/admin/AdminGarages'
import { AdminGarageJobCards } from '@/pages/admin/AdminGarageJobCards'
import { AdminPlans } from '@/pages/admin/AdminPlans'
import { AdminPayments } from '@/pages/admin/AdminPayments'
import { AdminReports } from '@/pages/admin/AdminReports'
import { AdminTodayGarages } from '@/pages/admin/AdminTodayGarages'
import { AdminOpenGarage } from '@/pages/admin/AdminOpenGarage'

import { NotFound } from '@/pages/NotFound'

export const router = createBrowserRouter([
  // The public website. It sits outside `PublicOnlyRoute` on purpose: these
  // pages are for visitors, but a signed-in owner must still be able to read
  // them — the header offers them their dashboard instead of a sign-in.
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <PublicHome /> },
      { path: '/features', element: <PublicFeatures /> },
      { path: '/guide', element: <PublicGuide /> },
      { path: '/subscription', element: <PublicSubscription /> },
      { path: '/about', element: <PublicAbout /> },
      { path: '/contact', element: <PublicContact /> },
      { path: '/privacy', element: <PublicPrivacy /> },
    ],
  },

  // Auth screens — redirected to /app when already signed in.
  {
    element: <PublicOnlyRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <Login /> },
          { path: '/register', element: <Register /> },
          // OTP is now step 2 of /register; old links land there.
          { path: '/verify-otp', element: <Navigate to="/register" replace /> },
          { path: '/forgot-password', element: <ForgotPassword /> },
          { path: '/reset-password', element: <ResetPassword /> },
        ],
      },
    ],
  },

  // Plan selection / renewal — signed in, but no live subscription (expired,
  // cancelled or never bought). The account is kept; paying opens /app again.
  {
    element: <AccountRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [{ path: '/plans', element: <ChoosePlan /> }],
      },
    ],
  },

  // Garage owner panel — requires a valid, non-expired token and a live
  // subscription (otherwise ProtectedRoute sends the garage to /plans).
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/app',
        element: <OwnerLayout />,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'customers', element: <Customers /> },
          { path: 'customers/new', element: <CustomerForm /> },
          { path: 'customers/:id', element: <CustomerDetails /> },
          { path: 'vehicles', element: <Vehicles /> },
          { path: 'vehicles/new', element: <VehicleForm /> },
          { path: 'vehicles/:id', element: <VehicleForm /> },
          { path: 'job-cards', element: <JobCards /> },
          { path: 'job-cards/new', element: <JobCardForm /> },
          { path: 'job-cards/:id', element: <JobCardDetails /> },
          { path: 'job-cards/:id/edit', element: <JobCardForm /> },
          { path: 'job-cards/:id/payment', element: <JobCardPayment /> },
          // Billing was an empty placeholder; payments live on the job cards.
          { path: 'billing', element: <Navigate to="/app/job-cards" replace /> },
          { path: 'staff', element: <Staff /> },
          { path: 'car-selling', element: <CarSelling /> },
          { path: 'car-selling/new', element: <CarSellingForm /> },
          { path: 'car-selling/:id/edit', element: <CarSellingForm /> },
          { path: 'car-sold', element: <CarSold /> },
          { path: 'car-sold/new', element: <CarSoldForm /> },
          { path: 'car-sold/:id/edit', element: <CarSoldForm /> },
          { path: 'expenses', element: <Expenses /> },
          { path: 'spare-parts', element: <SpareParts /> },
          { path: 'spare-parts/sold', element: <SoldSpareParts /> },
          { path: 'salary', element: <Salary /> },
          // The Reports menu. Its revenue pages are also what the dashboard's two
          // revenue tiles open in a new window.
          { path: 'reports', element: <Navigate to="/app/reports/total-revenue" replace /> },
          { path: 'reports/total-revenue', element: <TotalRevenueReport /> },
          { path: 'reports/revenue-this-month', element: <MonthRevenueReport /> },
          { path: 'profile', element: <GarageProfile /> },
          { path: 'subscription', element: <Subscription /> },
        ],
      },
    ],
  },

  // The admin sign-in. Nothing links here — an admin types the address — and a
  // signed-in admin is sent straight on to the dashboard.
  {
    element: <AdminPublicOnlyRoute />,
    children: [{ path: '/admin/login', element: <AdminLogin /> }],
  },

  // Platform admin panel — requires a valid, non-expired **admin** token.
  {
    element: <AdminProtectedRoute />,
    children: [
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'garages', element: <AdminGarages /> },
          { path: 'plans', element: <AdminPlans /> },
          { path: 'payments', element: <AdminPayments /> },
          // The Reports menu is a group; its own path opens the first report.
          { path: 'reports', element: <Navigate to="/admin/reports/active-garages" replace /> },
          { path: 'reports/active-garages', element: <AdminReports /> },
          { path: 'reports/today-garages', element: <AdminTodayGarages /> },
        ],
      },

      // Opened in a window of its own from the garage list, so it carries no
      // sidebar: a second copy of the admin shell in a second window is only
      // something to close. Still behind the admin token like every other
      // admin screen.
      {
        path: '/admin/garages/:garageId/job-cards',
        element: <AdminGarageJobCards />,
      },
      // Opens the garage's own panel in admin view (new tab, view only).
      {
        path: '/admin/garages/:garageId/open',
        element: <AdminOpenGarage />,
      },
    ],
  },

  { path: '*', element: <NotFound /> },
])

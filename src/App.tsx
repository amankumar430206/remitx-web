import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, RouterProvider, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { SignedOutRoute } from '@/components/SignedOutRoute'
import { useAuthStore } from '@/stores/authStore'
import { RequirePermission } from '@/components/RequirePermission'
import { RequireFeature } from '@/components/RequireFeature'
import { ADMIN_SECTIONS, type AdminPath } from '@/config/adminSections'
import { useAdminSections } from '@/hooks/useAdminSections'
import { AppShell } from '@/components/AppShell'
import { PublicBranding } from '@/components/PublicBranding'
import { SettingsLayout } from '@/layouts/SettingsLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { PageSkeleton } from '@/components/PageSkeleton'
import { AuthSkeleton } from '@/components/AuthSkeleton'
import { GlobalProgress } from '@/components/ui/molecules/PageLoader'
import type { SkeletonVariant } from '@/components/ui/molecules/LoadingState'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'
import { Toaster } from '@/components/ui/organisms/Toaster'

// Every page is code split. Public pages load on their own, so signing in never pulls the app.
const Login         = lazy(() => import('@/pages/Login').then(m => ({ default: m.Login })))
const MfaChallenge  = lazy(() => import('@/pages/MfaChallenge').then(m => ({ default: m.MfaChallenge })))
const MfaSetup      = lazy(() => import('@/pages/MfaSetup').then(m => ({ default: m.MfaSetup })))
const PasswordReset = lazy(() => import('@/pages/PasswordReset').then(m => ({ default: m.PasswordReset })))
const InviteAccept  = lazy(() => import('@/pages/InviteAccept').then(m => ({ default: m.InviteAccept })))
const Onboard       = lazy(() => import('@/pages/Onboard').then(m => ({ default: m.Onboard })))

// Protected pages
const Dashboard           = lazy(() => import('@/pages/Dashboard').then(m => ({ default: m.Dashboard })))
const AccountList         = lazy(() => import('@/pages/AccountList').then(m => ({ default: m.AccountList })))
const AccountDetail       = lazy(() => import('@/pages/AccountDetail').then(m => ({ default: m.AccountDetail })))
const PaymentList         = lazy(() => import('@/pages/payments/PaymentList').then(m => ({ default: m.PaymentList })))
const PaymentDetail       = lazy(() => import('@/pages/payments/PaymentDetail').then(m => ({ default: m.PaymentDetail })))
const NewPayment          = lazy(() => import('@/pages/payments/NewPayment').then(m => ({ default: m.NewPayment })))
const ApprovalQueue       = lazy(() => import('@/pages/payments/ApprovalQueue').then(m => ({ default: m.ApprovalQueue })))
const ScheduledPayments      = lazy(() => import('@/pages/payments/ScheduledPayments').then(m => ({ default: m.ScheduledPayments })))
const NewScheduledPayment    = lazy(() => import('@/pages/payments/NewScheduledPayment').then(m => ({ default: m.NewScheduledPayment })))
const ScheduledPaymentDetail = lazy(() => import('@/pages/payments/ScheduledPaymentDetail').then(m => ({ default: m.ScheduledPaymentDetail })))
const BeneficiaryList     = lazy(() => import('@/pages/BeneficiaryList').then(m => ({ default: m.BeneficiaryList })))
const BeneficiaryNew      = lazy(() => import('@/pages/BeneficiaryNew').then(m => ({ default: m.BeneficiaryNew })))
const BeneficiaryDetail   = lazy(() => import('@/pages/BeneficiaryDetail').then(m => ({ default: m.BeneficiaryDetail })))
const FxRates             = lazy(() => import('@/pages/FxRates').then(m => ({ default: m.FxRates })))
const KycStatus           = lazy(() => import('@/pages/KYC/KycStatus').then(m => ({ default: m.KycStatus })))
const KycVerify           = lazy(() => import('@/pages/KYC/KycVerify').then(m => ({ default: m.KycVerify })))
const Statement           = lazy(() => import('@/pages/reports/Statement').then(m => ({ default: m.Statement })))
const Transactions        = lazy(() => import('@/pages/reports/Transactions').then(m => ({ default: m.Transactions })))
const Reconciliation      = lazy(() => import('@/pages/reports/Reconciliation').then(m => ({ default: m.Reconciliation })))
const Profile             = lazy(() => import('@/pages/settings/Profile').then(m => ({ default: m.Profile })))
const MyPermissions       = lazy(() => import('@/pages/settings/MyPermissions').then(m => ({ default: m.MyPermissions })))
const Mfa                 = lazy(() => import('@/pages/settings/Mfa').then(m => ({ default: m.Mfa })))
const Notifications       = lazy(() => import('@/pages/settings/Notifications').then(m => ({ default: m.Notifications })))
const Users               = lazy(() => import('@/pages/settings/Users').then(m => ({ default: m.Users })))
const Permissions         = lazy(() => import('@/pages/settings/Permissions').then(m => ({ default: m.Permissions })))
const RoleEditor          = lazy(() => import('@/pages/settings/RoleEditor').then(m => ({ default: m.RoleEditor })))
const RoleComparison      = lazy(() => import('@/pages/settings/RoleComparison').then(m => ({ default: m.RoleComparison })))
const SubClients          = lazy(() => import('@/pages/settings/SubClients').then(m => ({ default: m.SubClients })))
const Theme               = lazy(() => import('@/pages/settings/Theme').then(m => ({ default: m.Theme })))
const FeatureFlags        = lazy(() => import('@/pages/settings/FeatureFlags').then(m => ({ default: m.FeatureFlags })))
const TenantList          = lazy(() => import('@/pages/admin/TenantList').then(m => ({ default: m.TenantList })))
const TenantDetail        = lazy(() => import('@/pages/admin/TenantDetail').then(m => ({ default: m.TenantDetail })))
const KycQueue            = lazy(() => import('@/pages/admin/KycQueue').then(m => ({ default: m.KycQueue })))
const ManualPaymentQueue  = lazy(() => import('@/pages/admin/ManualPaymentQueue').then(m => ({ default: m.ManualPaymentQueue })))
const AllPayments         = lazy(() => import('@/pages/admin/AllPayments').then(m => ({ default: m.AllPayments })))
const ProviderConfig      = lazy(() => import('@/pages/admin/ProviderConfig').then(m => ({ default: m.ProviderConfig })))
const GlobalFeeRules      = lazy(() => import('@/pages/admin/GlobalFeeRules').then(m => ({ default: m.GlobalFeeRules })))
const GlobalBranding      = lazy(() => import('@/pages/admin/GlobalBranding').then(m => ({ default: m.GlobalBranding })))
const AccountRequestDetail = lazy(() => import('@/pages/AccountRequestDetail').then(m => ({ default: m.AccountRequestDetail })))
const AccountRequests     = lazy(() => import('@/pages/admin/AccountRequests').then(m => ({ default: m.AccountRequests })))
const FeeCollectionAccounts = lazy(() => import('@/pages/admin/FeeCollectionAccounts').then(m => ({ default: m.FeeCollectionAccounts })))
const OnBehalfPayment     = lazy(() => import('@/pages/admin/OnBehalfPayment').then(m => ({ default: m.OnBehalfPayment })))
const DesignSystem        = lazy(() => import('@/pages/DesignSystem').then(m => ({ default: m.DesignSystem })))
const CorridorMap         = lazy(() => import('@/pages/CorridorMap').then(m => ({ default: m.CorridorMap })))
const AIAssistant         = lazy(() => import('@/pages/AIAssistant').then(m => ({ default: m.AIAssistant })))

// Each route gets its own error boundary and skeleton. The pathname key gives every
// navigation a fresh boundary: without it React keeps the old page on screen while the
// next one downloads, and a crashed page's error stays up after leaving it.
function Page({ children, skeleton }: { children: ReactNode; skeleton?: SkeletonVariant }) {
  const { pathname } = useLocation()
  return (
    <PageErrorBoundary key={pathname}>
      <Suspense fallback={<PageSkeleton variant={skeleton} />}>
        {children}
      </Suspense>
    </PageErrorBoundary>
  )
}

const page = (element: ReactNode, skeleton?: SkeletonVariant) => <Page skeleton={skeleton}>{element}</Page>

const publicPage = (element: ReactNode, split = false) => (
  <PageErrorBoundary>
    <Suspense fallback={<AuthSkeleton split={split} />}>
      {element}
    </Suspense>
  </PageErrorBoundary>
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
})

// Nothing one person loaded stays in memory for the next
useAuthStore.subscribe((state, previous) => {
  if (previous.isAuthenticated && !state.isAuthenticated) queryClient.clear()
})

const permissionFor = (path: AdminPath) => ADMIN_SECTIONS.find(s => s.path === path)!.permission

/** /admin opens the first tab the user holds */
function AdminHome() {
  const [first] = useAdminSections()
  return <Navigate to={first ? `/admin/${first.path}` : '/dashboard'} replace />
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicBranding />}>
        <Route element={<SignedOutRoute />}>
          <Route path="/login" element={publicPage(<Login />, true)} />
          <Route path="/mfa/challenge" element={publicPage(<MfaChallenge />)} />
        </Route>
        <Route path="/mfa/setup" element={publicPage(<MfaSetup />)} />
        <Route path="/password-reset" element={publicPage(<PasswordReset />)} />
        <Route path="/invite/accept" element={publicPage(<InviteAccept />)} />
        <Route path="/onboard" element={publicPage(<Onboard />)} />
      </Route>
      <Route path="/design-system" element={page(<DesignSystem />)} />

      {/* Protected, with per-page error isolation */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={page(<Dashboard />, 'detail')} />

          {/* Accounts */}
          <Route path="/accounts" element={page(<AccountList />, 'detail')} />
          <Route path="/accounts/:id" element={page(<AccountDetail />, 'detail')} />
          <Route path="/accounts/requests/:id" element={page(<AccountRequestDetail />, 'detail')} />

          {/* Payments */}
          <Route path="/payments" element={page(<PaymentList />)} />
          <Route path="/payments/new" element={page(<NewPayment />, 'form')} />
          <Route path="/payments/approval-queue" element={page(<ApprovalQueue />)} />
          <Route path="/payments/scheduled" element={page(<ScheduledPayments />)} />
          <Route path="/payments/scheduled/new" element={page(<NewScheduledPayment />, 'form')} />
          <Route path="/payments/scheduled/:id" element={page(<ScheduledPaymentDetail />, 'detail')} />
          <Route path="/payments/:id" element={page(<PaymentDetail />, 'detail')} />

          {/* Beneficiaries */}
          <Route path="/beneficiaries" element={page(<BeneficiaryList />)} />
          <Route path="/beneficiaries/new" element={page(<BeneficiaryNew />, 'form')} />
          <Route path="/beneficiaries/:id" element={page(<BeneficiaryDetail />, 'detail')} />

          {/* FX */}
          <Route path="/fx-rates" element={page(<FxRates />)} />

          {/* Network */}
          <Route path="/network" element={page(<CorridorMap />, 'form')} />

          {/* AI Assistant */}
          <Route element={<RequireFeature flag="ai_assistant" />}>
            <Route path="/assistant" element={page(<AIAssistant />, 'form')} />
          </Route>

          {/* KYC */}
          <Route path="/kyc" element={page(<KycStatus />, 'detail')} />
          <Route path="/kyc/verify" element={page(<KycVerify />, 'form')} />

          {/* Reports */}
          <Route path="/reports/statement" element={page(<Statement />, 'form')} />
          <Route path="/reports/transactions" element={page(<Transactions />)} />
          <Route path="/reports/reconciliation" element={page(<Reconciliation />)} />

          {/* Settings */}
          <Route path="/settings" element={<SettingsLayout />}>
            <Route index element={<Navigate to="/settings/profile" replace />} />
            <Route path="profile" element={page(<Profile />, 'form')} />
            <Route path="my-permissions" element={page(<MyPermissions />)} />
            <Route path="mfa" element={page(<Mfa />, 'form')} />
            <Route path="notifications" element={page(<Notifications />)} />
            <Route path="theme" element={page(<Theme />, 'form')} />

            {/* Permission-gated settings */}
            <Route element={<RequirePermission permission="users:manage" />}>
              <Route path="users" element={page(<Users />)} />
            </Route>
            <Route element={<RequirePermission permission="admin:config" />}>
              <Route path="permissions" element={page(<Permissions />)} />
              <Route path="permissions/new" element={page(<RoleEditor />, 'form')} />
              <Route path="permissions/compare" element={page(<RoleComparison />)} />
              <Route path="permissions/:key" element={page(<RoleEditor />, 'form')} />
            </Route>
            <Route element={<RequirePermission permission="subclients:view" />}>
              <Route path="sub-clients" element={page(<SubClients />)} />
            </Route>
            <Route element={<RequirePermission permission="admin:features" />}>
              <Route path="features" element={page(<FeatureFlags />, 'form')} />
            </Route>
          </Route>

          {/* Tenants — standalone, no admin tab bar */}
          <Route element={<RequirePermission permission="tenants:view" />}>
            <Route path="/admin/tenants" element={page(<TenantList />)} />
            <Route path="/admin/tenants/:id" element={page(<TenantDetail />, 'detail')} />
          </Route>

          {/* Admin section — each tab is guarded by the permission in ADMIN_SECTIONS */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminHome />} />
            <Route element={<RequirePermission permission={permissionFor('kyc-queue')} />}>
              <Route path="kyc-queue" element={page(<KycQueue />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('manual-payments')} />}>
              <Route path="manual-payments" element={page(<ManualPaymentQueue />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('payments')} />}>
              <Route path="payments" element={page(<AllPayments />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('providers')} />}>
              <Route path="providers" element={page(<ProviderConfig />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('global-fees')} />}>
              <Route path="global-fees" element={page(<GlobalFeeRules />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('global-branding')} />}>
              <Route path="global-branding" element={page(<GlobalBranding />, 'form')} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('account-requests')} />}>
              <Route path="account-requests" element={page(<AccountRequests />)} />
            </Route>
            <Route element={<RequirePermission permission={permissionFor('fee-collection')} />}>
              <Route path="fee-collection" element={page(<FeeCollectionAccounts />)} />
            </Route>
          </Route>
          <Route element={<RequirePermission permission="admin:*" />}>
            <Route path="/admin/payments/on-behalf" element={page(<OnBehalfPayment />, 'form')} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

// A data router, so that pages can hold back navigation with useBlocker
const router = createBrowserRouter([{ path: '*', element: <AppRoutes /> }])

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <GlobalProgress />
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

export default App

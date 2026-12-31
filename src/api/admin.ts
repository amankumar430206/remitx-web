import { apiClient } from './client'
import type { BrandingForEdit, TenantTheme, UpdateThemePayload } from './tenants'
import { logoForm } from './tenants'

export interface AdminTenant {
  id: string
  name: string
  slug: string
  status: 'active' | 'suspended' | 'inactive'
  created_at: string
  user_count: number
  pending_kyc_count: number
  brand_code?: string | null
  allow_linked_signup?: boolean
  brand_hosts?: string[]
  parent_tenant_id?: string | null
}

export interface KycQueueItem {
  id: string
  user_id: string
  email: string
  first_name: string | null
  last_name: string | null
  status: 'submitted' | 'pending'
  documents: TenantContactDocument[]
  created_at: string
}

export interface ManualPaymentQueueItem {
  id: string
  reference: string
  source_currency: string
  source_amount: string
  dest_currency: string
  dest_amount: string
  provider_name: string | null
  status: string
  created_at: string
}

export interface AllPayment {
  id: string
  tenant_id: string
  tenant_name: string | null
  tenant_slug: string | null
  user_id: string
  reference: string
  source_currency: string
  source_amount: string
  dest_currency: string
  dest_amount: string
  exchange_rate: string
  fee_amount: string
  provider_name: string | null
  provider_payment_id: string | null
  purpose_code: string
  status: string
  note: string | null
  ops_notes: string | null
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface ProviderCredentials {
  provider_name: string
  is_active: boolean
  config: { user_id?: string }
}

export interface ProviderTestResult {
  success: boolean
  providerUserId?: string
  error?: string
}

export interface CorridorConfig {
  id: string
  tenant_id: string
  source_currency: string
  dest_currency: string | null
  provider_name: string
  priority: number
  is_active: boolean
}

export type FeeCategory =
  | 'account_activation'
  | 'iban_creation'
  | 'transaction_send'
  | 'transaction_receive'
  | 'monthly_maintenance'
  | 'amc'

export const FEE_CATEGORY_LABELS: Record<FeeCategory, string> = {
  account_activation:  'Account Activation',
  iban_creation:       'IBAN Creation',
  transaction_send:    'Transaction (Send)',
  transaction_receive: 'Transaction (Receive)',
  monthly_maintenance: 'Monthly Maintenance',
  amc:                 'Annual Maintenance (AMC)',
}

export const FEE_CATEGORY_OPTIONS = (Object.keys(FEE_CATEGORY_LABELS) as FeeCategory[]).map(k => ({
  value: k,
  label: FEE_CATEGORY_LABELS[k],
}))

/** Categories that require source + optional dest currency (corridor-based) */
export const CORRIDOR_CATEGORIES: FeeCategory[] = ['transaction_send', 'transaction_receive']
/** Categories that take a single currency (the account currency) */
export const SINGLE_CURRENCY_CATEGORIES: FeeCategory[] = ['account_activation', 'iban_creation', 'monthly_maintenance']
/** Categories with no currency (tenant-wide) */
export const NO_CURRENCY_CATEGORIES: FeeCategory[] = ['amc']

export interface FeeConfig {
  id: string
  tenant_id: string
  fee_category: FeeCategory
  source_currency: string | null
  dest_currency: string | null
  inherit_global: boolean
  fee_type: 'flat' | 'percent' | null
  fee_value: string | null
  min_fee: string | null
  max_fee: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface GlobalFeeConfig {
  id: string
  fee_category: FeeCategory
  source_currency: string | null
  dest_currency: string | null
  fee_type: 'flat' | 'percent'
  fee_value: string
  min_fee: string | null
  max_fee: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TenantUser {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  role: string
  status: string
  kyc_status: string | null
  created_at: string
}

export interface TenantBeneficiary {
  id: string
  name: string
  country_code: string
  currency: string
  bank_name: string | null
  account_number: string | null
  iban: string | null
  swift_bic: string | null
  screening_status: string
  is_active: boolean
  created_at: string
}

export interface TenantAccount {
  id: string
  user_id: string
  currency: string
  balance: string
  account_number: string | null
  provider_name: string | null
  status: string
  created_at: string
}

export interface AllAccount {
  id: string
  tenant_id: string
  tenant_name: string | null
  tenant_slug: string | null
  user_id: string
  user_email: string | null
  currency: string
  label: string | null
  balance: string
  account_number: string | null
  provider_name: string | null
  provider_account_id: string | null
  status: string
  created_at: string
}

export interface TenantContactDocument {
  type?: string | null
  filename: string
  storedAs?: string
  mimetype?: string
  size?: number
  uploadedAt: string
}

export interface TenantContact {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  role: string
  status: string
  kyc_status: string | null
  created_at: string
  kyc_id: string | null
  kyc_app_status: string | null
  kyc_documents: TenantContactDocument[] | null
  reviewed_at: string | null
  rejection_reason: string | null
}

const admin = {
  tenants: {
    list: () =>
      apiClient.get<{ success: boolean; data: AdminTenant[] }>('/admin/tenants'),

    get: (id: string) =>
      apiClient.get<{ success: boolean; data: AdminTenant }>(`/admin/tenants/${id}`),

    create: (payload: { slug: string; name: string; adminEmail: string }) =>
      apiClient.post<{ success: boolean; data: { tenant: AdminTenant; inviteToken: string } }>(
        '/admin/tenants',
        payload,
      ),

    update: (id: string, payload: { name?: string; brandCode?: string | null; allowLinkedSignup?: boolean; brandHosts?: string[] }) =>
      apiClient.put<{ success: boolean; data: AdminTenant }>(`/admin/tenants/${id}`, payload),

    setStatus: (id: string, status: 'active' | 'suspended' | 'inactive') =>
      apiClient.put<{ success: boolean; data: AdminTenant }>(`/admin/tenants/${id}/status`, { status }),

    getBranding: (id: string) =>
      apiClient.get<{ success: boolean; data: BrandingForEdit }>(`/admin/tenants/${id}/branding`),

    updateBranding: (id: string, payload: UpdateThemePayload) =>
      apiClient.put<{ success: boolean; data: TenantTheme }>(`/admin/tenants/${id}/branding`, payload),

    uploadImage: (id: string, kind: 'logo' | 'favicon', file: File) =>
      apiClient.post<{ success: boolean; data: TenantTheme }>(`/admin/tenants/${id}/branding/${kind}`, logoForm(file),
        { headers: { 'Content-Type': 'multipart/form-data' } }),

    removeImage: (id: string, kind: 'logo' | 'favicon') =>
      apiClient.delete<{ success: boolean; data: TenantTheme }>(`/admin/tenants/${id}/branding/${kind}`),

    resetBranding: (id: string) =>
      apiClient.delete<{ success: boolean; data: TenantTheme }>(`/admin/tenants/${id}/branding`),
  },

  globalTheme: {
    /** Super admin only. null returns to the platform's own branding. */
    setSource: (tenantId: string | null) =>
      apiClient.put('/admin/global-theme/source', { tenantId }),

    get: () =>
      apiClient.get<{ success: boolean; data: TenantTheme & { tenantId: string } }>('/admin/global-theme'),
  },

  users: {
    list: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: TenantUser[] }>(`/admin/tenants/${tenantId}/users`),
    inviteLink: (tenantId: string, userId: string) =>
      apiClient.post<{ success: boolean; data: { inviteToken: string; tenantSlug: string; email: string } }>(
        `/admin/tenants/${tenantId}/users/${userId}/invite-link`,
      ),
  },

  tenantBeneficiaries: {
    list: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: TenantBeneficiary[] }>(`/admin/tenants/${tenantId}/beneficiaries`),
  },

  tenantAccounts: {
    list: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: TenantAccount[] }>(`/admin/tenants/${tenantId}/accounts`),
  },

  contact: {
    get: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: TenantContact | null }>(`/admin/tenants/${tenantId}/contact`),
  },

  fees: {
    list: (tenantId: string, category?: FeeCategory) =>
      apiClient.get<{ success: boolean; data: FeeConfig[] }>(
        `/admin/tenants/${tenantId}/fee-config`,
        { params: category ? { category } : undefined },
      ),

    create: (tenantId: string, payload: {
      feeCategory: FeeCategory
      sourceCurrency?: string | null
      destCurrency?: string | null
      inheritGlobal?: boolean
      feeType?: 'flat' | 'percent'
      feeValue?: number
      minFee?: number | null
      maxFee?: number | null
    }) =>
      apiClient.post<{ success: boolean; data: FeeConfig }>(`/admin/tenants/${tenantId}/fee-config`, payload),

    update: (tenantId: string, feeId: string, payload: {
      inheritGlobal?: boolean
      feeType?: 'flat' | 'percent'
      feeValue?: number
      minFee?: number | null
      maxFee?: number | null
      isActive?: boolean
    }) =>
      apiClient.put<{ success: boolean; data: FeeConfig }>(`/admin/tenants/${tenantId}/fee-config/${feeId}`, payload),

    delete: (tenantId: string, feeId: string) =>
      apiClient.delete(`/admin/tenants/${tenantId}/fee-config/${feeId}`),
  },

  globalFees: {
    list: (category?: FeeCategory) =>
      apiClient.get<{ success: boolean; data: GlobalFeeConfig[] }>(
        '/admin/fee-config',
        { params: category ? { category } : undefined },
      ),

    create: (payload: {
      feeCategory: FeeCategory
      sourceCurrency?: string | null
      destCurrency?: string | null
      feeType: 'flat' | 'percent'
      feeValue: number
      minFee?: number | null
      maxFee?: number | null
    }) =>
      apiClient.post<{ success: boolean; data: GlobalFeeConfig }>('/admin/fee-config', payload),

    update: (feeId: string, payload: {
      feeType?: 'flat' | 'percent'
      feeValue?: number
      minFee?: number | null
      maxFee?: number | null
      isActive?: boolean
    }) =>
      apiClient.put<{ success: boolean; data: GlobalFeeConfig }>(`/admin/fee-config/${feeId}`, payload),

    delete: (feeId: string) =>
      apiClient.delete(`/admin/fee-config/${feeId}`),
  },

  kyc: {
    queue: () =>
      apiClient.get<{ success: boolean; data: KycQueueItem[] }>('/admin/kyc-queue'),

    approve: (tenantId: string, userId: string, note?: string) =>
      apiClient.put(`/admin/tenants/${tenantId}/kyc/${userId}/approve`, { note }),

    reject: (tenantId: string, userId: string, reason: string) =>
      apiClient.put(`/admin/tenants/${tenantId}/kyc/${userId}/reject`, { reason }),

    /** Fetch a KYC document as a Blob for preview or download. */
    fetchDocument: (tenantId: string, userId: string, storedAs: string) =>
      apiClient.get<Blob>(
        `/admin/tenants/${tenantId}/kyc/${userId}/documents/${encodeURIComponent(storedAs)}`,
        { responseType: 'blob' },
      ),
  },

  payments: {
    list: (params?: { page?: number; limit?: number; tenantId?: string; status?: string; providerName?: string }) =>
      apiClient.get<{ success: boolean; data: AllPayment[]; meta: { page: number; limit: number; total: number; totalPages: number } }>(
        '/admin/payments',
        { params },
      ),

    manualQueue: () =>
      apiClient.get<{ success: boolean; data: ManualPaymentQueueItem[] }>('/admin/payments/manual-queue'),

    process: (id: string, action: 'complete' | 'fail', notes?: string, providerRef?: string) =>
      apiClient.put(`/admin/payments/${id}/process`, { action, notes, providerRef }),
  },

  providers: {
    get: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: { corridors: CorridorConfig[]; defaultProviderName: string | null } }>(`/admin/tenants/${tenantId}/provider-config`),

    update: (tenantId: string, corridors: Array<{ sourceCurrency: string; destCurrency?: string; providerName: string; priority?: number }>) =>
      apiClient.put<{ success: boolean; data: { corridors: CorridorConfig[]; defaultProviderName: string | null } }>(`/admin/tenants/${tenantId}/provider-config`, { corridors }),

    addCorridor: (tenantId: string, corridor: { sourceCurrency: string | null; destCurrency?: string | null; providerName: string; priority?: number }) =>
      apiClient.post<{ success: boolean; data: CorridorConfig }>(`/admin/tenants/${tenantId}/provider-config`, corridor),

    deleteCorridor: (tenantId: string, corridorId: string) =>
      apiClient.delete(`/admin/tenants/${tenantId}/provider-config/${corridorId}`),

    setDefaultProvider: (tenantId: string, providerName: string | null) =>
      apiClient.put<{ success: boolean; data: { id: string; default_provider_name: string | null } }>(
        `/admin/tenants/${tenantId}/default-provider`,
        { providerName },
      ),
  },

  providerCredentials: {
    get: (tenantId: string) =>
      apiClient.get<{ success: boolean; data: ProviderCredentials | null }>(`/admin/tenants/${tenantId}/provider-credentials`),

    set: (tenantId: string, payload: { providerName: string; config: { user_id?: string } }) =>
      apiClient.put<{ success: boolean; data: ProviderCredentials }>(`/admin/tenants/${tenantId}/provider-credentials`, payload),

    test: (tenantId: string) =>
      apiClient.post<{ success: boolean; data: ProviderTestResult }>(`/admin/tenants/${tenantId}/provider-credentials/test`),
  },

  providerDefaults: {
    list: () =>
      apiClient.get<{ success: boolean; data: CorridorConfig[] }>('/admin/provider-defaults'),

    add: (corridor: { sourceCurrency: string; destCurrency?: string | null; providerName: string; priority?: number }) =>
      apiClient.post<{ success: boolean; data: CorridorConfig }>('/admin/provider-defaults', corridor),

    delete: (corridorId: string) =>
      apiClient.delete(`/admin/provider-defaults/${corridorId}`),
  },

  allAccounts: {
    list: (params?: { page?: number; limit?: number; tenantId?: string; currency?: string; status?: string }) =>
      apiClient.get<{ success: boolean; data: AllAccount[]; meta: { page: number; limit: number; total: number; totalPages: number } }>(
        '/admin/accounts',
        { params },
      ),
  },

  onBehalfPayment: {
    create: (payload: {
      targetUserId: string
      beneficiaryId: string
      accountId: string
      from: string
      to: string
      amount: number
      purposeCode: string
      note?: string | null
      draftId?: string
    }) =>
      apiClient.post<{ success: boolean; data: { payment: import('./payments').Payment; createdFor: { id: string; email: string } } }>(
        '/admin/payments/on-behalf',
        payload,
      ),
  },
}

export default admin

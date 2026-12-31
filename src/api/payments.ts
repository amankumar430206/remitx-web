import { apiClient } from './client'
import { useAuthStore } from '@/stores/authStore'

export interface Payment {
  id: string
  tenant_id?: string
  tenant_name?: string | null
  tenant_slug?: string | null
  status: string
  source_amount: string
  source_currency: string
  dest_amount: string
  dest_currency: string
  fee_amount: string
  exchange_rate: string
  purpose_code: string
  reference?: string
  idempotency_key: string
  user_id: string
  checker_id?: string | null
  account_id?: string | null
  beneficiary_id: string
  created_at: string
  updated_at: string
  completed_at?: string
  // Beneficiary (joined)
  beneficiary_name?: string | null
  beneficiary_country_code?: string | null
  beneficiary_bank_name?: string | null
  beneficiary_account_number?: string | null
  beneficiary_iban?: string | null
  beneficiary_swift_bic?: string | null
  beneficiary_currency?: string | null
  // Submitter (joined)
  submitter_email?: string | null
  submitter_first_name?: string | null
  submitter_last_name?: string | null
  // Checker / approver (joined)
  checker_email?: string | null
  checker_first_name?: string | null
  checker_last_name?: string | null
  // Source account (joined)
  account_currency?: string | null
  account_number_ref?: string | null
  // Provider
  provider_name?: string | null
  provider_payment_id?: string | null
  provider_metadata?: string | Record<string, string> | null
  ops_notes?: string | null
  note?: string | null
  receipt_filename?: string | null
  scheduled_payment_id?: string | null
  status_history?: Array<{
    id: string
    status: string
    actor_id: string
    actor_type: string
    notes?: string
    created_at: string
  }>
}

export interface SubmitPaymentPayload {
  beneficiaryId: string
  accountId: string
  quoteId: string
  purposeCode: string
  note?: string
}

export type PaymentDraftKind = 'send' | 'on_behalf' | 'scheduled'

export interface PaymentDraftData {
  beneficiaryId?: string
  beneficiaryName?: string
  beneficiaryCountry?: string
  accountId?: string
  sourceAmount?: string
  sourceCurrency?: string
  destinationCurrency?: string
  purposeCode?: string
  note?: string
  quoteType?: string
  lockPeriod?: string
  conversionSchedule?: string
  // Pay on behalf
  targetTenantId?: string
  targetUserId?: string
  tenantName?: string
  userName?: string
  // Scheduled payments
  frequency?: 'once' | 'weekly' | 'monthly'
  scheduledFor?: string
  endDate?: string
}

export interface PaymentDraft {
  id: string
  kind: PaymentDraftKind
  step: number
  data: PaymentDraftData
  created_at: string
  updated_at: string
}

export interface SaveDraftPayload {
  kind: PaymentDraftKind
  step: number
  data: PaymentDraftData
}

export interface FeePreview {
  feeAmount: string
  configured: boolean
}

const payments = {
  list: (params?: { page?: number; limit?: number; status?: string; direction?: string; from?: string; to?: string; search?: string; tenantId?: string; currency?: string; scheduled?: boolean }, signal?: AbortSignal) =>
    apiClient.get<{ success: boolean; data: Payment[]; meta: { page: number; limit: number; total: number } }>('/payments', { params, signal }),

  get: (id: string) =>
    apiClient.get<{ success: boolean; data: Payment }>(`/payments/${id}`),

  submit: (payload: SubmitPaymentPayload, idempotencyKey: string) =>
    apiClient.post<{ success: boolean; data: Payment }>('/payments', payload, {
      headers: { 'Idempotency-Key': idempotencyKey },
    }),

  uploadReceipt: (id: string, file: File) => {
    const form = new FormData()
    form.append('receipt', file)
    return apiClient.post(`/payments/${id}/receipt`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  receipt: (id: string) => apiClient.get<Blob>(`/payments/${id}/receipt`, { responseType: 'blob' }),

  drafts: {
    list: () =>
      apiClient.get<{ success: boolean; data: PaymentDraft[] }>('/payments/drafts'),
    get: (id: string) =>
      apiClient.get<{ success: boolean; data: PaymentDraft }>(`/payments/drafts/${id}`),
    save: (id: string, payload: SaveDraftPayload) =>
      apiClient.put<{ success: boolean; data: PaymentDraft }>(`/payments/drafts/${id}`, payload),
    remove: (id: string) =>
      apiClient.delete<{ success: boolean; data: { id: string } }>(`/payments/drafts/${id}`),
    /** For a closing tab: `keepalive` lets the request finish after the page is gone. */
    saveOnExit: (id: string, payload: SaveDraftPayload) => {
      const { accessToken, tenantSlug } = useAuthStore.getState()
      void fetch(apiClient.getUri({ url: `/payments/drafts/${id}` }), {
        method: 'PUT',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          'X-Tenant-Slug': tenantSlug ?? '',
        },
        body: JSON.stringify(payload),
      })
    },
  },

  approve: (id: string, note?: string) =>
    apiClient.put<{ success: boolean; data: Payment }>(`/payments/${id}/approve`, { note }),

  reject: (id: string, reason: string) =>
    apiClient.put<{ success: boolean; data: Payment }>(`/payments/${id}/reject`, { reason }),

  cancel: (id: string) =>
    apiClient.put<{ success: boolean; data: Payment }>(`/payments/${id}/cancel`),

  approvalQueue: (tenantId?: string) =>
    apiClient.get<{ success: boolean; data: Payment[] }>('/payments/approval-queue', { params: tenantId ? { tenantId } : undefined }),

  feePreview: (from: string, to: string, amount: string) =>
    apiClient.get<{ success: boolean; data: FeePreview }>('/payments/fee-preview', {
      params: { from, to, amount },
    }),
}

export default payments

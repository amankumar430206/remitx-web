import { apiClient } from './client'

export type AccountRequestStatus =
  | 'awaiting_payment' | 'pending_review' | 'rejected'
  | 'provisioning' | 'provision_failed' | 'approved' | 'cancelled'

export interface BankDetails {
  accountName: string
  bankName: string
  accountNumber: string
  routingCode: string | null
  instructions: string | null
}

export interface AccountRequest {
  id: string
  tenant_id: string
  user_id: string
  currency: string
  label: string | null
  reference: string
  activation_fee: string
  iban_fee: string
  total_fee: string
  bank_details: BankDetails
  status: AccountRequestStatus
  receipt_filename: string | null
  submitted_at: string | null
  review_note: string | null
  created_at: string
  account_id: string | null
  /** Review queue and single request only */
  user_email?: string
  tenant_name?: string
}

export interface AccountQuote {
  currency: string
  activationFee: string
  ibanFee: string
  totalFee: string
  paymentRequired: boolean
  collectionConfigured: boolean
}

export interface CollectionAccount {
  id: string
  currency: string
  account_name: string
  bank_name: string
  account_number: string
  routing_code: string | null
  instructions: string | null
}

export interface CollectionAccountPayload extends Omit<BankDetails, 'routingCode' | 'instructions'> {
  currency: string
  routingCode?: string
  instructions?: string
}

type One<T> = { success: boolean; data: T }
type Page<T> = { success: boolean; data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } }

const BASE = '/account-requests'

const accountRequests = {
  quote: (currency: string) =>
    apiClient.get<One<AccountQuote>>(`${BASE}/quote`, { params: { currency } }),

  list: () => apiClient.get<One<AccountRequest[]>>(BASE),

  get: (id: string) => apiClient.get<One<AccountRequest>>(`${BASE}/${id}`),

  create: (payload: { currency: string; label?: string | null }) =>
    apiClient.post<One<AccountRequest>>(BASE, payload),

  uploadReceipt: (id: string, file: File) => {
    const form = new FormData()
    form.append('receipt', file)
    return apiClient.post<One<AccountRequest>>(`${BASE}/${id}/receipt`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },

  cancel: (id: string) => apiClient.post<One<AccountRequest>>(`${BASE}/${id}/cancel`),

  receipt: (id: string) => apiClient.get<Blob>(`${BASE}/${id}/receipt`, { responseType: 'blob' }),

  reviewQueue: (params: { status?: string; page?: number }) =>
    apiClient.get<Page<AccountRequest>>(`${BASE}/review`, { params }),

  approve: (id: string) => apiClient.post<One<AccountRequest>>(`${BASE}/${id}/approve`),

  reject: (id: string, reason: string) =>
    apiClient.post<One<AccountRequest>>(`${BASE}/${id}/reject`, { reason }),

  collectionAccounts: (tenantId: string) =>
    apiClient.get<One<CollectionAccount[]>>(`${BASE}/collection-accounts`, { params: { tenantId } }),

  saveCollectionAccount: (tenantId: string, payload: CollectionAccountPayload) =>
    apiClient.put<One<CollectionAccount>>(`${BASE}/collection-accounts`, payload, { params: { tenantId } }),

  removeCollectionAccount: (tenantId: string, id: string) =>
    apiClient.delete(`${BASE}/collection-accounts/${id}`, { params: { tenantId } }),
}

export default accountRequests

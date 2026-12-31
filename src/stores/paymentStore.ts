import { create } from 'zustand'
import type { FxQuote, ZoqqQuoteType, ZoqqLockPeriod, ZoqqConversionSchedule } from '@/api/fx'

export interface PaymentStepState {
  // Step 1
  beneficiaryId: string
  beneficiaryName: string
  beneficiaryCountry: string
  // Step 2
  accountId: string
  sourceAmount: string
  sourceCurrency: string
  destinationCurrency: string
  quote: FxQuote | null
  feeAmount: string | null        // resolved fee (may be '0.00000000' if no fee configured)
  feeConfigured: boolean | null   // whether a fee rule exists for this corridor
  // Step 3 / meta
  purposeCode: string
  note: string
  // Zoqq quote options
  quoteType: ZoqqQuoteType
  lockPeriod: ZoqqLockPeriod
  conversionSchedule: ZoqqConversionSchedule
  // Saved draft — the id doubles as the Idempotency-Key when the payment is sent
  draftId: string
}

interface PaymentStore {
  step: number
  data: Partial<PaymentStepState>
  /** Chosen on the Details step. Kept out of `data`: a file cannot be saved in a draft. */
  receipt: File | null
  setReceipt: (receipt: File | null) => void
  setStep: (step: number) => void
  setData: (data: Partial<PaymentStepState>) => void
  reset: () => void
}

const INITIAL: Partial<PaymentStepState> = {}

export const usePaymentStore = create<PaymentStore>()((set) => ({
  step: 1,
  data: INITIAL,
  receipt: null,
  setReceipt: (receipt) => set({ receipt }),
  setStep: (step) => set({ step }),
  // Choosing a recipient is what starts a draft
  setData: (data) => set((s) => {
    const next = { ...s.data, ...data }
    if (next.beneficiaryId && !next.draftId) next.draftId = crypto.randomUUID()
    return { data: next }
  }),
  reset: () => set({ step: 1, data: INITIAL, receipt: null }),
}))

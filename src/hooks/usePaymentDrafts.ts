import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import paymentsApi, { type PaymentDraft, type SaveDraftPayload } from '@/api/payments'
import { usePaymentStore, type PaymentStepState } from '@/stores/paymentStore'
import { toast } from '@/stores/toastStore'

const DRAFTS_KEY = ['payment-drafts']
const SAVE_DELAY_MS = 800

export function usePaymentDrafts() {
  return useQuery({
    queryKey: DRAFTS_KEY,
    queryFn: async () => (await paymentsApi.drafts.list()).data.data,
  })
}

export function useDeletePaymentDraft() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => paymentsApi.drafts.remove(id),
    onSettled: () => qc.invalidateQueries({ queryKey: DRAFTS_KEY }),
  })
}

/** Puts a saved draft back into the send-payment form. */
export function restoreDraft(draft: PaymentDraft) {
  const { reset, setData, setStep } = usePaymentStore.getState()
  reset()
  setData({ ...(draft.data as Partial<PaymentStepState>), draftId: draft.id })
  // Rates are not saved because they expire, so go no further than the step that fetches one
  setStep(Math.min(draft.step, 2))
}

interface PendingSave {
  id: string
  payload: SaveDraftPayload
}

function toDraft({ step, data }: { step: number; data: Partial<PaymentStepState> }): PendingSave | null {
  if (!data.draftId || !data.beneficiaryId) return null
  return {
    id: data.draftId,
    payload: {
      step,
      data: {
        beneficiaryId: data.beneficiaryId,
        beneficiaryName: data.beneficiaryName,
        beneficiaryCountry: data.beneficiaryCountry,
        accountId: data.accountId,
        sourceAmount: data.sourceAmount,
        sourceCurrency: data.sourceCurrency,
        destinationCurrency: data.destinationCurrency,
        purposeCode: data.purposeCode,
        note: data.note,
        quoteType: data.quoteType,
        lockPeriod: data.lockPeriod,
        conversionSchedule: data.conversionSchedule,
      },
    },
  }
}

/**
 * Saves the send-payment form as a draft while it is filled in: at once when the step changes,
 * shortly after typing stops, and when the page is left or the tab is closed.
 */
export function useDraftAutosave() {
  const qc = useQueryClient()
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle')
  const queued = useRef<PendingSave | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const inFlight = useRef<Promise<void>>(Promise.resolve())
  const lastQueued = useRef('')
  const failed = useRef(false)

  // Saves run one after another, so an older one can never overwrite a newer one
  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    const next = queued.current
    queued.current = null
    if (!next) return inFlight.current

    const previous = inFlight.current
    inFlight.current = (async () => {
      await previous
      try {
        await paymentsApi.drafts.save(next.id, next.payload)
        failed.current = false
        setStatus('saved')
        qc.invalidateQueries({ queryKey: DRAFTS_KEY })
      } catch {
        if (!failed.current) toast.warning("Couldn't save your payment draft.")
        failed.current = true
        lastQueued.current = ''
        setStatus('error')
      }
    })()
    return inFlight.current
  }, [qc])

  useEffect(() => {
    const unsubscribe = usePaymentStore.subscribe((state, previous) => {
      const draft = toDraft(state)
      if (!draft) {
        // The form was cleared (sent or discarded): drop anything not yet saved
        window.clearTimeout(timer.current)
        queued.current = null
        lastQueued.current = ''
        setStatus('idle')
        return
      }
      const snapshot = JSON.stringify(draft)
      if (snapshot === lastQueued.current) return
      lastQueued.current = snapshot
      queued.current = draft
      window.clearTimeout(timer.current)
      if (state.step !== previous.step) void flush()
      else timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
    })

    const onPageHide = () => {
      const next = queued.current
      queued.current = null
      if (next) paymentsApi.drafts.saveOnExit(next.id, next.payload)
    }
    window.addEventListener('pagehide', onPageHide)

    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', onPageHide)
      if (!toDraft(usePaymentStore.getState())) return
      void (async () => {
        await flush()
        if (!failed.current) toast.info('Payment saved to your drafts.')
      })()
    }
  }, [flush])

  /** Clears the form and deletes its draft. */
  const discard = useCallback(async () => {
    const id = usePaymentStore.getState().data.draftId
    usePaymentStore.getState().reset()
    await inFlight.current
    if (!id) return
    try {
      await paymentsApi.drafts.remove(id)
    } catch {
      // Nothing was saved yet
    }
    qc.invalidateQueries({ queryKey: DRAFTS_KEY })
  }, [qc])

  return { status, discard }
}

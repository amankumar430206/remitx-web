import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import paymentsApi, { type PaymentDraft, type SaveDraftPayload } from '@/api/payments'
import { usePaymentStore, type PaymentStepState } from '@/stores/paymentStore'
import { toast } from '@/stores/toastStore'

const DRAFTS_KEY = ['payment-drafts']
const SAVE_DELAY_MS = 800

export type DraftStatus = 'idle' | 'saved' | 'error'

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

interface PendingSave {
  id: string
  payload: SaveDraftPayload
}

/**
 * Saves one form's draft: at once when the step changes, shortly after typing stops, and when the
 * page is left or the tab is closed. Call `update` with the form's contents on every change.
 */
export function useDraftSaver() {
  const qc = useQueryClient()
  const [status, setStatus] = useState<DraftStatus>('idle')
  /** What the open form holds; null when there is nothing to keep */
  const current = useRef<PendingSave | null>(null)
  /** The part of it not yet sent to the server */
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

  const update = useCallback((draft: PendingSave | null) => {
    const previousStep = current.current?.payload.step
    current.current = draft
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
    if (previousStep !== undefined && previousStep !== draft.payload.step) void flush()
    else timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
  }, [flush])

  useEffect(() => {
    const onPageHide = () => {
      const next = queued.current
      queued.current = null
      if (next) paymentsApi.drafts.saveOnExit(next.id, next.payload)
    }
    window.addEventListener('pagehide', onPageHide)

    return () => {
      window.removeEventListener('pagehide', onPageHide)
      if (!current.current) return
      void (async () => {
        await flush()
        if (!failed.current) toast.info('Payment saved to your drafts.')
      })()
    }
  }, [flush])

  /** Call once the payment is created: the server has already closed the draft. */
  const finish = useCallback(() => {
    update(null)
    qc.invalidateQueries({ queryKey: DRAFTS_KEY })
  }, [update, qc])

  /** Stops saving and deletes the draft. */
  const discard = useCallback(async (id?: string) => {
    update(null)
    await inFlight.current
    if (!id) return
    try {
      await paymentsApi.drafts.remove(id)
    } catch {
      // Nothing was saved yet
    }
    qc.invalidateQueries({ queryKey: DRAFTS_KEY })
  }, [update, qc])

  return { status, update, flush, finish, discard }
}

/** Puts a saved draft back into the send-payment form. */
export function restoreDraft(draft: PaymentDraft) {
  const { reset, setData, setStep } = usePaymentStore.getState()
  reset()
  setData({ ...(draft.data as Partial<PaymentStepState>), draftId: draft.id })
  // Rates are not saved because they expire, so go no further than the step that fetches one
  setStep(Math.min(draft.step, 2))
}

function toSendDraft({ step, data }: { step: number; data: Partial<PaymentStepState> }): PendingSave | null {
  if (!data.draftId || !data.beneficiaryId) return null
  return {
    id: data.draftId,
    payload: {
      kind: 'send',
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

/** Auto-save for the send-payment form, which lives in the payment store. */
export function useDraftAutosave() {
  const { status, update, flush, discard: remove } = useDraftSaver()

  useEffect(() => usePaymentStore.subscribe(state => update(toSendDraft(state))), [update])

  /** Clears the form and deletes its draft. */
  const discard = useCallback(async () => {
    const id = usePaymentStore.getState().data.draftId
    usePaymentStore.getState().reset()
    await remove(id)
  }, [remove])

  return { status, flush, discard }
}

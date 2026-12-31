import { useState } from 'react'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { FormField } from '@/components/ui/molecules/FormField'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { useApproveAccountRequest, useRejectAccountRequest } from '@/hooks/useAccountRequests'
import { getApiError } from '@/lib/apiError'
import type { AccountRequest } from '@/api/accountRequests'

/** Mount only while open, so each opening starts clean */
export function ApproveRequestDialog({ request, onClose }: { request: AccountRequest; onClose: () => void }) {
  const approve = useApproveAccountRequest()

  return (
    <ConfirmDialog
      open
      onOpenChange={o => { if (!o) onClose() }}
      title="Confirm payment received"
      description={`Check your bank statement for ${Number(request.total_fee).toFixed(2)} ${request.currency} with reference ${request.reference}. A receipt alone can be faked. Approving opens the account.`}
      confirmLabel="Approve and open account"
      loading={approve.isPending}
      onConfirm={() => approve.mutate(request.id, { onSuccess: onClose })}
    >
      {approve.isError && <p className="text-sm text-danger-fg">{getApiError(approve.error)}</p>}
    </ConfirmDialog>
  )
}

export function RejectRequestDialog({ request, onClose }: { request: AccountRequest; onClose: () => void }) {
  const reject = useRejectAccountRequest()
  const [reason, setReason] = useState('')

  return (
    <ConfirmDialog
      open
      onOpenChange={o => { if (!o) onClose() }}
      title="Reject payment"
      description="The requester sees this reason and can upload a new receipt."
      confirmLabel="Reject"
      variant="danger"
      loading={reject.isPending}
      disabled={reason.trim().length < 3}
      onConfirm={() => reject.mutate({ id: request.id, reason: reason.trim() }, { onSuccess: onClose })}
    >
      <FormField label="Reason" htmlFor="reject-reason" required>
        <Textarea id="reject-reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} />
      </FormField>
      {reject.isError && <p className="mt-2 text-sm text-danger-fg">{getApiError(reject.error)}</p>}
    </ConfirmDialog>
  )
}

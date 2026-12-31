import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader, StatusBadge, ErrorState, LoadingState } from '@/components/ui/index'
import { Button } from '@/components/ui/atoms/Button'
import { PayDialog } from '@/components/ui/organisms/AccountRequests'
import { ApproveRequestDialog, RejectRequestDialog } from '@/components/ui/organisms/AccountRequestReview'
import { ContentCard } from '@/layouts/ContentCard'
import { openReceipt, useAccountRequest, useCancelAccountRequest } from '@/hooks/useAccountRequests'
import { usePermissions } from '@/hooks/usePermissions'
import { useAuthStore } from '@/stores/authStore'
import { getApiError } from '@/lib/apiError'
import type { AccountRequest } from '@/api/accountRequests'

type Dialog = 'pay' | 'approve' | 'reject' | null

const money = (amount: string, currency: string) => `${Number(amount).toFixed(2)} ${currency}`
const dateTime = (v: string) => new Date(v).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

// What happens next, worded for whoever is looking
function nextStep(r: AccountRequest, isOwner: boolean, canReview: boolean): string {
  const reviewing = canReview && !isOwner
  switch (r.status) {
    case 'awaiting_payment':
      return isOwner ? 'Pay the fee by bank transfer, then upload the receipt.' : 'Waiting for the requester to pay and upload a receipt.'
    case 'pending_review':
      if (reviewing) return 'Check the payment reached your bank, then approve or reject it.'
      return canReview
        ? 'This is your own request, so another reviewer has to approve it.'
        : 'Receipt received. Your account opens once the payment is confirmed.'
    case 'rejected':
      return isOwner ? 'Upload a new receipt, or cancel the request.' : 'Waiting for the requester to upload a new receipt.'
    case 'provisioning':
      return reviewing ? 'The account is being created. Retry if it stays here for more than five minutes.' : 'The account is being created.'
    case 'provision_failed':
      return reviewing ? 'Payment was confirmed but the account was not created. Try again.' : 'Payment confirmed, but the account is not created yet. No need to pay again.'
    case 'approved':
      return 'The account is open. Nothing else to do.'
    case 'cancelled':
      return 'This request was cancelled.'
  }
}

function Details({ title, rows }: { title: string; rows: [string, string | null | undefined][] }) {
  return (
    <ContentCard>
      <h2 className="mb-2 text-sm font-semibold text-foreground">{title}</h2>
      <dl className="divide-y divide-border">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 py-2">
            <dt className="text-xs text-muted-fg">{label}</dt>
            <dd className="break-all text-right text-xs font-semibold text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </ContentCard>
  )
}

export function AccountRequestDetail() {
  const { id = '' } = useParams()
  const { data: request, isLoading, isError, refetch } = useAccountRequest(id)
  const userId = useAuthStore(s => s.user?.id)
  const { has } = usePermissions()
  const cancel = useCancelAccountRequest()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [receiptError, setReceiptError] = useState('')

  if (isLoading) return <LoadingState variant="detail" />
  if (isError || !request) return <ErrorState onRetry={() => refetch()} />

  const r = request
  const isOwner = r.user_id === userId
  const canReview = has('account_requests:review')
  const reviewing = canReview && !isOwner
  const canPay = isOwner && (r.status === 'awaiting_payment' || r.status === 'rejected')
  const canDecide = reviewing && (r.status === 'pending_review' || r.status === 'provision_failed')
  const canRetry = reviewing && r.status === 'provisioning'
  const bank = r.bank_details
  const close = () => setDialog(null)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${r.currency} account request`}
        breadcrumbs={[
          reviewing && has('admin:config')
            ? { label: 'Account requests', href: '/admin/account-requests' }
            : { label: 'Accounts', href: '/accounts' },
          { label: r.reference },
        ]}
        badge={<StatusBadge status={r.status} />}
        description={`Reference ${r.reference}`}
        actions={
          <>
            {r.receipt_filename && (
              <Button
                size="sm" variant="outline"
                onClick={() => { setReceiptError(''); openReceipt(r.id).catch(() => setReceiptError('Could not open the receipt.')) }}
              >
                View receipt
              </Button>
            )}
            {canPay && (
              <>
                <Button size="sm" variant="outline" onClick={() => cancel.mutate(r.id)} disabled={cancel.isPending}>Cancel request</Button>
                <Button size="sm" onClick={() => setDialog('pay')}>Pay &amp; upload receipt</Button>
              </>
            )}
            {canDecide && (
              <>
                <Button size="sm" variant="outline" onClick={() => setDialog('reject')}>Reject</Button>
                <Button size="sm" onClick={() => setDialog('approve')}>{r.status === 'provision_failed' ? 'Retry' : 'Approve'}</Button>
              </>
            )}
            {canRetry && <Button size="sm" onClick={() => setDialog('approve')}>Retry</Button>}
          </>
        }
      />

      {receiptError && <p className="text-sm text-danger-fg">{receiptError}</p>}
      {cancel.isError && <p className="text-sm text-danger-fg">{getApiError(cancel.error)}</p>}

      <ContentCard>
        <h2 className="text-sm font-semibold text-foreground">Next step</h2>
        <p className="mt-1 text-sm text-muted-fg">{nextStep(r, isOwner, canReview)}</p>
        {r.review_note && (
          <p className="mt-2 text-sm text-danger-fg">{r.status === 'rejected' ? 'Rejected' : 'Note'}: {r.review_note}</p>
        )}
        {r.account_id && isOwner && (
          <Link to={`/accounts/${r.account_id}`} className="mt-2 inline-block text-sm font-medium text-primary">View account →</Link>
        )}
      </ContentCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <Details
          title="Request"
          rows={[
            ['Requester', r.user_email],
            ['Client', r.tenant_name],
            ['Account label', r.label],
            ['Requested', dateTime(r.created_at)],
            ['Receipt sent', r.submitted_at ? dateTime(r.submitted_at) : null],
            ['Receipt file', r.receipt_filename],
          ]}
        />
        <Details
          title="Payment"
          rows={[
            ['Account opening fee', money(r.activation_fee, r.currency)],
            ['IBAN fee', money(r.iban_fee, r.currency)],
            ['Total', money(r.total_fee, r.currency)],
            ['Pay to', bank.accountName],
            ['Bank', bank.bankName],
            ['Account number', bank.accountNumber],
            ['Routing / SWIFT code', bank.routingCode],
            ['Instructions', bank.instructions],
          ]}
        />
      </div>

      {dialog === 'pay' && canPay && <PayDialog request={r} onClose={close} />}
      {dialog === 'approve' && <ApproveRequestDialog request={r} onClose={close} />}
      {dialog === 'reject' && <RejectRequestDialog request={r} onClose={close} />}
    </div>
  )
}

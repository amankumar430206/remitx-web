import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/atoms/Button'
import { StatusBadge } from '@/components/ui/molecules/StatusBadge'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { FileUpload } from '@/components/ui/organisms/FileUpload'
import { useCancelAccountRequest, useUploadReceipt } from '@/hooks/useAccountRequests'
import { getApiError } from '@/lib/apiError'
import type { AccountRequest } from '@/api/accountRequests'

const money = (amount: string, currency: string) => `${Number(amount).toFixed(2)} ${currency}`

const canPay = (r: AccountRequest) => r.status === 'awaiting_payment' || r.status === 'rejected'

const MESSAGE: Partial<Record<AccountRequest['status'], string>> = {
  awaiting_payment: 'Pay the fee by bank transfer, then upload the receipt.',
  pending_review: 'Receipt received. Your account opens once the payment is confirmed.',
  provisioning: 'Payment confirmed. Your account is being created.',
  provision_failed: 'Payment confirmed, but the account is not created yet. No need to pay again.',
}

export function AccountRequests({ requests, payingId, onPay }: {
  requests: AccountRequest[]
  payingId: string | null
  onPay: (id: string | null) => void
}) {
  const cancel = useCancelAccountRequest()
  const navigate = useNavigate()
  const open = requests.filter(r => r.status !== 'approved')
  const paying = open.find(r => r.id === payingId) ?? null

  if (!open.length) return null

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">Account requests</h2>
      {cancel.isError && <p className="text-sm text-danger-fg">{getApiError(cancel.error)}</p>}
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {open.map(r => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{r.currency} account</span>
                <StatusBadge status={r.status} />
              </div>
              <p className="text-xs text-muted-fg">{money(r.total_fee, r.currency)} · Ref {r.reference}</p>
              <p className="text-xs text-muted-fg">
                {r.status === 'rejected' ? `Rejected: ${r.review_note}` : MESSAGE[r.status]}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => navigate(`/accounts/requests/${r.id}`)}>View</Button>
              {canPay(r) && (
                <>
                  <Button size="sm" variant="outline" onClick={() => cancel.mutate(r.id)} disabled={cancel.isPending}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={() => onPay(r.id)}>Pay &amp; upload receipt</Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      {paying && canPay(paying) && <PayDialog key={paying.id} request={paying} onClose={() => onPay(null)} />}
    </section>
  )
}

export function PayDialog({ request, onClose }: { request: AccountRequest; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const upload = useUploadReceipt()
  const bank = request.bank_details

  const rows = [
    ['Amount', money(request.total_fee, request.currency)],
    ['Payment reference', request.reference],
    ['Account name', bank.accountName],
    ['Bank', bank.bankName],
    ['Account number', bank.accountNumber],
    ...(bank.routingCode ? [['Routing / SWIFT code', bank.routingCode]] : []),
  ]

  return (
    <ConfirmDialog
      open
      onOpenChange={o => { if (!o) onClose() }}
      title={`Pay for your ${request.currency} account`}
      description="Transfer the exact amount with the reference below, then upload your bank receipt."
      confirmLabel="Submit receipt"
      cancelLabel="Close"
      loading={upload.isPending}
      disabled={!file}
      onConfirm={() => file && upload.mutate({ id: request.id, file }, { onSuccess: onClose })}
    >
      <div className="flex flex-col gap-3">
        <dl className="divide-y divide-border rounded-lg border border-border">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-3 py-2">
              <dt className="text-xs text-muted-fg">{label}</dt>
              <dd className="select-all break-all text-right text-xs font-semibold text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        {bank.instructions && <p className="text-xs text-muted-fg">{bank.instructions}</p>}
        <FileUpload
          accept="image/jpeg,image/png,application/pdf"
          onFilesSelected={files => setFile(files[0])}
          uploadedFiles={file ? [{ name: file.name, size: file.size, status: 'success' }] : []}
          onRemoveFile={() => setFile(null)}
        />
        <p className="text-xs text-muted-fg">JPG, PNG or PDF, up to 10 MB.</p>
        {upload.isError && <p className="text-sm text-danger-fg">{getApiError(upload.error)}</p>}
      </div>
    </ConfirmDialog>
  )
}

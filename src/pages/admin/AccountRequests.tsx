import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { DataTable, type Column } from '@/components/ui/organisms/DataTable'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { FormField } from '@/components/ui/molecules/FormField'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { ContentCard } from '@/layouts/ContentCard'
import { getApiError } from '@/lib/apiError'
import { CURRENCIES } from '@/lib/wallet'
import {
  openReceipt, useApproveAccountRequest, useCollectionAccounts, useRejectAccountRequest,
  useRemoveCollectionAccount, useReviewQueue, useReviewTenants, useSaveCollectionAccount,
} from '@/hooks/useAccountRequests'
import type { AccountRequest, CollectionAccount } from '@/api/accountRequests'

const STATUS_OPTIONS = [
  { value: 'pending_review', label: 'Pending review' },
  { value: 'provision_failed', label: 'Account not created' },
  { value: 'provisioning', label: 'Creating account' },
  { value: 'awaiting_payment', label: 'Awaiting payment' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'approved', label: 'Approved' },
]

const CURRENCY_OPTIONS = CURRENCIES.map(c => ({ value: c.value, label: `${c.value} — ${c.name}` }))

export function AccountRequests() {
  const [status, setStatus] = useState('pending_review')
  const [page, setPage] = useState(1)
  const { data, isLoading, isError, refetch } = useReviewQueue({ status, page })
  const approve = useApproveAccountRequest()
  const reject = useRejectAccountRequest()
  const [approving, setApproving] = useState<AccountRequest | null>(null)
  const [rejecting, setRejecting] = useState<AccountRequest | null>(null)
  const [reason, setReason] = useState('')
  const [receiptError, setReceiptError] = useState('')

  const columns: Column<AccountRequest>[] = [
    {
      key: 'user_email', header: 'Requester',
      render: r => (
        <div>
          <p className="text-sm text-foreground">{r.user_email}</p>
          <p className="text-xs text-muted-fg">{r.tenant_name}</p>
        </div>
      ),
    },
    {
      key: 'total_fee', header: 'Payment',
      render: r => (
        <div className="whitespace-nowrap">
          <p className="font-mono text-sm font-semibold text-foreground">{Number(r.total_fee).toFixed(2)} {r.currency}</p>
          <p className="font-mono text-xs text-muted-fg">{r.reference}</p>
        </div>
      ),
    },
    {
      key: 'id', header: '',
      render: r => (
        <div className="flex justify-end gap-2">
          {r.receipt_filename && (
            <Button
              size="sm" variant="outline"
              onClick={() => { setReceiptError(''); openReceipt(r.id).catch(() => setReceiptError(`Could not open the receipt for ${r.reference}.`)) }}
            >
              Receipt
            </Button>
          )}
          {(r.status === 'pending_review' || r.status === 'provision_failed') && (
            <>
              <Button size="sm" variant="outline" onClick={() => { reject.reset(); setReason(''); setRejecting(r) }}>Reject</Button>
              <Button size="sm" onClick={() => { approve.reset(); setApproving(r) }}>
                {r.status === 'provision_failed' ? 'Retry' : 'Approve'}
              </Button>
            </>
          )}
          {/* A request stuck here can be retried after a few minutes */}
          {r.status === 'provisioning' && (
            <Button size="sm" variant="outline" onClick={() => { approve.reset(); setApproving(r) }}>Retry</Button>
          )}
        </div>
      ),
    },
  ]

  const totalPages = data?.meta.totalPages ?? 0

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Account requests"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Account requests' }]}
        description="Verify fee payments before accounts are opened."
        actions={<Select options={STATUS_OPTIONS} value={status} onValueChange={v => { setStatus(v); setPage(1) }} />}
      />

      {receiptError && <p className="text-sm text-danger-fg">{receiptError}</p>}
      {isError
        ? <ErrorState onRetry={() => refetch()} />
        : <DataTable columns={columns} data={data?.data ?? []} loading={isLoading} getRowId={r => r.id} emptyTitle="Nothing to review" />}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="text-xs text-muted-fg">Page {page} of {totalPages}</span>
          <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <CollectionAccounts />

      <ConfirmDialog
        open={!!approving}
        onOpenChange={o => { if (!o) setApproving(null) }}
        title="Confirm payment received"
        description={approving
          ? `Check your bank statement for ${Number(approving.total_fee).toFixed(2)} ${approving.currency} with reference ${approving.reference}. A receipt alone can be faked. Approving opens the account.`
          : undefined}
        confirmLabel="Approve and open account"
        loading={approve.isPending}
        onConfirm={() => approving && approve.mutate(approving.id, { onSuccess: () => setApproving(null) })}
      >
        {approve.isError && <p className="text-sm text-danger-fg">{getApiError(approve.error)}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={o => { if (!o) setRejecting(null) }}
        title="Reject payment"
        description="The requester sees this reason and can upload a new receipt."
        confirmLabel="Reject"
        variant="danger"
        loading={reject.isPending}
        disabled={reason.trim().length < 3}
        onConfirm={() => rejecting && reject.mutate({ id: rejecting.id, reason: reason.trim() }, { onSuccess: () => setRejecting(null) })}
      >
        <FormField label="Reason" htmlFor="reject-reason" required>
          <Textarea id="reject-reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} />
        </FormField>
        {reject.isError && <p className="mt-2 text-sm text-danger-fg">{getApiError(reject.error)}</p>}
      </ConfirmDialog>
    </div>
  )
}

// ─── Where each client's users pay ────────────────────────────────────────────

const bankSchema = z.object({
  currency:      z.string().min(1, 'Required'),
  accountName:   z.string().trim().min(1, 'Required').max(128),
  bankName:      z.string().trim().min(1, 'Required').max(128),
  accountNumber: z.string().trim().min(1, 'Required').max(64),
  routingCode:   z.string().trim().max(64),
  instructions:  z.string().trim().max(1000),
})

type BankForm = z.infer<typeof bankSchema>

const EMPTY: BankForm = { currency: '', accountName: '', bankName: '', accountNumber: '', routingCode: '', instructions: '' }

function CollectionAccounts() {
  const { data: tenants } = useReviewTenants()
  const [picked, setPicked] = useState('')
  const tenantId = picked || tenants?.[0]?.id || ''
  const { data, isLoading } = useCollectionAccounts(tenantId)
  const save = useSaveCollectionAccount(tenantId)
  const remove = useRemoveCollectionAccount(tenantId)
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<BankForm>({
    resolver: zodResolver(bankSchema),
    defaultValues: EMPTY,
  })
  const currency = watch('currency')

  const columns: Column<CollectionAccount>[] = [
    { key: 'currency', header: 'Currency', render: a => <span className="font-mono text-xs font-bold">{a.currency}</span> },
    { key: 'account_name', header: 'Account name' },
    { key: 'bank_name', header: 'Bank' },
    { key: 'account_number', header: 'Account number' },
    {
      key: 'id', header: '',
      render: a => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm" variant="outline"
            onClick={() => reset({
              currency: a.currency, accountName: a.account_name, bankName: a.bank_name, accountNumber: a.account_number,
              routingCode: a.routing_code ?? '', instructions: a.instructions ?? '',
            })}
          >
            Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => remove.mutate(a.id)} disabled={remove.isPending}>Remove</Button>
        </div>
      ),
    },
  ]

  const fields = [
    ['accountName', 'Account name'],
    ['bankName', 'Bank'],
    ['accountNumber', 'Account number'],
    ['routingCode', 'Routing / SWIFT code'],
    ['instructions', 'Instructions'],
  ] as const

  return (
    <ContentCard>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Fee collection bank accounts</h3>
            <p className="text-xs text-muted-fg">Users of the client are told to pay here. One per currency; fees cannot be collected without it.</p>
          </div>
          {(tenants?.length ?? 0) > 1 && (
            <Select
              options={tenants!.map(t => ({ value: t.id, label: t.name }))}
              value={tenantId}
              onValueChange={v => { setPicked(v); reset(EMPTY) }}
            />
          )}
        </div>

        <DataTable columns={columns} data={data ?? []} loading={isLoading} getRowId={a => a.id} emptyTitle="No bank accounts yet" />

        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          onSubmit={handleSubmit(values => save.mutate(values, { onSuccess: () => reset(EMPTY) }))}
        >
          <FormField label="Currency" htmlFor="bank-currency" error={errors.currency?.message} required>
            <Select
              options={CURRENCY_OPTIONS}
              value={currency}
              onValueChange={v => { if (v) setValue('currency', v, { shouldValidate: true }) }}
              placeholder="Select currency…"
            />
          </FormField>
          {fields.map(([name, label]) => (
            <FormField key={name} label={label} htmlFor={`bank-${name}`} error={errors[name]?.message} required={name !== 'routingCode' && name !== 'instructions'}>
              <Input id={`bank-${name}`} {...register(name)} />
            </FormField>
          ))}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3">
            <Button type="submit" size="sm" loading={save.isPending} disabled={!tenantId}>Save bank account</Button>
            {(save.isError || remove.isError) && (
              <p className="text-sm text-danger-fg">{getApiError(save.error ?? remove.error)}</p>
            )}
          </div>
        </form>
      </div>
    </ContentCard>
  )
}

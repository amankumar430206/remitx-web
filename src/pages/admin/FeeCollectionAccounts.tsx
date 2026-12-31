import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { DataTable, type Column } from '@/components/ui/organisms/DataTable'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { FormField } from '@/components/ui/molecules/FormField'
import { ContentCard } from '@/layouts/ContentCard'
import { getApiError } from '@/lib/apiError'
import { CURRENCIES } from '@/lib/wallet'
import {
  useCollectionAccounts,
  useRemoveCollectionAccount,
  useReviewTenants,
  useSaveCollectionAccount,
} from '@/hooks/useAccountRequests'
import type { CollectionAccount } from '@/api/accountRequests'

const CURRENCY_OPTIONS = CURRENCIES.map(c => ({ value: c.value, label: `${c.value} — ${c.name}` }))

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

export function FeeCollectionAccounts() {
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
    { key: 'routing_code', header: 'Routing / SWIFT', className: 'max-md:hidden', headerClassName: 'max-md:hidden', render: a => <span className="text-xs text-muted-fg">{a.routing_code ?? '—'}</span> },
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
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Fee collection bank accounts"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Fee collection' }]}
        description="Bank accounts where clients' users pay account opening fees. One per currency per client."
        actions={
          (tenants?.length ?? 0) > 1 ? (
            <Select
              options={tenants!.map(t => ({ value: t.id, label: t.name }))}
              value={tenantId}
              onValueChange={v => { setPicked(v); reset(EMPTY) }}
            />
          ) : undefined
        }
      />

      <ContentCard padding="none">
        <DataTable columns={columns} data={data ?? []} loading={isLoading} getRowId={a => a.id} emptyTitle="No bank accounts configured" emptyDescription="Add a bank account below so users know where to pay." />
      </ContentCard>

      <ContentCard>
        <h3 className="mb-4 text-sm font-semibold text-foreground">
          {currency ? `${data?.find(a => a.currency === currency) ? 'Update' : 'Add'} bank account` : 'Add bank account'}
        </h3>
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
            <Button type="button" size="sm" variant="outline" onClick={() => reset(EMPTY)}>Clear form</Button>
            {(save.isError || remove.isError) && (
              <p className="text-sm text-danger-fg">{getApiError(save.error ?? remove.error)}</p>
            )}
          </div>
        </form>
      </ContentCard>
    </div>
  )
}

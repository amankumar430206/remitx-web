import { useState } from 'react'
import Big from 'big.js'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useQueryClient, useMutation, useQuery } from '@tanstack/react-query'
import { PageHeader, LoadingState, ErrorState, ConfirmDialog, FormField, StatStrip, DataTable, StatusBadge, AmountDisplay } from '@/components/ui/index'
import { Button } from '@/components/ui/atoms/Button'
import { Select } from '@/components/ui/atoms/Select'
import { Input } from '@/components/ui/atoms/Input'
import { SmartFilterBar, type ActiveFilterChip } from '@/components/ui/organisms/SmartFilterBar'
import { DateRangePickerButton } from '@/components/ui/molecules/DateRangePicker'
import { useAccounts } from '@/hooks/useAccounts'
import { useFxRatesList } from '@/hooks/useFxRates'
import { cn, toLocalDateStr } from '@/lib/utils'
import { CURRENCIES, cardColor, formatAmount, getWalletTotal, maskNumber } from '@/lib/wallet'
import { usePermissions } from '@/hooks/usePermissions'
import accountsApi, { type Account } from '@/api/accounts'
import type { FxRate } from '@/api/fx'

const BALANCE_OPTIONS = [
  { value: '', label: 'Any balance' },
  { value: 'funded', label: 'With balance' },
  { value: 'zero', label: 'Zero balance' },
]

const EMPTY_FILTERS = { currency: '', status: '', balance: '', min: '', max: '', from: null as Date | null, to: null as Date | null }

const isNumber = (v: string) => /^-?\d+(\.\d+)?$/.test(v)
const titleCase = (v: string) => v.charAt(0).toUpperCase() + v.slice(1)
const formatDate = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// The API returns every account at once, so filtering happens here
function filterAccounts(accounts: Account[], search: string, f: typeof EMPTY_FILTERS) {
  const term = search.trim().toLowerCase()
  return accounts.filter(a => {
    const haystack = [a.label, a.currency, a.account_number, a.provider_account_id].join(' ').toLowerCase()
    const balance = new Big(a.balance)
    const opened = toLocalDateStr(new Date(a.created_at))
    return (!term || haystack.includes(term))
      && (!f.currency || a.currency === f.currency)
      && (!f.status || a.status === f.status)
      && (f.balance !== 'funded' || !balance.eq(0))
      && (f.balance !== 'zero' || balance.eq(0))
      && (!isNumber(f.min) || balance.gte(f.min))
      && (!isNumber(f.max) || balance.lte(f.max))
      && (!f.from || opened >= toLocalDateStr(f.from))
      && (!f.to || opened <= toLocalDateStr(f.to))
  })
}

function AccountsTable({ accounts }: { accounts: Account[] }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const set = (patch: Partial<typeof EMPTY_FILTERS>) => setFilters(f => ({ ...f, ...patch }))
  const clearAll = () => { setSearch(''); setFilters(EMPTY_FILTERS) }

  const currencies = [...new Set(accounts.map(a => a.currency))]
  const statuses = [...new Set(accounts.map(a => a.status))]
  const rows = filterAccounts(accounts, search, filters)
  const { currency, status, balance, min, max, from, to } = filters

  const activeChips = [
    search && { key: 'search', label: `"${search}"`, onRemove: () => setSearch('') },
    currency && { key: 'currency', label: currency, onRemove: () => set({ currency: '' }) },
    status && { key: 'status', label: titleCase(status), onRemove: () => set({ status: '' }) },
    balance && { key: 'balance', label: BALANCE_OPTIONS.find(o => o.value === balance)!.label, onRemove: () => set({ balance: '' }) },
    min && { key: 'min', label: `Balance from ${min}`, onRemove: () => set({ min: '' }) },
    max && { key: 'max', label: `Balance up to ${max}`, onRemove: () => set({ max: '' }) },
    from && { key: 'opened', label: `Opened ${formatDate(from)}${to ? ` – ${formatDate(to)}` : ' onwards'}`, onRemove: () => set({ from: null, to: null }) },
  ].filter(Boolean) as ActiveFilterChip[]

  return (
    <div className="flex flex-col gap-4">
      <SmartFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search accounts…"
        statusChips={[
          { label: 'All', value: '', variant: 'none' },
          ...currencies.map(c => ({ label: c, value: c, variant: 'default' as const })),
        ]}
        activeStatus={currency}
        onStatusChange={v => set({ currency: v })}
        activeAdvancedCount={[status, balance, min, max, from].filter(Boolean).length}
        advancedFilters={
          <>
            {statuses.length > 1 && (
              <FormField label="Status" className="w-40">
                <Select
                  options={[{ value: '', label: 'Any status' }, ...statuses.map(v => ({ value: v, label: titleCase(v) }))]}
                  value={status}
                  onValueChange={v => set({ status: v })}
                />
              </FormField>
            )}
            <FormField label="Balance" className="w-40">
              <Select options={BALANCE_OPTIONS} value={balance} onValueChange={v => set({ balance: v })} />
            </FormField>
            <FormField label="Balance from" htmlFor="balance-min" className="w-32">
              <Input id="balance-min" inputMode="decimal" placeholder="0.00" value={min} onChange={e => set({ min: e.target.value })} />
            </FormField>
            <FormField label="Balance up to" htmlFor="balance-max" className="w-32">
              <Input id="balance-max" inputMode="decimal" placeholder="Any" value={max} onChange={e => set({ max: e.target.value })} />
            </FormField>
            <FormField label="Opened">
              <DateRangePickerButton
                key={from ? 'set' : 'unset'}
                selectMode="range"
                showShortcuts
                initialStartDate={from}
                initialEndDate={to}
                maxDate={new Date()}
                onChange={r => { if (r.startDate) set({ from: r.startDate, to: r.endDate }) }}
                placeholder="Any date"
              />
            </FormField>
          </>
        }
        activeChips={activeChips}
        onClearAll={clearAll}
      />

      <DataTable
        className="bg-surface"
        columns={[
          {
            key: 'account', header: 'Account',
            render: a => (
              <div className="flex items-center gap-3">
                <span className={cn('flex h-9 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-bold text-white', cardColor(a.currency))}>
                  {a.currency}
                </span>
                <Link
                  to={`/accounts/${a.id}`}
                  onClick={e => e.stopPropagation()}
                  className="whitespace-nowrap font-semibold text-foreground hover:text-primary"
                >
                  {a.label || `${a.currency} account`}
                </Link>
              </div>
            ),
          },
          {
            key: 'number', header: 'Account number', className: 'max-md:hidden', headerClassName: 'max-md:hidden',
            render: a => {
              const reference = a.provider_account_id || a.account_number
              return <span className="whitespace-nowrap text-muted-fg">{reference ? maskNumber(reference) : '—'}</span>
            },
          },
          {
            key: 'balance', header: 'Balance', className: 'whitespace-nowrap text-right', headerClassName: 'text-right',
            render: a => <AmountDisplay amount={a.balance} currency={a.currency} size="sm" />,
          },
          { key: 'status', header: 'Status', className: 'max-md:hidden', headerClassName: 'max-md:hidden', render: a => <StatusBadge status={a.status} /> },
          {
            key: 'opened', header: 'Opened', className: 'max-md:hidden', headerClassName: 'max-md:hidden',
            render: a => <span className="whitespace-nowrap text-muted-fg">{formatDate(new Date(a.created_at))}</span>,
          },
        ]}
        data={rows}
        getRowId={a => a.id}
        onRowClick={a => navigate(`/accounts/${a.id}`)}
        emptyTitle="No matching accounts"
        emptyDescription="Try changing or clearing the filters."
      />
    </div>
  )
}

function AccountsOverview({ accounts, rates }: { accounts: Account[]; rates: FxRate[] }) {
  const total = getWalletTotal(accounts, rates)

  return (
    <>
      <StatStrip
        items={[
          {
            label: total?.estimated ? 'Est. total' : 'Total balance',
            value: total ? `${formatAmount(total.amount)} ${total.currency}` : '—',
          },
          { label: accounts.length === 1 ? 'Account' : 'Accounts', value: accounts.length },
          { label: 'Active', value: accounts.filter(a => a.status === 'active').length },
          { label: 'Currencies', value: new Set(accounts.map(a => a.currency)).size },
        ]}
      />
      <AccountsTable accounts={accounts} />
    </>
  )
}

function formatFeeValue(feeAmount: string, configured: boolean): string {
  if (!configured) return 'Free'
  const n = parseFloat(feeAmount)
  return n === 0 ? 'Free' : n.toFixed(2)
}

export function AccountList() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: accounts = [], isLoading, isError, isFetching } = useAccounts()
  const { rates } = useFxRatesList()
  const { data: feePreviewData } = useQuery({
    queryKey: ['accounts', 'fee-preview'],
    queryFn: () => accountsApi.feePreview().then(r => r.data.data),
  })
  const { has } = usePermissions()
  // `?new` (optionally `?new=GBP`) opens the dialog directly, e.g. from the dashboard wallet
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('new')
  const [createOpen, setCreateOpen] = useState(() => requested !== null && has('accounts:create'))
  const [currency, setCurrency] = useState(() => CURRENCIES.find(c => c.value === requested)?.value ?? '')
  const [label, setLabel]       = useState('')

  const existingCurrencies = new Set(accounts.map(a => a.currency))
  const duplicateAccount   = currency ? accounts.find(a => a.currency === currency) ?? null : null

  const currencyOptions = CURRENCIES.map(c => ({
    value: c.value,
    label: `${c.value} — ${c.name}${existingCurrencies.has(c.value) ? ' — already exists' : ''}`,
  }))

  const defaultLabel = currency ? `My ${currency} Account` : ''

  const closeCreate = () => {
    setCreateOpen(false); setCurrency(''); setLabel('')
    if (requested !== null) setSearchParams({}, { replace: true })
  }

  const createMutation = useMutation({
    mutationFn: () => accountsApi.create({ currency, label: label.trim() || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
      closeCreate()
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Accounts"
        breadcrumbs={[{ label: 'Accounts' }]}
        description="Multi-currency accounts and ledger balances."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['accounts'] })}
              disabled={isFetching}
            >
              <svg className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {isFetching ? 'Refreshing…' : 'Refresh'}
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New account
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState onRetry={() => queryClient.invalidateQueries({ queryKey: ['accounts'] })} />
      ) : accounts.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-subtle">
            <svg className="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">No accounts yet</p>
            <p className="mt-1 text-sm text-muted-fg">Provision your first currency account to start transacting.</p>
          </div>
          <Button size="sm" onClick={() => setCreateOpen(true)}>Create first account</Button>
        </div>
      ) : (
        <AccountsOverview accounts={accounts} rates={rates} />
      )}

      <ConfirmDialog
        open={createOpen}
        onOpenChange={open => { if (!open) closeCreate(); else setCreateOpen(true) }}
        title="Open a new account"
        description="Provision a multi-currency ledger account. Funds are held in your RemitX wallet."
        confirmLabel="Open account"
        onConfirm={() => currency && createMutation.mutate()}
        loading={createMutation.isPending}
        disabled={!currency || !!duplicateAccount}
      >
        <div className="flex flex-col gap-4">
          {/* Currency */}
          <FormField label="Currency" htmlFor="new-currency" required>
            <Select
              id="new-currency"
              options={currencyOptions}
              value={currency}
              onValueChange={v => { setCurrency(v); setLabel('') }}
              placeholder="Select currency…"
            />
          </FormField>

          {/* Duplicate warning */}
          {duplicateAccount && (
            <div className="flex items-start gap-2.5 rounded-lg border border-warning-fg/40 bg-warning-fg/10 px-3 py-2.5 text-sm text-warning-fg">
              <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="font-medium">You already have a {currency} account.</p>
                <button
                  type="button"
                  className="mt-0.5 text-xs underline underline-offset-2 hover:opacity-80"
                  onClick={() => { closeCreate(); navigate(`/accounts/${duplicateAccount.id}`) }}
                >
                  View existing account →
                </button>
              </div>
            </div>
          )}

          {/* Label — only shown when no duplicate */}
          {!duplicateAccount && (
            <FormField
              label="Account label"
              htmlFor="new-label"
              hint={currency ? `Default: "${defaultLabel}"` : undefined}
            >
              <Input
                id="new-label"
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder={defaultLabel || 'e.g. Operations USD'}
                maxLength={128}
              />
            </FormField>
          )}

          {/* Fees breakdown */}
          <div className="rounded-lg border border-border bg-surface/60 overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-surface">
              <svg className="h-3.5 w-3.5 text-muted-fg shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
              </svg>
              <span className="text-xs font-semibold text-foreground">Fees &amp; charges</span>
            </div>
            <div className="divide-y divide-border">
              {[
                {
                  label: 'Account opening',
                  value: feePreviewData
                    ? formatFeeValue(feePreviewData.account_activation.feeAmount, feePreviewData.account_activation.configured)
                    : '—',
                },
                {
                  label: 'IBAN / wallet creation',
                  value: feePreviewData
                    ? formatFeeValue(feePreviewData.iban_creation.feeAmount, feePreviewData.iban_creation.configured)
                    : '—',
                },
                { label: 'Monthly maintenance', value: 'Free' },
                { label: 'Incoming transfers',  value: 'Free' },
                { label: 'Outgoing transfers',  value: 'Platform rate' },
                { label: 'FX conversion',       value: 'Spread applies' },
              ].map(({ label: fl, value }) => (
                <div key={fl} className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs text-muted-fg">{fl}</span>
                  <span className={`text-xs font-semibold ${value === 'Free' ? 'text-success-fg' : value === '—' ? 'text-muted-fg' : 'text-foreground'}`}>
                    {value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  )
}

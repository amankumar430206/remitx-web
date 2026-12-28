import { useState } from 'react'
import { Link } from 'react-router-dom'
import { format, subDays } from 'date-fns'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
import { formatAmount } from '@/lib/wallet'
import { STATEMENT_FORMATS, downloadStatementFile, type StatementFormat } from '@/lib/statement'
import { useAccount } from '@/hooks/useAccounts'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { Drawer } from '@/components/ui/molecules/Drawer'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { FormField } from '@/components/ui/molecules/FormField'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import type { Account } from '@/api/accounts'

const accountName = (a: Account) => a.label || `${a.currency} account`

const ITEM_CLASS =
  'flex cursor-pointer select-none items-center rounded-md px-3 py-2 text-sm text-foreground outline-none data-[highlighted]:bg-surface-raised'

export function AccountActionsMenu({ account, onView, onRecent, onExport }: {
  account: Account
  onView: () => void
  onRecent: () => void
  onExport: () => void
}) {
  return (
    // Menu events bubble through React to the table row, which would open the account
    <div className="flex justify-end" onClick={e => e.stopPropagation()}>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          aria-label={`Actions for ${accountName(account)}`}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-fg transition-colors hover:bg-surface-raised hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary data-[state=open]:bg-surface-raised"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" />
            <circle cx="12" cy="12" r="1.8" />
            <circle cx="19" cy="12" r="1.8" />
          </svg>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-48 rounded-lg border border-border bg-surface p-1 shadow-xl">
            <DropdownMenu.Item className={ITEM_CLASS} onSelect={onView}>View</DropdownMenu.Item>
            <DropdownMenu.Item className={ITEM_CLASS} onSelect={onRecent}>Recent transactions</DropdownMenu.Item>
            <DropdownMenu.Item className={ITEM_CLASS} onSelect={onExport}>Export</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}

export function RecentTransactionsDrawer({ account, onClose }: { account: Account | null; onClose: () => void }) {
  const { data, isLoading, isError, refetch } = useAccount(account?.id ?? '')
  const entries = data?.recentEntries ?? []

  return (
    <Drawer open={!!account} onClose={onClose} title="Recent transactions" width="w-96 max-w-full">
      {account && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-fg">
            {accountName(account)}, {account.currency} {formatAmount(account.balance)}
          </p>

          {isLoading ? (
            <LoadingState />
          ) : isError ? (
            <ErrorState onRetry={() => refetch()} />
          ) : entries.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-fg">
              No transactions on this account yet.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {entries.map(entry => (
                <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{entry.description}</p>
                    <p className="mt-0.5 text-xs text-muted-fg">{format(new Date(entry.created_at), 'd MMM yyyy, HH:mm')}</p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className={cn('text-sm font-semibold', entry.entry_type === 'credit' ? 'text-success-fg' : 'text-foreground')}>
                      {entry.entry_type === 'credit' ? '+' : '−'}{formatAmount(entry.amount)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-fg">{formatAmount(entry.balance_after)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <Link to={`/accounts/${account.id}`} className="text-sm font-medium text-primary hover:underline">
            View full ledger
          </Link>
        </div>
      )}
    </Drawer>
  )
}

const today = () => format(new Date(), 'yyyy-MM-dd')

/** Mount it only while exporting, so each export starts from the last 30 days */
export function ExportStatementDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const [from, setFrom] = useState(() => format(subDays(new Date(), 30), 'yyyy-MM-dd'))
  const [to, setTo] = useState(today)
  const [fileFormat, setFileFormat] = useState('csv')
  const [exporting, setExporting] = useState(false)
  const [failed, setFailed] = useState(false)
  const validRange = !!from && !!to && from <= to

  const handleExport = async () => {
    setExporting(true)
    setFailed(false)
    try {
      await downloadStatementFile(account.id, from, to, fileFormat as StatementFormat)
      onClose()
    } catch {
      setFailed(true)
      setExporting(false)
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={open => { if (!open) onClose() }}
      title="Export statement"
      description={`${accountName(account)} (${account.currency})`}
      confirmLabel="Download"
      onConfirm={handleExport}
      loading={exporting}
      disabled={!validRange}
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="From" htmlFor="export-from">
            <Input id="export-from" type="date" value={from} max={to || today()} onChange={e => setFrom(e.target.value)} />
          </FormField>
          <FormField label="To" htmlFor="export-to">
            <Input id="export-to" type="date" value={to} min={from} max={today()} onChange={e => setTo(e.target.value)} />
          </FormField>
        </div>
        <FormField label="Format">
          <Select options={STATEMENT_FORMATS} value={fileFormat} onValueChange={setFileFormat} />
        </FormField>
        {!validRange && <p className="text-xs text-muted-fg">Choose a start date on or before the end date.</p>}
        {failed && <p role="alert" className="text-sm text-danger-fg">The statement could not be downloaded. Try again.</p>}
      </div>
    </ConfirmDialog>
  )
}

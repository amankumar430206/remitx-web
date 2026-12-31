import Big from 'big.js'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { CURRENCIES, cardColor, formatAmount, maskNumber } from '@/lib/wallet'
import { Button } from '@/components/ui/atoms/Button'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import type { Account } from '@/api/accounts'

export interface WalletProps {
  accounts?: Account[]
  loading?: boolean
  /** The accounts request failed and there is nothing cached to show */
  error?: boolean
  onRetry?: () => void
  /** Whether the signed-in user holds `accounts:create` */
  canCreate?: boolean
  /** On the Accounts page: active accounts only, one stack per currency, and no link to itself */
  onAccountsPage?: boolean
}

const MAX_CARDS = 4
// Several accounts in one currency show as one stack with their total, which opens them in the list
function WalletCard({ accounts, stacked }: { accounts: Account[]; stacked: boolean }) {
  const [account] = accounts
  const count = accounts.length
  const balance = accounts.reduce((sum, a) => sum.plus(a.balance), new Big(0)).toFixed()
  return (
    <Link
      to={count > 1 ? `/accounts?currency=${account.currency}` : `/accounts/${account.id}`}
      aria-label={count > 1
        ? `${count} ${account.currency} accounts, total balance ${formatAmount(balance)}`
        : `${account.currency} account, balance ${formatAmount(balance)}`}
      className={cn(
        'relative flex h-36 min-w-0 shrink-0 items-start justify-between gap-3 rounded-xl bg-gradient-to-br p-4 text-white shadow-lg ring-1 ring-inset ring-white/15',
        'transition-transform duration-200 hover:-translate-y-2 focus:outline-none focus-visible:-translate-y-2 focus-visible:ring-2 focus-visible:ring-white',
        'md:max-w-[280px] md:flex-1 md:flex-col md:justify-start md:gap-2.5',
        // Phones: cards overlap vertically, each showing only its top strip
        stacked && 'max-md:-mt-[5.25rem]',
        cardColor(account.currency),
      )}
    >
      {/* The edges of the cards behind */}
      {count > 1 && (
        <span aria-hidden="true" className={cn('absolute inset-x-2 -top-1.5 h-1.5 rounded-t-xl bg-gradient-to-br opacity-70', cardColor(account.currency))} />
      )}
      {count > 2 && (
        <span aria-hidden="true" className={cn('absolute inset-x-4 -top-3 h-1.5 rounded-t-xl bg-gradient-to-br opacity-40', cardColor(account.currency))} />
      )}
      <span className="flex min-w-0 items-center gap-2 md:w-full md:flex-wrap md:justify-between md:gap-y-0">
        <span className="text-sm font-bold tracking-wide">{account.currency}</span>
        {count > 1 ? (
          <span className="truncate rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold">{count} accounts</span>
        ) : account.status !== 'active' ? (
          <span className="truncate rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-semibold capitalize">{account.status}</span>
        ) : account.account_number ? (
          <span className="truncate text-xs text-white/70">{maskNumber(account.account_number)}</span>
        ) : null}
      </span>
      {/* Side by side on desktop the cards get narrow, so the balance scales with the card's width */}
      <span className="min-w-0 md:w-full md:[container-type:inline-size]">
        <span className="block truncate text-lg font-semibold leading-5 tabular-nums md:text-[clamp(0.75rem,16cqw,1.25rem)] md:leading-7">
          {formatAmount(balance)}
        </span>
      </span>
    </Link>
  )
}

// Empty slot after the account cards. Opaque, so it can sit on top of the phone stack
function NewAccountCard() {
  return (
    <Link
      to="/accounts?new"
      className="flex h-36 min-w-0 shrink-0 items-start justify-center rounded-xl border border-dashed border-border-strong bg-surface-overlay pt-5 text-sm font-medium text-muted-fg transition hover:-translate-y-2 hover:border-primary hover:text-foreground focus:outline-none focus-visible:-translate-y-2 focus-visible:ring-2 focus-visible:ring-primary max-md:-mt-[5.25rem] md:max-w-[280px] md:flex-1 md:pt-8"
    >
      <span className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-white">
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </span>
        New account
      </span>
    </Link>
  )
}

// First run: the currencies on offer, drawn as not-yet-opened cards (dashed edge, no amounts)
function CurrencyCard({ currency, name, index, canCreate }: { currency: string; name: string; index: number; canCreate: boolean }) {
  const className = cn(
    'group flex h-36 min-w-0 shrink-0 items-start rounded-xl bg-gradient-to-br p-1.5 text-white shadow-lg md:flex-1',
    index > 0 && 'max-md:-mt-[5.25rem]',
    // Phones: three cards are enough to set the scene without pushing the action off screen
    index > 2 && 'max-md:hidden',
    cardColor(currency),
  )
  const face = (
    <span className="flex h-full w-full min-w-0 items-start justify-between gap-2 rounded-lg border border-dashed border-white/35 px-2.5 py-2 md:flex-col md:justify-start md:gap-0.5">
      <span className="flex items-center justify-between gap-2 md:w-full">
        <span className="text-sm font-bold tracking-wide">{currency}</span>
        {canCreate && (
          <span className="hidden h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors group-hover:bg-white/30 md:flex">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </span>
        )}
      </span>
      <span className="truncate text-xs text-white/75 md:max-w-full">{name}</span>
    </span>
  )

  if (!canCreate) return <div className={className}>{face}</div>

  return (
    <Link
      to={`/accounts?new=${currency}`}
      aria-label={`Open ${currency} account`}
      className={cn(className, 'transition-transform duration-200 hover:-translate-y-2 focus:outline-none focus-visible:-translate-y-2 focus-visible:ring-2 focus-visible:ring-primary')}
    >
      {face}
    </Link>
  )
}

function EmptyWallet({ canCreate }: { canCreate: boolean }) {
  return (
    <section aria-label="Wallet" className="overflow-hidden rounded-2xl border border-border bg-surface-overlay pt-5 card-shadow">
      <div className="flex flex-col px-4 md:flex-row md:gap-3 md:px-5">
        {CURRENCIES.map((c, i) => (
          <CurrencyCard key={c.value} currency={c.value} name={c.name} index={i} canCreate={canCreate} />
        ))}
      </div>

      <div className="relative -mt-12 rounded-t-2xl border-t border-border bg-surface p-1.5 pb-0 card-shadow-md">
        <div className="flex flex-col items-start gap-4 rounded-t-xl border-t border-dashed border-border-strong px-3 pb-5 pt-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-foreground md:text-xl">
              {canCreate ? 'Open your first account' : 'No accounts yet'}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted-fg">
              {canCreate
                ? 'Hold balances in the currencies you work in and send payments from them. Pick a currency to start.'
                : 'Balances and payments start with a currency account. Ask your workspace administrator to open one.'}
            </p>
          </div>
          {canCreate && (
            <Link to="/accounts?new" className="w-full shrink-0 md:w-auto">
              <Button tabIndex={-1} className="w-full">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Open account
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

export function Wallet({ accounts, loading, error, onRetry, canCreate = false, onAccountsPage = false }: WalletProps) {
  if (error && !accounts) {
    return (
      <section aria-label="Wallet" className="rounded-2xl border border-border bg-surface card-shadow">
        <ErrorState title="Could not load your accounts" onRetry={onRetry} />
      </section>
    )
  }

  // No data yet (first fetch, or paused while offline) must not look like "no accounts"
  if (loading || !accounts) {
    return <div className="h-60 animate-pulse rounded-2xl border border-border bg-surface" />
  }

  if (accounts.length === 0) return <EmptyWallet canCreate={canCreate} />

  const list = accounts
  const active = list.filter(a => a.status === 'active')
  const groups = onAccountsPage
    ? [...new Set(active.map(a => a.currency))].map(c => active.filter(a => a.currency === c))
    : list.map(a => [a])
  const cards = groups.slice(0, MAX_CARDS)
  const currencyCount = new Set(list.map(a => a.currency)).size
  // One account per currency, so there is nothing to add once all are open
  const showNewCard = canCreate && CURRENCIES.some(c => !list.some(a => a.currency === c.value))

  return (
    <section
      aria-label="Wallet"
      className="overflow-hidden rounded-2xl border border-border bg-surface-overlay pt-5 card-shadow"
    >
      {/* Cards, tucked into the pocket below */}
      <div className="flex flex-col px-4 md:flex-row md:gap-3 md:px-5">
        {cards.map((group, i) => (
          <WalletCard key={group[0].id} accounts={group} stacked={i > 0} />
        ))}
        {showNewCard && <NewAccountCard />}
      </div>

      {/* Pocket. No combined total: balances in different currencies don't add up to one figure */}
      <div className={cn(
        'relative rounded-t-2xl border-t border-border bg-surface p-1.5 pb-0 card-shadow-md',
        // Only tuck under the cards when there are some
        (cards.length > 0 || showNewCard) && '-mt-12',
      )}>
        <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-t-xl border-t border-dashed border-border-strong px-3 py-3 md:px-4">
          <p className="text-sm font-semibold text-foreground">
            {list.length} account{list.length !== 1 ? 's' : ''} in {currencyCount} currenc{currencyCount !== 1 ? 'ies' : 'y'}
          </p>
          {!onAccountsPage && (
            <Link to="/accounts">
              <Button variant="outline" size="sm" tabIndex={-1}>
                {list.length > MAX_CARDS ? `View all ${list.length} accounts` : 'View accounts'}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

import Big from 'big.js'
import type { Account } from '@/api/accounts'
import type { FxRate } from '@/api/fx'

const BASE_CURRENCY = 'USD'

/** Currencies an account can be opened in */
export const CURRENCIES = [
  { value: 'USD', name: 'US Dollar' },
  { value: 'GBP', name: 'British Pound' },
  { value: 'EUR', name: 'Euro' },
  { value: 'AED', name: 'UAE Dirham' },
  { value: 'INR', name: 'Indian Rupee' },
]

const CARD_COLORS: Record<string, string> = {
  USD: 'from-blue-700 to-blue-900',
  GBP: 'from-violet-700 to-violet-900',
  EUR: 'from-indigo-700 to-indigo-900',
  AED: 'from-emerald-800 to-emerald-900',
  INR: 'from-orange-700 to-orange-900',
}

export const cardColor = (currency: string) => CARD_COLORS[currency] ?? 'from-slate-700 to-slate-800'

export const formatAmount = (value: string) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))

// Short internal references are shown whole; real account numbers and IBANs only by their last 4
export const maskNumber = (n: string) => (n.length <= 12 && /[^0-9]/.test(n) ? n : `•• ${n.slice(-4)}`)

/**
 * Sum of all balances in one currency. Mixed currencies are converted at mid-market
 * rates; returns null when a needed rate is missing, rather than a wrong total.
 */
export function getWalletTotal(accounts: Account[], rates: FxRate[]) {
  const currencies = new Set(accounts.map(a => a.currency))
  const currency = currencies.size === 1 ? accounts[0].currency : BASE_CURRENCY

  let total = new Big(0)
  for (const account of accounts) {
    const balance = new Big(account.balance)
    if (account.currency === currency || balance.eq(0)) {
      total = total.plus(balance)
      continue
    }
    const direct = rates.find(r => r.from === account.currency && r.to === currency)
    const inverse = rates.find(r => r.from === currency && r.to === account.currency)
    if (direct) total = total.plus(balance.times(direct.midRate))
    else if (inverse && Number(inverse.midRate) > 0) total = total.plus(balance.div(inverse.midRate))
    else return null
  }
  return { amount: total.toFixed(2), currency, estimated: currencies.size > 1 }
}

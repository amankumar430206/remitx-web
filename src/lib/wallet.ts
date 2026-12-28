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

import accountsApi from '@/api/accounts'

export type StatementFormat = 'csv' | 'pdf' | 'mt940'

export const STATEMENT_FORMATS = [
  { value: 'csv', label: 'CSV' },
  { value: 'pdf', label: 'PDF' },
  { value: 'mt940', label: 'MT940' },
]

/** Fetches an account statement for a `yyyy-MM-dd` range and saves it as a file */
export async function downloadStatementFile(accountId: string, from: string, to: string, format: StatementFormat) {
  const res = await accountsApi.downloadStatement(accountId, { from, to, format })
  const url = URL.createObjectURL(new Blob([res.data]))
  const link = document.createElement('a')
  link.href = url
  const today = new Date()
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  link.download = `statement-${accountId}-${dateStr}.${format}`
  link.click()
  URL.revokeObjectURL(url)
}

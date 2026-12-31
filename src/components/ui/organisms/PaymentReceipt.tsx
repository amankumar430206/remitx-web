import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/atoms/Button'
import { FileUpload } from '@/components/ui/organisms/FileUpload'
import paymentsApi from '@/api/payments'
import { getApiError } from '@/lib/apiError'
import { toast } from '@/stores/toastStore'

const ACCEPT = '.jpg,.jpeg,.png,.pdf'
const TYPES = ['image/jpeg', 'image/png', 'application/pdf']
const MAX_MB = 10

interface ReceiptPickerProps {
  file: File | null
  onChange: (file: File | null) => void
}

/** Chooses the optional receipt; nothing is uploaded until the payment exists. */
export function ReceiptPicker({ file, onChange }: ReceiptPickerProps) {
  const [error, setError] = useState('')

  const select = ([next]: File[]) => {
    if (!TYPES.includes(next.type)) return setError('Choose a JPG, PNG or PDF file.')
    setError('')
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">Receipt or invoice (optional)</p>
      {file ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-raised px-3 py-2.5">
          <p className="min-w-0 truncate text-sm font-medium text-foreground">{file.name}</p>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>Remove</Button>
        </div>
      ) : (
        <FileUpload accept={ACCEPT} maxSizeMB={MAX_MB} onFilesSelected={select} />
      )}
      {error && <p className="text-xs text-danger-fg">{error}</p>}
      <p className="text-xs text-muted-fg">Uploaded when you send the payment. It is not kept in drafts.</p>
    </div>
  )
}

// The window is opened first so the browser does not treat it as a popup
async function openReceipt(id: string) {
  const tab = window.open('', '_blank')
  try {
    const { data } = await paymentsApi.receipt(id)
    const url = URL.createObjectURL(data)
    if (tab) tab.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    tab?.close()
    toast.error(getApiError(err, 'Could not open the receipt.'))
  }
}

interface PaymentReceiptProps {
  paymentId: string
  filename?: string | null
  /** Only the sender can attach one */
  canAttach: boolean
}

/** The receipt line on a payment: view it, or attach one if there is none. */
export function PaymentReceipt({ paymentId, filename, canAttach }: PaymentReceiptProps) {
  const qc = useQueryClient()
  const upload = useMutation({
    mutationFn: (file: File) => paymentsApi.uploadReceipt(paymentId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payments'] }),
    onError: (err) => toast.error(getApiError(err, 'Could not upload the receipt.')),
  })

  if (!filename && !canAttach) return null

  return (
    <div className="flex flex-col gap-2 py-3">
      {filename ? (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm text-foreground">{filename}</p>
          <Button variant="outline" size="sm" onClick={() => void openReceipt(paymentId)}>View receipt</Button>
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-fg">Attach a receipt or invoice (optional). It cannot be replaced later.</p>
          <FileUpload accept={ACCEPT} maxSizeMB={MAX_MB} disabled={upload.isPending} onFilesSelected={([file]) => upload.mutate(file)} />
        </>
      )}
    </div>
  )
}

export function apiMessage(error: unknown, fallback: string) {
  return (error as { response?: { data?: { error?: { message?: string } } } } | null)?.response?.data?.error?.message ?? fallback
}

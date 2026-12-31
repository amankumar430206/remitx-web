const IS_DEV = import.meta.env.DEV

interface Props {
  onFill: () => void
  label?: string
}

export function DevFillButton({ onFill, label = 'Fill test data' }: Props) {
  if (!IS_DEV) return null

  return (
    <button
      type="button"
      onClick={onFill}
      className="fixed bottom-4 right-4 z-[9999] flex items-center gap-1.5 rounded-full border border-warning-fg/30 bg-warning-fg/10 px-3 py-1.5 text-[11px] font-bold text-warning-fg shadow-lg backdrop-blur-sm hover:bg-warning-fg/20 transition-colors"
    >
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
      </svg>
      {label}
    </button>
  )
}

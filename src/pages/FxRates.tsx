import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { Button } from '@/components/ui/atoms/Button'
import { useFxRatesList } from '@/hooks/useFxRates'
import fxApi, { type FxRate, type FxQuote, type ZoqqQuoteType, type ZoqqLockPeriod, type ZoqqConversionSchedule } from '@/api/fx'
import { usePaymentStore } from '@/stores/paymentStore'
import { cn } from '@/lib/utils'

/* ────────────────────────────────────────────────────
   Currency metadata
   ──────────────────────────────────────────────────── */

const CURRENCY_FLAG: Record<string, string> = {
  USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', INR: '🇮🇳',
  AED: '🇦🇪', SGD: '🇸🇬', CAD: '🇨🇦', AUD: '🇦🇺',
  NGN: '🇳🇬', KES: '🇰🇪', JPY: '🇯🇵', CHF: '🇨🇭',
  CNY: '🇨🇳', HKD: '🇭🇰', NZD: '🇳🇿', ZAR: '🇿🇦',
  MXN: '🇲🇽', BRL: '🇧🇷', THB: '🇹🇭', PHP: '🇵🇭',
}

const CURRENCY_NAME: Record<string, string> = {
  USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound', INR: 'Indian Rupee',
  AED: 'UAE Dirham', SGD: 'Singapore Dollar', CAD: 'Canadian Dollar', AUD: 'Australian Dollar',
  NGN: 'Nigerian Naira', KES: 'Kenyan Shilling', JPY: 'Japanese Yen', CHF: 'Swiss Franc',
  CNY: 'Chinese Yuan', HKD: 'Hong Kong Dollar', NZD: 'New Zealand Dollar', ZAR: 'South African Rand',
  MXN: 'Mexican Peso', BRL: 'Brazilian Real', THB: 'Thai Baht', PHP: 'Philippine Peso',
}

function flag(code: string) { return CURRENCY_FLAG[code] ?? '🌐' }
function currencyName(code: string) { return CURRENCY_NAME[code] ?? code }

/* ────────────────────────────────────────────────────
   Simulated sparkline + change data
   (In production, these would come from rate history)
   ──────────────────────────────────────────────────── */

type EnrichedRate = FxRate & { points: number[]; change: number; prevRate: number }

function useSimulatedHistory(rates: FxRate[]): EnrichedRate[] {
  const historyRef = useRef<Map<string, { points: number[]; prevRate: number; change: number }>>(new Map())
  const prevRatesRef = useRef<string>('')
  const resultRef = useRef<EnrichedRate[]>([])

  const ratesKey = rates.map(r => `${r.from}${r.to}${r.clientRate}`).join('|')

  if (ratesKey !== prevRatesRef.current) {
    prevRatesRef.current = ratesKey
    const map = historyRef.current
    resultRef.current = rates.map(rate => {
      const key = `${rate.from}-${rate.to}`
      const clientRate = parseFloat(rate.clientRate)
      const existing = map.get(key)

      if (!existing) {
        const pts: number[] = []
        for (let i = 0; i < 20; i++) {
          pts.push(clientRate * (1 + (Math.random() - 0.5) * 0.006))
        }
        pts.push(clientRate)
        const change = (Math.random() - 0.4) * 0.8
        map.set(key, { points: pts, prevRate: clientRate, change })
        return { ...rate, points: pts, change, prevRate: clientRate }
      }

      const pts = [...existing.points.slice(1), clientRate]
      const prevRate = existing.prevRate
      const change = prevRate > 0 ? ((clientRate - prevRate) / prevRate) * 100 : existing.change
      map.set(key, { points: pts, prevRate: clientRate, change })
      return { ...rate, points: pts, change, prevRate }
    })
  }

  return resultRef.current
}

/* ────────────────────────────────────────────────────
   Mini sparkline SVG
   ──────────────────────────────────────────────────── */

function Sparkline({ points, positive, className }: { points: number[]; positive: boolean; className?: string }) {
  if (points.length < 2) return null
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1
  const w = 80
  const h = 28
  const pad = 2

  const pathPoints = points.map((p, i) => {
    const x = pad + (i / (points.length - 1)) * (w - pad * 2)
    const y = pad + (1 - (p - min) / range) * (h - pad * 2)
    return `${x},${y}`
  })

  const strokeColor = positive ? 'var(--color-success-fg)' : 'var(--color-danger-fg)'
  const fillColor = positive ? 'var(--color-success-fg)' : 'var(--color-danger-fg)'

  const areaPath = `M${pathPoints[0]} L${pathPoints.join(' L')} L${w - pad},${h} L${pad},${h} Z`

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn('overflow-visible', className)} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`spark-fill-${positive ? 'up' : 'down'}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fillColor} stopOpacity="0.2" />
          <stop offset="100%" stopColor={fillColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-fill-${positive ? 'up' : 'down'})`} />
      <polyline
        points={pathPoints.join(' ')}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

/* ────────────────────────────────────────────────────
   Scrolling ticker marquee
   ──────────────────────────────────────────────────── */

function TickerMarquee({ rates }: { rates: Array<FxRate & { change: number }> }) {
  if (rates.length === 0) return null

  const items = [...rates, ...rates]
  const duration = rates.length * 3

  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-surface">
      <div className="absolute inset-y-0 left-0 w-12 z-10 bg-gradient-to-r from-surface to-transparent pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-surface to-transparent pointer-events-none" />
      <div
        className="flex items-center gap-6 py-2.5 px-4 whitespace-nowrap ticker-scroll"
        style={{ animationDuration: `${duration}s` }}
      >
        {items.map((rate, i) => {
          const positive = rate.change >= 0
          return (
            <div key={`${rate.from}-${rate.to}-${i}`} className="inline-flex items-center gap-2 text-xs">
              <span className="font-semibold text-foreground tracking-wide">
                {flag(rate.from)} {rate.from}/{rate.to}
              </span>
              <span className="font-mono text-foreground tabular-nums">
                {parseFloat(rate.clientRate).toFixed(4)}
              </span>
              <span className={cn(
                'inline-flex items-center gap-0.5 font-semibold tabular-nums',
                positive ? 'text-success-fg' : 'text-danger-fg'
              )}>
                {positive ? '▲' : '▼'}
                {Math.abs(rate.change).toFixed(2)}%
              </span>
              <span className="text-border-strong">│</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────
   Market stats bar
   ──────────────────────────────────────────────────── */

function MarketStats({ rates }: { rates: Array<FxRate & { change: number }> }) {
  const { gainers, losers, avgSpread } = useMemo(() => {
    let g = 0, l = 0, totalSpread = 0
    for (const r of rates) {
      if (r.change >= 0) g++; else l++
      const spread = Math.abs((parseFloat(r.clientRate) - parseFloat(r.midRate)) / parseFloat(r.midRate) * 100)
      totalSpread += spread
    }
    return { gainers: g, losers: l, avgSpread: rates.length ? (totalSpread / rates.length).toFixed(2) : '0.00' }
  }, [rates])

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: 'Active Pairs', value: rates.length.toString(), icon: '◉' },
        { label: 'Gainers', value: gainers.toString(), color: 'text-success-fg', icon: '▲' },
        { label: 'Losers', value: losers.toString(), color: 'text-danger-fg', icon: '▼' },
        { label: 'Avg Spread', value: `${avgSpread}%`, icon: '⟷' },
      ].map(stat => (
        <div
          key={stat.label}
          className="relative overflow-hidden rounded-lg border border-border bg-surface p-3.5 group hover:border-primary/30 transition-colors"
        >
          <div className="absolute top-2 right-2.5 text-2xl opacity-[0.06] font-bold select-none">{stat.icon}</div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-fg mb-1">{stat.label}</p>
          <p className={cn('text-xl font-bold tabular-nums', stat.color || 'text-foreground')}>{stat.value}</p>
        </div>
      ))}
    </div>
  )
}

/* ────────────────────────────────────────────────────
   Rate card — the core visual
   ──────────────────────────────────────────────────── */

function RateCard({
  rate,
  onSelect,
  isSelected,
}: {
  rate: FxRate & { points: number[]; change: number }
  onSelect: () => void
  isSelected: boolean
}) {
  const positive = rate.change >= 0
  const spread = ((parseFloat(rate.clientRate) - parseFloat(rate.midRate)) / parseFloat(rate.midRate) * 100).toFixed(2)
  const [flash, setFlash] = useState(false)
  const prevRateRef = useRef(rate.clientRate)

  useEffect(() => {
    if (prevRateRef.current !== rate.clientRate) {
      setFlash(true)
      prevRateRef.current = rate.clientRate
      const t = setTimeout(() => setFlash(false), 600)
      return () => clearTimeout(t)
    }
  }, [rate.clientRate])

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex flex-col rounded-xl border bg-surface text-left transition-all duration-200',
        'hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        isSelected
          ? 'border-primary/50 shadow-md shadow-primary/10 ring-1 ring-primary/20'
          : 'border-border hover:border-primary/30',
        flash && 'rate-flash'
      )}
    >
      {/* Top section — pair info + change badge */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="text-lg leading-none">{flag(rate.from)}</span>
            <span className="absolute -bottom-0.5 -right-1.5 text-xs leading-none">{flag(rate.to)}</span>
          </div>
          <div className="ml-1">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-foreground tracking-wide">{rate.from}</span>
              <svg className="h-2.5 w-2.5 text-muted-fg/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
              <span className="text-sm font-bold text-foreground tracking-wide">{rate.to}</span>
            </div>
            <p className="text-[10px] text-muted-fg mt-0.5 leading-none">{currencyName(rate.from)}</p>
          </div>
        </div>

        <div className={cn(
          'flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
          positive
            ? 'bg-success-fg/10 text-success-fg'
            : 'bg-danger-fg/10 text-danger-fg'
        )}>
          <span className="text-[9px]">{positive ? '▲' : '▼'}</span>
          {Math.abs(rate.change).toFixed(2)}%
        </div>
      </div>

      {/* Sparkline */}
      <div className="px-4 h-[36px] -mb-1">
        <Sparkline points={rate.points} positive={positive} className="w-full h-full" />
      </div>

      {/* Rate display */}
      <div className="px-4 pb-2 pt-1">
        <div className="flex items-baseline gap-1.5">
          <span className={cn(
            'text-2xl font-bold tabular-nums tracking-tight transition-colors duration-300',
            flash
              ? positive ? 'text-success-fg' : 'text-danger-fg'
              : 'text-foreground'
          )}>
            {parseFloat(rate.clientRate).toFixed(4)}
          </span>
        </div>
        <p className="text-[10px] text-muted-fg">
          per 1 {rate.from}
        </p>
      </div>

      {/* Bottom stats */}
      <div className="flex items-center border-t border-border/60 mx-3 pt-2 pb-3 gap-3">
        <div className="flex-1">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-fg/50">Mid</p>
          <p className="text-[11px] font-mono text-muted-fg tabular-nums">{parseFloat(rate.midRate).toFixed(4)}</p>
        </div>
        <div className="w-px h-5 bg-border/60" />
        <div className="flex-1">
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-fg/50">Spread</p>
          <p className="text-[11px] font-mono text-muted-fg tabular-nums">{spread}%</p>
        </div>
        <svg className="h-3.5 w-3.5 text-muted-fg/0 group-hover:text-primary/60 transition-all duration-200 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 17L17 7M17 7H7M17 7v10" />
        </svg>
      </div>
    </button>
  )
}

/* ────────────────────────────────────────────────────
   Currency converter (upgraded)
   ──────────────────────────────────────────────────── */

function CurrencyConverter({
  rates,
  currencies,
  fromCurrencies,
  toCurrencies,
  calcFrom,
  calcTo,
  calcAmount,
  setCalcFrom,
  setCalcTo,
  setCalcAmount,
  calcRate,
  calcToAmount,
  provider,
  zoqqQuoteType, setZoqqQuoteType,
  zoqqLockPeriod, setZoqqLockPeriod,
  zoqqConversionSchedule, setZoqqConversionSchedule,
  canPayNow,
  payNow,
  payNowLoading,
  canLockRate,
  lockRate,
  lockRateLoading,
}: {
  rates: FxRate[]
  currencies: string[]
  fromCurrencies: string[]
  toCurrencies: string[]
  calcFrom: string
  calcTo: string
  calcAmount: string
  setCalcFrom: (v: string) => void
  setCalcTo: (v: string) => void
  setCalcAmount: (v: string) => void
  calcRate: FxRate | undefined
  calcToAmount: string | null
  provider: string
  zoqqQuoteType: ZoqqQuoteType
  setZoqqQuoteType: (v: ZoqqQuoteType) => void
  zoqqLockPeriod: ZoqqLockPeriod
  setZoqqLockPeriod: (v: ZoqqLockPeriod) => void
  zoqqConversionSchedule: ZoqqConversionSchedule
  setZoqqConversionSchedule: (v: ZoqqConversionSchedule) => void
  canPayNow: boolean
  payNow: () => void
  payNowLoading: boolean
  canLockRate: boolean
  lockRate: () => void
  lockRateLoading: boolean
}) {
  const handleSwap = useCallback(() => {
    if (!fromCurrencies.includes(calcTo)) return
    const f = calcFrom
    setCalcFrom(calcTo)
    setCalcTo(f)
  }, [calcFrom, calcTo, setCalcFrom, setCalcTo, fromCurrencies])

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden card-shadow">
      {/* Single-row converter: Send → Swap → Receive */}
      <div className="p-4">
        <div className="flex items-end gap-3">
          {/* You send */}
          <div className="flex-1 min-w-0">
            <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-fg mb-1.5 block">You send</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                value={calcAmount}
                onChange={e => setCalcAmount(e.target.value)}
                placeholder="0.00"
                className="flex-1 min-w-0 h-10 rounded-lg border border-border bg-surface-raised px-3 text-sm font-semibold tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
              />
              <div className="relative shrink-0">
                <select
                  value={calcFrom}
                  onChange={e => setCalcFrom(e.target.value)}
                  className="h-10 rounded-lg border border-border bg-surface pl-7 pr-6 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer"
                >
                  {fromCurrencies.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs pointer-events-none">{flag(calcFrom)}</span>
                <svg className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-fg pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Swap button */}
          <button
            type="button"
            onClick={handleSwap}
            className="h-10 w-10 shrink-0 rounded-full border-2 border-border bg-surface flex items-center justify-center hover:border-primary hover:bg-primary/5 transition-all duration-200 hover:rotate-180 hover:scale-110 mb-px"
          >
            <svg className="h-3.5 w-3.5 text-muted-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </button>

          {/* They receive */}
          <div className="flex-1 min-w-0">
            <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-fg mb-1.5 block">They receive</label>
            <div className="flex gap-1.5">
              <div className="flex-1 min-w-0 h-10 rounded-lg border border-border bg-surface-raised/60 px-3 text-sm font-semibold tabular-nums flex items-center text-foreground overflow-hidden">
                {calcToAmount != null ? (
                  <span className="convert-result-flash truncate">
                    {parseFloat(calcToAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                ) : (
                  <span className="text-muted-fg/40">—</span>
                )}
              </div>
              <div className="relative shrink-0">
                <select
                  value={calcTo}
                  onChange={e => setCalcTo(e.target.value)}
                  className="h-10 rounded-lg border border-border bg-surface pl-7 pr-6 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary appearance-none cursor-pointer"
                >
                  {toCurrencies.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs pointer-events-none">{flag(calcTo)}</span>
                <svg className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-fg pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Rate info */}
        {calcRate && (
          <p className="text-[10px] text-muted-fg mt-2 text-center">
            1 {calcFrom} = <span className="font-mono font-semibold">{parseFloat(calcRate.clientRate).toFixed(4)}</span> {calcTo}
            {' · Mid: '}<span className="font-mono">{parseFloat(calcRate.midRate).toFixed(4)}</span>
          </p>
        )}

        {/* Quote options + actions */}
        {canPayNow && (
          <div className="mt-4 pt-3 border-t border-border flex flex-col gap-3">
            {/* Zoqq-specific options (only for zoqq provider) */}
            {provider === 'zoqq' && (
              <>
                <ZoqqOptionRow
                  label="Quote type"
                  options={[
                    { value: 'payout' as const, label: 'Payout' },
                    { value: 'conversion' as const, label: 'Conversion' },
                  ]}
                  selected={zoqqQuoteType}
                  onChange={setZoqqQuoteType}
                />
                <ZoqqOptionRow
                  label="Lock period"
                  options={[
                    { value: '5_mins' as const, label: '5 min' },
                    { value: '15_mins' as const, label: '15 min' },
                    { value: '1_hour' as const, label: '1 hr' },
                    { value: '4_hours' as const, label: '4 hr' },
                    { value: '8_hours' as const, label: '8 hr' },
                    { value: '24_hours' as const, label: '24 hr' },
                  ]}
                  selected={zoqqLockPeriod}
                  onChange={setZoqqLockPeriod}
                />
                <ZoqqOptionRow
                  label="Convert"
                  options={[
                    { value: 'immediate' as const, label: 'Now' },
                    { value: 'end_of_day' as const, label: 'EOD' },
                    { value: 'next_day' as const, label: 'T+1' },
                    { value: '2_days' as const, label: 'T+2' },
                  ]}
                  selected={zoqqConversionSchedule}
                  onChange={setZoqqConversionSchedule}
                />
              </>
            )}

            <div className="flex gap-2 mt-1">
              <button
                type="button"
                onClick={() => lockRate()}
                disabled={lockRateLoading || !canLockRate}
                className={cn(
                  'flex-1 h-9 rounded-lg border-2 border-dashed text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5',
                  lockRateLoading
                    ? 'border-muted-fg/20 text-muted-fg cursor-wait'
                    : 'border-secondary/40 text-secondary hover:border-secondary hover:bg-secondary/5'
                )}
              >
                {lockRateLoading ? (
                  <>
                    <svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Locking…
                  </>
                ) : (
                  <>
                    <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Lock rate
                  </>
                )}
              </button>
              <Button
                onClick={() => payNow()}
                loading={payNowLoading}
                variant="gradient"
                size="sm"
                className="flex-1"
              >
                Pay now →
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ZoqqOptionRow<T extends string>({ label, options, selected, onChange }: {
  label: string
  options: { value: T; label: string }[]
  selected: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-fg w-20 shrink-0">{label}</span>
      <div className="flex gap-1 flex-wrap">
        {options.map(opt => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-all duration-150',
              selected === opt.value
                ? 'bg-primary border-primary text-white shadow-sm shadow-primary/25'
                : 'border-border text-muted-fg hover:border-primary/40 hover:text-foreground'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────
   Filter / view controls
   ──────────────────────────────────────────────────── */

type ViewMode = 'grid' | 'list'
type SortMode = 'pair' | 'rate' | 'change'

function ViewControls({
  viewMode, setViewMode,
  sortMode, setSortMode,
  searchQuery, setSearchQuery,
}: {
  viewMode: ViewMode
  setViewMode: (v: ViewMode) => void
  sortMode: SortMode
  setSortMode: (v: SortMode) => void
  searchQuery: string
  setSearchQuery: (v: string) => void
}) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      {/* Search */}
      <div className="relative w-full sm:w-56">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Search pairs…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full h-8 rounded-lg border border-border bg-surface pl-9 pr-3 text-xs text-foreground placeholder:text-muted-fg/50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-shadow"
        />
      </div>

      <div className="flex items-center gap-2">
        {/* Sort pills */}
        <div className="flex rounded-lg border border-border overflow-hidden">
          {([
            { value: 'pair' as const, label: 'A-Z' },
            { value: 'rate' as const, label: 'Rate' },
            { value: 'change' as const, label: 'Change' },
          ]).map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setSortMode(opt.value)}
              className={cn(
                'px-2.5 py-1 text-[11px] font-semibold transition-colors',
                sortMode === opt.value
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-fg hover:text-foreground hover:bg-muted'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* View toggle */}
        <div className="flex rounded-lg border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={cn(
              'px-2 py-1 transition-colors',
              viewMode === 'grid' ? 'bg-primary/10 text-primary' : 'text-muted-fg hover:text-foreground'
            )}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'px-2 py-1 transition-colors',
              viewMode === 'list' ? 'bg-primary/10 text-primary' : 'text-muted-fg hover:text-foreground'
            )}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────
   List row view
   ──────────────────────────────────────────────────── */

function RateListRow({
  rate,
  onSelect,
  isSelected,
}: {
  rate: FxRate & { points: number[]; change: number }
  onSelect: () => void
  isSelected: boolean
}) {
  const positive = rate.change >= 0
  const spread = ((parseFloat(rate.clientRate) - parseFloat(rate.midRate)) / parseFloat(rate.midRate) * 100).toFixed(2)

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group flex items-center gap-4 w-full px-4 py-3 text-left transition-all duration-150 border-b border-border/50 last:border-0',
        'hover:bg-primary/[0.02]',
        isSelected && 'bg-primary/[0.04]'
      )}
    >
      {/* Pair */}
      <div className="flex items-center gap-2 w-36 shrink-0">
        <div className="relative">
          <span className="text-base leading-none">{flag(rate.from)}</span>
          <span className="absolute -bottom-0.5 -right-1.5 text-[10px] leading-none">{flag(rate.to)}</span>
        </div>
        <div className="ml-1">
          <span className="text-xs font-bold text-foreground tracking-wide">{rate.from}/{rate.to}</span>
          <p className="text-[9px] text-muted-fg">{currencyName(rate.from)}</p>
        </div>
      </div>

      {/* Sparkline */}
      <div className="hidden sm:block w-20 h-6 shrink-0">
        <Sparkline points={rate.points} positive={positive} className="w-full h-full" />
      </div>

      {/* Rate */}
      <div className="flex-1 text-right sm:text-left">
        <span className="text-sm font-bold tabular-nums text-foreground">{parseFloat(rate.clientRate).toFixed(4)}</span>
      </div>

      {/* Mid */}
      <div className="hidden md:block w-24 text-right">
        <span className="text-xs font-mono text-muted-fg tabular-nums">{parseFloat(rate.midRate).toFixed(4)}</span>
      </div>

      {/* Spread */}
      <div className="hidden md:block w-16 text-right">
        <span className="text-xs font-mono text-muted-fg tabular-nums">{spread}%</span>
      </div>

      {/* Change */}
      <div className="w-20 text-right shrink-0">
        <span className={cn(
          'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
          positive ? 'bg-success-fg/10 text-success-fg' : 'bg-danger-fg/10 text-danger-fg'
        )}>
          {positive ? '▲' : '▼'} {Math.abs(rate.change).toFixed(2)}%
        </span>
      </div>
    </button>
  )
}

/* ────────────────────────────────────────────────────
   Locked FX Codes Panel
   ──────────────────────────────────────────────────── */

interface LockedQuote extends FxQuote {
  lockedAt: number
}

function useCountdown(expiresAt: string) {
  const [remaining, setRemaining] = useState(() => {
    const diff = new Date(expiresAt).getTime() - Date.now()
    return Math.max(0, Math.floor(diff / 1000))
  })

  useEffect(() => {
    if (remaining <= 0) return
    const interval = setInterval(() => {
      const diff = new Date(expiresAt).getTime() - Date.now()
      const secs = Math.max(0, Math.floor(diff / 1000))
      setRemaining(secs)
      if (secs <= 0) clearInterval(interval)
    }, 1000)
    return () => clearInterval(interval)
  }, [expiresAt, remaining])

  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const formatted = `${mins}:${secs.toString().padStart(2, '0')}`
  const isUrgent = remaining <= 60
  const isExpired = remaining <= 0

  return { remaining, formatted, isUrgent, isExpired }
}

function LockedQuoteCard({
  quote,
  onUseForPayment,
  onRemove,
}: {
  quote: LockedQuote
  onUseForPayment: () => void
  onRemove: () => void
}) {
  const { formatted, isUrgent, isExpired } = useCountdown(quote.expiresAt)
  const shortCode = quote.quoteId.slice(0, 8).toUpperCase()

  return (
    <div className={cn(
      'relative rounded-lg border p-3.5 transition-all duration-300',
      isExpired
        ? 'border-border/50 bg-muted/30 opacity-60'
        : isUrgent
          ? 'border-warning-fg/40 bg-warning/30'
          : 'border-primary/30 bg-primary/[0.03]'
    )}>
      {/* Top row: code + timer */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={cn(
            'h-5 w-5 rounded flex items-center justify-center text-[9px] font-bold',
            isExpired ? 'bg-muted text-muted-fg' : 'bg-primary/15 text-primary'
          )}>
            FX
          </div>
          <span className="font-mono text-xs font-bold text-foreground tracking-wider">{shortCode}</span>
        </div>
        <div className={cn(
          'flex items-center gap-1 text-[11px] font-bold font-mono tabular-nums',
          isExpired ? 'text-muted-fg' : isUrgent ? 'text-warning-fg animate-pulse' : 'text-success-fg'
        )}>
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {isExpired ? 'Expired' : formatted}
        </div>
      </div>

      {/* Pair + rate */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-sm">{flag(quote.from)}</span>
        <span className="text-xs font-bold text-foreground">{quote.from}</span>
        <svg className="h-2.5 w-2.5 text-muted-fg/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
        <span className="text-sm">{flag(quote.to)}</span>
        <span className="text-xs font-bold text-foreground">{quote.to}</span>
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-lg font-bold tabular-nums text-foreground">{parseFloat(quote.rate).toFixed(4)}</span>
        <span className="text-[10px] text-muted-fg">locked rate</span>
      </div>

      <div className="flex items-center gap-1 text-[10px] text-muted-fg mb-3">
        <span>{parseFloat(quote.fromAmount).toLocaleString()} {quote.from}</span>
        <span>→</span>
        <span>{parseFloat(quote.toAmount).toLocaleString()} {quote.to}</span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        {!isExpired ? (
          <button
            type="button"
            onClick={onUseForPayment}
            className="flex-1 h-7 rounded-md bg-primary text-white text-[11px] font-semibold hover:bg-primary-hover transition-colors flex items-center justify-center gap-1"
          >
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
            Use for payment
          </button>
        ) : (
          <span className="flex-1 h-7 rounded-md bg-muted text-muted-fg text-[11px] font-semibold flex items-center justify-center">
            Rate expired
          </span>
        )}
        <button
          type="button"
          onClick={onRemove}
          className="h-7 w-7 rounded-md border border-border text-muted-fg hover:text-danger-fg hover:border-danger-fg/30 transition-colors flex items-center justify-center shrink-0"
          title="Remove"
        >
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function LockedQuoteRow({
  quote,
  onUseForPayment,
  onRemove,
}: {
  quote: LockedQuote
  onUseForPayment: () => void
  onRemove: () => void
}) {
  const { formatted, isExpired } = useCountdown(quote.expiresAt)

  return (
    <tr className={`border-b border-border last:border-0 transition-colors ${isExpired ? 'opacity-50' : 'hover:bg-surface-raised/50'}`}>
      <td className="px-3 py-2.5 text-xs font-mono font-bold text-primary whitespace-nowrap">
        {quote.quoteId.slice(0, 8).toUpperCase()}
      </td>
      <td className="px-3 py-2.5 text-xs font-semibold text-foreground whitespace-nowrap">
        {flag(quote.from)} {quote.from} → {flag(quote.to)} {quote.to}
      </td>
      <td className="px-3 py-2.5 text-xs font-mono font-semibold text-foreground tabular-nums whitespace-nowrap">
        {parseFloat(quote.rate).toFixed(4)}
      </td>
      <td className="px-3 py-2.5 text-xs text-foreground tabular-nums whitespace-nowrap">
        {parseFloat(quote.fromAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        {' → '}
        {parseFloat(quote.toAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <span className={`text-[11px] font-semibold tabular-nums ${isExpired ? 'text-danger-fg' : 'text-secondary'}`}>
          {isExpired ? 'Expired' : formatted}
        </span>
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          {!isExpired ? (
            <button
              type="button"
              onClick={onUseForPayment}
              className="h-6 px-2.5 rounded-md bg-primary text-white text-[10px] font-semibold hover:bg-primary-hover transition-colors inline-flex items-center gap-1"
            >
              Use
              <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
          ) : (
            <span className="h-6 px-2.5 rounded-md bg-muted text-muted-fg text-[10px] font-semibold inline-flex items-center">
              Expired
            </span>
          )}
          <button
            type="button"
            onClick={onRemove}
            className="h-6 w-6 rounded-md border border-border text-muted-fg hover:text-danger-fg hover:border-danger-fg/30 transition-colors inline-flex items-center justify-center"
            title="Remove"
          >
            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </td>
    </tr>
  )
}

function LockedQuotesPanel({
  lockedQuotes,
  onUseForPayment,
  onRemove,
}: {
  lockedQuotes: LockedQuote[]
  onUseForPayment: (quote: LockedQuote) => void
  onRemove: (quoteId: string) => void
}) {
  if (lockedQuotes.length === 0) return null

  const activeCount = lockedQuotes.filter(q => new Date(q.expiresAt).getTime() > Date.now()).length

  return (
    <div className="rounded-xl border border-border bg-surface overflow-hidden card-shadow">
      <div className="px-4 py-3 border-b border-border bg-surface-raised/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="h-3.5 w-3.5 text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <h3 className="text-xs font-bold text-foreground">Locked FX Codes</h3>
          <span className="inline-flex items-center justify-center h-4 min-w-[16px] rounded-full bg-secondary/15 text-secondary text-[9px] font-bold px-1">
            {activeCount}
          </span>
        </div>
        <p className="text-[10px] text-muted-fg">Click "Use" to apply a locked rate to a new payment</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">FX Code</th>
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">Pair</th>
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">Locked Rate</th>
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">Amount</th>
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">Expires In</th>
              <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-fg">Actions</th>
            </tr>
          </thead>
          <tbody>
            {lockedQuotes.map(q => (
              <LockedQuoteRow
                key={q.quoteId}
                quote={q}
                onUseForPayment={() => onUseForPayment(q)}
                onRemove={() => onRemove(q.quoteId)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ────────────────────────────────────────────────────
   MAIN PAGE
   ──────────────────────────────────────────────────── */

export function FxRates() {
  const { rates, provider, isLoading, isError, refetch, dataUpdatedAt: _dataUpdatedAt } = useFxRatesList()
  const navigate = useNavigate()
  const { setData } = usePaymentStore()

  const [calcFrom, setCalcFrom] = useState('')
  const [calcTo, setCalcTo] = useState('')
  const [calcAmount, setCalcAmount] = useState('')

  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [sortMode, setSortMode] = useState<SortMode>('pair')
  const [searchQuery, setSearchQuery] = useState('')

  const currencies = useMemo(() => {
    const all = rates.flatMap(r => [r.from, r.to])
    return [...new Set(all)].sort()
  }, [rates])

  const fromCurrencies = useMemo(() => {
    const srcs = new Set(rates.map(r => r.from))
    return [...srcs].sort()
  }, [rates])

  const toCurrencies = useMemo(() => {
    if (!calcFrom) return currencies
    const dests = rates.filter(r => r.from === calcFrom).map(r => r.to)
    return [...new Set(dests)].sort()
  }, [rates, calcFrom, currencies])

  const currenciesKey = fromCurrencies.join(',')
  useEffect(() => {
    if (fromCurrencies.length >= 1 && !calcFrom) {
      const defaultFrom = fromCurrencies.includes('USD') ? 'USD' : fromCurrencies[0]
      setCalcFrom(defaultFrom)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currenciesKey])

  useEffect(() => {
    if (!calcFrom) return
    const validTos = rates.filter(r => r.from === calcFrom).map(r => r.to)
    if (validTos.length && !validTos.includes(calcTo)) {
      setCalcTo(validTos[0])
    }
  }, [calcFrom, rates, calcTo])

  const calcRate = useMemo(
    () => rates.find(r => r.from === calcFrom && r.to === calcTo),
    [rates, calcFrom, calcTo],
  )
  const calcToAmount = useMemo(() => {
    const amt = parseFloat(calcAmount)
    if (!calcRate || !calcAmount || isNaN(amt) || amt <= 0) return null
    return (amt * parseFloat(calcRate.clientRate)).toFixed(2)
  }, [calcRate, calcAmount])

  const [zoqqQuoteType,          setZoqqQuoteType]          = useState<ZoqqQuoteType>('payout')
  const [zoqqLockPeriod,         setZoqqLockPeriod]         = useState<ZoqqLockPeriod>('15_mins')
  const [zoqqConversionSchedule, setZoqqConversionSchedule] = useState<ZoqqConversionSchedule>('immediate')

  const zoqqOpts = provider === 'zoqq' ? {
    quoteType: zoqqQuoteType,
    lockPeriod: zoqqLockPeriod,
    conversionSchedule: zoqqConversionSchedule,
  } : undefined

  const { mutate: payNow, isPending: payNowLoading } = useMutation({
    mutationFn: () => fxApi.quote(calcFrom, calcTo, calcAmount, zoqqOpts),
    onSuccess: (res) => {
      const q = res.data.data
      setData({ sourceCurrency: calcFrom, destinationCurrency: calcTo, sourceAmount: calcAmount, quote: q })
      navigate(`/payments/new?quoteId=${encodeURIComponent(q.quoteId)}&from=${calcFrom}&to=${calcTo}&amount=${encodeURIComponent(calcAmount)}`)
    },
  })

  const canPayNow = !!calcFrom && !!calcTo && parseFloat(calcAmount) > 0

  // ── Locked FX Codes (persisted in localStorage) ──
  const [lockedQuotes, setLockedQuotes] = useState<LockedQuote[]>(() => {
    try {
      const stored = localStorage.getItem('remitx:locked-quotes')
      if (!stored) return []
      const parsed: LockedQuote[] = JSON.parse(stored)
      return parsed.filter(q => new Date(q.expiresAt).getTime() > Date.now())
    } catch { return [] }
  })

  useEffect(() => {
    localStorage.setItem('remitx:locked-quotes', JSON.stringify(lockedQuotes))
  }, [lockedQuotes])

  const { mutate: lockRate, isPending: lockRateLoading } = useMutation({
    mutationFn: () => fxApi.quote(calcFrom, calcTo, calcAmount, zoqqOpts),
    onSuccess: (res) => {
      const q = res.data.data
      setLockedQuotes(prev => [{ ...q, lockedAt: Date.now() }, ...prev])
    },
  })

  const handleUseLockedQuote = useCallback((quote: LockedQuote) => {
    setData({
      sourceCurrency: quote.from,
      destinationCurrency: quote.to,
      sourceAmount: quote.fromAmount,
      quote,
    })
    navigate(`/payments/new?quoteId=${encodeURIComponent(quote.quoteId)}&from=${quote.from}&to=${quote.to}&amount=${encodeURIComponent(quote.fromAmount)}`)
  }, [navigate, setData])

  const handleRemoveLockedQuote = useCallback((quoteId: string) => {
    setLockedQuotes(prev => prev.filter(q => q.quoteId !== quoteId))
  }, [])

  const enrichedRates = useSimulatedHistory(rates)

  const filteredSortedRates = useMemo(() => {
    let filtered = enrichedRates
    if (searchQuery) {
      const q = searchQuery.toUpperCase()
      filtered = filtered.filter(r =>
        r.from.includes(q) || r.to.includes(q) ||
        `${r.from}/${r.to}`.includes(q) ||
        currencyName(r.from).toUpperCase().includes(q) ||
        currencyName(r.to).toUpperCase().includes(q)
      )
    }
    return [...filtered].sort((a, b) => {
      if (sortMode === 'pair') return `${a.from}${a.to}`.localeCompare(`${b.from}${b.to}`)
      if (sortMode === 'rate') return parseFloat(b.clientRate) - parseFloat(a.clientRate)
      return Math.abs(b.change) - Math.abs(a.change)
    })
  }, [enrichedRates, searchQuery, sortMode])

  const [selectedPair, setSelectedPair] = useState('')

  const handleSelectRate = useCallback((rate: FxRate) => {
    setCalcFrom(rate.from)
    setCalcTo(rate.to)
    setSelectedPair(`${rate.from}-${rate.to}`)
  }, [])

  const lastUpdated = useMemo(() => _dataUpdatedAt ? new Date(_dataUpdatedAt) : new Date(), [_dataUpdatedAt])

  if (isLoading) return <LoadingState variant="table" message="Loading exchange rates…" />
  if (isError) return <ErrorState title="Could not load rates" onRetry={refetch} />

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Live Rates"
        description="Real-time exchange rates with market analytics."
        breadcrumbs={[{ label: 'Live Rates' }]}
        badge={
          provider === 'zoqq' ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-success-fg bg-success-fg/10 border border-success-fg/20 rounded-full px-2.5 py-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-success-fg animate-pulse" />
              Live via Zoqq
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-fg bg-muted border border-border rounded-full px-2.5 py-0.5">
              <span className="h-1.5 w-1.5 rounded-full bg-muted-fg" />
              Market rates
            </span>
          )
        }
        actions={
          <div className="flex items-center gap-2 text-[10px] text-muted-fg">
            <span>Updated {lastUpdated.toLocaleTimeString()}</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="p-1 rounded-md hover:bg-muted transition-colors"
              title="Refresh rates"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
        }
      />

      {/* ── Converter (full width) ────────── */}
      <div className="flex flex-col gap-5">
        <div>
          <CurrencyConverter
            rates={rates}
            currencies={currencies}
            fromCurrencies={fromCurrencies}
            toCurrencies={toCurrencies}
            calcFrom={calcFrom}
            calcTo={calcTo}
            calcAmount={calcAmount}
            setCalcFrom={setCalcFrom}
            setCalcTo={setCalcTo}
            setCalcAmount={setCalcAmount}
            calcRate={calcRate}
            calcToAmount={calcToAmount}
            provider={provider}
            zoqqQuoteType={zoqqQuoteType}
            setZoqqQuoteType={setZoqqQuoteType}
            zoqqLockPeriod={zoqqLockPeriod}
            setZoqqLockPeriod={setZoqqLockPeriod}
            zoqqConversionSchedule={zoqqConversionSchedule}
            setZoqqConversionSchedule={setZoqqConversionSchedule}
            canPayNow={canPayNow}
            payNow={() => payNow()}
            payNowLoading={payNowLoading}
            canLockRate={canPayNow}
            lockRate={() => lockRate()}
            lockRateLoading={lockRateLoading}
          />
        </div>

        {/* ── Locked Quotes Table (below converter) ────────── */}
        {lockedQuotes.length > 0 && (
          <div>
            <LockedQuotesPanel
              lockedQuotes={lockedQuotes}
              onUseForPayment={handleUseLockedQuote}
              onRemove={handleRemoveLockedQuote}
            />
          </div>
        )}
      </div>

      {/* ── Ticker marquee ──────────────────────────────── */}
      <TickerMarquee rates={enrichedRates} />

      {/* ── Market stats ────────────────────────────────── */}
      <MarketStats rates={enrichedRates} />

      {/* ── Rates list / grid ───────────────────────────── */}
      <div className="flex flex-col gap-4">
        <ViewControls
          viewMode={viewMode}
          setViewMode={setViewMode}
          sortMode={sortMode}
          setSortMode={setSortMode}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
        />

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredSortedRates.map(rate => (
              <RateCard
                key={`${rate.from}-${rate.to}`}
                rate={rate}
                onSelect={() => handleSelectRate(rate)}
                isSelected={selectedPair === `${rate.from}-${rate.to}`}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-surface overflow-hidden card-shadow">
            {/* Table header */}
            <div className="flex items-center gap-4 px-4 py-2.5 border-b border-border bg-surface-raised/50 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-fg">
              <div className="w-36 shrink-0">Pair</div>
              <div className="hidden sm:block w-20 shrink-0">Trend</div>
              <div className="flex-1 text-right sm:text-left">Rate</div>
              <div className="hidden md:block w-24 text-right">Mid</div>
              <div className="hidden md:block w-16 text-right">Spread</div>
              <div className="w-20 text-right shrink-0">Change</div>
            </div>
            {filteredSortedRates.map(rate => (
              <RateListRow
                key={`${rate.from}-${rate.to}`}
                rate={rate}
                onSelect={() => handleSelectRate(rate)}
                isSelected={selectedPair === `${rate.from}-${rate.to}`}
              />
            ))}
          </div>
        )}

        {filteredSortedRates.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-muted-fg">
              {searchQuery ? `No pairs match "${searchQuery}"` : 'No rates available.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

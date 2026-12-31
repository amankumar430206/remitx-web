import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(useGSAP)

// Sample figures to show how a payment works. Not live rates.
const EXAMPLES = [
  { from: 'USD', fromSymbol: '$', send: 12500, to: 'GBP', toSymbol: '£', receive: 9787.5 },
  { from: 'EUR', fromSymbol: '€', send: 8200, to: 'USD', toSymbol: '$', receive: 8856 },
  { from: 'GBP', fromSymbol: '£', send: 5000, to: 'INR', toSymbol: '₹', receive: 531250 },
]

const TRAIL = [
  { step: 'Created', by: 'by a maker' },
  { step: 'Approved', by: 'by a checker' },
  { step: 'Completed', by: 'funds sent' },
]

const money = (symbol: string, value: number) =>
  `${symbol}${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** The login page's example payment: money leaves in one currency and arrives in another. */
export function ExchangeAnimation() {
  const root = useRef<HTMLElement>(null)

  useGSAP(() => {
    const q = gsap.utils.selector(root)
    const set = (key: string, text: string) => { q(`[data-${key}]`)[0].textContent = text }
    const mm = gsap.matchMedia()

    // With reduced motion the card stays as first rendered: one finished payment
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const loop = gsap.timeline({ repeat: -1 })

      EXAMPLES.forEach(ex => {
        const counter = { value: 0 }
        const tl = gsap.timeline()

        tl.call(() => {
          set('from', ex.from); set('to', ex.to)
          set('send', money(ex.fromSymbol, ex.send)); set('receive', money(ex.toSymbol, 0))
          set('coin-label', ex.fromSymbol)
          set('from-node', ex.fromSymbol); set('to-node', ex.toSymbol)
        })
          .set(q('[data-bar]'), { scaleX: 0 })
          .set(q('[data-runner]'), { xPercent: 0 })
          .fromTo(q('[data-fade]'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06 })
          .fromTo(q('[data-coin]'), { scale: 0, rotationY: 0, autoAlpha: 1 }, { scale: 1, duration: 0.35, ease: 'back.out(2)' })
          .to(q('[data-bar]')[0], { scaleX: 1, duration: 0.3 })
          .to(q('[data-runner]'), { xPercent: 50, duration: 0.9, ease: 'power2.inOut' })
          // The exchange: the coin turns over and comes back as the other currency
          .to(q('[data-swap]'), { rotation: '+=360', duration: 0.8, ease: 'power2.inOut' })
          .to(q('[data-coin]'), { rotationY: 90, duration: 0.4, ease: 'power1.in' }, '<')
          .call(() => set('coin-label', ex.toSymbol))
          .to(q('[data-coin]'), { rotationY: 0, duration: 0.4, ease: 'power1.out' })
          .to(q('[data-bar]')[1], { scaleX: 1, duration: 0.3 }, '<')
          .to(q('[data-runner]'), { xPercent: 100, duration: 0.9, ease: 'power2.inOut' })
          .to(counter, { value: ex.receive, duration: 0.9, ease: 'power1.out', onUpdate: () => set('receive', money(ex.toSymbol, counter.value)) }, '<')
          .to(q('[data-coin]'), { scale: 0, duration: 0.25 })
          .fromTo(q('[data-to-node]'), { scale: 1 }, { scale: 1.15, duration: 0.2, yoyo: true, repeat: 1 }, '<')
          .to(q('[data-bar]')[2], { scaleX: 1, duration: 0.3 })
          .to(q('[data-fade]'), { autoAlpha: 0, duration: 0.35 }, '+=1.8')

        loop.add(tl)
      })
    })
  }, { scope: root })

  const [first] = EXAMPLES
  const node = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-lg font-semibold text-foreground'

  return (
    <figure ref={root} data-ui className="mt-4 overflow-hidden rounded-2xl bg-surface p-6">
      <figcaption className="text-sm text-muted-fg">Example payment</figcaption>

      <div className="mt-3 flex items-end justify-between gap-4" data-fade>
        <p className="min-w-0">
          <span className="block text-xs text-muted-fg">You send <span data-from>{first.from}</span></span>
          <span data-send className="tabular block truncate text-2xl font-semibold tracking-tight text-foreground">{money(first.fromSymbol, first.send)}</span>
        </p>
        <p className="min-w-0 text-right">
          <span className="block text-xs text-muted-fg">They receive <span data-to>{first.to}</span></span>
          <span data-receive className="tabular block truncate text-2xl font-semibold tracking-tight text-foreground">{money(first.toSymbol, first.receive)}</span>
        </p>
      </div>

      <div aria-hidden className="relative mt-4 flex h-12 items-center justify-between" data-fade>
        <span className="absolute inset-x-12 top-1/2 border-t-2 border-dashed border-border-strong" />
        <span data-from-node className={node}>{first.fromSymbol}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-subtle text-brand-ink">
          <svg data-swap className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </span>
        <span data-to-node className={node}>{first.toSymbol}</span>
        {/* The runner is one coin narrower than the track, so 100% of its width lands on the far node */}
        <span data-runner className="pointer-events-none absolute inset-y-0 left-0 right-12">
          <span data-coin className="invisible flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-fg shadow-lg">
            <span data-coin-label>{first.fromSymbol}</span>
          </span>
        </span>
      </div>

      <ol className="mt-5 grid grid-cols-3 gap-1.5">
        {TRAIL.map(t => (
          <li key={t.step}>
            <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-primary-subtle">
              <span data-bar className="block h-full origin-left rounded-full bg-primary" />
            </span>
            <span className="mt-2 block text-sm font-medium text-foreground">{t.step}</span>
            <span className="block text-xs text-muted-fg">{t.by}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}

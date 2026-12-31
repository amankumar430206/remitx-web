import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input, FormField } from '@/components/ui/index'
import { BrandMark } from '@/components/ui/organisms/BrandMark'
import { BrandFooter, DEFAULT_HIGHLIGHTS } from '@/components/ui/organisms/BrandFooter'
import { useThemeStore } from '@/stores/themeStore'
import { useAuth } from '@/hooks/useAuth'

// ─── Dev quick-login (only rendered in development) ──────────────────────────
// isolated: true = render with shield badge to demonstrate per-tenant data isolation
const DEV_GROUPS = [
  {
    label: 'RemitX',
    slug: 'remitx',
    isolated: false,
    users: [
      { label: 'Super Admin',  detail: 'super_admin',  email: 'admin@remitx.com',    password: 'Admin@RemitX2024!', tenant: 'remitx', color: 'primary' },
      { label: 'Client Admin', detail: 'client_admin', email: 'cadmin@remitx.com',   password: 'Test@1234!',        tenant: 'remitx', color: 'info'    },
      { label: 'Maker',        detail: 'maker',        email: 'maker1@remitx.com',   password: 'Test@1234!',        tenant: 'remitx', color: 'success' },
      { label: 'Checker',      detail: 'checker',      email: 'checker1@remitx.com', password: 'Test@1234!',        tenant: 'remitx', color: 'warning' },
    ],
  },
  {
    label: 'Acme Corp',
    slug: 'acme-corp',
    isolated: true,
    users: [
      { label: 'Client Admin', detail: 'manages org',    email: 'admin@acme.com',   password: 'Test@1234!', tenant: 'acme-corp', color: 'danger' },
      { label: 'Maker',        detail: 'creates payments', email: 'maker@acme.com', password: 'Test@1234!', tenant: 'acme-corp', color: 'danger' },
      { label: 'Checker',      detail: 'approves payments', email: 'checker@acme.com', password: 'Test@1234!', tenant: 'acme-corp', color: 'danger' },
    ],
  },
  {
    label: 'GlobalPay',
    slug: 'globalpay',
    isolated: true,
    users: [
      { label: 'Client Admin', detail: 'manages org',      email: 'admin@globalpay.com', password: 'Test@1234!', tenant: 'globalpay', color: 'info' },
      { label: 'Maker',        detail: 'creates payments', email: 'maker@globalpay.com', password: 'Test@1234!', tenant: 'globalpay', color: 'info' },
    ],
  },
]

type DevUser = typeof DEV_GROUPS[number]['users'][number]

const CHIP_COLORS: Record<string, { border: string; activeBg: string; activeText: string; subText: string }> = {
  primary: { border: 'border-primary',        activeBg: 'bg-primary/15',  activeText: 'text-primary',    subText: 'text-primary/70'    },
  success: { border: 'border-success-fg/50',  activeBg: 'bg-success-fg/15',  activeText: 'text-success-fg', subText: 'text-success-fg/70' },
  warning: { border: 'border-warning-fg/50',  activeBg: 'bg-warning-fg/20',  activeText: 'text-warning-fg', subText: 'text-warning-fg/70' },
  info:    { border: 'border-info-fg/50',     activeBg: 'bg-info-fg/15',     activeText: 'text-info-fg',    subText: 'text-info-fg/70'    },
  danger:  { border: 'border-danger-fg/50',   activeBg: 'bg-danger-fg/15',   activeText: 'text-danger-fg',  subText: 'text-danger-fg/70'  },
}
// ─────────────────────────────────────────────────────────────────────────────

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})
type FormData = z.infer<typeof schema>

interface Workspace { slug: string; name: string }

// A sample payment's approval trail, to show how the product works. Not real data.
const EXAMPLE_TRAIL = [
  { step: 'Created', by: 'by a maker' },
  { step: 'Approved', by: 'by a checker' },
  { step: 'Completed', by: 'funds sent' },
]

export function Login() {
  const brandCode = useThemeStore(s => s.brandCode)
  const theme = useThemeStore(s => s.theme)
  const brandName = theme?.tenantName ?? 'RemitX'
  const navigate = useNavigate()
  const { login } = useAuth()
  const [serverError, setServerError] = useState('')
  // Set only when the same email and password open more than one workspace
  const [choice, setChoice] = useState<{ credentials: FormData; workspaces: Workspace[] } | null>(null)
  const [openingSlug, setOpeningSlug] = useState<string | null>(null)

  const [activeDevEmail, setActiveDevEmail] = useState<string | null>(null)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const signIn = async (data: FormData, slug?: string) => {
    setServerError('')
    try {
      const result = await login({ email: data.email, password: data.password }, slug)
      if (result.mfaRequired) {
        navigate('/mfa/challenge', { state: { token: result.mfaChallengeToken } })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err: unknown) {
      const error = (err as { response?: { data?: { error?: { code?: string; message?: string; details?: Workspace[] } } } })?.response?.data?.error

      if (error?.code === 'WORKSPACE_REQUIRED' && error.details?.length) {
        setChoice({ credentials: data, workspaces: error.details })
        return
      }

      setServerError(error?.message ?? 'Invalid credentials')
    }
  }

  const onSubmit = (data: FormData) => signIn(data)

  const openWorkspace = async (slug: string) => {
    if (!choice) return
    setOpeningSlug(slug)
    await signIn(choice.credentials, slug)
    setOpeningSlug(null)
  }

  // Dev quick-login: fill form + immediately submit — single click to authenticate
  const loginAs = (u: DevUser) => {
    setActiveDevEmail(u.email)
    signIn({ email: u.email, password: u.password }, u.tenant)
  }

  return (
    <div className="min-h-screen flex bg-surface">

      {/* ── Brand panel: a light tint of whatever the brand colour is ── */}
      <div className="hidden lg:flex lg:w-[56%] lg:sticky lg:top-0 lg:h-screen overflow-y-auto flex-col gap-10 p-10 xl:px-16 bg-[color-mix(in_srgb,var(--color-primary)_10%,var(--color-surface))]">
        <div>
          <BrandMark />
        </div>

        <div className="my-auto flex w-full max-w-xl flex-col gap-6">
          <h2 className="text-4xl xl:text-5xl font-semibold leading-[1.05] tracking-tight text-balance text-foreground break-words">
            {theme?.loginHeadline ?? 'Move money globally, instantly.'}
          </h2>
          <p className="text-base leading-relaxed text-foreground">
            {theme?.loginMessage ?? (brandCode
              ? `International payments, FX management and compliance with ${brandName}.`
              : 'International payments, FX management and compliance for modern businesses.')}
          </p>
          <ul className="flex flex-col gap-2.5">
            {(theme?.loginHighlights ?? DEFAULT_HIGHLIGHTS).map(f => (
              <li key={f} className="flex items-start gap-3 text-sm leading-relaxed text-foreground">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {f}
              </li>
            ))}
          </ul>

          <figure data-ui className="mt-4 rounded-2xl bg-surface p-6">
            <figcaption className="flex items-baseline justify-between gap-4 text-sm text-muted-fg">
              <span>Example payment</span>
              <span>USD to GBP</span>
            </figcaption>
            <p className="tabular mt-1 text-3xl font-semibold tracking-tight text-foreground">$12,500.00</p>
            <ol className="mt-5 grid grid-cols-3 gap-1.5">
              {EXAMPLE_TRAIL.map(t => (
                <li key={t.step}>
                  <span aria-hidden className="block h-1.5 rounded-full bg-primary" />
                  <span className="mt-2 block text-sm font-medium text-foreground">{t.step}</span>
                  <span className="block text-xs text-muted-fg">{t.by}</span>
                </li>
              ))}
            </ol>
          </figure>
        </div>
      </div>

      {/* ── Right form panel ──────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 lg:p-12">
        <div className="w-full max-w-sm">

          {/* Mobile-only logo */}
          <div className="lg:hidden mb-8 flex justify-center">
            <BrandMark />
          </div>

          {choice ? (
            <div className="flex flex-col gap-5">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Choose a workspace</h1>
                <p className="mt-1.5 text-sm text-muted-fg">
                  {choice.credentials.email} can open more than one.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {choice.workspaces.map(w => (
                  <Button
                    key={w.slug}
                    variant="outline"
                    className="h-12 w-full justify-start"
                    loading={openingSlug === w.slug}
                    disabled={openingSlug !== null}
                    onClick={() => openWorkspace(w.slug)}
                  >
                    <span className="truncate">{w.name}</span>
                  </Button>
                ))}
              </div>
              {serverError && (
                <div className="flex items-center gap-2.5 rounded-lg bg-danger border border-danger-border px-3.5 py-3">
                  <svg className="h-4 w-4 text-danger-fg flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-danger-fg">{serverError}</p>
                </div>
              )}
              <Button variant="ghost" onClick={() => { setChoice(null); setServerError('') }}>
                Use a different account
              </Button>
            </div>
          ) : (
            <>
            <div className="mb-8">
              <h1 className="text-3xl font-semibold text-foreground">Sign in</h1>
              <p className="mt-2 text-base text-foreground-subtle break-words">Welcome back to {brandName}.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
              <FormField label="Email address" error={errors.email?.message} htmlFor="email">
                <Input id="email" type="email" placeholder="you@company.com" autoComplete="username" className="h-11 shadow-none border-transparent bg-surface-overlay hover:border-border-strong" {...register('email')} error={!!errors.email} />
              </FormField>
              <FormField label="Password" error={errors.password?.message} htmlFor="password">
                <Input id="password" type="password" placeholder="••••••••" autoComplete="current-password" className="h-11 shadow-none border-transparent bg-surface-overlay hover:border-border-strong" {...register('password')} error={!!errors.password} />
              </FormField>

              {serverError && (
                <div className="flex items-center gap-2.5 rounded-lg bg-danger border border-danger-border px-3.5 py-3">
                  <svg className="h-4 w-4 text-danger-fg flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm text-danger-fg">{serverError}</p>
                </div>
              )}

              <Button type="submit" loading={isSubmitting} className="w-full h-11 text-sm font-semibold mt-1">
                Sign in
              </Button>

              <p className="text-center text-sm text-muted-fg">
                <Link to="/password-reset" className="text-brand-ink hover:underline font-medium">
                  Forgot your password?
                </Link>
              </p>

              <p className="text-center text-sm text-muted-fg">
                New here?{' '}
                <Link to={brandCode ? `/onboard?code=${brandCode}` : '/onboard'} className="text-brand-ink hover:underline font-medium">
                  Sign up
                </Link>
              </p>
            </form>
            </>
          )}

          <p className="mt-10 text-center text-xs text-muted-fg">
            Protected by bank-grade encryption{!brandCode && ' · SOC 2 compliant'}
          </p>
          <BrandFooter />

          {/* ── Dev quick-login panel ── */}
          {import.meta.env.DEV && (
            <div className="mt-6 rounded-xl border border-dashed border-warning-fg/40 bg-warning-fg/10 p-4 space-y-4">
              {/* Header */}
              <div className="flex items-center gap-2">
                <span className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-widest bg-warning-fg text-white uppercase">
                  DEV
                </span>
                <span className="text-xs font-semibold text-warning-fg">Quick login</span>
              </div>

              {DEV_GROUPS.map(group => (
                <div key={group.label}>
                  {/* Group header */}
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-fg">
                      {group.label}
                    </span>
                    <span className="rounded px-1.5 py-px text-[9px] font-bold tracking-wide bg-surface-raised border border-border text-muted-fg font-mono">
                      {group.slug}
                    </span>
                    {group.isolated && (
                      <>
                        <span className="text-muted-fg/40 text-[10px]">·</span>
                        <span className="flex items-center gap-1 text-[10px] text-success-fg font-medium">
                          <svg className="h-3 w-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          </svg>
                          Isolated workspace
                        </span>
                      </>
                    )}
                  </div>

                  {/* User buttons grid */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {group.users.map(u => {
                      const c = CHIP_COLORS[u.color]
                      const active = activeDevEmail === u.email
                      return (
                        <button
                          key={u.email}
                          type="button"
                          onClick={() => loginAs(u)}
                          className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-all ${c.border} ${active ? c.activeBg : 'bg-transparent hover:bg-surface-overlay'}`}
                        >
                          <span className={`text-xs font-semibold ${active ? c.activeText : 'text-foreground'}`}>
                            {u.label}
                          </span>
                          <span className={`text-[10px] mt-0.5 tabular-nums ${active ? c.subText : 'text-muted-fg'}`}>
                            {u.detail}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-raised px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mb-4">
            <BrandMark />
          </div>
          <p className="text-sm text-muted-fg">{title}</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-7 card-shadow-md">
          {children}
        </div>
        <BrandFooter />
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { getApiError } from '@/lib/apiError'
import { useAuthStore } from '@/stores/authStore'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { InviteLinkDialog, type Invite } from '@/components/ui/organisms/InviteLink'
import { FormField } from '@/components/ui/molecules/FormField'
import { EmptyState } from '@/components/ui/molecules/EmptyState'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { StatusBadge } from '@/components/ui/molecules/StatusBadge'
import { Button } from '@/components/ui/atoms/Button'
import { Badge } from '@/components/ui/atoms/Badge'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { Pagination } from '@/components/ui/atoms/Pagination'
import { ContentCard } from '@/layouts/ContentCard'
import { useSubClients, useCreateSubClient } from '@/hooks/useSubClients'
import { useInviteLink } from '@/hooks/useUsers'
import type { SubClientRole } from '@/api/subClients'

const ROLE_LABELS: Record<SubClientRole, string> = {
  subclient_admin: 'Sub-client Admin',
  subclient_user: 'Sub-client User',
}

const ROLE_OPTIONS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))

const schema = z.object({
  email: z.string().email('Valid email required'),
  role: z.enum(['subclient_admin', 'subclient_user']),
  firstName: z.string().max(128, 'Too long').optional(),
  lastName: z.string().max(128, 'Too long').optional(),
})

type FormValues = z.infer<typeof schema>

const PAGE_SIZE = 20

export function SubClients() {
  const [showForm, setShowForm] = useState(false)
  const [invite, setInvite] = useState<Invite | null>(null)
  const [page, setPage] = useState(1)

  const tenantSlug = useAuthStore(s => s.tenantSlug)
  const { data: subClients, isLoading, isError, error, refetch } = useSubClients()
  const createMutation = useCreateSubClient()
  const inviteLink = useInviteLink()

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'subclient_user' },
  })

  const openForm = () => setShowForm(true)

  const closeForm = () => {
    setShowForm(false)
    reset()
    createMutation.reset()
  }

  const onSubmit = (values: FormValues) => {
    createMutation.mutate(values, {
      onSuccess: ({ user, inviteToken }) => {
        closeForm()
        // No email is sent by the API, so the admin has to pass the link on
        setInvite({ inviteToken, tenantSlug: tenantSlug ?? '', email: user.email })
      },
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sub-clients"
        description="Client accounts that sit under yours."
        breadcrumbs={[{ label: 'Settings', href: '/settings/profile' }, { label: 'Sub-clients' }]}
        actions={
          <Button size="sm" onClick={showForm ? closeForm : openForm}>
            {showForm ? 'Cancel' : 'Add sub-client'}
          </Button>
        }
      />

      {showForm && (
        <ContentCard>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-foreground">New sub-client</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="First name" error={errors.firstName?.message} htmlFor="sc-first">
                  <Input id="sc-first" {...register('firstName')} error={!!errors.firstName} />
                </FormField>
                <FormField label="Last name" error={errors.lastName?.message} htmlFor="sc-last">
                  <Input id="sc-last" {...register('lastName')} error={!!errors.lastName} />
                </FormField>
                <FormField label="Email" error={errors.email?.message} required htmlFor="sc-email">
                  <Input id="sc-email" type="email" {...register('email')} error={!!errors.email} />
                </FormField>
                <FormField label="Role" error={errors.role?.message} required>
                  <Select
                    value={watch('role')}
                    onValueChange={v => setValue('role', v as SubClientRole)}
                    options={ROLE_OPTIONS}
                    error={!!errors.role}
                  />
                </FormField>
              </div>
              {createMutation.isError && (
                <div className="rounded-md bg-danger border border-danger-border px-4 py-2 text-sm text-danger-fg">
                  {getApiError(createMutation.error, 'Could not create the sub-client. Please try again.')}
                </div>
              )}
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={closeForm}>Cancel</Button>
                <Button type="submit" loading={createMutation.isPending}>Create sub-client</Button>
              </div>
            </div>
          </form>
        </ContentCard>
      )}

      {inviteLink.isError && (
        <p className="text-sm text-danger-fg">
          {getApiError(inviteLink.error, 'Could not create the invite link.')}
        </p>
      )}
      <InviteLinkDialog invite={invite} onClose={() => setInvite(null)} />

      {isLoading ? (
        <LoadingState message="Loading sub-clients…" />
      ) : isError ? (
        <EmptyState
          title="Could not load sub-clients"
          description={getApiError(error, 'Please try again.')}
          action={{ label: 'Retry', onClick: () => { refetch() } }}
        />
      ) : !subClients?.length ? (
        <EmptyState
          title="No sub-clients"
          description="Sub-clients allow you to manage separate payment flows under one account."
          action={{ label: 'Add sub-client', onClick: openForm }}
        />
      ) : (
        <ContentCard padding="none">
          <ul className="divide-y divide-border">
            {subClients.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(sc => (
              <li key={sc.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {[sc.first_name, sc.last_name].filter(Boolean).join(' ') || '—'}
                  </p>
                  <p className="text-xs text-muted-fg break-all">{sc.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="default">
                    {ROLE_LABELS[sc.role as SubClientRole] ?? sc.role.replace(/_/g, ' ')}
                  </Badge>
                  <StatusBadge status={sc.status} />
                  <p className="text-xs text-muted-fg">{new Date(sc.created_at).toLocaleDateString()}</p>
                  {sc.status === 'invited' && (
                    <Button
                      variant="outline"
                      size="sm"
                      loading={inviteLink.isPending && inviteLink.variables === sc.id}
                      onClick={() => inviteLink.mutate(sc.id, { onSuccess: setInvite })}
                    >
                      Share invite
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={Math.ceil(subClients.length / PAGE_SIZE)} total={subClients.length} pageSize={PAGE_SIZE} onChange={setPage} />
        </ContentCard>
      )}
    </div>
  )
}

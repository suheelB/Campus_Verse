import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, Check, Clock, HeartHandshake, Loader2, Plus, Users, X } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { apiErrorMessage } from '@/services/api'
import { volunteerApi } from '@/services/collaborationApi'
import type {
  VolunteerApplicationStatus,
  VolunteerOpportunity,
} from '@/types/collaboration'

export function VolunteerPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')
  const [applyFor, setApplyFor] = useState<string | null>(null)
  const [applyMessage, setApplyMessage] = useState('')
  const [openApplications, setOpenApplications] = useState<string | null>(null)

  const capabilities = useQuery({ queryKey: ['volunteer-capabilities'], queryFn: volunteerApi.capabilities })
  const opportunities = useQuery({
    queryKey: ['volunteer-opportunities'],
    queryFn: () => volunteerApi.list({ status: 'OPEN' }),
  })
  const myApplications = useQuery({ queryKey: ['my-volunteer-applications'], queryFn: volunteerApi.mine })

  const managedClubs = capabilities.data?.managedClubs ?? []
  const canManage = !!capabilities.data && (capabilities.data.collegeAdmin || managedClubs.length > 0)
  const pendingMine = myApplications.data?.filter((item) => item.status === 'PENDING').length ?? 0
  const approvedMine = myApplications.data?.filter((item) => item.status === 'APPROVED').length ?? 0

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['volunteer-opportunities'] }),
      queryClient.invalidateQueries({ queryKey: ['my-volunteer-applications'] }),
      queryClient.invalidateQueries({ queryKey: ['volunteer-applications'] }),
    ])
  }

  const createOpportunity = useMutation({
    mutationFn: volunteerApi.create,
    onSuccess: async () => {
      setShowForm(false)
      setNotice('Your volunteer opportunity is live on the board.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not post the opportunity.')),
  })

  const apply = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) => volunteerApi.apply(id, message),
    onSuccess: async () => {
      setApplyFor(null)
      setApplyMessage('')
      setNotice('Application sent. The organiser will review it.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not send your application.')),
  })

  const withdraw = useMutation({
    mutationFn: volunteerApi.withdraw,
    onSuccess: async () => {
      setNotice('Your application was withdrawn.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not withdraw your application.')),
  })

  const closeOpportunity = useMutation({
    mutationFn: volunteerApi.close,
    onSuccess: async () => {
      setNotice('The opportunity is now closed to new applications.')
      await invalidate()
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not close the opportunity.')),
  })

  function submitOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const skills = String(form.get('skills') || '')
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean)
    const slots = String(form.get('slots') || '').trim()
    const hours = String(form.get('hoursCommitted') || '').trim()

    createOpportunity.mutate({
      title: String(form.get('title') || '').trim(),
      description: String(form.get('description') || '').trim() || undefined,
      clubId: String(form.get('clubId') || '') || undefined,
      role: String(form.get('role') || '').trim() || undefined,
      requiredSkills: skills,
      slots: slots ? Number(slots) : undefined,
      hoursCommitted: hours ? Number(hours) : undefined,
      startsAt: toIso(form.get('startsAt')),
      endsAt: toIso(form.get('endsAt')),
    })
  }

  const canManageOpportunity = (opportunity: VolunteerOpportunity) => {
    if (!capabilities.data) return false
    if (capabilities.data.collegeAdmin) return true
    return opportunity.clubId != null && managedClubs.some((club) => club.id === opportunity.clubId)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Serve your campus</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Volunteer board</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Find causes that need your time, or rally volunteers for your club. Every opportunity is posted by a campus club or college administrator.
          </p>
        </div>
        {canManage && (
          <button
            className="btn-primary gap-2"
            onClick={() => {
              setShowForm((open) => !open)
              setNotice('')
            }}
          >
            <Plus className="h-4 w-4" /> Post an opportunity
          </button>
        )}
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
          {notice}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Volunteer summary">
        <article className="card p-5">
          <p className="text-sm font-medium text-gray-600">Open opportunities</p>
          <p className="mt-2 text-3xl font-bold text-gray-950">{opportunities.data?.length ?? 0}</p>
          <p className="mt-1 text-sm text-gray-500">Waiting for volunteers</p>
        </article>
        <article className="card p-5">
          <p className="text-sm font-medium text-gray-600">Your pending applications</p>
          <p className="mt-2 text-3xl font-bold text-gray-950">{pendingMine}</p>
          <p className="mt-1 text-sm text-gray-500">Awaiting a decision</p>
        </article>
        <article className="card p-5">
          <p className="text-sm font-medium text-gray-600">Approved placements</p>
          <p className="mt-2 text-3xl font-bold text-gray-950">{approvedMine}</p>
          <p className="mt-1 text-sm text-gray-500">You are confirmed</p>
        </article>
      </section>

      {showForm && canManage && (
        <section className="card p-5 sm:p-7" aria-labelledby="opportunity-form-title">
          <div className="mb-5">
            <h2 id="opportunity-form-title" className="text-xl font-semibold">Post a volunteer opportunity</h2>
            <p className="mt-1 text-sm text-gray-600">Club officers post for their club; college administrators can also post college-wide.</p>
          </div>
          <form onSubmit={submitOpportunity} className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">Title</span>
              <input className="input" name="title" required maxLength={255} placeholder="e.g. Weekend park clean-up" />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">What will volunteers do?</span>
              <textarea className="input h-28 resize-y" name="description" maxLength={10000} placeholder="Describe the activity, meeting point, and time commitment" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Club</span>
              <select className="input" name="clubId" defaultValue="">
                {capabilities.data?.collegeAdmin && <option value="">College-wide</option>}
                {managedClubs.map((club) => (
                  <option key={club.id} value={club.id}>{club.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="label">Volunteer role <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="role" maxLength={100} placeholder="e.g. Event assistant" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Slots <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="slots" type="number" min={0} placeholder="10" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Hours committed <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="hoursCommitted" type="number" min={0} placeholder="4" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Starts <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="startsAt" type="datetime-local" />
            </label>
            <label className="space-y-1.5">
              <span className="label">Ends <span className="font-normal text-gray-500">(optional)</span></span>
              <input className="input" name="endsAt" type="datetime-local" />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">Skills <span className="font-normal text-gray-500">(comma separated, optional)</span></span>
              <input className="input" name="skills" placeholder="Teamwork, First aid, Photography" />
            </label>
            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button className="btn-primary" type="submit" disabled={createOpportunity.isPending}>
                {createOpportunity.isPending ? 'Posting…' : 'Publish opportunity'}
              </button>
              <button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      {opportunities.isLoading && (
        <div className="flex min-h-48 items-center justify-center text-gray-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading opportunities…
        </div>
      )}
      {opportunities.isError && (
        <div role="alert" className="card p-8 text-center">
          <p className="font-medium text-red-700">Couldn’t load the volunteer board.</p>
          <button className="btn-outline mt-4" onClick={() => void opportunities.refetch()}>Try again</button>
        </div>
      )}
      {opportunities.data?.length === 0 && (
        <div className="card px-6 py-14 text-center">
          <HeartHandshake className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold">No open opportunities yet</h2>
          <p className="mt-1 text-sm text-gray-600">
            {canManage ? 'Post the first opportunity for your club.' : 'Check back soon — clubs will post new ways to help.'}
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {opportunities.data?.map((opportunity) => {
          const manager = canManageOpportunity(opportunity)
          const myStatus = opportunity.myApplicationStatus
          return (
            <article key={opportunity.id} className="card flex flex-col p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="badge-primary">{opportunity.clubName || 'College-wide'}</span>
                <span className="badge bg-emerald-100 text-emerald-700">{opportunity.status}</span>
              </div>
              <h2 className="mt-4 text-xl font-semibold text-gray-950">{opportunity.title}</h2>
              {opportunity.description && <p className="mt-2 flex-1 text-sm leading-6 text-gray-600">{opportunity.description}</p>}

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
                {opportunity.role && <span className="inline-flex items-center gap-1.5"><HeartHandshake className="h-4 w-4" />{opportunity.role}</span>}
                {opportunity.hoursCommitted != null && <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" />{opportunity.hoursCommitted}h</span>}
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  {opportunity.approvedCount}{opportunity.slots != null ? ` / ${opportunity.slots}` : ''} volunteers
                </span>
                {opportunity.startsAt && (
                  <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{formatDate(opportunity.startsAt)}</span>
                )}
              </div>

              {opportunity.requiredSkills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {opportunity.requiredSkills.map((skill) => (
                    <span key={skill} className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{skill}</span>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                {myStatus === 'APPROVED' && <span className="badge-success">Approved volunteer</span>}
                {myStatus === 'PENDING' && <span className="badge-warning">Application pending</span>}
                {myStatus === 'REJECTED' && <span className="badge-destructive">Application declined</span>}

                {!myStatus && (
                  <button className="btn-primary text-sm" onClick={() => { setApplyFor(opportunity.id); setApplyMessage(''); setNotice('') }}>
                    Apply to volunteer
                  </button>
                )}
                {(myStatus === 'PENDING' || myStatus === 'APPROVED') && (
                  <button className="btn-outline text-sm" disabled={withdraw.isPending} onClick={() => withdraw.mutate(opportunity.id)}>
                    Withdraw
                  </button>
                )}
                {manager && (
                  <>
                    <button className="btn-outline text-sm" onClick={() => setOpenApplications(openApplications === opportunity.id ? null : opportunity.id)}>
                      Applications ({opportunity.applicationCount})
                    </button>
                    <button className="btn-ghost text-sm" disabled={closeOpportunity.isPending} onClick={() => closeOpportunity.mutate(opportunity.id)}>
                      Close
                    </button>
                  </>
                )}
              </div>

              {applyFor === opportunity.id && (
                <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <label className="space-y-1.5">
                    <span className="label">Why do you want to help? <span className="font-normal text-gray-500">(optional)</span></span>
                    <textarea
                      className="input h-20 resize-y"
                      maxLength={2000}
                      value={applyMessage}
                      onChange={(event) => setApplyMessage(event.target.value)}
                      placeholder="Share your availability or relevant experience"
                    />
                  </label>
                  <div className="mt-3 flex gap-2">
                    <button
                      className="btn-primary text-sm"
                      disabled={apply.isPending}
                      onClick={() => apply.mutate({ id: opportunity.id, message: applyMessage })}
                    >
                      {apply.isPending ? 'Sending…' : 'Send application'}
                    </button>
                    <button className="btn-ghost text-sm" onClick={() => setApplyFor(null)}>Cancel</button>
                  </div>
                </div>
              )}

              {manager && openApplications === opportunity.id && (
                <ApplicationsPanel opportunityId={opportunity.id} />
              )}
            </article>
          )
        })}
      </div>

      <section className="card p-6" aria-labelledby="my-applications-title">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="my-applications-title" className="text-lg font-semibold">My volunteer applications</h2>
            <p className="mt-1 text-sm text-gray-500">Track every opportunity you have applied for.</p>
          </div>
        </div>
        {myApplications.isLoading && (
          <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading…</p>
        )}
        {myApplications.data?.length === 0 && !myApplications.isLoading && (
          <p className="rounded-xl border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500">
            You haven’t applied to a volunteer opportunity yet.
          </p>
        )}
        {!!myApplications.data?.length && (
          <ul className="divide-y divide-gray-100">
            {myApplications.data.map((application) => (
              <li key={application.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium text-gray-900">{application.opportunityTitle}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {application.decidedByName ? `Reviewed by ${application.decidedByName}` : 'Awaiting review'}
                  </p>
                  {application.decisionNote && <p className="mt-1 text-sm text-gray-600">{application.decisionNote}</p>}
                </div>
                <ApplicationBadge status={application.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {user?.collegeAdmin && (
        <p className="text-sm text-gray-500">You are viewing this board as a college administrator.</p>
      )}
    </div>
  )
}

function ApplicationsPanel({ opportunityId }: { opportunityId: string }) {
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState('')
  const applications = useQuery({
    queryKey: ['volunteer-applications', opportunityId],
    queryFn: () => volunteerApi.applications(opportunityId),
  })
  const decide = useMutation({
    mutationFn: ({ applicationId, approve }: { applicationId: string; approve: boolean }) =>
      approve
        ? volunteerApi.approve(opportunityId, applicationId)
        : volunteerApi.reject(opportunityId, applicationId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer-applications', opportunityId] }),
        queryClient.invalidateQueries({ queryKey: ['volunteer-opportunities'] }),
      ])
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update the application.')),
  })

  return (
    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Volunteer applications</h3>
        {applications.isFetching && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
      </div>
      {notice && <p className="mt-2 text-sm text-red-700">{notice}</p>}
      {applications.data?.length === 0 && <p className="mt-2 text-sm text-gray-500">No applications yet.</p>}
      <ul className="mt-3 divide-y divide-gray-200">
        {applications.data?.map((application) => (
          <li key={application.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-medium text-gray-900">{application.volunteerName}</p>
              <p className="text-xs text-gray-500">{application.volunteerEmail}</p>
              {application.message && <p className="mt-1 text-sm text-gray-600">{application.message}</p>}
            </div>
            <div className="flex items-center gap-2">
              <ApplicationBadge status={application.status} />
              {application.status === 'PENDING' && (
                <>
                  <button className="btn-primary !px-3 !py-1 text-xs" disabled={decide.isPending}
                    onClick={() => decide.mutate({ applicationId: application.id, approve: true })}>
                    <Check className="mr-1 h-3.5 w-3.5" /> Approve
                  </button>
                  <button className="btn-outline !px-3 !py-1 text-xs" disabled={decide.isPending}
                    onClick={() => decide.mutate({ applicationId: application.id, approve: false })}>
                    <X className="mr-1 h-3.5 w-3.5" /> Decline
                  </button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ApplicationBadge({ status }: { status: VolunteerApplicationStatus }) {
  const styles: Record<VolunteerApplicationStatus, string> = {
    PENDING: 'bg-amber-100 text-amber-800',
    APPROVED: 'bg-emerald-100 text-emerald-800',
    REJECTED: 'bg-red-100 text-red-800',
    WITHDRAWN: 'bg-gray-100 text-gray-600',
  }
  return <span className={`badge ${styles[status]}`}>{status}</span>
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function toIso(value: FormDataEntryValue | null): string | undefined {
  if (!value || typeof value !== 'string' || !value.trim()) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

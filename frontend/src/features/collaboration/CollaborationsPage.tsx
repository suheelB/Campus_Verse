import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Calendar, Check, ClipboardList, Loader2, X } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { collaborationApi } from '@/services/collaborationApi'
import type { ClubCollaboration } from '@/types/collaboration'
import { useState } from 'react'

export function CollaborationsPage() {
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState('')

  const invitations = useQuery({
    queryKey: ['collaboration-invitations'],
    queryFn: collaborationApi.invitations,
  })

  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) =>
      collaborationApi.respond(id, accept),
    onSuccess: async (_data, variables) => {
      setNotice(variables.accept ? 'Collaboration accepted.' : 'Invitation declined.')
      await queryClient.invalidateQueries({ queryKey: ['collaboration-invitations'] })
    },
    onError: (error: unknown) =>
      setNotice(apiErrorMessage(error, 'Could not update the invitation.')),
  })

  const data = invitations.data ?? []
  const pending = data.filter((item) => item.status === 'INVITED')
  const active = data.filter((item) => item.status === 'ACCEPTED')

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Better together</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Collaborations</h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Partner clubs invite your club to co-host events and share projects. Accept an invitation to
          see the shared work on your event and task boards.
        </p>
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
          {notice}
        </p>
      )}

      {invitations.isLoading && (
        <div className="flex min-h-40 items-center justify-center text-gray-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading collaborations…
        </div>
      )}

      {invitations.isError && (
        <div role="alert" className="card p-8 text-center">
          <p className="font-medium text-red-700">Couldn’t load collaborations.</p>
          <button className="btn-outline mt-4" onClick={() => void invitations.refetch()}>Try again</button>
        </div>
      )}

      <section className="card p-6" aria-labelledby="pending-invitations-title">
        <h2 id="pending-invitations-title" className="text-lg font-semibold text-gray-950">
          Pending invitations
        </h2>
        <p className="mt-1 text-sm text-gray-500">Your club’s officers decide whether to join.</p>

        {pending.length === 0 && !invitations.isLoading && (
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500">
            No pending collaboration invitations.
          </p>
        )}

        <ul className="mt-4 space-y-3">
          {pending.map((invitation) => (
            <li key={invitation.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-gray-950">{invitation.resourceTitle}</p>
                  <p className="mt-1 text-sm text-gray-600">
                    {invitation.hostClubName} invited {invitation.partnerClubName}
                  </p>
                  {invitation.message && (
                    <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                      “{invitation.message}”
                    </p>
                  )}
                  <p className="mt-2 text-xs text-gray-400">
                    Invited by {invitation.invitedByName ?? 'a club officer'} on{' '}
                    {new Date(invitation.invitedAt).toLocaleDateString()}
                  </p>
                </div>
                <ResourceLink invitation={invitation} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                <button
                  className="btn-primary gap-1.5 !px-4 !py-1.5 text-sm"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: invitation.id, accept: true })}
                >
                  <Check className="h-4 w-4" /> Accept
                </button>
                <button
                  className="btn-outline gap-1.5 !px-4 !py-1.5 text-sm"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ id: invitation.id, accept: false })}
                >
                  <X className="h-4 w-4" /> Decline
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card p-6" aria-labelledby="active-collaborations-title">
        <h2 id="active-collaborations-title" className="text-lg font-semibold text-gray-950">
          Active partnerships
        </h2>
        <p className="mt-1 text-sm text-gray-500">Accepted collaborations your club is part of.</p>

        {active.length === 0 && !invitations.isLoading && (
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500">
            Your club has not joined any collaborations yet.
          </p>
        )}

        <ul className="mt-4 divide-y divide-gray-100">
          {active.map((invitation) => (
            <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-semibold text-gray-950">{invitation.resourceTitle}</p>
                <p className="mt-1 text-sm text-gray-600">
                  {invitation.hostClubName} · partner {invitation.partnerClubName}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="badge-success">ACCEPTED</span>
                <ResourceLink invitation={invitation} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function ResourceLink({ invitation }: { invitation: ClubCollaboration }) {
  const isEvent = invitation.resourceType === 'EVENT'
  return (
    <Link
      to={isEvent ? `/events/${invitation.resourceId}` : '/tasks'}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:text-primary-800"
    >
      {isEvent ? <Calendar className="h-4 w-4" /> : <ClipboardList className="h-4 w-4" />}
      {isEvent ? 'View event' : 'View task board'}
    </Link>
  )
}

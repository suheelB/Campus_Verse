import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { clubsApi } from '@/services/clubsApi'
import { eventsApi } from '@/services/eventsApi'
import { usePendingClubRequests, usePendingEventProposals } from './useApprovalQueues'

function useClubRequestDecision() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, approve, reason }: { id: string; approve: boolean; reason?: string }) =>
      approve
        ? clubsApi.approve(id)
        : clubsApi.reject(id, reason || 'Not approved by the college administrator'),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['club-approval-requests'] }),
        client.invalidateQueries({ queryKey: ['my-club-requests'] }),
        client.invalidateQueries({ queryKey: ['clubs'] }),
        client.invalidateQueries({ queryKey: ['admin-audit-logs'] }),
      ])
    },
  })
}

function useEventProposalDecision() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, approve, reason }: { id: string; approve: boolean; reason?: string }) =>
      approve
        ? eventsApi.approve(id)
        : eventsApi.reject(id, reason || 'Not approved by the college administrator'),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['pending-events'] }),
        client.invalidateQueries({ queryKey: ['events-list'] }),
        client.invalidateQueries({ queryKey: ['admin-audit-logs'] }),
      ])
    },
  })
}

export function ClubApprovalQueue({ footer }: { footer?: ReactNode }) {
  const requests = usePendingClubRequests()
  const decide = useClubRequestDecision()
  const clubs = requests.data || []

  const reject = (id: string) => {
    const reason = window.prompt('Reason for rejecting this club request?')
    if (reason !== null) decide.mutate({ id, approve: false, reason: reason.trim() })
  }

  return (
    <div className="card overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 px-5 py-4">
        <div>
          <h3 className="font-semibold">Club requests</h3>
          <p className="text-sm text-gray-600">Student-submitted club requests</p>
        </div>
        <span className="badge-warning">{clubs.length} pending</span>
      </header>
      <div className="px-5">
        {requests.isLoading && (
          <p className="flex items-center gap-2 py-5 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading club requests…
          </p>
        )}
        {requests.isError && (
          <p role="alert" className="py-5 text-sm text-red-700">
            {apiErrorMessage(requests.error, 'Could not load club requests.')}
          </p>
        )}
        {requests.isSuccess && clubs.length === 0 && (
          <div className="flex items-center gap-3 py-8 text-sm text-gray-600">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            No club requests need review.
          </div>
        )}
        {clubs.map((club) => (
          <article
            key={club.id}
            className="flex flex-col gap-3 border-b border-gray-100 py-4 last:border-0 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                {club.categoryName || 'Uncategorized'}
              </p>
              <h4 className="mt-1 font-semibold">{club.name}</h4>
              <p className="mt-1 line-clamp-2 text-sm text-gray-600">{club.description}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                className="btn-primary !px-3 !py-1.5 text-xs"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ id: club.id, approve: true })}
              >
                Approve
              </button>
              <button
                className="btn-outline !px-3 !py-1.5 text-xs"
                disabled={decide.isPending}
                onClick={() => reject(club.id)}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
        {decide.isError && (
          <p role="alert" className="pb-4 text-sm text-red-700">
            {apiErrorMessage(decide.error, 'The club decision could not be saved.')}
          </p>
        )}
      </div>
      {footer ? <footer className="border-t border-gray-100 px-5 py-3">{footer}</footer> : null}
    </div>
  )
}

export function EventApprovalQueue({ footer }: { footer?: ReactNode }) {
  const proposals = usePendingEventProposals()
  const decide = useEventProposalDecision()
  const events = proposals.data?.content || []

  const reject = (id: string) => {
    const reason = window.prompt('Reason for rejecting this event proposal?')
    if (reason !== null) decide.mutate({ id, approve: false, reason: reason.trim() })
  }

  return (
    <div className="card overflow-hidden">
      <header className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 px-5 py-4">
        <div>
          <h3 className="font-semibold">Event proposals</h3>
          <p className="text-sm text-gray-600">Officer events waiting to be published</p>
        </div>
        <span className="badge-warning">{events.length} pending</span>
      </header>
      <div className="px-5">
        {proposals.isLoading && (
          <p className="flex items-center gap-2 py-5 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading event proposals…
          </p>
        )}
        {proposals.isError && (
          <p role="alert" className="py-5 text-sm text-red-700">
            {apiErrorMessage(proposals.error, 'Could not load event proposals.')}
          </p>
        )}
        {proposals.isSuccess && events.length === 0 && (
          <div className="flex items-center gap-3 py-8 text-sm text-gray-600">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            No events are waiting for approval.
          </div>
        )}
        {events.map((event) => (
          <article key={event.id} className="border-b border-gray-100 py-4 last:border-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {event.clubName}
                </p>
                <h4 className="mt-1 font-semibold">{event.title}</h4>
                <p className="mt-1 text-sm text-gray-600">
                  {new Date(event.startsAt).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                  {event.venue ? ` · ${event.venue}` : ''}
                </p>
              </div>
              <Link
                to={`/events/${event.id}`}
                className="text-sm font-semibold text-primary-700 hover:underline"
              >
                Details
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                className="btn-primary !px-3 !py-1.5 text-xs"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ id: event.id, approve: true })}
              >
                Approve event
              </button>
              <button
                className="btn-outline !px-3 !py-1.5 text-xs"
                disabled={decide.isPending}
                onClick={() => reject(event.id)}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
        {decide.isError && (
          <p role="alert" className="pb-4 text-sm text-red-700">
            {apiErrorMessage(decide.error, 'The event decision could not be saved.')}
          </p>
        )}
      </div>
      {footer ? <footer className="border-t border-gray-100 px-5 py-3">{footer}</footer> : null}
    </div>
  )
}

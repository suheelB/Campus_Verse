import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { clubsApi } from '@/services/clubsApi'
import { eventsApi } from '@/services/eventsApi'
import {
  APPROVAL_PAGE_SIZE,
  usePendingClubRequests,
  usePendingEventProposals,
} from './useApprovalQueues'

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

interface RejectTarget {
  id: string
  name: string
}

export function ClubApprovalQueue({ footer }: { footer?: ReactNode }) {
  const requests = usePendingClubRequests()
  const decide = useClubRequestDecision()
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null)
  const clubs = requests.data || []

  const openReject = (club: { id: string; name: string }) => {
    decide.reset()
    setRejectTarget({ id: club.id, name: club.name })
  }
  const closeReject = () => {
    setRejectTarget(null)
    decide.reset()
  }

  return (
    <>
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
                  aria-haspopup="dialog"
                  onClick={() => openReject(club)}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
          {decide.isError && !rejectTarget && (
            <p role="alert" className="pb-4 text-sm text-red-700">
              {apiErrorMessage(decide.error, 'The club decision could not be saved.')}
            </p>
          )}
        </div>
        {footer ? <footer className="border-t border-gray-100 px-5 py-3">{footer}</footer> : null}
      </div>

      {rejectTarget && (
        <RejectDialog
          title="Reject club request"
          targetName={rejectTarget.name}
          description="The requester will see your reason and can submit a revised club later."
          pending={decide.isPending}
          error={
            decide.isError
              ? apiErrorMessage(decide.error, 'The club decision could not be saved.')
              : null
          }
          onCancel={closeReject}
          onConfirm={(reason) =>
            decide.mutate(
              { id: rejectTarget.id, approve: false, reason },
              { onSuccess: closeReject },
            )
          }
        />
      )}
    </>
  )
}

export function EventApprovalQueue({ footer }: { footer?: ReactNode }) {
  const [page, setPage] = useState(0)
  const proposals = usePendingEventProposals(page)
  const decide = useEventProposalDecision()
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null)
  const events = proposals.data?.content || []
  const total = proposals.data?.totalElements ?? 0
  const totalPages = proposals.data?.totalPages ?? 0
  const pageSize = proposals.data?.size || APPROVAL_PAGE_SIZE

  // Approving the last proposal on a page can remove that page entirely.
  useEffect(() => {
    if (proposals.data && page > 0 && page >= proposals.data.totalPages) {
      setPage(Math.max(0, proposals.data.totalPages - 1))
    }
  }, [page, proposals.data])

  const openReject = (event: { id: string; title: string }) => {
    decide.reset()
    setRejectTarget({ id: event.id, name: event.title })
  }
  const closeReject = () => {
    setRejectTarget(null)
    decide.reset()
  }

  return (
    <>
      <div className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-gray-100 bg-gray-50 px-5 py-4">
          <div>
            <h3 className="font-semibold">Event proposals</h3>
            <p className="text-sm text-gray-600">Officer events waiting to be published</p>
          </div>
          <span className="badge-warning">{total} pending</span>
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
          {proposals.isSuccess && total === 0 && (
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
                  aria-haspopup="dialog"
                  onClick={() => openReject(event)}
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 py-3">
              <p className="text-xs text-gray-500">
                Showing {page * pageSize + 1}–{page * pageSize + events.length} of {total}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn-outline !px-3 !py-1.5 text-xs"
                  disabled={page === 0 || decide.isPending}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  className="btn-outline !px-3 !py-1.5 text-xs"
                  disabled={page + 1 >= totalPages || decide.isPending}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </button>
              </div>
            </div>
          )}
          {decide.isError && !rejectTarget && (
            <p role="alert" className="pb-4 text-sm text-red-700">
              {apiErrorMessage(decide.error, 'The event decision could not be saved.')}
            </p>
          )}
        </div>
        {footer ? <footer className="border-t border-gray-100 px-5 py-3">{footer}</footer> : null}
      </div>

      {rejectTarget && (
        <RejectDialog
          title="Reject event proposal"
          targetName={rejectTarget.name}
          description="The organizer will see your reason before resubmitting the event."
          pending={decide.isPending}
          error={
            decide.isError
              ? apiErrorMessage(decide.error, 'The event decision could not be saved.')
              : null
          }
          onCancel={closeReject}
          onConfirm={(reason) =>
            decide.mutate(
              { id: rejectTarget.id, approve: false, reason },
              { onSuccess: closeReject },
            )
          }
        />
      )}
    </>
  )
}

export function RejectDialog({
  title,
  targetName,
  description,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  title: string
  targetName: string
  description: string
  pending: boolean
  error: string | null
  onCancel: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState('')

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onCancel, pending])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onConfirm(reason.trim())
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-dialog-title"
        aria-describedby="reject-dialog-description"
        className="w-full max-w-md rounded-2xl bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <h2 id="reject-dialog-title" className="font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="rounded-full p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            aria-label="Close rejection dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <form onSubmit={submit} className="p-5">
          <p id="reject-dialog-description" className="text-sm text-gray-600">
            Reject <strong className="text-gray-900">{targetName}</strong>? {description}
          </p>
          <label htmlFor="reject-reason" className="label mt-4">
            Reason (optional)
          </label>
          <textarea
            id="reject-reason"
            className="input mt-2 min-h-24"
            autoFocus
            maxLength={500}
            placeholder="Explain the decision so the requester knows what to change."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              className="btn-outline !px-4 !py-2 text-sm"
              onClick={onCancel}
              disabled={pending}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary !px-4 !py-2 text-sm" disabled={pending}>
              {pending ? 'Rejecting…' : 'Reject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

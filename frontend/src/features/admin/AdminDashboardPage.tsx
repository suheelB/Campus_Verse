import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { ClubApprovalQueue, EventApprovalQueue } from '@/components/approvals/ApprovalQueues'
import { usePendingClubRequests, usePendingEventProposals } from '@/components/approvals/useApprovalQueues'
import { useAuth } from '@/features/auth/AuthContext'
import { adminApi } from '@/services/adminApi'
import { apiErrorMessage } from '@/services/api'

const PAGE_SIZE = 10

const entityTypes = [
  'CLUB',
  'EVENT',
  'MEMBERSHIP',
  'ANNOUNCEMENT',
  'USER',
  'TASK',
  'VOLUNTEER_OPPORTUNITY',
  'VOLUNTEER_APPLICATION',
  'CLUB_COLLABORATION',
  'EVENT_ATTENDANCE',
]

export function AdminDashboardPage() {
  const { user } = useAuth()
  const [page, setPage] = useState(0)
  const [actionInput, setActionInput] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [entityFilter, setEntityFilter] = useState('')

  const clubRequests = usePendingClubRequests()
  const eventProposals = usePendingEventProposals()
  const audit = useQuery({
    queryKey: ['admin-audit-logs', actionFilter, entityFilter, page],
    queryFn: () =>
      adminApi.auditLogs({
        action: actionFilter || undefined,
        entityType: entityFilter || undefined,
        page,
        size: PAGE_SIZE,
      }),
    retry: false,
    refetchOnMount: 'always',
    placeholderData: (previous) => previous,
  })

  const clubCount = clubRequests.data?.length ?? 0
  const eventCount = eventProposals.data?.totalElements ?? 0
  const auditPage = audit.data
  const auditEntries = auditPage?.content || []
  const hasFilters = Boolean(actionFilter || entityFilter)

  const applyActionFilter = (event: React.FormEvent) => {
    event.preventDefault()
    setActionFilter(actionInput.trim().toUpperCase())
    setPage(0)
  }
  const clearFilters = () => {
    setActionInput('')
    setActionFilter('')
    setEntityFilter('')
    setPage(0)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">
            College administration
          </p>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </span>
            Admin dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Review approval queues and follow every recorded action across your college.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/clubs/manage" className="btn-outline gap-2 !px-4 !py-2 text-sm">
            <Users className="h-4 w-4" />
            Club tools
          </Link>
          <Link to="/events" className="btn-primary gap-2 !px-4 !py-2 text-sm">
            <CalendarClock className="h-4 w-4" />
            Campus events
          </Link>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Administration summary">
        <AdminStat
          icon={ShieldCheck}
          label="Club requests"
          value={clubCount}
          detail="Waiting for college approval"
        />
        <AdminStat
          icon={CalendarClock}
          label="Event proposals"
          value={eventCount}
          detail="Awaiting a decision"
        />
        <AdminStat
          icon={ScrollText}
          label="Audit entries"
          value={auditPage?.totalElements ?? 0}
          detail={hasFilters ? 'Matching the current filters' : 'Recorded in your college'}
        />
      </section>

      <section aria-labelledby="approval-queue-heading">
        <div className="mb-4">
          <h2 id="approval-queue-heading" className="text-xl font-semibold">
            Approval queue
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Requests stay hidden from students until an administrator approves them.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <ClubApprovalQueue
            footer={
              <Link
                to="/clubs/manage"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline"
              >
                Open club tools <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
          <EventApprovalQueue
            footer={
              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline"
              >
                Browse all events <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />
        </div>
      </section>

      <section className="card overflow-hidden" aria-labelledby="audit-heading">
        <header className="border-b border-gray-100 bg-gray-50 px-5 py-4">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary-700" />
            <h2 id="audit-heading" className="text-lg font-semibold">
              Audit trail
            </h2>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            Immutable record of sensitive actions in {user?.collegeSlug || 'your college'}.
          </p>
        </header>

        <div className="border-b border-gray-100 px-5 py-4">
          <form onSubmit={applyActionFilter} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="sm:w-52">
              <span className="sr-only">Filter by entity type</span>
              <select
                className="input"
                value={entityFilter}
                onChange={(event) => {
                  setEntityFilter(event.target.value)
                  setPage(0)
                }}
              >
                <option value="">All entity types</option>
                {entityTypes.map((type) => (
                  <option key={type} value={type}>
                    {humanize(type)}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:w-64">
              <span className="sr-only">Filter by action</span>
              <input
                className="input"
                placeholder="Action, e.g. CLUB_APPROVE"
                value={actionInput}
                onChange={(event) => setActionInput(event.target.value)}
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-secondary !px-4 !py-2 text-sm">
                Filter
              </button>
              {hasFilters && (
                <button type="button" className="btn-ghost !px-4 !py-2 text-sm" onClick={clearFilters}>
                  Clear
                </button>
              )}
            </div>
          </form>
          {hasFilters && (
            <p className="mt-2 text-xs text-gray-500">
              Showing actions{actionFilter ? ` named ${actionFilter}` : ''}
              {entityFilter ? ` for ${humanize(entityFilter)}` : ''}.
            </p>
          )}
        </div>

        {audit.isLoading && (
          <p className="flex items-center gap-2 px-5 py-6 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading audit trail…
          </p>
        )}
        {audit.isError && (
          <p role="alert" className="px-5 py-6 text-sm text-red-700">
            {apiErrorMessage(audit.error, 'The audit trail could not be loaded.')}
          </p>
        )}
        {audit.isSuccess && auditEntries.length === 0 && (
          <div className="flex items-center gap-3 px-5 py-10 text-sm text-gray-600">
            <ScrollText className="h-5 w-5 text-gray-400" />
            {hasFilters ? 'No audit entries match these filters.' : 'No audit entries recorded yet.'}
          </div>
        )}

        {auditEntries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">When</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Action</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Entity</th>
                  <th scope="col" className="hidden px-5 py-3 font-semibold md:table-cell">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auditEntries.map((entry) => (
                  <tr key={entry.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                      {formatWhen(entry.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <span className="badge-primary">{humanize(entry.action)}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-gray-600">
                      {humanize(entry.entityType)}
                    </td>
                    <td className="hidden max-w-md px-5 py-3 text-gray-600 md:table-cell">
                      {summarizeDetails(entry.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {auditPage && auditPage.totalPages > 1 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-3">
            <p className="text-sm text-gray-500">
              Page {auditPage.number + 1} of {auditPage.totalPages} · {auditPage.totalElements}{' '}
              {auditPage.totalElements === 1 ? 'entry' : 'entries'}
            </p>
            <div className="flex gap-2">
              <button
                className="btn-outline !px-3 !py-1.5 text-xs"
                disabled={page === 0}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </button>
              <button
                className="btn-outline !px-3 !py-1.5 text-xs"
                disabled={auditPage.number + 1 >= auditPage.totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </button>
            </div>
          </footer>
        )}
      </section>
    </div>
  )
}

function AdminStat({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon
  label: string
  value: number
  detail: string
}) {
  return (
    <article className="card flex items-start gap-3 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-600">{label}</p>
        <p className="mt-1 text-2xl font-bold leading-none tracking-tight text-gray-950">{value}</p>
        <p className="mt-1.5 text-xs leading-4 text-gray-500">{detail}</p>
      </div>
    </article>
  )
}

function humanize(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .split('_')
    .map((part, index) => (index === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part))
    .join(' ')
}

function summarizeDetails(details: Record<string, unknown> | string) {
  if (!details || typeof details !== 'object') return typeof details === 'string' ? details : '—'
  const parts = Object.entries(details)
    .filter(([, value]) => value !== null && value !== undefined && typeof value !== 'object')
    .slice(0, 3)
    .map(([key, value]) => `${humanize(key)}: ${String(value)}`)
  return parts.length > 0 ? parts.join(' · ') : '—'
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

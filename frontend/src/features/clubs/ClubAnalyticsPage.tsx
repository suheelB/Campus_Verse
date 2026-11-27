import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ClipboardList,
  HeartHandshake,
  Loader2,
  MessageCircle,
  UserCheck,
  Users,
  Vote,
} from 'lucide-react'
import { analyticsApi } from '@/services/communityApi'
import { apiErrorMessage } from '@/services/api'
import type { ClubAnalytics as ClubAnalyticsData } from '@/types/community'

export function ClubAnalyticsPage() {
  const { id } = useParams<{ id: string }>()
  const analytics = useQuery({
    queryKey: ['club-analytics', id],
    queryFn: () => analyticsApi.club(id!),
    enabled: !!id,
    retry: false,
  })

  if (analytics.isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center text-gray-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading club analytics…
      </div>
    )
  }

  if (analytics.isError || !analytics.data) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Link to="/clubs/manage" className="inline-flex items-center gap-1 text-sm font-medium text-primary-700">
          <ArrowLeft className="h-4 w-4" /> Back to club tools
        </Link>
        <div role="alert" className="card mt-4 p-8 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-gray-400" />
          <h1 className="mt-4 text-lg font-semibold text-gray-950">Analytics unavailable</h1>
          <p className="mt-1 text-sm text-gray-600">
            {apiErrorMessage(analytics.error, 'You need club officer or administrator access to view these numbers.')}
          </p>
        </div>
      </div>
    )
  }

  const data = analytics.data
  const taskRate = data.taskTotal === 0 ? 0 : Math.round((data.taskCompleted / data.taskTotal) * 100)
  const attendanceRate = Math.round(data.attendanceRatePercent)

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 sm:px-6 lg:px-8">
      <header>
        <Link to="/clubs/manage" className="inline-flex items-center gap-1 text-sm font-medium text-primary-700">
          <ArrowLeft className="h-4 w-4" /> Back to club tools
        </Link>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Club pulse</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">{data.clubName}</h1>
            <p className="mt-2 text-gray-600">
              Membership, events, projects, volunteering, and community activity in one view.
            </p>
          </div>
          <p className="text-xs text-gray-500">
            Generated {new Date(data.generatedAt).toLocaleString()}
          </p>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Club summary">
        <Metric icon={Users} label="Active members" value={data.activeMembers} detail={`${data.pendingApplications} pending`} />
        <Metric icon={Calendar} label="Event registrations" value={data.totalRegistrations} detail={`${data.upcomingEvents} upcoming events`} />
        <Metric icon={UserCheck} label="Attendance rate" value={`${attendanceRate}%`} detail={`${data.totalAttendance} check-ins`} />
        <Metric icon={ClipboardList} label="Open tasks" value={data.taskOpen} detail={`${data.taskCompleted} of ${data.taskTotal} completed`} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6" aria-labelledby="event-health-title">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary-700" />
            <h2 id="event-health-title" className="text-lg font-semibold text-gray-950">Events & turnout</h2>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <Stat label="Total events" value={data.totalEvents} />
            <Stat label="Published" value={data.publishedEvents} />
            <Stat label="Upcoming" value={data.upcomingEvents} />
            <Stat label="Check-ins" value={data.totalAttendance} />
          </dl>
          <Progress label="Attendance among registered" value={attendanceRate} />
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="work-health-title">
          <div className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary-700" />
            <h2 id="work-health-title" className="text-lg font-semibold text-gray-950">Projects & volunteering</h2>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <Stat label="Tasks" value={data.taskTotal} />
            <Stat label="Completed" value={data.taskCompleted} />
            <Stat label="Volunteer posts" value={data.volunteerOpportunities} />
            <Stat label="Approved volunteers" value={data.approvedVolunteers} />
          </dl>
          <Progress label="Task completion" value={taskRate} />
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-2" aria-labelledby="community-health-title">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary-700" />
            <h2 id="community-health-title" className="text-lg font-semibold text-gray-950">Community activity</h2>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Discussion threads" value={data.discussionThreads} icon={MessageCircle} />
            <Stat label="Messages" value={data.discussionMessages} icon={MessageCircle} />
            <Stat label="Polls" value={data.polls} icon={Vote} />
            <Stat label="Poll votes" value={data.pollVotes} icon={Vote} />
          </div>
          <p className="mt-5 flex items-center gap-2 rounded-xl bg-primary-50 px-4 py-3 text-sm text-primary-900">
            <HeartHandshake className="h-4 w-4" />
            {data.activeMembers === 0
              ? 'Invite members to start building club activity.'
              : `${data.activeMembers} active members can join discussions and vote in polls.`}
          </p>
        </section>
      </div>

      <section className="card overflow-hidden" aria-labelledby="recent-events-title">
        <div className="border-b border-gray-100 px-5 py-4">
          <h2 id="recent-events-title" className="text-lg font-semibold text-gray-950">Recent events</h2>
          <p className="mt-1 text-sm text-gray-500">The five most recent events hosted by this club.</p>
        </div>
        {data.recentEvents.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">No events hosted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Registered</th>
                  <th className="px-5 py-3 text-right font-semibold">Attended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.recentEvents.map((event) => (
                  <tr key={event.id}>
                    <td className="px-5 py-3">
                      <Link to={`/events/${event.id}`} className="font-medium text-gray-900 hover:text-primary-700">
                        {event.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{new Date(event.startsAt).toLocaleDateString()}</td>
                    <td className="px-5 py-3">
                      <span className="badge bg-gray-100 text-gray-700">{event.status}</span>
                    </td>
                    <td className="px-5 py-3 text-right text-gray-700">{event.registeredCount}</td>
                    <td className="px-5 py-3 text-right text-gray-700">{event.attendedCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Users
  label: string
  value: string | number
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

function Stat({ label, value, icon: Icon }: { label: string; value: number; icon?: typeof Users }) {
  return (
    <div className="rounded-xl bg-gray-50 px-4 py-3">
      <dt className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </dt>
      <dd className="mt-1 text-xl font-bold text-gray-950">{value}</dd>
    </div>
  )
}

function Progress({ label, value }: { label: string; value: number }) {
  const bounded = Math.max(0, Math.min(100, value))
  return (
    <div className="mt-5">
      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-gray-600">
        <span>{label}</span>
        <span>{bounded}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div className="h-2 rounded-full bg-primary-600" style={{ width: `${bounded}%` }} />
      </div>
    </div>
  )
}

export type { ClubAnalyticsData }

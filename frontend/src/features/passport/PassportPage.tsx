import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  CalendarCheck,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { passportApi } from '@/services/passportApi'
import type { PassportContributionType } from '@/types/passport'

const contributionStyles: Record<
  PassportContributionType,
  { label: string; icon: LucideIcon; tone: string }
> = {
  EVENT_ATTENDANCE: {
    label: 'Event attendance',
    icon: CalendarCheck,
    tone: 'bg-primary-50 text-primary-700',
  },
  TASK_COMPLETED: {
    label: 'Task completed',
    icon: ClipboardCheck,
    tone: 'bg-emerald-50 text-emerald-700',
  },
  VOLUNTEER_SERVICE: {
    label: 'Volunteer service',
    icon: HeartHandshake,
    tone: 'bg-amber-50 text-amber-700',
  },
}

export function PassportPage() {
  const passport = useQuery({ queryKey: ['passport', 'me'], queryFn: passportApi.me })

  if (passport.isLoading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center text-gray-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading your passport…
      </div>
    )
  }

  if (passport.isError || !passport.data) {
    return (
      <div className="mx-auto max-w-6xl">
        <div role="alert" className="card p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-gray-400" />
          <h1 className="mt-4 text-xl font-semibold">We couldn’t load your passport</h1>
          <p className="mt-2 text-sm text-gray-600">
            Your verified record is private to your account. Try again in a moment.
          </p>
          <button className="btn-outline mt-5" onClick={() => void passport.refetch()}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  const { summary, clubs, timeline } = passport.data
  const initials = passport.data.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">
            P2 · Student recognition
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">
            Contribution passport
          </h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            A verified record of the events you attended, work you completed, causes you served,
            and clubs where you led.
          </p>
        </div>
        <span className="badge-success w-fit gap-1.5">
          <BadgeCheck className="h-4 w-4" /> Verified activity only
        </span>
      </header>

      <section className="relative overflow-hidden rounded-3xl bg-primary-900 p-6 text-white sm:p-8">
        <div
          className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-primary-500/25 blur-3xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold tracking-wide ring-1 ring-white/20">
              {initials || 'S'}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-primary-200">{passport.data.collegeName}</p>
              <h2 className="mt-1 truncate text-2xl font-semibold">{passport.data.displayName}</h2>
              <p className="mt-1 truncate text-sm text-primary-200">{passport.data.email}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/15">
            <p className="flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-accent-300" /> Campus contribution record
            </p>
            <p className="mt-1 text-primary-200">
              Generated {formatDate(passport.data.generatedAt)}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="passport-summary-title">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 id="passport-summary-title" className="text-xl font-semibold text-gray-950">
              Your impact at a glance
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Only attendance, completed work, approved service, and active roles count.
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <PassportStat icon={CalendarCheck} label="Events attended" value={summary.verifiedEvents} />
          <PassportStat icon={ClipboardCheck} label="Tasks completed" value={summary.completedTasks} />
          <PassportStat icon={HeartHandshake} label="Volunteer placements" value={summary.volunteerPlacements} />
          <PassportStat icon={Clock} label="Volunteer hours" value={summary.volunteerHours} suffix="h" />
          <PassportStat icon={Users} label="Active clubs" value={summary.activeClubs} />
          <PassportStat icon={Award} label="Leadership roles" value={summary.leadershipRoles} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_0.9fr]">
        <section className="card p-6" aria-labelledby="passport-timeline-title">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 id="passport-timeline-title" className="text-lg font-semibold text-gray-950">
                Verified timeline
              </h2>
              <p className="mt-1 text-sm text-gray-500">Your contributions, newest first.</p>
            </div>
            <span className="badge-primary">{timeline.length}</span>
          </div>

          {timeline.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 px-6 py-12 text-center">
              <Award className="mx-auto h-9 w-9 text-gray-400" />
              <h3 className="mt-3 font-semibold text-gray-900">Your record starts here</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-gray-600">
                Attend a campus event, complete a task, or join a volunteer opportunity to add
                verified activity.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link className="btn-outline !px-4 !py-2 text-sm" to="/events">Browse events</Link>
                <Link className="btn-ghost !px-4 !py-2 text-sm" to="/volunteer">Find a cause</Link>
              </div>
            </div>
          ) : (
            <ol className="relative space-y-3 border-l border-gray-200 pl-5">
              {timeline.map((item) => {
                const meta = contributionStyles[item.type]
                const href =
                  item.type === 'EVENT_ATTENDANCE'
                    ? `/events/${item.referenceId}`
                    : item.type === 'TASK_COMPLETED'
                      ? '/tasks'
                      : '/volunteer'
                return (
                  <li key={`${item.type}-${item.referenceId}`} className="relative">
                    <span
                      className={`absolute -left-[2.05rem] top-5 flex h-6 w-6 items-center justify-center rounded-full ring-4 ring-white ${meta.tone}`}
                    >
                      <meta.icon className="h-3.5 w-3.5" />
                    </span>
                    <Link
                      to={href}
                      className="block rounded-2xl border border-gray-100 p-4 transition-colors hover:border-primary-200 hover:bg-primary-50/40"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                            {meta.label}
                          </p>
                          <h3 className="mt-1 font-semibold text-gray-950">{item.title}</h3>
                          <p className="mt-1 text-sm text-gray-600">{item.organization}</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-gray-400" />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                        <span>{formatDate(item.occurredAt)}</span>
                        {item.hours != null && <span>{item.hours} volunteer hours</span>}
                        {item.type === 'TASK_COMPLETED' && item.detail && (
                          <span>{titleCase(item.detail)} priority</span>
                        )}
                        {item.type === 'EVENT_ATTENDANCE' && item.detail && (
                          <span>{item.detail}</span>
                        )}
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <aside className="space-y-6">
          <section className="card p-6" aria-labelledby="passport-clubs-title">
            <h2 id="passport-clubs-title" className="text-lg font-semibold text-gray-950">
              Club record
            </h2>
            <p className="mt-1 text-sm text-gray-500">Active memberships and roles.</p>
            {clubs.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-gray-300 p-5 text-center">
                <Users className="mx-auto h-7 w-7 text-gray-400" />
                <p className="mt-2 text-sm text-gray-600">No active club memberships yet.</p>
                <Link to="/clubs" className="btn-outline mt-4 !px-4 !py-2 text-sm">Explore clubs</Link>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-gray-100">
                {clubs.map((club) => (
                  <li key={club.clubId} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/clubs/${club.clubId}`}
                          className="font-medium text-gray-950 hover:text-primary-700"
                        >
                          {club.clubName}
                        </Link>
                        <p className="mt-0.5 text-sm text-gray-600">{club.roleName}</p>
                        {club.joinedAt && (
                          <p className="mt-1 text-xs text-gray-500">
                            Joined {formatDate(club.joinedAt)}
                          </p>
                        )}
                      </div>
                      {club.leadership && (
                        <span className="badge-warning shrink-0 gap-1">
                          <Award className="h-3.5 w-3.5" /> Leader
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-primary-100 bg-primary-50 p-5">
            <h2 className="flex items-center gap-2 font-semibold text-primary-900">
              <ShieldCheck className="h-4 w-4" /> How verification works
            </h2>
            <p className="mt-2 text-sm leading-6 text-primary-800">
              This passport is generated from records already confirmed by event organizers, club
              managers, and the platform. Pending applications, open tasks, and registrations
              without attendance are excluded.
            </p>
          </section>
        </aside>
      </div>
    </div>
  )
}

function PassportStat({
  icon: Icon,
  label,
  value,
  suffix,
}: {
  icon: LucideIcon
  label: string
  value: number
  suffix?: string
}) {
  return (
    <article className="card flex items-center gap-4 p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-2xl font-bold leading-none text-gray-950">
          {value}{suffix}
        </p>
        <p className="mt-1.5 text-sm text-gray-600">{label}</p>
      </div>
    </article>
  )
}

function formatDate(value: string | null) {
  if (!value) return 'Date unavailable'
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function titleCase(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase()
}

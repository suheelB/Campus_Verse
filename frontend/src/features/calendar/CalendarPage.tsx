import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, MapPin } from 'lucide-react'
import { eventsApi } from '@/services/eventsApi'
import type { CalendarEvent } from '@/types/event'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarPage() {
  const today = new Date()
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))

  const { gridStart, gridEnd } = useMemo(() => {
    const start = new Date(month.getFullYear(), month.getMonth(), 1)
    start.setDate(1 - start.getDay())
    const end = new Date(start)
    end.setDate(end.getDate() + 42)
    return { gridStart: start, gridEnd: end }
  }, [month])

  const calendar = useQuery({
    queryKey: ['calendar', gridStart.toISOString(), gridEnd.toISOString()],
    queryFn: () => eventsApi.calendar(gridStart.toISOString(), gridEnd.toISOString()),
  })

  const eventsByDay = useMemo(() => {
    const grouped = new Map<string, CalendarEvent[]>()
    for (const event of calendar.data ?? []) {
      const key = dayKey(new Date(event.startsAt))
      const list = grouped.get(key) ?? []
      list.push(event)
      grouped.set(key, list)
    }
    return grouped
  }, [calendar.data])

  const days = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart)
    date.setDate(date.getDate() + index)
    return date
  })

  const monthLabel = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Your schedule</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Shared calendar</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Events from every club you belong to, plus anything you registered for.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn-ghost !px-3"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="min-w-40 text-center text-sm font-semibold text-gray-900">{monthLabel}</p>
          <button
            className="btn-ghost !px-3"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <button
            className="btn-outline !px-3 !py-1.5 text-xs"
            onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}
          >
            Today
          </button>
        </div>
      </header>

      {calendar.isError && (
        <div role="alert" className="card p-6 text-center">
          <p className="font-medium text-red-700">Couldn’t load your calendar.</p>
          <button className="btn-outline mt-4" onClick={() => void calendar.refetch()}>Try again</button>
        </div>
      )}

      <section
        className="card overflow-hidden"
        aria-label={`${monthLabel} calendar`}
        aria-describedby="calendar-scroll-hint"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <CalendarDays className="h-4 w-4 text-primary-700" /> {monthLabel}
          </div>
          {calendar.isFetching && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
        </div>

        <p id="calendar-scroll-hint" className="border-b border-gray-100 px-5 py-2 text-xs text-gray-500 sm:hidden">
          Swipe sideways to see the full week.
        </p>
        <div className="overflow-x-auto">
          <div className="min-w-[46rem]">
            <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              {WEEKDAYS.map((day) => (
                <div key={day} className="px-2 py-2.5">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((date) => {
                const inMonth = date.getMonth() === month.getMonth()
                const isToday = sameDay(date, today)
                const events = eventsByDay.get(dayKey(date)) ?? []
                return (
                  <div
                    key={date.toISOString()}
                    className={`min-h-28 border-b border-r border-gray-100 p-1.5 last:border-r-0 ${
                      inMonth ? 'bg-white' : 'bg-gray-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isToday
                            ? 'bg-primary-600 text-white'
                            : inMonth
                              ? 'text-gray-700'
                              : 'text-gray-400'
                        }`}
                      >
                        {date.getDate()}
                      </span>
                    </div>
                    <div className="mt-1 space-y-1">
                      {events.slice(0, 3).map((event) => (
                        <Link
                          key={event.id}
                          to={`/events/${event.id}`}
                          className="block truncate rounded-md bg-primary-50 px-1.5 py-1 text-[11px] font-medium text-primary-800 hover:bg-primary-100"
                          title={`${event.title} · ${event.clubName}`}
                        >
                          {formatTime(event.startsAt)} {event.title}
                        </Link>
                      ))}
                      {events.length > 3 && (
                        <p className="px-1.5 text-[10px] font-medium text-gray-500">
                          +{events.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5" aria-labelledby="month-events-title">
        <h2 id="month-events-title" className="text-lg font-semibold text-gray-950">
          Events this month
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Everything in {monthLabel}, including events registered outside your clubs.
        </p>
        {calendar.isLoading && (
          <p className="mt-4 flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading events…
          </p>
        )}
        {!calendar.isLoading && monthEvents(calendar.data ?? [], month).length === 0 && (
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500">
            Nothing on the calendar this month.
          </p>
        )}
        <ul className="mt-4 divide-y divide-gray-100">
          {monthEvents(calendar.data ?? [], month).map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <Link to={`/events/${event.id}`} className="font-medium text-gray-950 hover:text-primary-700">
                  {event.title}
                </Link>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                  <span>{new Date(event.startsAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  <span>{event.clubName}</span>
                  {event.venue && (
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{event.venue}</span>
                  )}
                </p>
              </div>
              {event.userRegistrationStatus && (
                <span className="badge-success">{event.userRegistrationStatus}</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function sameDay(a: Date, b: Date): boolean {
  return dayKey(a) === dayKey(b)
}

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function monthEvents(events: CalendarEvent[], month: Date): CalendarEvent[] {
  return events
    .filter((event) => {
      const date = new Date(event.startsAt)
      return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth()
    })
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
}

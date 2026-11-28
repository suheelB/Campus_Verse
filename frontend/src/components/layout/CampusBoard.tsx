import { Link } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'

const week = [
  {
    day: '28',
    month: 'Nov',
    title: 'Intro to ROS workshop',
    club: 'Robotics Society',
    place: 'Engineering Lab 204',
    tag: 'Open',
  },
  {
    day: '29',
    month: 'Nov',
    title: 'Open mic night',
    club: 'Film & Music Collective',
    place: 'Student Union, Main Hall',
    tag: '18 spots',
  },
  {
    day: '30',
    month: 'Nov',
    title: 'Case interview clinic',
    club: 'Consulting Club',
    place: 'Business School, Room 3B',
    tag: 'Waitlist',
  },
]

export function CampusBoard() {
  return (
    <aside className="relative lg:mt-2" aria-label="Sample week of campus events">
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm shadow-gray-900/5">
        <div className="flex items-baseline justify-between gap-3 border-t-[3px] border-accent-400 px-5 pb-4 pt-4">
          <h2 className="font-display text-base font-semibold text-gray-950">
            On campus this week
          </h2>
          <span className="text-xs text-gray-500">Nov 24 – 30</span>
        </div>

        <ul>
          {week.map((event) => (
            <li
              key={event.title}
              className="flex gap-4 border-t border-gray-100 px-5 py-4"
            >
              <span className="flex w-11 shrink-0 flex-col items-center justify-center rounded border border-gray-200 bg-gray-50 py-1.5">
                <span className="font-display text-lg leading-none text-gray-950">
                  {event.day}
                </span>
                <span className="mt-1 text-[10px] font-semibold text-gray-500">
                  {event.month}
                </span>
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-950">{event.title}</p>
                <p className="mt-0.5 truncate text-xs text-gray-600">{event.club}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  <span className="truncate">{event.place}</span>
                </p>
              </div>

              <span className="badge-primary hidden self-start whitespace-nowrap sm:inline-flex">
                {event.tag}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 px-5 py-3">
          <span className="text-xs text-gray-500">One calendar for every club</span>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-800 hover:text-primary-900"
          >
            Browse events
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </aside>
  )
}

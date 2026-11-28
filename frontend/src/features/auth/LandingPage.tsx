import { Link } from 'react-router-dom'
import { BadgeCheck, CalendarDays, Check, Compass, Megaphone } from 'lucide-react'
import { HeroSection } from '@/components/layout/HeroSection'

const features = [
  {
    icon: Compass,
    title: 'Clubs worth joining',
    description:
      'Browse every student community on your campus, send one request, and see exactly where it stands.',
  },
  {
    icon: CalendarDays,
    title: 'Events without the group chat',
    description:
      'Publish an event, take registrations with a waitlist, and check people in at the door.',
  },
  {
    icon: Megaphone,
    title: 'Notices that land',
    description:
      'Send an announcement to one club or the whole college, with read receipts so nothing disappears.',
  },
  {
    icon: BadgeCheck,
    title: 'Records that hold up',
    description:
      'Attendance, contribution passports, certificates, and handover notes kept in one verified place.',
  },
]

const operations = [
  'Venue requests with conflict checks',
  'Equipment inventory and loans',
  'Budgets, expenses, and approvals',
  'Sponsor contacts and commitments',
  'Leadership handover checklists',
  'Mentorship between students',
]

export function LandingPage() {
  return (
    <div className="w-full">
      <HeroSection />

      <section id="features" className="border-b border-gray-200 bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <h2 className="max-w-md text-3xl leading-tight text-gray-950 sm:text-[2.5rem]">
              What you can do here
            </h2>
            <p className="max-w-xl text-gray-600 lg:justify-self-end">
              CampusVerse is the shared desk for student life: discovery for students, real
              tooling for officers, and a clean record for the college office.
            </p>
          </div>

          <div className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="border-t border-gray-300 pt-5">
                <feature.icon
                  className="h-5 w-5 text-primary-700"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <h3 className="mt-4 font-semibold text-gray-950">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-primary-900 py-16 text-primary-50 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:px-8">
          <div>
            <h2 className="max-w-sm text-3xl leading-tight text-white sm:text-[2.5rem]">
              The unglamorous parts, handled.
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-primary-100">
              Booking the room, splitting the budget, chasing the sponsor, passing the keys to
              next year&rsquo;s committee — it all lives next to the club it belongs to.
            </p>
            <Link
              to="/register"
              className="mt-9 inline-flex items-center justify-center rounded-md bg-paper px-6 py-3 text-sm font-semibold text-primary-900 transition-colors hover:bg-white"
            >
              Create an account
            </Link>
          </div>

          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {operations.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 border-t border-white/15 pt-3 text-sm leading-6 text-primary-50"
              >
                <Check className="mt-0.5 h-4 w-4 flex-none text-accent-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-gray-200 bg-paper">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-700">
                  <svg
                    className="h-4 w-4 text-white"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 21V10.5a8 8 0 0 1 16 0V21" />
                    <path d="M9 21v-4a3 3 0 0 1 6 0v4" />
                  </svg>
                </div>
                <span className="font-display text-lg font-semibold tracking-tight text-gray-950">
                  CampusVerse
                </span>
              </div>
              <p className="mt-4 max-w-sm text-sm leading-6 text-gray-600">
                The shared desk for student communities: clubs, events, and the operations behind
                them. College-scoped data, role-based access, verified records.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-950">Platform</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
                <li>
                  <Link to="/clubs" className="hover:text-gray-950">
                    Club directory
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="hover:text-gray-950">
                    Upcoming events
                  </Link>
                </li>
                <li>
                  <Link to="/announcements" className="hover:text-gray-950">
                    Announcements
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-950">Account</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-gray-600">
                <li>
                  <Link to="/login" className="hover:text-gray-950">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-gray-950">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-gray-950">
                    Student dashboard
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-2 border-t border-gray-200 pt-6 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
            <span>&copy; {new Date().getFullYear()} CampusVerse. Built for student life.</span>
            <span>Each college sees only its own data.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

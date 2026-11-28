import { Link } from 'react-router-dom'
import { CampusBoard } from './CampusBoard'

export function HeroSection() {
  return (
    <section className="border-b border-gray-200 bg-paper">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:px-8 lg:py-20">
        <div className="max-w-xl">
          <h1 className="text-[2.6rem] leading-[1.02] text-gray-950 sm:text-6xl lg:text-[4rem]">
            Campus life,
            <br />
            in one place.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-gray-600">
            Find the clubs worth your Tuesday nights, put an event on the calendar in one
            click, and keep the bookings, budgets, and records your officers actually need.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link to="/register" className="btn-primary px-6 py-3">
              Create an account
            </Link>
            <Link
              to="/login"
              className="text-sm font-semibold text-primary-800 underline decoration-accent-400 decoration-2 underline-offset-4 hover:text-primary-900"
            >
              Sign in to your campus
            </Link>
          </div>
          <p className="mt-8 border-t border-gray-200 pt-4 text-sm text-gray-500">
            Built for one college at a time — your community, your records.
          </p>
        </div>

        <CampusBoard />
      </div>
    </section>
  )
}

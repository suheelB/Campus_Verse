import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, CalendarClock, Loader2, MapPin, Plus, Users } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { venuesApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDateTime, toIso } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function VenuesPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showVenueForm, setShowVenueForm] = useState(false)
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [notice, setNotice] = useState('')

  const venues = useQuery({ queryKey: ['venues'], queryFn: venuesApi.list })
  const bookings = useQuery({
    queryKey: ['venue-bookings', clubId],
    queryFn: () => venuesApi.bookings(clubId),
    enabled: !!clubId,
  })

  const invalidate = async () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['venues'] }),
    queryClient.invalidateQueries({ queryKey: ['venue-bookings'] }),
  ])
  const createVenue = useMutation({ mutationFn: venuesApi.create, onSuccess: async () => {
    setShowVenueForm(false); setNotice('Venue added to the college catalog.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not add venue.')) })
  const requestBooking = useMutation({ mutationFn: venuesApi.request, onSuccess: async () => {
    setShowBookingForm(false); setNotice('Booking request sent for administrator approval.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not request this venue.')) })
  const decide = useMutation({ mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
    venuesApi.decide(id, approve), onSuccess: async () => { setNotice('Booking decision saved.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not save this decision.')) })
  const cancel = useMutation({ mutationFn: venuesApi.cancel, onSuccess: async () => { setNotice('Booking cancelled.'); await invalidate() },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not cancel this booking.')) })

  function submitVenue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    const capacity = String(form.get('capacity') || '').trim()
    createVenue.mutate({ name: String(form.get('name') || '').trim(), location: String(form.get('location') || '').trim() || undefined, description: String(form.get('description') || '').trim() || undefined, capacity: capacity ? Number(capacity) : undefined })
  }
  function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    requestBooking.mutate({ clubId, venueId: String(form.get('venueId') || ''), title: String(form.get('title') || '').trim(), purpose: String(form.get('purpose') || '').trim() || undefined, startsAt: toIso(form.get('startsAt'))!, endsAt: toIso(form.get('endsAt'))! })
  }

  return (
    <OperationsPage eyebrow="P2 · Club operations" title="Venue booking" description="Find a campus space, request it for your club, and let college administrators approve conflict-free bookings." actions={
      <div className="flex flex-wrap gap-2">
        {user?.collegeAdmin && <button className="btn-outline gap-2" onClick={() => setShowVenueForm((open) => !open)}><Plus className="h-4 w-4" /> Add venue</button>}
        {clubId && <button className="btn-primary gap-2" onClick={() => setShowBookingForm((open) => !open)}><CalendarClock className="h-4 w-4" /> Request booking</button>}
      </div>}>
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {manageable.length > 0 && <section className="card p-5"><label className="label" htmlFor="venue-club">Booking for club</label><select id="venue-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => setClubId(event.target.value)}>{manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></section>}

      {showVenueForm && <section className="card p-6"><h2 className="text-xl font-semibold">Add a venue</h2><form onSubmit={submitVenue} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Name</span><input className="input" name="name" required maxLength={200} placeholder="Main auditorium" /></label><label className="space-y-1.5"><span className="label">Location <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="location" maxLength={300} placeholder="Student Centre, 2nd floor" /></label><label className="space-y-1.5"><span className="label">Capacity <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="capacity" type="number" min={1} /></label><label className="space-y-1.5"><span className="label">Description <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="description" maxLength={5000} placeholder="AV equipment, access notes…" /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={createVenue.isPending}>Add venue</button><button className="btn-outline" type="button" onClick={() => setShowVenueForm(false)}>Cancel</button></div></form></section>}

      {showBookingForm && clubId && <section className="card p-6"><h2 className="text-xl font-semibold">Request a venue</h2><form onSubmit={submitBooking} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Venue</span><select className="input" name="venueId" required><option value="">Select a venue</option>{(venues.data ?? []).filter((venue) => venue.status === 'ACTIVE').map((venue) => <option key={venue.id} value={venue.id}>{venue.name}{venue.capacity ? ` · ${venue.capacity} seats` : ''}</option>)}</select></label><label className="space-y-1.5"><span className="label">Event title</span><input className="input" name="title" required maxLength={200} placeholder="Club meeting" /></label><label className="space-y-1.5"><span className="label">Starts</span><input className="input" name="startsAt" type="datetime-local" required /></label><label className="space-y-1.5"><span className="label">Ends</span><input className="input" name="endsAt" type="datetime-local" required /></label><label className="space-y-1.5 md:col-span-2"><span className="label">Purpose <span className="font-normal text-gray-500">(optional)</span></span><textarea className="input h-20" name="purpose" maxLength={5000} /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={requestBooking.isPending}>{requestBooking.isPending ? 'Requesting…' : 'Send request'}</button><button className="btn-outline" type="button" onClick={() => setShowBookingForm(false)}>Cancel</button></div></form></section>}

      <section aria-labelledby="venue-catalog-title"><h2 id="venue-catalog-title" className="text-xl font-semibold">Campus venues</h2><div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{venues.isLoading ? <Loading /> : (venues.data ?? []).map((venue) => <article key={venue.id} className="card p-5"><div className="flex items-start justify-between gap-3"><Building2 className="h-5 w-5 text-primary-700" /><StatusBadge status={venue.status} /></div><h3 className="mt-3 font-semibold">{venue.name}</h3>{venue.location && <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-600"><MapPin className="h-3.5 w-3.5" /> {venue.location}</p>}{venue.capacity && <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-600"><Users className="h-3.5 w-3.5" /> {venue.capacity} people</p>}{venue.description && <p className="mt-2 text-sm text-gray-600">{venue.description}</p>}</article>)}</div></section>

      <section className="card p-6" aria-labelledby="venue-bookings-title"><div className="flex items-center justify-between gap-3"><div><h2 id="venue-bookings-title" className="text-xl font-semibold">Bookings</h2><p className="mt-1 text-sm text-gray-500">Pending and decided requests for the selected club.</p></div><span className="badge-primary">{bookings.data?.length ?? 0}</span></div>{!clubId ? <p className="mt-5 text-sm text-gray-500">Manage a club to request and review venue bookings.</p> : bookings.isLoading ? <Loading /> : (bookings.data ?? []).length === 0 ? <div className="mt-5"><EmptyState icon={CalendarClock} title="No bookings yet" description="Request a venue for your next club event." /></div> : <div className="mt-5 divide-y divide-gray-100">{(bookings.data ?? []).map((booking) => <div key={booking.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{booking.title}</p><p className="mt-1 text-sm text-gray-600">{booking.venueName} · {formatDateTime(booking.startsAt)} → {formatDateTime(booking.endsAt)}</p><p className="mt-1 text-xs text-gray-500">Requested by {booking.requestedByName}</p></div><div className="flex flex-wrap items-center gap-2"><StatusBadge status={booking.status} />{user?.collegeAdmin && booking.status === 'PENDING' && <><button className="btn-primary !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: booking.id, approve: true })}>Approve</button><button className="btn-outline !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: booking.id, approve: false })}>Reject</button></>}{(booking.status === 'PENDING' || booking.status === 'APPROVED') && <button className="btn-ghost !px-3 !py-1.5 text-xs text-red-600" disabled={cancel.isPending} onClick={() => cancel.mutate(booking.id)}>Cancel</button>}</div></div>{booking.decisionNote && <p className="mt-2 text-sm text-gray-500">Decision: {booking.decisionNote}</p>}</div>)}</div>}</section>
    </OperationsPage>
  )
}

function Loading() { return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…</div> }

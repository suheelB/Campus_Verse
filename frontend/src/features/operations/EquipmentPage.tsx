import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Boxes, CalendarClock, Loader2, Plus, Wrench } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { equipmentApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDateTime, toIso } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function EquipmentPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showItemForm, setShowItemForm] = useState(false)
  const [showBookingForm, setShowBookingForm] = useState(false)
  const [notice, setNotice] = useState('')

  const items = useQuery({ queryKey: ['equipment-items'], queryFn: equipmentApi.list })
  const bookings = useQuery({
    queryKey: ['equipment-bookings', clubId],
    queryFn: () => equipmentApi.bookings(clubId),
    enabled: !!clubId,
  })

  const invalidate = async () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['equipment-items'] }),
    queryClient.invalidateQueries({ queryKey: ['equipment-bookings'] }),
  ])
  const createItem = useMutation({ mutationFn: equipmentApi.create, onSuccess: async () => {
    setShowItemForm(false); setNotice('Equipment added to inventory.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not add equipment.')) })
  const requestBooking = useMutation({ mutationFn: equipmentApi.request, onSuccess: async () => {
    setShowBookingForm(false); setNotice('Equipment request sent for owner approval.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not request equipment.')) })
  const decide = useMutation({ mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
    equipmentApi.decide(id, approve), onSuccess: async () => { setNotice('Equipment decision saved.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not save this decision.')) })
  const cancel = useMutation({ mutationFn: equipmentApi.cancel, onSuccess: async () => { setNotice('Equipment booking cancelled.'); await invalidate() },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not cancel this booking.')) })

  function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    createItem.mutate({ clubId: String(form.get('ownerClubId') || '') || undefined, name: String(form.get('name') || '').trim(), category: String(form.get('category') || '').trim() || undefined, description: String(form.get('description') || '').trim() || undefined, totalQuantity: Number(form.get('totalQuantity') || 1) })
  }
  function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    requestBooking.mutate({ clubId, equipmentId: String(form.get('equipmentId') || ''), quantity: Number(form.get('quantity') || 1), purpose: String(form.get('purpose') || '').trim() || undefined, startsAt: toIso(form.get('startsAt'))!, endsAt: toIso(form.get('endsAt'))! })
  }
  const itemFor = (equipmentId: string) => (items.data ?? []).find((item) => item.id === equipmentId)
  const canDecide = (equipmentId: string) => !!user?.collegeAdmin || itemFor(equipmentId)?.clubId === clubId

  return (
    <OperationsPage eyebrow="P2 · Club operations" title="Equipment inventory" description="Track shared gear, request what your club needs, and approve bookings without double-booking stock." actions={
      <div className="flex flex-wrap gap-2">
        {(user?.collegeAdmin || clubId) && <button className="btn-outline gap-2" onClick={() => setShowItemForm((open) => !open)}><Plus className="h-4 w-4" /> Add equipment</button>}
        {clubId && <button className="btn-primary gap-2" onClick={() => setShowBookingForm((open) => !open)}><CalendarClock className="h-4 w-4" /> Book equipment</button>}
      </div>}>
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {manageable.length > 0 && <section className="card p-5"><label className="label" htmlFor="equipment-club">Booking for club</label><select id="equipment-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => setClubId(event.target.value)}>{manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></section>}

      {showItemForm && <section className="card p-6"><h2 className="text-xl font-semibold">Add equipment</h2><form onSubmit={submitItem} className="mt-5 grid gap-4 md:grid-cols-2">{user?.collegeAdmin && <label className="space-y-1.5"><span className="label">Owner</span><select className="input" name="ownerClubId"><option value="">College-wide</option>{manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label>}<label className="space-y-1.5"><span className="label">Name</span><input className="input" name="name" required maxLength={200} placeholder="Portable projector" /></label><label className="space-y-1.5"><span className="label">Category <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="category" maxLength={100} placeholder="AV" /></label><label className="space-y-1.5"><span className="label">Total quantity</span><input className="input" name="totalQuantity" type="number" min={1} defaultValue={1} required /></label><label className="space-y-1.5 md:col-span-2"><span className="label">Description <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="description" maxLength={5000} /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={createItem.isPending}>Add to inventory</button><button className="btn-outline" type="button" onClick={() => setShowItemForm(false)}>Cancel</button></div></form></section>}

      {showBookingForm && clubId && <section className="card p-6"><h2 className="text-xl font-semibold">Book equipment</h2><form onSubmit={submitBooking} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Equipment</span><select className="input" name="equipmentId" required><option value="">Select equipment</option>{(items.data ?? []).filter((item) => item.status === 'ACTIVE').map((item) => <option key={item.id} value={item.id}>{item.name} ({item.totalQuantity} available)</option>)}</select></label><label className="space-y-1.5"><span className="label">Quantity</span><input className="input" name="quantity" type="number" min={1} defaultValue={1} required /></label><label className="space-y-1.5"><span className="label">Starts</span><input className="input" name="startsAt" type="datetime-local" required /></label><label className="space-y-1.5"><span className="label">Ends</span><input className="input" name="endsAt" type="datetime-local" required /></label><label className="space-y-1.5 md:col-span-2"><span className="label">Purpose <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="purpose" maxLength={5000} /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={requestBooking.isPending}>{requestBooking.isPending ? 'Requesting…' : 'Send request'}</button><button className="btn-outline" type="button" onClick={() => setShowBookingForm(false)}>Cancel</button></div></form></section>}

      <section aria-labelledby="equipment-catalog-title"><h2 id="equipment-catalog-title" className="text-xl font-semibold">Inventory</h2><div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{items.isLoading ? <Loading /> : (items.data ?? []).map((item) => <article key={item.id} className="card p-5"><div className="flex items-start justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700"><Wrench className="h-5 w-5" /></span><StatusBadge status={item.status} /></div><h3 className="mt-3 font-semibold">{item.name}</h3><p className="mt-1 text-sm text-gray-600">{item.clubName || 'College-wide'} {item.category ? `· ${item.category}` : ''}</p><p className="mt-2 text-sm text-gray-600"><Boxes className="mr-1 inline h-3.5 w-3.5" /> {item.totalQuantity} total</p>{item.description && <p className="mt-2 text-sm text-gray-600">{item.description}</p>}</article>)}</div></section>

      <section className="card p-6" aria-labelledby="equipment-bookings-title"><div className="flex items-center justify-between gap-3"><div><h2 id="equipment-bookings-title" className="text-xl font-semibold">Bookings</h2><p className="mt-1 text-sm text-gray-500">Requests for the selected club and their decisions.</p></div><span className="badge-primary">{bookings.data?.length ?? 0}</span></div>{!clubId ? <p className="mt-5 text-sm text-gray-500">Manage a club to request equipment.</p> : bookings.isLoading ? <Loading /> : (bookings.data ?? []).length === 0 ? <div className="mt-5"><EmptyState icon={CalendarClock} title="No equipment bookings" description="Request shared gear for your next event." /></div> : <div className="mt-5 divide-y divide-gray-100">{(bookings.data ?? []).map((booking) => <div key={booking.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{booking.equipmentName} × {booking.quantity}</p><p className="mt-1 text-sm text-gray-600">{booking.clubName} · {formatDateTime(booking.startsAt)} → {formatDateTime(booking.endsAt)}</p><p className="mt-1 text-xs text-gray-500">Requested by {booking.requestedByName}</p></div><div className="flex flex-wrap items-center gap-2"><StatusBadge status={booking.status} />{booking.status === 'PENDING' && canDecide(booking.equipmentId) && <><button className="btn-primary !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: booking.id, approve: true })}>Approve</button><button className="btn-outline !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: booking.id, approve: false })}>Reject</button></>}{(booking.status === 'PENDING' || booking.status === 'APPROVED') && <button className="btn-ghost !px-3 !py-1.5 text-xs text-red-600" disabled={cancel.isPending} onClick={() => cancel.mutate(booking.id)}>Cancel</button>}</div></div>{booking.decisionNote && <p className="mt-2 text-sm text-gray-500">Decision: {booking.decisionNote}</p>}</div>)}</div>}</section>
    </OperationsPage>
  )
}

function Loading() { return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…</div> }

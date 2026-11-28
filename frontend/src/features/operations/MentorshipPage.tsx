import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, GraduationCap, Loader2, MessageCircle, Plus, X } from 'lucide-react'
import { useAuth } from '@/features/auth/AuthContext'
import { mentorshipApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDate } from './shared'

export function MentorshipPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const [showOfferForm, setShowOfferForm] = useState(false)
  const [requesting, setRequesting] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  const offers = useQuery({ queryKey: ['mentorship-offers'], queryFn: mentorshipApi.offers })
  const requests = useQuery({ queryKey: ['mentorship-requests'], queryFn: mentorshipApi.requests })
  const invalidate = async () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['mentorship-offers'] }),
    queryClient.invalidateQueries({ queryKey: ['mentorship-requests'] }),
  ])
  const createOffer = useMutation({ mutationFn: mentorshipApi.createOffer, onSuccess: async () => {
    setShowOfferForm(false); setNotice('Your mentorship offer is open to students.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not publish mentorship offer.')) })
  const updateOffer = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) =>
    mentorshipApi.updateOffer(id, { status }), onSuccess: async () => { setNotice('Mentorship offer updated.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update offer.')) })
  const request = useMutation({ mutationFn: ({ id, message }: { id: string; message: string }) =>
    mentorshipApi.request(id, message || undefined), onSuccess: async () => {
    setRequesting(null); setNotice('Mentorship request sent.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not send mentorship request.')) })
  const decide = useMutation({ mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
    mentorshipApi.decide(id, approve), onSuccess: async () => { setNotice('Mentorship request updated.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update request.')) })
  const cancel = useMutation({ mutationFn: mentorshipApi.cancel, onSuccess: async () => { setNotice('Mentorship request cancelled.'); await invalidate() },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not cancel request.')) })

  function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    createOffer.mutate({ expertise: String(form.get('expertise') || '').trim(), bio: String(form.get('bio') || '').trim() || undefined, capacity: Number(form.get('capacity') || 3) })
  }
  function submitRequest(event: FormEvent<HTMLFormElement>, offerId: string) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    request.mutate({ id: offerId, message: String(form.get('message') || '').trim() })
  }

  const incoming = (requests.data ?? []).filter((item) => item.mentorId === user?.id)
  const outgoing = (requests.data ?? []).filter((item) => item.menteeId === user?.id)

  return (
    <OperationsPage eyebrow="P2 · Student recognition" title="Mentorship" description="Share what you know, find someone who has been there, and turn campus experience into a supported relationship." actions={<button className="btn-primary gap-2" onClick={() => setShowOfferForm((open) => !open)}><Plus className="h-4 w-4" /> Become a mentor</button>}>
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {showOfferForm && <section className="card p-6"><h2 className="text-xl font-semibold">Offer mentorship</h2><form onSubmit={submitOffer} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Expertise</span><input className="input" name="expertise" required maxLength={300} placeholder="Public speaking, robotics, internship applications…" /></label><label className="space-y-1.5"><span className="label">Capacity</span><input className="input" name="capacity" type="number" min={1} defaultValue={3} /></label><label className="space-y-1.5 md:col-span-2"><span className="label">About you <span className="font-normal text-gray-500">(optional)</span></span><textarea className="input h-24" name="bio" maxLength={5000} placeholder="How can you help, and what should a mentee expect?" /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={createOffer.isPending}>{createOffer.isPending ? 'Publishing…' : 'Publish offer'}</button><button className="btn-outline" type="button" onClick={() => setShowOfferForm(false)}>Cancel</button></div></form></section>}

      <section aria-labelledby="mentorship-offers-title"><div className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-primary-700" /><h2 id="mentorship-offers-title" className="text-xl font-semibold">Mentors on campus</h2></div><p className="mt-1 text-sm text-gray-600">Open offers from students across your college.</p>{offers.isLoading ? <Loading /> : (offers.data ?? []).filter((offer) => offer.status === 'OPEN' || offer.mine).length === 0 ? <div className="mt-4"><EmptyState icon={GraduationCap} title="No mentors yet" description="Be the first to offer guidance to another student." action={<button className="btn-primary" onClick={() => setShowOfferForm(true)}>Offer mentorship</button>} /></div> : <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(offers.data ?? []).filter((offer) => offer.status === 'OPEN' || offer.mine).map((offer) => <article key={offer.id} className="card flex flex-col p-5"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary-700">{offer.mentorName.slice(0, 1)}</span><div><p className="font-semibold">{offer.mentorName}</p><p className="text-xs text-gray-500">{offer.mine ? 'Your offer' : 'Peer mentor'}</p></div></div><StatusBadge status={offer.status} /></div><h3 className="mt-4 font-semibold text-gray-950">{offer.expertise}</h3>{offer.bio && <p className="mt-2 flex-1 text-sm leading-6 text-gray-600">{offer.bio}</p>}<p className="mt-3 text-xs text-gray-500">{offer.acceptedCount} / {offer.capacity} mentees · {offer.requestCount} requests</p><div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">{offer.mine ? <><button className="btn-outline !px-3 !py-1.5 text-xs" disabled={updateOffer.isPending} onClick={() => updateOffer.mutate({ id: offer.id, status: offer.status === 'OPEN' ? 'CLOSED' : 'OPEN' })}>{offer.status === 'OPEN' ? 'Close offer' : 'Reopen offer'}</button><span className="badge-primary">Your offer</span></> : offer.status === 'OPEN' && offer.acceptedCount < offer.capacity ? <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => { setRequesting(offer.id); setNotice('') }}>Request mentorship</button> : <span className="text-xs text-gray-500">{offer.status === 'CLOSED' ? 'Offer closed' : 'At capacity'}</span>}</div>{requesting === offer.id && <form className="mt-3 space-y-2" onSubmit={(event) => submitRequest(event, offer.id)}><textarea className="input h-20" name="message" maxLength={5000} placeholder="Tell the mentor what you’d like help with." /><div className="flex gap-2"><button className="btn-primary !px-3 !py-1.5 text-xs" disabled={request.isPending}>Send request</button><button className="btn-ghost !px-3 !py-1.5 text-xs" type="button" onClick={() => setRequesting(null)}>Cancel</button></div></form>}</article>)}</div>}</section>

      <section className="card p-6" aria-labelledby="mentorship-requests-title"><div className="flex items-center gap-2"><MessageCircle className="h-5 w-5 text-primary-700" /><h2 id="mentorship-requests-title" className="text-xl font-semibold">Your mentorship requests</h2></div>{requests.isLoading ? <Loading /> : (incoming.length === 0 && outgoing.length === 0) ? <p className="mt-4 text-sm text-gray-500">Requests you send or receive will appear here.</p> : <div className="mt-4 space-y-6">{incoming.length > 0 && <div><h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Incoming</h3><div className="mt-2 divide-y divide-gray-100">{incoming.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{item.menteeName}</p><p className="text-sm text-gray-600">{item.expertise}{item.message ? ` · ${item.message}` : ''}</p><p className="text-xs text-gray-500">{formatDate(item.createdAt)}</p></div><div className="flex items-center gap-2"><StatusBadge status={item.status} />{item.status === 'PENDING' && <><button className="btn-primary !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: item.id, approve: true })}><Check className="mr-1 inline h-3.5 w-3.5" />Accept</button><button className="btn-outline !px-3 !py-1.5 text-xs" disabled={decide.isPending} onClick={() => decide.mutate({ id: item.id, approve: false })}><X className="mr-1 inline h-3.5 w-3.5" />Decline</button></>}</div></div>)}</div></div>}{outgoing.length > 0 && <div><h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Sent</h3><div className="mt-2 divide-y divide-gray-100">{outgoing.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{item.mentorName}</p><p className="text-sm text-gray-600">{item.expertise}</p><p className="text-xs text-gray-500">{formatDate(item.createdAt)}</p></div><div className="flex items-center gap-2"><StatusBadge status={item.status} />{item.status === 'PENDING' && <button className="btn-ghost !px-3 !py-1.5 text-xs text-red-600" disabled={cancel.isPending} onClick={() => cancel.mutate(item.id)}>Cancel</button>}</div></div>)}</div></div>}</div>}</section>
    </OperationsPage>
  )
}

function Loading() { return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…</div> }

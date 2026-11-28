import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Building, Handshake, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { sponsorsApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import type { Sponsor } from '@/types/operations'
import { EmptyState, OperationsPage, StatusBadge, formatMoney } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function SponsorsPage() {
  const queryClient = useQueryClient()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Sponsor | null>(null)
  const [notice, setNotice] = useState('')

  const sponsors = useQuery({ queryKey: ['sponsors', clubId], queryFn: () => sponsorsApi.list(clubId), enabled: !!clubId })
  const invalidate = async () => queryClient.invalidateQueries({ queryKey: ['sponsors', clubId] })
  const create = useMutation({ mutationFn: sponsorsApi.create, onSuccess: async () => {
    setShowForm(false); setNotice('Sponsor added.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not save sponsor.')) })
  const update = useMutation({ mutationFn: ({ id, form }: { id: string; form: FormData }) =>
    sponsorsApi.update(id, { name: String(form.get('name') || '').trim(), contactName: String(form.get('contactName') || '').trim() || undefined, contactEmail: String(form.get('contactEmail') || '').trim() || undefined, tier: String(form.get('tier') || '').trim() || undefined, amountCommitted: Number(form.get('amountCommitted') || 0), status: String(form.get('status') || 'PROSPECT'), notes: String(form.get('notes') || '').trim() || undefined }),
  onSuccess: async () => { setEditing(null); setShowForm(false); setNotice('Sponsor updated.'); await invalidate() },
  onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update sponsor.')) })
  const remove = useMutation({ mutationFn: sponsorsApi.remove, onSuccess: async () => { setNotice('Sponsor removed.'); await invalidate() },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not remove sponsor.')) })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    if (editing) { update.mutate({ id: editing.id, form }); return }
    create.mutate({ clubId, name: String(form.get('name') || '').trim(), contactName: String(form.get('contactName') || '').trim() || undefined, contactEmail: String(form.get('contactEmail') || '').trim() || undefined, tier: String(form.get('tier') || '').trim() || undefined, amountCommitted: Number(form.get('amountCommitted') || 0), status: String(form.get('status') || 'PROSPECT'), notes: String(form.get('notes') || '').trim() || undefined })
  }
  const formSponsor = editing

  return (
    <OperationsPage eyebrow="P2 · Club operations" title="Sponsor management" description="Keep prospective and active sponsors, commitments, and contact context in one manager-only workspace." actions={clubId ? <button className="btn-primary gap-2" onClick={() => { setEditing(null); setShowForm((open) => !open); setNotice('') }}><Plus className="h-4 w-4" /> Add sponsor</button> : undefined}>
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}
      {manageable.length > 0 && <section className="card p-5"><label className="label" htmlFor="sponsor-club">Club</label><select id="sponsor-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => setClubId(event.target.value)}>{manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></section>}

      {(showForm || editing) && clubId && <section className="card p-6"><h2 className="text-xl font-semibold">{editing ? 'Edit sponsor' : 'Add a sponsor'}</h2><form key={editing?.id ?? 'new'} onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2"><label className="space-y-1.5"><span className="label">Sponsor name</span><input className="input" name="name" required maxLength={200} defaultValue={formSponsor?.name} /></label><label className="space-y-1.5"><span className="label">Tier <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="tier" maxLength={100} defaultValue={formSponsor?.tier ?? ''} placeholder="Gold" /></label><label className="space-y-1.5"><span className="label">Contact name <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="contactName" maxLength={200} defaultValue={formSponsor?.contactName ?? ''} /></label><label className="space-y-1.5"><span className="label">Contact email <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="contactEmail" type="email" maxLength={255} defaultValue={formSponsor?.contactEmail ?? ''} /></label><label className="space-y-1.5"><span className="label">Committed amount (USD)</span><input className="input" name="amountCommitted" type="number" min={0} step="0.01" defaultValue={formSponsor?.amountCommitted ?? 0} /></label><label className="space-y-1.5"><span className="label">Status</span><select className="input" name="status" defaultValue={formSponsor?.status ?? 'PROSPECT'}><option>PROSPECT</option><option>ACTIVE</option><option>COMPLETED</option><option>DECLINED</option></select></label><label className="space-y-1.5 md:col-span-2"><span className="label">Notes <span className="font-normal text-gray-500">(optional)</span></span><textarea className="input h-24" name="notes" maxLength={5000} defaultValue={formSponsor?.notes ?? ''} /></label><div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={create.isPending || update.isPending}>{editing ? 'Save changes' : 'Add sponsor'}</button><button className="btn-outline" type="button" onClick={() => { setShowForm(false); setEditing(null) }}>Cancel</button></div></form></section>}

      {!clubId ? <EmptyState icon={Handshake} title="Choose a club" description="Manage a club to track its sponsors." /> : sponsors.isLoading ? <Loading /> : (sponsors.data ?? []).length === 0 ? <EmptyState icon={Handshake} title="No sponsors yet" description="Add the first prospect or active sponsor for this club." action={<button className="btn-primary" onClick={() => setShowForm(true)}>Add sponsor</button>} /> : <div className="grid gap-4 md:grid-cols-2">{sponsors.data!.map((sponsor) => <article key={sponsor.id} className="card p-5"><div className="flex items-start justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700"><Building className="h-5 w-5" /></span><StatusBadge status={sponsor.status} /></div><h2 className="mt-3 text-lg font-semibold">{sponsor.name}</h2><p className="mt-1 text-sm text-gray-500">{sponsor.tier || 'No tier'} · {formatMoney(sponsor.amountCommitted)} committed</p>{(sponsor.contactName || sponsor.contactEmail) && <p className="mt-3 text-sm text-gray-600">{sponsor.contactName}{sponsor.contactName && sponsor.contactEmail ? ' · ' : ''}{sponsor.contactEmail}</p>}{sponsor.notes && <p className="mt-2 text-sm text-gray-600">{sponsor.notes}</p>}<div className="mt-4 flex gap-2 border-t border-gray-100 pt-3"><button className="btn-ghost gap-1 !px-2.5 !py-1.5 text-xs" onClick={() => { setEditing(sponsor); setShowForm(true) }}><Pencil className="h-3.5 w-3.5" /> Edit</button><button className="btn-ghost gap-1 !px-2.5 !py-1.5 text-xs text-red-600" disabled={remove.isPending} onClick={() => { if (window.confirm(`Remove ${sponsor.name}?`)) remove.mutate(sponsor.id) }}><Trash2 className="h-3.5 w-3.5" /> Remove</button></div></article>)}</div>}
    </OperationsPage>
  )
}

function Loading() { return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…</div> }

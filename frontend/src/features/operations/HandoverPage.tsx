import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRightLeft, CheckCircle2, Loader2, Plus } from 'lucide-react'
import { clubsApi } from '@/services/clubsApi'
import { handoversApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDate } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function HandoverPage() {
  const queryClient = useQueryClient()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')

  const handovers = useQuery({
    queryKey: ['handovers', clubId],
    queryFn: () => handoversApi.list(clubId),
    enabled: !!clubId,
  })
  const members = useQuery({
    queryKey: ['club-members', clubId],
    queryFn: () => clubsApi.members(clubId),
    enabled: !!clubId,
  })

  const invalidate = async () => queryClient.invalidateQueries({ queryKey: ['handovers', clubId] })
  const create = useMutation({ mutationFn: handoversApi.create, onSuccess: async () => {
    setShowForm(false); setNotice('Handover plan created.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not create handover plan.')) })
  const update = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) =>
    handoversApi.update(id, { status }), onSuccess: async () => {
    setNotice('Handover status updated.'); await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not update handover.')) })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    create.mutate({
      clubId,
      title: String(form.get('title') || '').trim(),
      notes: String(form.get('notes') || '').trim() || undefined,
      responsibilities: String(form.get('responsibilities') || '').trim() || undefined,
      incomingUserId: String(form.get('incomingUserId') || '') || undefined,
      dueDate: String(form.get('dueDate') || '') || undefined,
    })
  }

  return (
    <OperationsPage
      eyebrow="P2 · Club operations"
      title="Leadership handover"
      description="Give the next officer team the context they need: open responsibilities, unfinished work, and a clear completion path."
      actions={manageable.length > 0 && clubId ? <button className="btn-primary gap-2" onClick={() => { setShowForm((open) => !open); setNotice('') }}><Plus className="h-4 w-4" /> New handover</button> : undefined}
    >
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {manageable.length > 0 && (
        <section className="card p-5">
          <label className="label" htmlFor="handover-club">Club</label>
          <select id="handover-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => setClubId(event.target.value)}>
            {manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
          </select>
        </section>
      )}

      {showForm && clubId && (
        <section className="card p-6" aria-labelledby="handover-form-title">
          <h2 id="handover-form-title" className="text-xl font-semibold">Create a handover plan</h2>
          <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2"><span className="label">Title</span><input className="input" name="title" required maxLength={200} placeholder="e.g. 2026 committee transition" /></label>
            <label className="space-y-1.5"><span className="label">Incoming officer <span className="font-normal text-gray-500">(optional)</span></span><select className="input" name="incomingUserId"><option value="">Not assigned yet</option>{(members.data ?? []).filter((member) => member.status === 'ACTIVE').map((member) => <option key={member.userId} value={member.userId}>{member.displayName}</option>)}</select></label>
            <label className="space-y-1.5"><span className="label">Due date <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="dueDate" type="date" /></label>
            <label className="space-y-1.5 md:col-span-2"><span className="label">Open responsibilities</span><textarea className="input h-28 resize-y" name="responsibilities" maxLength={10000} placeholder="Accounts, recurring events, vendor contacts, pending decisions…" /></label>
            <label className="space-y-1.5 md:col-span-2"><span className="label">Notes for the next team</span><textarea className="input h-28 resize-y" name="notes" maxLength={10000} placeholder="Context, lessons learned, and what not to forget." /></label>
            <div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create handover'}</button><button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button></div>
          </form>
        </section>
      )}

      {!clubId ? <EmptyState icon={ArrowRightLeft} title="Choose a club" description="Manage a club to create a leadership handover." /> :
        handovers.isLoading ? <div className="flex min-h-40 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading handovers…</div> :
        (handovers.data ?? []).length === 0 ? <EmptyState icon={ArrowRightLeft} title="No handover plan yet" description="Capture the outgoing team’s context before the next transition." action={<button className="btn-primary" onClick={() => setShowForm(true)}>Create handover</button>} /> : (
          <div className="space-y-4">
            {(handovers.data ?? []).map((handover) => (
              <article key={handover.id} className="card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">{handover.title}</h2><StatusBadge status={handover.status} /></div>
                    <p className="mt-1 text-sm text-gray-500">{handover.outgoingUserName} → {handover.incomingUserName || 'Next officer'} · due {formatDate(handover.dueDate)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {handover.status !== 'COMPLETED' && <button className="btn-outline !px-3 !py-2 text-sm" disabled={update.isPending} onClick={() => update.mutate({ id: handover.id, status: handover.status === 'DRAFT' ? 'IN_PROGRESS' : 'COMPLETED' })}>{handover.status === 'DRAFT' ? 'Start handover' : 'Mark complete'}</button>}
                    {handover.status === 'COMPLETED' && <span className="badge-success gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Completed</span>}
                  </div>
                </div>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-gray-50 p-4"><h3 className="text-sm font-semibold text-gray-900">Open responsibilities</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{handover.responsibilities || 'No responsibilities recorded.'}</p></div>
                  <div className="rounded-xl bg-gray-50 p-4"><h3 className="text-sm font-semibold text-gray-900">Notes</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">{handover.notes || 'No notes recorded.'}</p></div>
                </div>
              </article>
            ))}
          </div>
        )}
    </OperationsPage>
  )
}

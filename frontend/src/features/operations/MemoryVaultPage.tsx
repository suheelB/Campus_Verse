import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, Image as ImageIcon, Loader2, Plus, Trash2 } from 'lucide-react'
import { memoriesApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, formatDate } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function MemoryVaultPage() {
  const queryClient = useQueryClient()
  const { clubOptions, clubId, setClubId, canManageClub } = useOperationsClub()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')

  const memories = useQuery({
    queryKey: ['memories', clubId],
    queryFn: () => memoriesApi.list(clubId),
    enabled: !!clubId,
  })
  const canManage = !!clubId && canManageClub(clubId)

  const invalidate = async () => queryClient.invalidateQueries({ queryKey: ['memories', clubId] })
  const create = useMutation({ mutationFn: memoriesApi.create, onSuccess: async () => {
    setShowForm(false)
    setNotice('Memory added to the club vault.')
    await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not save this memory.')) })
  const remove = useMutation({ mutationFn: memoriesApi.remove, onSuccess: async () => {
    setNotice('Memory removed from the vault.')
    await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not remove this memory.')) })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    create.mutate({
      clubId,
      title: String(form.get('title') || '').trim(),
      description: String(form.get('description') || '').trim() || undefined,
      mediaUrl: String(form.get('mediaUrl') || '').trim() || undefined,
      occurredOn: String(form.get('occurredOn') || '') || undefined,
    })
  }

  return (
    <OperationsPage
      eyebrow="P2 · Club operations"
      title="Club Memory Vault"
      description="Keep the moments that made the club: events, milestones, photos, and the stories worth carrying forward."
      actions={canManage ? <button className="btn-primary gap-2" onClick={() => { setShowForm((open) => !open); setNotice('') }}><Plus className="h-4 w-4" /> Add memory</button> : undefined}
    >
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      <section className="card p-5">
        <label className="label" htmlFor="memory-club">Club</label>
        <select id="memory-club" className="input mt-1.5 max-w-md" value={clubId} onChange={(event) => { setClubId(event.target.value); setNotice('') }}>
          {clubOptions.length === 0 && <option value="">No clubs available</option>}
          {clubOptions.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
        </select>
      </section>

      {showForm && canManage && (
        <section className="card p-6" aria-labelledby="memory-form-title">
          <h2 id="memory-form-title" className="text-xl font-semibold">Add a club memory</h2>
          <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 md:col-span-2"><span className="label">Title</span><input className="input" name="title" required maxLength={200} placeholder="e.g. First robotics competition" /></label>
            <label className="space-y-1.5 md:col-span-2"><span className="label">Story <span className="font-normal text-gray-500">(optional)</span></span><textarea className="input h-28 resize-y" name="description" maxLength={10000} placeholder="What happened, who was there, and why it mattered." /></label>
            <label className="space-y-1.5"><span className="label">Photo or media link <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="mediaUrl" type="url" maxLength={1000} placeholder="https://…" /></label>
            <label className="space-y-1.5"><span className="label">Date <span className="font-normal text-gray-500">(optional)</span></span><input className="input" name="occurredOn" type="date" /></label>
            <div className="flex gap-3 md:col-span-2"><button className="btn-primary" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Add to vault'}</button><button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button></div>
          </form>
        </section>
      )}

      {!clubId ? <EmptyState icon={Archive} title="Choose a club" description="Join or manage a club to open its memory vault." /> :
        memories.isLoading ? <div className="flex min-h-40 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Opening the vault…</div> :
        memories.isError ? <div role="alert" className="card p-8 text-center text-red-700">Could not load this club’s memories. <button className="font-semibold underline" onClick={() => void memories.refetch()}>Retry</button></div> :
        (memories.data ?? []).length === 0 ? <EmptyState icon={Archive} title="The vault is empty" description="Add the first milestone, photo, or story from this club." action={canManage ? <button className="btn-primary" onClick={() => setShowForm(true)}>Add a memory</button> : undefined} /> : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {(memories.data ?? []).map((memory) => (
              <article key={memory.id} className="card overflow-hidden">
                {memory.mediaUrl ? <a href={memory.mediaUrl} target="_blank" rel="noreferrer"><img src={memory.mediaUrl} alt={memory.title} className="h-44 w-full object-cover" loading="lazy" /></a> :
                  <div className="flex h-28 items-center justify-center bg-primary-50 text-primary-300"><ImageIcon className="h-8 w-8" /></div>}
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{formatDate(memory.occurredOn)}</p>
                  <h2 className="mt-1 text-lg font-semibold">{memory.title}</h2>
                  {memory.description && <p className="mt-2 line-clamp-4 text-sm leading-6 text-gray-600">{memory.description}</p>}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <p className="text-xs text-gray-500">Added by {memory.createdByName}</p>
                    {memory.canManage && <button className="btn-ghost gap-1 !px-2.5 !py-1.5 text-xs text-red-600" disabled={remove.isPending} onClick={() => { if (window.confirm(`Remove “${memory.title}”?`)) remove.mutate(memory.id) }}><Trash2 className="h-3.5 w-3.5" /> Remove</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
    </OperationsPage>
  )
}

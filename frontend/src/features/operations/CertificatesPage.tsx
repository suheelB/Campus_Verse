import { FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, BadgeCheck, Loader2, Plus, ShieldX } from 'lucide-react'
import { clubsApi } from '@/services/clubsApi'
import { certificatesApi } from '@/services/operationsApi'
import { apiErrorMessage } from '@/services/api'
import { EmptyState, OperationsPage, StatusBadge, formatDate } from './shared'
import { useOperationsClub } from './useOperationsClub'

export function CertificatesPage() {
  const queryClient = useQueryClient()
  const { clubId, setClubId, manageable } = useOperationsClub()
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')

  const mine = useQuery({ queryKey: ['certificates', 'me'], queryFn: certificatesApi.mine })
  const clubCertificates = useQuery({
    queryKey: ['certificates', 'club', clubId],
    queryFn: () => certificatesApi.club(clubId),
    enabled: !!clubId,
  })
  const members = useQuery({
    queryKey: ['club-members', clubId],
    queryFn: () => clubsApi.members(clubId),
    enabled: !!clubId,
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['certificates'] }),
    ])
  }

  const issue = useMutation({ mutationFn: certificatesApi.issue, onSuccess: async () => {
    setShowForm(false)
    setNotice('Certificate issued and added to the student’s verified record.')
    await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not issue certificate.')) })

  const revoke = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) =>
    certificatesApi.revoke(id, reason), onSuccess: async () => {
    setNotice('Certificate revoked. The reason is recorded on the certificate.')
    await invalidate()
  }, onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not revoke certificate.')) })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    issue.mutate({
      clubId,
      recipientId: String(form.get('recipientId') || ''),
      title: String(form.get('title') || '').trim(),
      description: String(form.get('description') || '').trim() || undefined,
    })
  }

  return (
    <OperationsPage
      eyebrow="P2 · Student recognition"
      title="Verified certificates"
      description="Recognise members with a verifiable certificate number. Every certificate is tied to its club, issuer, and issue date."
      actions={manageable.length > 0 && clubId ? (
        <button className="btn-primary gap-2" onClick={() => { setShowForm((open) => !open); setNotice('') }}>
          <Plus className="h-4 w-4" /> Issue certificate
        </button>
      ) : undefined}
    >
      {notice && <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">{notice}</p>}

      {manageable.length > 0 && (
        <section className="card p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full sm:max-w-sm">
              <label className="label" htmlFor="certificate-club">Club</label>
              <select id="certificate-club" className="input mt-1.5" value={clubId} onChange={(event) => setClubId(event.target.value)}>
                {manageable.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
              </select>
            </div>
            <p className="text-sm text-gray-500">Only active members appear as recipients.</p>
          </div>
        </section>
      )}

      {showForm && clubId && (
        <section className="card p-6" aria-labelledby="issue-certificate-title">
          <h2 id="issue-certificate-title" className="text-xl font-semibold">Issue a verified certificate</h2>
          <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5">
              <span className="label">Recipient</span>
              <select className="input" name="recipientId" required>
                <option value="">Select an active member</option>
                {(members.data ?? []).filter((member) => member.status === 'ACTIVE').map((member) => (
                  <option key={member.userId} value={member.userId}>{member.displayName}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="label">Certificate title</span>
              <input className="input" name="title" required maxLength={200} placeholder="e.g. Outstanding volunteer service" />
            </label>
            <label className="space-y-1.5 md:col-span-2">
              <span className="label">Description <span className="font-normal text-gray-500">(optional)</span></span>
              <textarea className="input h-24 resize-y" name="description" maxLength={5000} placeholder="What did the student contribute?" />
            </label>
            <div className="flex gap-3 md:col-span-2">
              <button className="btn-primary" disabled={issue.isPending}>{issue.isPending ? 'Issuing…' : 'Issue certificate'}</button>
              <button className="btn-outline" type="button" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      <section aria-labelledby="my-certificates-title">
        <h2 id="my-certificates-title" className="text-xl font-semibold">Your certificates</h2>
        <p className="mt-1 text-sm text-gray-600">Certificates issued to your account.</p>
        {mine.isLoading ? <Loading /> : mine.isError ? <ErrorLine text="Could not load your certificates." onRetry={() => void mine.refetch()} /> :
          (mine.data ?? []).length === 0 ? (
            <div className="mt-4"><EmptyState icon={Award} title="No certificates yet" description="Club managers can issue verified certificates for service, leadership, and participation." /></div>
          ) : (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {(mine.data ?? []).map((certificate) => (
                <article key={certificate.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <span className="badge-primary gap-1"><BadgeCheck className="h-3.5 w-3.5" /> {certificate.certificateNumber}</span>
                    {certificate.revokedAt ? <StatusBadge status="REVOKED" /> : <StatusBadge status="ACTIVE" />}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{certificate.title}</h3>
                  <p className="mt-1 text-sm text-gray-600">{certificate.clubName || 'College-wide'}</p>
                  {certificate.description && <p className="mt-2 text-sm text-gray-600">{certificate.description}</p>}
                  <p className="mt-4 text-xs text-gray-500">Issued {formatDate(certificate.issuedAt)} by {certificate.issuedByName}</p>
                  {certificate.revocationReason && <p className="mt-2 text-xs text-red-700">Revoked: {certificate.revocationReason}</p>}
                </article>
              ))}
            </div>
          )}
      </section>

      {clubId && manageable.length > 0 && (
        <section className="card p-6" aria-labelledby="club-certificates-title">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="club-certificates-title" className="text-xl font-semibold">Issued by this club</h2>
              <p className="mt-1 text-sm text-gray-500">Manage certificates already issued for the selected club.</p>
            </div>
            <span className="badge-primary">{clubCertificates.data?.length ?? 0}</span>
          </div>
          <div className="mt-5 divide-y divide-gray-100">
            {(clubCertificates.data ?? []).map((certificate) => (
              <div key={certificate.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{certificate.recipientName}</p>
                  <p className="text-sm text-gray-600">{certificate.title} · {certificate.certificateNumber}</p>
                </div>
                <div className="flex items-center gap-3">
                  {certificate.revokedAt ? <StatusBadge status="REVOKED" /> : <StatusBadge status="ACTIVE" />}
                  {!certificate.revokedAt && (
                    <button className="btn-ghost gap-1 !px-3 !py-2 text-sm text-red-600" disabled={revoke.isPending}
                      onClick={() => { if (window.confirm(`Revoke “${certificate.title}” for ${certificate.recipientName}?`)) revoke.mutate({ id: certificate.id, reason: 'Revoked by club manager' }) }}>
                      <ShieldX className="h-4 w-4" /> Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
            {clubCertificates.data?.length === 0 && <p className="py-6 text-sm text-gray-500">No certificates issued for this club yet.</p>}
          </div>
        </section>
      )}
    </OperationsPage>
  )
}

function Loading() {
  return <div className="flex min-h-32 items-center justify-center text-gray-500"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading certificates…</div>
}

function ErrorLine({ text, onRetry }: { text: string; onRetry: () => void }) {
  return <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{text} <button className="font-semibold underline" onClick={onRetry}>Retry</button></div>
}

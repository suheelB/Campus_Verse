import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BarChart3, Check, Loader2, Lock, Plus, Vote } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { pollsApi } from '@/services/communityApi'
import type { ClubPoll } from '@/types/community'
import { useCommunityClubs } from './useCommunityClubs'

export function PollsPage() {
  const queryClient = useQueryClient()
  const { clubOptions, isLoading, isError, canManageClub } = useCommunityClubs()
  const [clubId, setClubId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [question, setQuestion] = useState('')
  const [description, setDescription] = useState('')
  const [optionText, setOptionText] = useState('')
  const [closesAt, setClosesAt] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!clubId && clubOptions.length > 0) setClubId(clubOptions[0].id)
  }, [clubOptions, clubId])

  const polls = useQuery({
    queryKey: ['club-polls', clubId],
    queryFn: () => pollsApi.list(clubId),
    enabled: !!clubId,
  })
  const canManage = canManageClub(clubId)

  const createPoll = useMutation({
    mutationFn: () =>
      pollsApi.create(clubId, {
        question: question.trim(),
        description: description.trim() || undefined,
        options: optionText
          .split('\n')
          .map((option) => option.trim())
          .filter(Boolean),
        closesAt: closesAt ? new Date(closesAt).toISOString() : undefined,
      }),
    onSuccess: async () => {
      setShowForm(false)
      setQuestion('')
      setDescription('')
      setOptionText('')
      setClosesAt('')
      setNotice('Poll published to the club.')
      await queryClient.invalidateQueries({ queryKey: ['club-polls', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not create the poll.')),
  })

  const vote = useMutation({
    mutationFn: ({ pollId, optionId }: { pollId: string; optionId: string }) =>
      pollsApi.vote(pollId, optionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['club-polls', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not record your vote.')),
  })

  const closePoll = useMutation({
    mutationFn: pollsApi.close,
    onSuccess: async () => {
      setNotice('Poll closed.')
      await queryClient.invalidateQueries({ queryKey: ['club-polls', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not close the poll.')),
  })

  const items = polls.data ?? []
  const optionCount = optionText.split('\n').map((option) => option.trim()).filter(Boolean).length

  if (isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center text-gray-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading your clubs…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Club voice</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Polls</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Make small decisions together. Every active member gets one vote per poll and can change it
            until the poll closes.
          </p>
        </div>
        {clubId && canManage && (
          <button className="btn-primary gap-2" onClick={() => setShowForm((open) => !open)}>
            <Plus className="h-4 w-4" /> New poll
          </button>
        )}
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
          {notice}
        </p>
      )}
      {isError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Couldn’t load your club list. Refresh to try again.
        </p>
      )}

      {clubOptions.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <Vote className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold">Join a club to vote</h2>
          <p className="mt-1 text-sm text-gray-600">Polls are private to active club members.</p>
        </div>
      ) : (
        <>
          <div className="card flex flex-wrap items-center gap-3 p-4">
            <label className="text-sm font-medium text-gray-700" htmlFor="poll-club">Club</label>
            <select
              id="poll-club"
              className="input max-w-sm"
              value={clubId}
              onChange={(event) => setClubId(event.target.value)}
            >
              {clubOptions.map((club) => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </select>
          </div>

          {showForm && canManage && (
            <section className="card p-5 sm:p-7" aria-labelledby="poll-form-title">
              <h2 id="poll-form-title" className="text-xl font-semibold">Create a poll</h2>
              <p className="mt-1 text-sm text-gray-600">
                Keep it to one clear question. Members choose one option.
              </p>
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (optionCount < 2) {
                    setNotice('Add at least two options, one per line.')
                    return
                  }
                  createPoll.mutate()
                }}
              >
                <label className="block space-y-1.5">
                  <span className="label">Question</span>
                  <input
                    className="input"
                    required
                    maxLength={300}
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="e.g. Which evening should we meet?"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="label">Context <span className="font-normal text-gray-500">(optional)</span></span>
                  <textarea
                    className="input h-20 resize-y"
                    maxLength={2000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Anything voters should know before choosing"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="label">Options <span className="font-normal text-gray-500">(one per line, 2–10)</span></span>
                  <textarea
                    className="input h-32 resize-y font-mono text-sm"
                    required
                    value={optionText}
                    onChange={(event) => setOptionText(event.target.value)}
                    placeholder={'Tuesday evening\nThursday evening'}
                  />
                </label>
                <label className="block max-w-xs space-y-1.5">
                  <span className="label">Closes <span className="font-normal text-gray-500">(optional)</span></span>
                  <input
                    className="input"
                    type="datetime-local"
                    value={closesAt}
                    onChange={(event) => setClosesAt(event.target.value)}
                  />
                </label>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button className="btn-primary" type="submit" disabled={createPoll.isPending}>
                    {createPoll.isPending ? 'Publishing…' : 'Publish poll'}
                  </button>
                  <button className="btn-outline" type="button" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          {polls.isLoading && (
            <div className="flex min-h-48 items-center justify-center text-gray-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading polls…
            </div>
          )}
          {polls.isError && (
            <div role="alert" className="card p-8 text-center">
              <p className="font-medium text-red-700">Couldn’t load polls.</p>
              <button className="btn-outline mt-4" onClick={() => void polls.refetch()}>Try again</button>
            </div>
          )}
          {items.length === 0 && !polls.isLoading && (
            <div className="card px-6 py-14 text-center">
              <BarChart3 className="mx-auto h-10 w-10 text-gray-400" />
              <h2 className="mt-4 text-lg font-semibold">No polls yet</h2>
              <p className="mt-1 text-sm text-gray-600">
                {canManage ? 'Create a poll to get a quick read from the club.' : 'Your officers haven’t posted a poll yet.'}
              </p>
            </div>
          )}

          <div className="space-y-5">
            {items.map((poll) => (
              <PollCard
                key={poll.id}
                poll={poll}
                onVote={(optionId) => vote.mutate({ pollId: poll.id, optionId })}
                onClose={() => closePoll.mutate(poll.id)}
                voting={vote.isPending}
                closing={closePoll.isPending}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function PollCard({
  poll,
  onVote,
  onClose,
  voting,
  closing,
}: {
  poll: ClubPoll
  onVote: (optionId: string) => void
  onClose: () => void
  voting: boolean
  closing: boolean
}) {
  const closed = poll.status === 'CLOSED'
  return (
    <article className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={closed ? 'badge bg-gray-100 text-gray-600' : 'badge-success'}>
              {closed ? 'CLOSED' : 'OPEN'}
            </span>
            <span className="badge-primary">{poll.clubName}</span>
            <span className="text-xs text-gray-500">
              {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
            </span>
          </div>
          <h2 className="mt-3 text-lg font-semibold text-gray-950">{poll.question}</h2>
          {poll.description && <p className="mt-1 max-w-3xl text-sm leading-6 text-gray-600">{poll.description}</p>}
          <p className="mt-2 text-xs text-gray-500">
            By {poll.createdByName} · {new Date(poll.createdAt).toLocaleDateString()}
            {poll.closesAt ? ` · closes ${new Date(poll.closesAt).toLocaleString()}` : ''}
          </p>
        </div>
        {poll.canManage && !closed && (
          <button className="btn-ghost !px-3 !py-1.5 text-xs text-gray-600" disabled={closing} onClick={onClose}>
            <Lock className="mr-1 h-3.5 w-3.5" /> Close poll
          </button>
        )}
      </div>

      <div className="mt-5 space-y-2">
        {poll.options.map((option) => {
          const selected = poll.myOptionId === option.id
          return (
            <button
              key={option.id}
              type="button"
              disabled={closed || voting}
              onClick={() => onVote(option.id)}
              className={`relative w-full overflow-hidden rounded-xl border px-4 py-3 text-left transition-colors disabled:cursor-default ${
                selected ? 'border-primary-400 bg-primary-50' : 'border-gray-200 bg-white hover:bg-gray-50'
              }`}
              aria-pressed={selected}
            >
              <span
                className="absolute inset-y-0 left-0 bg-primary-100/70 transition-all"
                style={{ width: `${option.percentage}%` }}
                aria-hidden="true"
              />
              <span className="relative flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm font-medium text-gray-900">
                  {selected && <Check className="h-4 w-4 text-primary-700" />}
                  {option.label}
                </span>
                <span className="shrink-0 text-xs font-semibold text-gray-600">
                  {option.voteCount} · {option.percentage}%
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {!closed && (
        <p className="mt-3 text-xs text-gray-500">
          {poll.myOptionId ? 'You can change your vote until the poll closes.' : 'Choose one option to vote.'}
        </p>
      )}
    </article>
  )
}

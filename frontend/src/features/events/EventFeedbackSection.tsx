import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, MessageCircle, Star } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { eventsApi } from '@/services/eventsApi'

export function EventFeedbackSection({ eventId }: { eventId: string }) {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [notice, setNotice] = useState('')

  const summary = useQuery({
    queryKey: ['event-feedback', eventId],
    queryFn: () => eventsApi.feedback(eventId),
  })

  useEffect(() => {
    if (summary.data?.myFeedback) {
      setRating(summary.data.myFeedback.rating)
      setComment(summary.data.myFeedback.comment ?? '')
    }
  }, [summary.data?.myFeedback])

  const submit = useMutation({
    mutationFn: () =>
      eventsApi.submitFeedback(eventId, {
        rating,
        comment: comment.trim() || undefined,
      }),
    onSuccess: async () => {
      setNotice('Thanks — your feedback is saved.')
      await queryClient.invalidateQueries({ queryKey: ['event-feedback', eventId] })
    },
    onError: (error: unknown) =>
      setNotice(apiErrorMessage(error, 'Could not save your feedback.')),
  })

  if (summary.isLoading) return null
  if (summary.isError || !summary.data) return null
  const data = summary.data
  if (!data.eventEnded && data.totalFeedback === 0) return null

  return (
    <section className="card p-6 sm:p-8" aria-labelledby="event-feedback-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="event-feedback-title" className="text-lg font-bold text-gray-950">Event feedback</h2>
          <p className="mt-1 text-sm text-gray-500">
            {data.eventEnded
              ? 'Tell the organizers what worked and what could be better.'
              : 'Feedback opens after the event ends.'}
          </p>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 text-lg font-bold text-gray-950">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            {data.averageRating > 0 ? data.averageRating.toFixed(1) : '—'}
          </p>
          <p className="text-xs text-gray-500">
            {data.totalFeedback} {data.totalFeedback === 1 ? 'response' : 'responses'}
          </p>
        </div>
      </div>

      {notice && (
        <p role="status" className="mt-4 rounded-lg border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-primary-900">
          {notice}
        </p>
      )}

      {data.canSubmit && (
        <form
          className="mt-5 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (rating === 0) {
              setNotice('Choose a rating from one to five stars.')
              return
            }
            submit.mutate()
          }}
        >
          <p className="text-sm font-semibold text-gray-900">
            {data.myFeedback ? 'Your feedback' : 'How was it?'}
          </p>
          <div className="mt-3 flex items-center gap-1" role="group" aria-label="Event rating">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className="rounded-md p-1"
                onClick={() => setRating(value)}
                aria-label={`${value} star${value === 1 ? '' : 's'}`}
                aria-pressed={rating === value}
              >
                <Star
                  className={`h-7 w-7 ${value <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                />
              </button>
            ))}
          </div>
          <label className="mt-4 block space-y-1.5">
            <span className="label">Comment <span className="font-normal text-gray-500">(optional)</span></span>
            <textarea
              className="input h-24 resize-y"
              maxLength={2000}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="What should the organizers keep or change?"
            />
          </label>
          <button className="btn-primary mt-4" type="submit" disabled={submit.isPending || rating === 0}>
            {submit.isPending ? 'Saving…' : data.myFeedback ? 'Update feedback' : 'Submit feedback'}
          </button>
        </form>
      )}

      {!data.canSubmit && !data.myFeedback && data.eventEnded && (
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 px-4 py-5 text-sm text-gray-500">
          Feedback is open to registered attendees.
        </p>
      )}

      {data.manager && (
        <div className="mt-6">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <MessageCircle className="h-4 w-4 text-primary-700" /> Attendee feedback
          </h3>
          {data.feedback.length === 0 ? (
            <p className="mt-3 text-sm text-gray-500">No feedback submitted yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-100">
              {data.feedback.map((item) => (
                <li key={item.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900">{item.userName}</p>
                    <span className="flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {item.rating}/5
                    </span>
                  </div>
                  {item.comment && <p className="mt-1 text-sm text-gray-600">{item.comment}</p>}
                  <p className="mt-1 text-xs text-gray-400">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {summary.isFetching && (
        <Loader2 className="mt-3 h-4 w-4 animate-spin text-gray-400" aria-label="Refreshing feedback" />
      )}
    </section>
  )
}

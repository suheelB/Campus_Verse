import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, MessageCircle, Plus, Send, Trash2, Users } from 'lucide-react'
import { apiErrorMessage } from '@/services/api'
import { discussionApi } from '@/services/communityApi'
import {
  DiscussionStreamError,
  readDiscussionStream,
  type DiscussionStreamEvent,
} from '@/services/discussionStream'
import type { DiscussionMessage } from '@/types/community'
import { useCommunityClubs } from './useCommunityClubs'

export function DiscussionsPage() {
  const queryClient = useQueryClient()
  const { clubOptions, isLoading, isError } = useCommunityClubs()
  const [clubId, setClubId] = useState('')
  const [threadId, setThreadId] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [body, setBody] = useState('')
  const [notice, setNotice] = useState('')
  const [liveState, setLiveState] = useState<'connecting' | 'live' | 'offline'>('connecting')
  const selectedThreadRef = useRef('')

  useEffect(() => {
    if (!clubId && clubOptions.length > 0) setClubId(clubOptions[0].id)
  }, [clubOptions, clubId])

  useEffect(() => {
    selectedThreadRef.current = threadId
  }, [threadId])

  const threads = useQuery({
    queryKey: ['discussion-threads', clubId],
    queryFn: () => discussionApi.threads(clubId),
    enabled: !!clubId,
  })

  useEffect(() => {
    if (!threadId && threads.data && threads.data.length > 0) {
      setThreadId(threads.data[0].id)
    }
  }, [threads.data, threadId])

  const messages = useQuery({
    queryKey: ['discussion-messages', threadId],
    queryFn: () => discussionApi.messages(threadId),
    enabled: !!threadId,
  })

  useEffect(() => {
    if (!clubId) {
      setLiveState('offline')
      return
    }
    const controller = new AbortController()
    let stopped = false

    const handleEvent = (event: DiscussionStreamEvent) => {
      setLiveState('live')
      if (event.event === 'ready') return
      if (event.event === 'message') {
        const message = event.data as DiscussionMessage
        queryClient.setQueryData<DiscussionMessage[]>(
          ['discussion-messages', message.threadId],
          (current) => {
            if (!current) return current
            return current.some((item) => item.id === message.id) ? current : [...current, message]
          },
        )
        void queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
        return
      }
      if (event.event === 'thread-created' || event.event === 'thread-updated') {
        void queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
        return
      }
      if (event.event === 'thread-deleted') {
        const deleted = (event.data as { id: string }).id
        if (selectedThreadRef.current === deleted) setThreadId('')
        void queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
        return
      }
      if (event.event === 'message-deleted' && selectedThreadRef.current) {
        void queryClient.invalidateQueries({
          queryKey: ['discussion-messages', selectedThreadRef.current],
        })
        void queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
      }
    }

    async function connect() {
      while (!stopped) {
        try {
          setLiveState('connecting')
          await readDiscussionStream(clubId, controller.signal, handleEvent)
          if (!stopped) await delay(1500)
        } catch (error) {
          if (stopped || controller.signal.aborted) return
          if (
            error instanceof DiscussionStreamError &&
            (error.status === 401 || error.status === 403)
          ) {
            setLiveState('offline')
            return
          }
          setLiveState('connecting')
          await delay(3000)
        }
      }
    }

    void connect()
    return () => {
      stopped = true
      controller.abort()
    }
  }, [clubId, queryClient])

  const createThread = useMutation({
    mutationFn: (title: string) => discussionApi.createThread(clubId, title),
    onSuccess: async (created) => {
      setNewTitle('')
      setThreadId(created.id)
      setNotice('Discussion started.')
      await queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not start the discussion.')),
  })

  const postMessage = useMutation({
    mutationFn: (text: string) => discussionApi.postMessage(threadId, text),
    onSuccess: async () => {
      setBody('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['discussion-messages', threadId] }),
        queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] }),
      ])
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not send the message.')),
  })

  const removeThread = useMutation({
    mutationFn: (id: string) => discussionApi.deleteThread(id),
    onSuccess: async () => {
      setThreadId('')
      setNotice('Discussion deleted.')
      await queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not delete the discussion.')),
  })

  const removeMessage = useMutation({
    mutationFn: (id: string) => discussionApi.deleteMessage(threadId, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['discussion-messages', threadId] })
      await queryClient.invalidateQueries({ queryKey: ['discussion-threads', clubId] })
    },
    onError: (error: unknown) => setNotice(apiErrorMessage(error, 'Could not delete the message.')),
  })

  const selectedThread = threads.data?.find((thread) => thread.id === threadId)
  const items = messages.data ?? []

  if (isLoading) {
    return (
      <div className="flex min-h-60 items-center justify-center text-gray-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading your clubs…
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-primary-700">Club conversations</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-950">Discussions</h1>
          <p className="mt-2 max-w-2xl text-gray-600">
            Talk with your club between meetings. New messages appear live for everyone in the room.
          </p>
        </div>
        {clubId && (
          <span
            className={`badge self-start sm:self-auto ${liveState === 'live' ? 'badge-success' : 'badge-warning'}`}
            role="status"
          >
            {liveState === 'live' ? 'Live' : liveState === 'connecting' ? 'Connecting…' : 'Offline'}
          </span>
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
          <Users className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-4 text-lg font-semibold">Join a club to start talking</h2>
          <p className="mt-1 text-sm text-gray-600">Discussions are private to active club members.</p>
        </div>
      ) : (
        <>
          <div className="card flex flex-wrap items-center gap-3 p-4">
            <label className="text-sm font-medium text-gray-700" htmlFor="discussion-club">
              Club
            </label>
            <select
              id="discussion-club"
              className="input max-w-sm"
              value={clubId}
              onChange={(event) => {
                setClubId(event.target.value)
                setThreadId('')
              }}
            >
              {clubOptions.map((club) => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <section className="card p-5" aria-labelledby="threads-title">
              <h2 id="threads-title" className="text-lg font-semibold text-gray-950">Threads</h2>
              <form
                className="mt-4 flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (newTitle.trim()) createThread.mutate(newTitle.trim())
                }}
              >
                <input
                  className="input"
                  placeholder="Start a discussion"
                  maxLength={200}
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  aria-label="New discussion title"
                />
                <button
                  className="btn-primary shrink-0 !px-3"
                  type="submit"
                  disabled={!newTitle.trim() || createThread.isPending}
                  aria-label="Start discussion"
                >
                  {createThread.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </button>
              </form>

              {threads.isLoading && (
                <p className="mt-4 flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading threads…
                </p>
              )}
              {threads.isError && (
                <p role="alert" className="mt-4 text-sm text-red-700">Couldn’t load discussions.</p>
              )}
              {threads.data?.length === 0 && (
                <p className="mt-4 rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500">
                  No discussions yet. Start the first one.
                </p>
              )}
              <ul className="mt-4 space-y-1">
                {threads.data?.map((thread) => (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => setThreadId(thread.id)}
                      className={`w-full rounded-xl px-3 py-3 text-left transition-colors ${
                        thread.id === threadId ? 'bg-primary-50 text-primary-900' : 'hover:bg-gray-50'
                      }`}
                    >
                      <span className="block truncate text-sm font-semibold">{thread.title}</span>
                      <span className="mt-1 block text-xs text-gray-500">
                        {thread.messageCount} {thread.messageCount === 1 ? 'message' : 'messages'} ·{' '}
                        {formatRelative(thread.lastMessageAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card flex min-h-[32rem] flex-col p-5" aria-labelledby="messages-title">
              {!selectedThread ? (
                <div className="m-auto text-center text-gray-500">
                  <MessageCircle className="mx-auto h-10 w-10 text-gray-300" />
                  <p className="mt-3 text-sm">Choose a thread to read and reply.</p>
                </div>
              ) : (
                <>
                  <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                      <h2 id="messages-title" className="text-lg font-semibold text-gray-950">
                        {selectedThread.title}
                      </h2>
                      <p className="mt-1 text-xs text-gray-500">
                        Started by {selectedThread.createdByName} · {selectedThread.clubName}
                      </p>
                    </div>
                    {selectedThread.canDelete && (
                      <button
                        className="btn-ghost !px-3 !py-1.5 text-xs text-red-700"
                        disabled={removeThread.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete “${selectedThread.title}” and its messages?`)) {
                            removeThread.mutate(selectedThread.id)
                          }
                        }}
                      >
                        <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete thread
                      </button>
                    )}
                  </header>

                  <div className="flex-1 space-y-4 overflow-y-auto py-4">
                    {messages.isLoading && (
                      <p className="flex items-center gap-2 text-sm text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading messages…
                      </p>
                    )}
                    {messages.isError && (
                      <p role="alert" className="text-sm text-red-700">Couldn’t load this discussion.</p>
                    )}
                    {items.length === 0 && !messages.isLoading && (
                      <p className="py-10 text-center text-sm text-gray-500">
                        No messages yet. Say hello.
                      </p>
                    )}
                    {items.map((message) => (
                      <article
                        key={message.id}
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          message.mine ? 'ml-auto bg-primary-600 text-white' : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className={`text-xs font-semibold ${message.mine ? 'text-primary-100' : 'text-gray-600'}`}>
                            {message.authorName}
                          </p>
                          <div className="flex items-center gap-2">
                            <time className={`text-[10px] ${message.mine ? 'text-primary-200' : 'text-gray-400'}`}>
                              {formatWhen(message.createdAt)}
                            </time>
                            {message.canDelete && (
                              <button
                                className={`text-[10px] font-semibold ${message.mine ? 'text-primary-200 hover:text-white' : 'text-gray-400 hover:text-red-700'}`}
                                onClick={() => removeMessage.mutate(message.id)}
                                aria-label={`Delete message from ${message.authorName}`}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                      </article>
                    ))}
                  </div>

                  <form
                    className="flex gap-2 border-t border-gray-100 pt-4"
                    onSubmit={(event) => {
                      event.preventDefault()
                      if (body.trim()) postMessage.mutate(body.trim())
                    }}
                  >
                    <textarea
                      className="input h-11 min-h-11 flex-1 resize-none py-2.5"
                      rows={1}
                      maxLength={4000}
                      placeholder="Write a message…"
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      aria-label="Message"
                    />
                    <button
                      type="submit"
                      className="btn-primary shrink-0 !px-4"
                      disabled={!body.trim() || postMessage.isPending}
                      aria-label="Send message"
                    >
                      {postMessage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function formatWhen(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatRelative(value: string): string {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000)
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  return new Date(value).toLocaleDateString()
}

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

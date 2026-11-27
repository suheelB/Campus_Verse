import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from './api'
import { analyticsApi, discussionApi, pollsApi } from './communityApi'
import { eventsApi } from './eventsApi'

afterEach(() => vi.restoreAllMocks())

describe('discussionApi', () => {
  it('lists and creates club threads', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'thread-1' } } as never)

    await discussionApi.threads('club-1')
    await discussionApi.createThread('club-1', 'Hackathon ideas')

    expect(get).toHaveBeenCalledWith('/discussions/clubs/club-1/threads')
    expect(post).toHaveBeenCalledWith('/discussions/clubs/club-1/threads', {
      title: 'Hackathon ideas',
    })
  })

  it('posts and deletes messages', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'message-1' } } as never)
    const remove = vi.spyOn(apiClient, 'delete').mockResolvedValue({ data: undefined } as never)

    await discussionApi.postMessage('thread-1', 'Hello')
    await discussionApi.deleteMessage('thread-1', 'message-1')

    expect(post).toHaveBeenCalledWith('/discussions/threads/thread-1/messages', { body: 'Hello' })
    expect(remove).toHaveBeenCalledWith('/discussions/threads/thread-1/messages/message-1')
  })
})

describe('pollsApi', () => {
  it('lists polls and records a vote', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'poll-1' } } as never)

    await pollsApi.list('club-1')
    await pollsApi.vote('poll-1', 'option-1')

    expect(get).toHaveBeenCalledWith('/polls/clubs/club-1')
    expect(post).toHaveBeenCalledWith('/polls/poll-1/vote', { optionId: 'option-1' })
  })

  it('creates and closes polls', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { id: 'poll-1' } } as never)
    const payload = { question: 'Which night?', options: ['Tuesday', 'Thursday'] }

    await pollsApi.create('club-1', payload)
    await pollsApi.close('poll-1')

    expect(post).toHaveBeenNthCalledWith(1, '/polls/clubs/club-1', payload)
    expect(post).toHaveBeenNthCalledWith(2, '/polls/poll-1/close')
  })
})

describe('analyticsApi', () => {
  it('loads manager analytics for a club', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: { clubId: 'club-1' } } as never)

    await analyticsApi.club('club-1')

    expect(get).toHaveBeenCalledWith('/clubs/club-1/analytics')
  })
})

describe('eventsApi community additions', () => {
  it('loads a calendar range and event feedback', async () => {
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: [] } as never)

    await eventsApi.calendar('2026-11-01T00:00:00Z', '2026-12-01T00:00:00Z')
    await eventsApi.feedback('event-1')

    expect(get).toHaveBeenNthCalledWith(1, '/events/calendar', {
      params: { from: '2026-11-01T00:00:00Z', to: '2026-12-01T00:00:00Z' },
    })
    expect(get).toHaveBeenNthCalledWith(2, '/events/event-1/feedback')
  })

  it('submits feedback', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { rating: 5 } } as never)

    await eventsApi.submitFeedback('event-1', { rating: 5, comment: 'Great event' })

    expect(post).toHaveBeenCalledWith('/events/event-1/feedback', {
      rating: 5,
      comment: 'Great event',
    })
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'
import { readDiscussionStream, type DiscussionStreamEvent } from './discussionStream'

function streamResponse(frames: string) {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(frames))
      controller.close()
    },
  })
  return new Response(body, { status: 200 })
}

afterEach(() => vi.unstubAllGlobals())

describe('readDiscussionStream', () => {
  it('dispatches the ready frame and JSON message frames', async () => {
    vi.stubGlobal('localStorage', { getItem: () => 'test-token' })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        streamResponse(
          'event:ready\r\ndata:connected\r\n\r\n' +
            'event:message\r\ndata:{"id":"message-1","body":"hello"}\r\n\r\n',
        ),
      ),
    )

    const events: DiscussionStreamEvent[] = []
    await readDiscussionStream('club-1', new AbortController().signal, (event) =>
      events.push(event),
    )

    expect(events).toEqual([
      { event: 'ready', data: 'connected' },
      { event: 'message', data: { id: 'message-1', body: 'hello' } },
    ])
  })

  it('reports an unauthenticated stream', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })))

    await expect(
      readDiscussionStream('club-1', new AbortController().signal, () => undefined),
    ).rejects.toMatchObject({ name: 'DiscussionStreamError', status: 401 })
  })
})

export interface DiscussionStreamEvent {
  event: string
  data: unknown
}

export class DiscussionStreamError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'DiscussionStreamError'
    this.status = status
  }
}

/**
 * EventSource cannot attach the bearer token, so the stream is read with fetch
 * and parsed as SSE manually. The request stays on the same origin under /api.
 */
export async function readDiscussionStream(
  clubId: string,
  signal: AbortSignal,
  onEvent: (event: DiscussionStreamEvent) => void,
): Promise<void> {
  const token = localStorage.getItem('token')
  const response = await fetch(`/api/v1/discussions/clubs/${clubId}/stream`, {
    headers: {
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    signal,
  })
  if (!response.ok || !response.body) {
    throw new DiscussionStreamError('Live discussion connection failed', response.status)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) return
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')

    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const chunk = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      dispatchChunk(chunk, onEvent)
      boundary = buffer.indexOf('\n\n')
    }
  }
}

function dispatchChunk(chunk: string, onEvent: (event: DiscussionStreamEvent) => void) {
  let event = 'message'
  const data: string[] = []
  for (const line of chunk.split('\n')) {
    if (!line || line.startsWith(':')) continue
    if (line.startsWith('event:')) event = line.slice(6).trim()
    if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
  }
  if (data.length === 0) return
  const raw = data.join('\n')
  try {
    onEvent({ event, data: JSON.parse(raw) })
  } catch {
    // Plain-text events (such as the initial ready frame) are still useful.
    onEvent({ event, data: raw })
  }
}

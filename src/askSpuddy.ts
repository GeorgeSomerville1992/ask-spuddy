/** The server turns away anything longer (see server/handler.ts). */
export const MAX_QUESTION_LENGTH = 200

/** How asking ended: with a complete Answer, or with one of Spuddy's in-character excuses. */
export type Outcome = 'done' | 'tired' | 'refused' | 'broken'

/**
 * Asks Spuddy one Question. `onText` gets each piece of the Answer as it streams in;
 * the promise resolves with how it ended.
 */
export async function askSpuddy(
  question: string,
  onText: (text: string) => void,
  signal: AbortSignal,
): Promise<Outcome> {
  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
      signal,
    })
    // 429 comes from Vercel's firewall rule: too many Questions from one person.
    if (response.status === 429) return 'tired'
    if (!response.ok || !response.body) return 'broken'

    for await (const { event, data } of readEvents(response.body)) {
      if (event === 'delta') onText(data.text)
      if (event === 'done') return 'done'
      if (event === 'oops') return data.reason === 'refused' ? 'refused' : 'broken'
    }
    return 'broken'
  } catch {
    return 'broken'
  }
}

type ServerEvent =
  | { event: 'delta'; data: { text: string } }
  | { event: 'done'; data: Record<string, never> }
  | { event: 'oops'; data: { reason: 'refused' | 'broken' } }

/** Splits a server-sent event stream into events. */
async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<ServerEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return
    buffer += decoder.decode(value, { stream: true })
    let end: number
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, end)
      buffer = buffer.slice(end + 2)
      let event = ''
      let data = ''
      for (const line of frame.split('\n')) {
        if (line.startsWith('event: ')) event = line.slice('event: '.length)
        if (line.startsWith('data: ')) data += line.slice('data: '.length)
      }
      yield { event, data: JSON.parse(data || '{}') } as ServerEvent
    }
  }
}

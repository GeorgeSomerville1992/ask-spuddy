import Anthropic from '@anthropic-ai/sdk'
import type { AnswerSource } from './answer.js'

/** The longest Question Spuddy will take. The page enforces the same limit. */
export const MAX_QUESTION_LENGTH = 200

/**
 * Handles `POST /api/ask` with a JSON body of `{ "question": "..." }`.
 *
 * The reply is a stream of server-sent events:
 * - `delta` `{ text }`: the next piece of the Answer
 * - `done` `{}`: the Answer is complete
 * - `oops` `{ reason: "refused" | "broken" }`: no Answer is coming, so the page shows an in-character line
 *
 * Questions are never stored or logged.
 */
export function createAskHandler(source: AnswerSource) {
  return async function handleAsk(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return Response.json({ reason: 'method' }, { status: 405, headers: { Allow: 'POST' } })
    }

    const question = await readQuestion(request)
    if (question === null) {
      return Response.json({ reason: 'invalid' }, { status: 400 })
    }

    const abort = new AbortController()
    request.signal.addEventListener('abort', () => abort.abort())
    const encoder = new TextEncoder()

    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          if (abort.signal.aborted) return
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
        }

        try {
          let refused = false
          for await (const event of source(question, abort.signal)) {
            if (event.type === 'text') {
              send('delta', { text: event.text })
            } else {
              refused = true
            }
          }
          send(refused ? 'oops' : 'done', refused ? { reason: 'refused' } : {})
        } catch (error) {
          if (!abort.signal.aborted) {
            console.error('Spuddy could not answer:', describe(error))
            send('oops', { reason: 'broken' })
          }
        }

        try {
          controller.close()
        } catch {
          // The reader already cancelled the stream.
        }
      },
      cancel() {
        abort.abort()
      },
    })

    return new Response(body, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    })
  }
}

async function readQuestion(request: Request): Promise<string | null> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return null
  }
  if (typeof body !== 'object' || body === null || !('question' in body)) return null
  const { question } = body
  if (typeof question !== 'string') return null
  const trimmed = question.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_QUESTION_LENGTH) return null
  return trimmed
}

/** Says what went wrong without repeating anything the person typed. */
function describe(error: unknown): string {
  if (error instanceof Anthropic.APIError) return `${error.name} (status ${error.status ?? 'none'})`
  if (error instanceof Error) return error.name
  return 'unknown error'
}

import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AnswerEvent, AnswerSource } from './answer.js'
import { createAskHandler, MAX_QUESTION_LENGTH } from './handler.js'

function ask(question: unknown, method = 'POST') {
  return new Request('http://localhost/api/ask', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify({ question }) : undefined,
  })
}

function sourceOf(...events: AnswerEvent[]): AnswerSource {
  return async function* () {
    yield* events
  }
}

/** Reads the event stream into `[event, data]` pairs. */
async function eventsOf(response: Response) {
  const text = await response.text()
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((frame) => {
      const [eventLine, dataLine] = frame.split('\n')
      return [eventLine.replace('event: ', ''), JSON.parse(dataLine.replace('data: ', ''))]
    })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('POST /api/ask', () => {
  it('streams the Answer as deltas, then says it is done', async () => {
    const handle = createAskHandler(
      sourceOf({ type: 'text', text: 'The moon is ' }, { type: 'text', text: 'cold mash.' }),
    )

    const response = await handle(ask('What is the moon?'))

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toContain('text/event-stream')
    expect(await eventsOf(response)).toEqual([
      ['delta', { text: 'The moon is ' }],
      ['delta', { text: 'cold mash.' }],
      ['done', {}],
    ])
  })

  it('passes the trimmed Question to the source', async () => {
    const source = vi.fn(sourceOf({ type: 'text', text: 'Yes.' }))
    const handle = createAskHandler(source)

    await (await handle(ask('  Is soup a drink?  '))).text()

    expect(source).toHaveBeenCalledWith('Is soup a drink?', expect.any(AbortSignal))
  })

  it.each([
    ['missing', undefined],
    ['blank', '   '],
    ['not text', 42],
    ['too long', 'a'.repeat(MAX_QUESTION_LENGTH + 1)],
  ])('turns away a Question that is %s', async (_, question) => {
    const source = vi.fn(sourceOf())
    const handle = createAskHandler(source)

    const response = await handle(ask(question))

    expect(response.status).toBe(400)
    expect(source).not.toHaveBeenCalled()
  })

  it('only answers POST', async () => {
    const response = await createAskHandler(sourceOf())(ask(undefined, 'GET'))

    expect(response.status).toBe(405)
  })

  it('sends "refused" when Claude declines, and never "done"', async () => {
    const handle = createAskHandler(
      sourceOf({ type: 'text', text: 'Well, ' }, { type: 'refused' }),
    )

    const events = await eventsOf(await handle(ask('Something spicy')))

    expect(events.at(-1)).toEqual(['oops', { reason: 'refused' }])
    expect(events.map(([event]) => event)).not.toContain('done')
  })

  it('sends "broken" when the source fails, without logging the Question', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const handle = createAskHandler(() => ({
      [Symbol.asyncIterator]: () => ({
        next: () => Promise.reject(new Error('Is the secret question leaking?')),
      }),
    }))

    const events = await eventsOf(await handle(ask('my secret question')))

    expect(events).toEqual([['oops', { reason: 'broken' }]])
    expect(log).toHaveBeenCalled()
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret question')
  })
})

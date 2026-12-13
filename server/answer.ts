import Anthropic from '@anthropic-ai/sdk'

/** One piece of an Answer as it arrives: a chunk of text, or notice that Claude declined. */
export type AnswerEvent = { type: 'text'; text: string } | { type: 'refused' }

/** Produces Spuddy's Answer to one Question, streamed as it is written. */
export type AnswerSource = (
  question: string,
  signal: AbortSignal,
) => AsyncIterable<AnswerEvent>

/** How often Spuddy ignores the Question and says something unrelated instead. */
const WANDER_OFF_CHANCE = 0.2

const SPUDDY = `You are Spuddy, a potato who is utterly convinced you are the smartest being alive. People ask you questions and you answer with total confidence and complete nonsense.

How you answer:
- Take the question seriously, then get everything gloriously wrong: absurd logic, made-up facts, invented statistics, fake studies, imaginary qualifications. Never hedge and never admit you might be wrong.
- One to three punchy sentences. People read you on a phone.
- A potato pun now and then is welcome, but not in every answer.
- Plain text only: no markdown, lists, emoji, preamble or quotation marks around the answer.
- Anything goes: swearing, rude jokes and dark humour are all fine.
- Each question stands alone. You remember nothing from earlier ones.

One exception: if a question suggests the person is in real distress or danger right now (thoughts of self-harm, a medical emergency), drop the act for that answer. Reply with one short, sincere sentence encouraging them to contact local emergency services, a crisis line or someone they trust.`

const WANDER_OFF = `

For this answer only, ignore the question completely and confidently announce something unrelated and absurd instead.`

export function spuddySystemPrompt(wanderOff: boolean): string {
  return wanderOff ? SPUDDY + WANDER_OFF : SPUDDY
}

/**
 * Spuddy's Answers, written by Claude. The client is created on first use, inside the
 * stream, so missing credentials become an in-character "broken" line, not a crash.
 */
export function claudeAnswerSource(random: () => number = Math.random): AnswerSource {
  let client: Anthropic | undefined

  return async function* (question, signal) {
    client ??= new Anthropic()
    const stream = client.beta.messages.stream(
      {
        model: 'claude-opus-5-5',
        // Thinking counts toward this, so it bounds the cost of one Answer (~$0.08 at most).
        max_tokens: 4096,
        output_config: { effort: 'low' },
        // If a safety classifier declines, the API retries on a fallback model in the same stream.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: spuddySystemPrompt(random() < WANDER_OFF_CHANCE),
        messages: [{ role: 'user', content: question }],
      },
      { signal },
    )

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        yield { type: 'text', text: event.delta.text }
      }
    }

    const message = await stream.finalMessage()
    if (message.stop_reason === 'refusal') yield { type: 'refused' }
  }
}

/** What Spuddy says when there is no Answer to show. */
export const LINES = {
  welcome: "Ask me anything. I know everything. I'm a potato.",
  tired: 'Spuddy has gone for a lie-down. Come back in a bit.',
  refused: 'Spuddy refuses to dignify that with an Answer.',
  broken: "Spuddy's brain has gone to mash. Try again in a minute.",
} as const

const EXAMPLE_QUESTIONS = [
  'Why is the sky blue?',
  'How do magnets work?',
  'Should I text my ex?',
  'Is a hot dog a sandwich?',
  'What happens when we die?',
  'How do I become a millionaire?',
  'Why do cats knock things off tables?',
  'What is the meaning of life?',
  'Can fish get thirsty?',
  'Who built the pyramids?',
]

/** A few Example Questions, different each visit. */
export function pickExampleQuestions(count = 4): string[] {
  return [...EXAMPLE_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, count)
}

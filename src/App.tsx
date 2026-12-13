import { useRef, useState } from 'react'
import { askSpuddy, MAX_QUESTION_LENGTH } from './askSpuddy'
import { LINES, pickExampleQuestions } from './lines'
import { Spuddy, type Mood } from './Spuddy'
import './App.css'

/** Where the screen is in asking one Question. */
type Phase = 'waiting' | 'thinking' | 'talking' | 'answered' | 'excused'

const MOODS: Record<Phase, Mood> = {
  waiting: 'idle',
  thinking: 'thinking',
  talking: 'talking',
  answered: 'idle',
  excused: 'idle',
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('waiting')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [draft, setDraft] = useState('')
  const [examples] = useState(pickExampleQuestions)
  const asking = useRef<AbortController | null>(null)

  async function ask(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return

    // A new Question replaces whatever Spuddy was in the middle of.
    asking.current?.abort()
    const controller = new AbortController()
    asking.current = controller

    setQuestion(trimmed)
    setAnswer('')
    setDraft('')
    setPhase('thinking')

    const outcome = await askSpuddy(
      trimmed,
      (piece) => {
        setPhase('talking')
        setAnswer((sofar) => sofar + piece)
      },
      controller.signal,
    )
    if (controller.signal.aborted) return

    if (outcome === 'done') {
      setPhase('answered')
    } else {
      setAnswer(LINES[outcome])
      setPhase('excused')
    }
  }

  const finished = phase === 'answered' || phase === 'excused'

  return (
    <div className="app">
      <Decorations />

      <header className="masthead">
        <h1>
          Ask <span>Spuddy</span>
        </h1>
      </header>

      <main className="stage">
        <Spuddy mood={MOODS[phase]} />

        {question && (
          <p className="asked">
            You asked: <q>{question}</q>
          </p>
        )}

        <div className={`bubble bubble--${phase}`} aria-live="polite">
          {phase === 'waiting' && LINES.welcome}
          {phase === 'thinking' && (
            <span className="dots" aria-label="Spuddy is thinking">
              <span />
              <span />
              <span />
            </span>
          )}
          {phase !== 'waiting' && phase !== 'thinking' && answer}
          {phase === 'talking' && <span className="caret" aria-hidden="true" />}
        </div>

        {phase === 'waiting' && (
          <ul className="examples" aria-label="Example Questions">
            {examples.map((example) => (
              <li key={example}>
                <button type="button" onClick={() => ask(example)}>
                  {example}
                </button>
              </li>
            ))}
          </ul>
        )}

        {finished && (
          <button type="button" className="again" onClick={() => ask(question)}>
            Ask again
          </button>
        )}
      </main>

      <form
        className="asker"
        onSubmit={(event) => {
          event.preventDefault()
          ask(draft)
        }}
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Ask Spuddy anything…"
          aria-label="Your Question"
          enterKeyHint="send"
          autoComplete="off"
        />
        <button type="submit" disabled={!draft.trim()}>
          Ask
        </button>
      </form>
    </div>
  )
}

/** 90s Memphis confetti: dots, a squiggle, a triangle and a ring. */
function Decorations() {
  return (
    <div className="decorations" aria-hidden="true">
      <span className="deco deco--dots" />
      <span className="deco deco--ring" />
      <span className="deco deco--triangle" />
      <span className="deco deco--dots deco--dots-low" />
      <svg className="deco deco--squiggle" viewBox="0 0 120 30" aria-hidden="true">
        <path d="M4 18 Q16 2 28 18 T52 18 T76 18 T100 18 T124 18" />
      </svg>
      <svg className="deco deco--zigzag" viewBox="0 0 90 24" aria-hidden="true">
        <path d="M2 20 L17 4 L32 20 L47 4 L62 20 L77 4 L92 20" />
      </svg>
    </div>
  )
}

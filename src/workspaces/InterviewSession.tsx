import { Timer } from 'lucide-react'
import { Inline } from '../components/RichText'
import { useEffect, useRef, useState } from 'react'
import { Brief } from '../components/Brief'
import { Chat } from '../components/Chat'
import { CodeView } from '../components/CodeView'
import { ExampleResults } from '../components/ExampleResults'
import { recordAttempt } from '../lib/progress'
import {
  evaluationPrompt,
  followUpPrompt,
  GRADER_SYSTEM,
  INTERVIEW_DIMENSIONS,
  type Assist,
  type InterviewEvaluation,
  type InterviewQuestions,
} from '../lib/prompts'
import { askJson, describeError } from '../lib/providers'
import { useSettings } from '../lib/settings'
import type { ChatProblem } from '../problems/types'
import { codeForPrompt, SOLUTION_FILE, useTestedSession, type Submission } from './useTestedSession'

type Phase = 'working' | 'questions' | 'evaluating' | 'done'

// Interviews give the AI room to go back and forth; the clock is the real limit.
const INTERVIEW_TURNS = 30

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const testSummary = (problem: ChatProblem, s: Submission) =>
  `${s.score}% of hidden tests passed. Failed categories: ${
    problem.categories
      .filter((c) => s.missed.includes(c.id))
      .map((c) => c.label)
      .join(', ') || 'none'
  }.`

type Props = { problem: ChatProblem; minutes: number; assist: Assist; company?: string; onExit: () => void }

export function InterviewSession({ problem, minutes, assist, company, onExit }: Props) {
  const settings = useSettings()
  const session = useTestedSession(problem, 'interview', assist)
  const [startedAt] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [phase, setPhase] = useState<Phase>('working')
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [questions, setQuestions] = useState<string[]>([])
  const [answers, setAnswers] = useState<string[]>(['', '', ''])
  const [evaluation, setEvaluation] = useState<InterviewEvaluation | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [workMinutes, setWorkMinutes] = useState(0)
  const endsAt = startedAt + minutes * 60_000
  const remaining = endsAt - now
  const autoSubmitted = useRef(false)

  // Files start empty for spec problems; give the candidate a place to type when they're allowed to edit.
  const files =
    problem.kind === 'spec' && !session.hasCode
      ? { [SOLUTION_FILE]: '' }
      : problem.kind === 'config' && !session.hasCode
        ? { [problem.fileName]: '' }
        : session.files

  async function finishWork() {
    setBusy(true)
    setError(null)
    setWorkMinutes(Math.round((Date.now() - startedAt) / 60_000))
    const result = await session.submit()
    if (!result) {
      setBusy(false)
      return
    }
    setSubmission(result)
    try {
      const { value, tokens } = await askJson<InterviewQuestions>(
        settings,
        GRADER_SYSTEM,
        followUpPrompt(problem, session.messages, codeForPrompt(problem, session.files), testSummary(problem, result)),
      )
      session.addTokens(tokens)
      setQuestions(value.questions.slice(0, 3))
      setPhase('questions')
    } catch (err) {
      setError(describeError(err, settings))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (phase !== 'working') return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase === 'working' && remaining <= 0 && !autoSubmitted.current) {
      autoSubmitted.current = true
      finishWork()
    }
  })

  async function evaluate() {
    if (!submission) return
    setPhase('evaluating')
    setError(null)
    try {
      const qa = questions.map((question, i) => ({ question, answer: answers[i] }))
      const { value, tokens } = await askJson<InterviewEvaluation>(
        settings,
        GRADER_SYSTEM,
        evaluationPrompt(problem, session.messages, codeForPrompt(problem, session.files), testSummary(problem, submission), qa, workMinutes),
      )
      session.addTokens(tokens)
      setEvaluation(value)
      setPhase('done')
      recordAttempt({
        problemId: problem.id,
        kind: problem.kind,
        mode: 'interview',
        at: Date.now(),
        score: submission.score,
        turns: session.turnsUsed,
        tokens: session.tokens + tokens,
        missed: submission.missed,
        verdict: value.verdict,
        company,
      })
    } catch (err) {
      setError(describeError(err, settings))
      setPhase('questions')
    }
  }

  if (phase === 'working') {
    return (
      <>
        <div className="interview-bar">
          <span className={`timer ${remaining < 5 * 60_000 ? 'warn' : ''}`}>
            <Timer size={18} aria-hidden="true" />
            {clock(remaining)}
          </span>
          <span className="small muted">{assist === 'light' ? 'Light assist: the AI explains, you write the code.' : 'Full assist: the AI can write code; you can edit it.'}</span>
          <button className="primary" disabled={busy || !session.hasCode} onClick={finishWork}>
            {busy ? 'Submitting…' : "I'm done"}
          </button>
        </div>
        {error && <p className="bad small center">{error}</p>}
        <main className="layout interview-layout">
          <div className="column">
            <Brief problem={problem} />
            <section className="panel code">
              <header>
                <h2>Code</h2>
                <button disabled={!session.hasCode || session.running} onClick={session.runExamples}>
                  {problem.kind === 'config' ? 'Check syntax' : 'Run examples'}
                </button>
              </header>
              <CodeView files={files} editable onEdit={session.editFile} />
              {session.exampleResults && <ExampleResults results={session.exampleResults} />}
              {session.syntax && <p className={`banner ${session.syntax.ok ? 'good' : 'bad'}`}>{session.syntax.text}</p>}
            </section>
          </div>
          <Chat
            messages={session.messages}
            turnsLeft={INTERVIEW_TURNS - session.turnsUsed}
            sending={session.sending}
            locked={false}
            error={session.error}
            allowCode
            title="Your AI assistant"
            intro="Talk it through with the AI like you would in the interview. You can edit the code yourself too; the AI sees your edits with your next message."
            onSend={session.send}
          />
        </main>
      </>
    )
  }

  if (phase === 'questions' || phase === 'evaluating') {
    return (
      <main className="narrow">
        <section className="panel">
          <header>
            <h2>Follow-up questions</h2>
            <span className="pill">{submission?.score}% of tests passed</span>
          </header>
          <p className="muted">The interviewer has a few questions about what you built. Answer like you would out loud: short and specific.</p>
          {questions.map((q, i) => (
            <label key={i} className="qa">
              <span>
                {i + 1}. {q}
              </span>
              <textarea
                rows={3}
                value={answers[i]}
                disabled={phase === 'evaluating'}
                onChange={(e) => setAnswers((a) => a.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </label>
          ))}
          {error && <p className="bad small">{error}</p>}
          <div className="composer-row">
            <span className="small muted">Then you get your scorecard.</span>
            <button className="primary" disabled={phase === 'evaluating'} onClick={evaluate}>
              {phase === 'evaluating' ? 'Scoring…' : 'Finish interview'}
            </button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="narrow">
      <section className="panel report">
        <header>
          <h2>Interview scorecard</h2>
          <button onClick={onExit}>New interview</button>
        </header>
        {evaluation && submission && (
          <>
            <div className={`verdict v-${evaluation.verdict.toLowerCase().replace(/\s+/g, '-')}`}>{evaluation.verdict}</div>
            <p>{evaluation.summary}</p>
            <div className="stats">
              <div>
                <strong>{submission.score}%</strong>
                <span>hidden tests</span>
              </div>
              <div>
                <strong>{workMinutes < 1 ? '<1' : workMinutes}m</strong>
                <span>of {minutes} minutes</span>
              </div>
              <div>
                <strong>{session.tokens.toLocaleString()}</strong>
                <span>tokens used</span>
              </div>
            </div>
            <ul className="rubric">
              {INTERVIEW_DIMENSIONS.map((d) => {
                const s = evaluation.scores.find((x) => x.id === d.id)
                return (
                  <li key={d.id}>
                    <div className="rubric-head">
                      <strong>{d.label}</strong>
                      <span className="dots" aria-label={`${s?.score ?? 0} of 4`}>
                        {[0, 1, 2, 3].map((n) => (
                          <span key={n} className={n < (s?.score ?? 0) ? 'on' : ''} />
                        ))}
                      </span>
                    </div>
                    <p className="small muted">{s?.reason}</p>
                  </li>
                )
              })}
            </ul>
            {submission.missed.length > 0 && (
              <>
                <h3>Edge cases you missed</h3>
                <ul className="missed">
                  {problem.categories
                    .filter((c) => submission.missed.includes(c.id))
                    .map((c) => (
                      <li key={c.id}>
                        <strong>{c.label}.</strong> <Inline text={c.missed} />
                      </li>
                    ))}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </main>
  )
}

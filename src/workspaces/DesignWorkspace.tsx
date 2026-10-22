import { WorkspaceBar } from '../components/WorkspaceBar'
import { useState } from 'react'
import { Brief } from '../components/Brief'
import { recordAttempt } from '../lib/progress'
import { designPrompt, designScore, GRADER_SYSTEM, type DesignGrade } from '../lib/prompts'
import { askJson, describeError } from '../lib/providers'
import { useSettings } from '../lib/settings'
import type { DesignProblem } from '../problems/types'

const MIN_WORDS = 80

export function DesignWorkspace({ problem }: { problem: DesignProblem }) {
  const settings = useSettings()
  const [answer, setAnswer] = useState('')
  const [grade, setGrade] = useState<DesignGrade | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0

  async function submit() {
    setLoading(true)
    setError(null)
    try {
      const { value, tokens } = await askJson<DesignGrade>(settings, GRADER_SYSTEM, designPrompt(problem, answer))
      setGrade(value)
      recordAttempt({
        problemId: problem.id,
        kind: 'design',
        mode: 'drill',
        at: Date.now(),
        score: designScore(problem, value),
        tokens,
        missed: value.items.filter((i) => i.score < 2).map((i) => i.id),
      })
    } catch (err) {
      setError(describeError(err, settings))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="workspace">
      <WorkspaceBar problem={problem} />
      <main className="layout">
        <div className="column">
          <Brief problem={problem} />
          {grade && (
            <section className="panel report">
              <header>
                <h2>Result</h2>
                <button onClick={() => setGrade(null)}>Revise and resubmit</button>
              </header>
              <div className="stats one">
                <div>
                  <strong>{designScore(problem, grade)}%</strong>
                  <span>rubric score (AI-graded)</span>
                </div>
              </div>
              <p>{grade.summary}</p>
              <ul className="rubric">
                {problem.rubric.map((r) => {
                  const item = grade.items.find((i) => i.id === r.id)
                  const score = item?.score ?? 0
                  return (
                    <li key={r.id} className={`score-${score}`}>
                      <div className="rubric-head">
                        <strong>{r.label}</strong>
                        <span className="dots" aria-label={`${score} of 2`}>
                          {[0, 1].map((d) => (
                            <span key={d} className={d < score ? 'on' : ''} />
                          ))}
                        </span>
                      </div>
                      <p className="small">
                        <span className="muted">Evidence:</span> {item?.evidence ?? 'not addressed'}
                      </p>
                      {score < 2 && item?.suggestion && (
                        <p className="small">
                          <span className="muted">Next time:</span> {item.suggestion}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
              <p className="small muted">Graded by your AI against a fixed rubric. Treat it as a strong opinion, not a verdict.</p>
            </section>
          )}
        </div>

        <section className="panel design-editor">
          <header>
            <h2>Your design</h2>
            <span className="pill">{words} words</span>
          </header>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={loading || !!grade}
            placeholder={'Requirements, estimates, components, data model, trade-offs…\n\nWrite it as the brief you would hand an AI agent to build.'}
          />
          <div className="composer-row">
            <span className={`small ${error ? 'bad' : 'muted'}`}>
              {error ?? (words < MIN_WORDS ? `Write at least ${MIN_WORDS} words to submit.` : 'One grading call on your key.')}
            </span>
            <button className="primary" disabled={words < MIN_WORDS || loading || !!grade} onClick={submit}>
              {loading ? 'Grading…' : 'Submit for grading'}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

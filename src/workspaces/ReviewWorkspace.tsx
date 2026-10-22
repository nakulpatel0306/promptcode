import { WorkspaceBar } from '../components/WorkspaceBar'
import { PassMark } from '../components/StatusIcon'
import { Inline } from '../components/RichText'
import { useState } from 'react'
import { Brief } from '../components/Brief'
import { recordAttempt } from '../lib/progress'
import { FALSE_FLAG_PENALTY, scoreReview, type ReviewResult } from '../lib/review'
import type { ReviewProblem } from '../problems/types'

export function ReviewWorkspace({ problem }: { problem: ReviewProblem }) {
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [result, setResult] = useState<ReviewResult | null>(null)
  const lines = problem.code.split('\n')

  function toggle(line: number) {
    if (result) return
    setFlagged((f) => {
      const next = new Set(f)
      if (next.has(line)) next.delete(line)
      else next.add(line)
      return next
    })
  }

  function submit() {
    const scored = scoreReview(problem.bugs, [...flagged])
    setResult(scored)
    recordAttempt({
      problemId: problem.id,
      kind: 'review',
      mode: 'drill',
      at: Date.now(),
      score: scored.score,
      missed: problem.bugs.flatMap((_, i) => (scored.found[i] ? [] : [`bug-${i}`])),
    })
  }

  function reset() {
    setFlagged(new Set())
    setResult(null)
  }

  const bugAt = (line: number) => problem.bugs.findIndex((b) => line >= b.lines[0] && line <= b.lines[1])
  const isFalse = (line: number) => result?.falseFlags.some((run) => run.includes(line))

  return (
    <div className="workspace">
      <WorkspaceBar problem={problem} />
      <main className="layout review-layout">
        <div className="column">
          <Brief problem={problem} />
          <section className="panel">
            <header>
              <h2>{result ? 'Result' : 'Your review'}</h2>
              {result ? <button onClick={reset}>Try again</button> : null}
            </header>
            {result ? (
              <>
                <div className="stats">
                  <div>
                    <strong>{result.score}%</strong>
                    <span>score</span>
                  </div>
                  <div>
                    <strong>
                      {result.found.filter(Boolean).length}/{problem.bugs.length}
                    </strong>
                    <span>bugs found</span>
                  </div>
                  <div>
                    <strong>{result.falseFlags.length}</strong>
                    <span>false flags (−{FALSE_FLAG_PENALTY} each)</span>
                  </div>
                </div>
                <ul className="bug-list">
                  {problem.bugs.map((bug, i) => (
                    <li key={i} className={result.found[i] ? 'pass' : 'fail'}>
                      <PassMark passed={result.found[i]} />
                      <div>
                        <strong>
                          Line {bug.lines[0] === bug.lines[1] ? bug.lines[0] : `${bug.lines[0]}–${bug.lines[1]}`}: {bug.title}
                        </strong>
                        <p className="small muted">
                          <Inline text={bug.explanation} />
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="muted">
                  Click every line that has a bug. There {problem.bugs.length === 1 ? 'is' : 'are'} {problem.bugs.length} planted. Each wrong flag
                  costs {FALSE_FLAG_PENALTY} points, so don't flag what's merely stylistic.
                </p>
                <div className="composer-row">
                  <span className="small muted">
                    {flagged.size} line{flagged.size === 1 ? '' : 's'} flagged
                  </span>
                  <button className="primary" disabled={flagged.size === 0} onClick={submit}>
                    Submit review
                  </button>
                </div>
              </>
            )}
          </section>
        </div>

        <section className="panel code-review">
          <header>
            <h2>AI-generated code</h2>
          </header>
          <div className="review-code" role="list">
            {lines.map((text, i) => {
              const n = i + 1
              const bug = result ? bugAt(n) : -1
              const cls = [
                'line',
                flagged.has(n) && 'flagged',
                result && bug >= 0 && (result.found[bug] ? 'bug-found' : 'bug-missed'),
                isFalse(n) && 'false-flag',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <button key={n} role="listitem" className={cls} onClick={() => toggle(n)} aria-pressed={flagged.has(n)} disabled={!!result}>
                  <span className="ln">{n}</span>
                  <code>{text || ' '}</code>
                </button>
              )
            })}
          </div>
        </section>
      </main>
    </div>
  )
}

import { PassMark } from './StatusIcon'
import { Inline } from './RichText'
import type { ReactNode } from 'react'
import type { ChatProblem } from '../problems/types'
import type { Submission } from '../workspaces/useTestedSession'

type Props = {
  problem: ChatProblem
  submission: Submission
  turnsUsed: number
  tokens: number
  actions?: ReactNode
  children?: ReactNode
}

export function TestReport({ problem, submission, turnsUsed, tokens, actions, children }: Props) {
  const all = submission.results.flat()
  const passed = all.filter((r) => r.passed).length
  const categories = problem.categories.map((c, i) => ({ ...c, ok: submission.results[i].every((r) => r.passed) }))
  const missed = categories.filter((c) => !c.ok)

  return (
    <section className="panel report">
      <header>
        <h2>Result</h2>
        {actions}
      </header>

      <div className="stats">
        <div>
          <strong>{submission.score}%</strong>
          <span>
            {passed}/{all.length} {problem.kind === 'config' ? 'hidden checks' : 'hidden tests'}
          </span>
        </div>
        <div>
          <strong>{turnsUsed}</strong>
          <span>of {problem.turnLimit} messages</span>
        </div>
        <div>
          <strong>{tokens.toLocaleString()}</strong>
          <span>tokens used</span>
        </div>
      </div>

      {submission.examplesFailed > 0 && (
        <p className="banner bad">
          {problem.kind === 'config'
            ? `${submission.examplesFailed} required check${submission.examplesFailed === 1 ? '' : 's'} failed, so this scores 0. The extras only count once the basics are right.`
            : `${submission.examplesFailed} of ${problem.examples.length} examples from the brief fail, so this scores 0. Edge cases only count once the basics work.`}
        </p>
      )}

      <ul className="categories">
        {categories.map((c) => (
          <li key={c.id} className={c.ok ? 'pass' : 'fail'}>
            <PassMark passed={c.ok} />
            {c.label}
          </li>
        ))}
      </ul>

      {missed.length > 0 ? (
        <>
          <h3>What you didn't tell the AI</h3>
          <ul className="missed">
            {missed.map((c) => (
              <li key={c.id}>
                <strong>{c.label}.</strong> <Inline text={c.missed} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Every edge case covered. Now try it in fewer messages.</p>
      )}

      {children}
    </section>
  )
}

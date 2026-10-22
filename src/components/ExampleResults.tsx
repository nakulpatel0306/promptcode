import { PassMark } from './StatusIcon'
import type { TestResult } from '../lib/grader'

const show = (value: unknown) => (value === undefined ? 'undefined' : JSON.stringify(value))

export function ExampleResults({ results }: { results: TestResult[] }) {
  return (
    <ul className="results">
      {results.map((r, i) => (
        <li key={i} className={r.passed ? 'pass' : 'fail'}>
          <PassMark passed={r.passed} />
          <code>{r.args.map(show).join(', ')}</code>
          <span className="muted">
            returned {r.error ? `threw "${r.error}"` : show(r.actual)}
            {!r.passed && ` (expected ${show(r.expected)})`}
          </span>
        </li>
      ))}
    </ul>
  )
}

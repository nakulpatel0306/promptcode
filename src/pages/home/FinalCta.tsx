import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { demoProblem } from '../../lib/demo'
import { lintPrompt } from '../../lib/promptLint'
import { COVERAGE } from './coverage'

const cases = demoProblem.categories.filter((c) => COVERAGE[c.id])
const hiddenTests = demoProblem.categories.reduce((n, c) => n + c.tests.length, 0)

export function FinalCta() {
  const navigate = useNavigate()
  const [draft, setDraft] = useState('')
  const named = cases.filter((c) => COVERAGE[c.id].test(draft))
  const issues = draft.trim() ? lintPrompt(draft, true) : []
  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0

  const run = () => navigate(`/problems/${demoProblem.id}?draft=${encodeURIComponent(draft.trim())}`)

  return (
    <section className="try" aria-labelledby="try-title">
      <div className="try-glow" data-speed="0.25" aria-hidden="true" />
      <div className="try-inner">
        <div className="try-copy">
          <h2 id="try-title">Your turn.</h2>
          <p>
            Write the first message for <strong>{demoProblem.title}</strong>, the drill from the top of the page. The brief says users type things like “1h 30m”
            and you return seconds, or null if it can’t be parsed. That’s all it says.
          </p>
          <p className="try-count">
            <strong>{named.length}</strong>
            <span>of {cases.length} edge cases named so far</span>
          </p>
          <p className="try-fine small">A rough check by keywords. The real drill doesn’t guess from your words: it runs the AI’s code against {hiddenTests} hidden tests.</p>
        </div>

        <div className="try-editor">
          <div className="try-bar">
            <span>first message</span>
            <span>{words} words</span>
          </div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write parseDuration(input). It takes strings like &quot;1h 30m&quot;…"
            aria-label="Your first message to the AI"
            rows={6}
          />
          <ul className="try-cases" aria-label="Edge cases your message names">
            {cases.map((c) => (
              <li key={c.id} className={named.includes(c) ? 'on' : ''}>
                {c.label}
              </li>
            ))}
          </ul>
          {issues.length > 0 && (
            <ul className="try-issues" aria-live="polite">
              {issues.map((i) => (
                <li key={i.id}>{i.message}</li>
              ))}
            </ul>
          )}
          <div className="try-actions">
            <button className="button primary large" onClick={run} disabled={!draft.trim()}>
              Run it against the hidden tests
            </button>
            <Link to="/problems" className="button large try-browse">
              Browse all problems
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

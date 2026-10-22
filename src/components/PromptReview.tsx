import { Check, Copy, Lightbulb, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { annotateAttempt } from '../lib/progress'
import { fluencyPrompt, GRADER_SYSTEM, PROMPT_DIMENSIONS, promptGrade, promptScore, type FluencyReport } from '../lib/prompts'
import { askJson, describeError, type ChatMessage } from '../lib/providers'
import { useSettings } from '../lib/settings'
import type { ChatProblem } from '../problems/types'

type Props = {
  problem: ChatProblem
  messages: ChatMessage[]
  missed: string[]
  testScore: number
  attemptAt: number | null
  onTokens: (n: number) => void
}

const CRAFT_TAGS = new Set(['requirements', 'edge-case', 'constraint', 'example', 'verification', 'clarifying'])

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className="ghost icon-button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          setCopied(false)
        }
      }}
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export function PromptReview({ problem, messages, missed, testScore, attemptAt, onTokens }: Props) {
  const settings = useSettings()
  const [report, setReport] = useState<FluencyReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const userMessages = messages.map((m, i) => ({ ...m, index: i })).filter((m) => m.role === 'user')

  async function analyze() {
    setLoading(true)
    setError(null)
    try {
      const { value, tokens } = await askJson<FluencyReport>(settings, GRADER_SYSTEM, fluencyPrompt(problem, messages, missed, testScore))
      onTokens(tokens)
      setReport(value)
      if (attemptAt) annotateAttempt(problem.id, attemptAt, { promptScore: promptScore(value, testScore) })
    } catch (err) {
      setError(describeError(err, settings))
    } finally {
      setLoading(false)
    }
  }

  if (!report) {
    return (
      <div className="review-cta">
        <h2>How good was your prompting?</h2>
        <p className="muted">A strict review of every message you sent, graded against the hidden tests you couldn't see. You get:</p>
        <ul className="check-list">
          <li>A prompt score out of 100 across clarity, completeness, precision, verification and efficiency</li>
          <li>A stronger rewrite of each message you sent</li>
          <li>The optimal first message for this problem, covering every hidden case</li>
        </ul>
        <button className="primary" onClick={analyze} disabled={loading || userMessages.length === 0}>
          {loading ? 'Reviewing your prompts…' : 'Review my prompting'}
        </button>
        <p className="small muted">One call on your key.</p>
        {error && <p className="bad small">{error}</p>}
      </div>
    )
  }

  const score = promptScore(report, testScore)
  const grade = promptGrade(score)

  return (
    <div className="prompt-review">
      <div className="score-head">
        <div className={`grade grade-${grade.toLowerCase()}`}>{grade}</div>
        <div>
          <div className="score-line">
            <strong>{score}</strong>
            <span className="muted">/ 100 prompt score</span>
          </div>
          <p className="small muted">Half what your prompts produced ({testScore}% of hidden tests), half how they were written.</p>
        </div>
      </div>

      <ul className="dimensions">
        {PROMPT_DIMENSIONS.map((d) => {
          const dim = report.dimensions.find((x) => x.id === d.id)
          const value = Math.min(5, Math.max(0, Number(dim?.score ?? 0)))
          return (
            <li key={d.id}>
              <div className="dimension-head">
                <span>{d.label}</span>
                <span className="segments" aria-label={`${value} of 5`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={n <= value ? `on s${value}` : ''} />
                  ))}
                </span>
              </div>
              {dim?.note && <p className="small muted">{dim.note}</p>}
            </li>
          )
        })}
      </ul>

      <section className="optimal">
        <div className="section-head">
          <h3>The optimal first message</h3>
          <CopyButton text={report.optimalPrompt} />
        </div>
        <p className="small muted">What a strong engineer would have sent first. It covers every case the hidden tests checked.</p>
        <div className="optimal-body">{report.optimalPrompt}</div>
      </section>

      <section>
        <h3>Message by message</h3>
        <ol className="message-reviews">
          {userMessages.map((m, i) => {
            const r = report.messages.find((x) => x.index === m.index)
            const fine = !r || /^none\.?$/i.test(r.issue.trim())
            return (
              <li key={m.index}>
                <div className="message-meta">
                  <span className="message-num">Message {i + 1}</span>
                  <span className="tags">
                    {r?.tags.map((t) => (
                      <span key={t} className={`tag ${CRAFT_TAGS.has(t) ? 'good' : 'weak'}`}>
                        {t}
                      </span>
                    ))}
                  </span>
                </div>
                <p className="original">{m.content}</p>
                {r && !fine && (
                  <p className="issue">
                    <TriangleAlert size={14} aria-hidden="true" />
                    <span>{r.issue}</span>
                  </p>
                )}
                {r?.rewrite && !fine && (
                  <div className="rewrite">
                    <div className="section-head">
                      <span className="rewrite-label">Stronger version</span>
                      <CopyButton text={r.rewrite} />
                    </div>
                    <p>{r.rewrite}</p>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </section>

      {report.takeaways.length > 0 && (
        <section className="takeaways">
          <h3>
            <Lightbulb size={16} aria-hidden="true" /> Next time
          </h3>
          <ul>
            {report.takeaways.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

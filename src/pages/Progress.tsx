import { ArrowRight } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { exportProgress, importProgress, isSolved, resetProgress, streak, useAttempts, type Attempt } from '../lib/progress'
import { findProblem, problems } from '../problems'
import { KIND_LABELS, type Kind } from '../problems/types'
import { useTitle } from '../lib/title'

function missedLabel(a: Attempt, id: string): string | null {
  const p = findProblem(a.problemId)
  if (!p) return null
  if (p.kind === 'review') return p.bugs[Number(id.replace('bug-', ''))]?.title ?? null
  if (p.kind === 'design') return p.rubric.find((r) => r.id === id)?.label ?? null
  return p.categories.find((c) => c.id === id)?.label ?? null
}

export function Progress() {
  useTitle('Your progress')
  const attempts = useAttempts()
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const solvedIds = new Set(attempts.filter(isSolved).map((a) => a.problemId))
  const interviews = attempts.filter((a) => a.mode === 'interview')

  const byKind = (Object.keys(KIND_LABELS) as Kind[]).map((kind) => {
    const mine = attempts.filter((a) => a.kind === kind)
    const total = problems.filter((p) => p.kind === kind).length
    const solved = problems.filter((p) => p.kind === kind && solvedIds.has(p.id)).length
    const avg = mine.length ? Math.round(mine.reduce((s, a) => s + a.score, 0) / mine.length) : null
    return { kind, attempts: mine.length, total, solved, avg }
  })

  // Missed edge cases grouped by their label, so "Empty input" across problems adds up.
  const missedCounts = new Map<string, number>()
  for (const a of attempts) {
    for (const id of a.missed) {
      const label = missedLabel(a, id)
      if (label) missedCounts.set(label, (missedCounts.get(label) ?? 0) + 1)
    }
  }
  const topMissed = [...missedCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)

  function download() {
    const url = URL.createObjectURL(new Blob([exportProgress()], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `promptcode-progress-${new Date().toLocaleDateString('en-CA')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function upload(file: File) {
    try {
      const added = importProgress(await file.text())
      setMessage(`Imported ${added} new attempt${added === 1 ? '' : 's'}.`)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "That file couldn't be read.")
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Progress</h1>
          <p className="muted">Saved in this browser only. Export it to keep a backup or move devices.</p>
        </div>
        <div className="actions">
          <button onClick={download} disabled={!attempts.length}>
            Export
          </button>
          <button onClick={() => fileInput.current?.click()}>Import</button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) upload(f)
              e.target.value = ''
            }}
          />
        </div>
      </div>
      {message && <p className="small muted">{message}</p>}

      {attempts.length === 0 ? (
        <section className="panel center-block">
          <p>No attempts yet.</p>
          <Link to="/problems" className="arrow-link">
            Solve your first problem <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>
      ) : (
        <>
          <div className="stats four">
            <div>
              <strong>
                {solvedIds.size}/{problems.length}
              </strong>
              <span>problems solved</span>
            </div>
            <div>
              <strong>{attempts.length}</strong>
              <span>attempts</span>
            </div>
            <div>
              <strong>{streak(attempts)}</strong>
              <span>day streak</span>
            </div>
            <div>
              <strong>{interviews.length}</strong>
              <span>mock interviews</span>
            </div>
          </div>

          <div className="grid-2">
            <section className="panel">
              <header>
                <h2>By problem type</h2>
              </header>
              <ul className="kind-stats">
                {byKind.map((k) => (
                  <li key={k.kind}>
                    <span>{KIND_LABELS[k.kind]}</span>
                    <div className="bar">
                      <span style={{ width: k.total ? `${(k.solved / k.total) * 100}%` : 0 }} />
                    </div>
                    <span className="small muted">
                      {k.solved}/{k.total} solved{k.avg !== null && ` · avg ${k.avg}%`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel">
              <header>
                <h2>What you miss most</h2>
              </header>
              {topMissed.length ? (
                <ol className="top-missed">
                  {topMissed.map(([label, n]) => (
                    <li key={label}>
                      <span>{label}</span>
                      <span className="small muted">×{n}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="muted">Nothing missed yet. Nice.</p>
              )}
            </section>
          </div>

          <section className="panel">
            <header>
              <h2>History</h2>
            </header>
            <div className="history">
              {[...attempts].reverse().map((a) => {
                const p = findProblem(a.problemId)
                return (
                  <div key={`${a.problemId}-${a.at}`} className="history-row">
                    <span className="small muted">{new Date(a.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    {p ? <Link to={`/problems/${p.id}`}>{p.title}</Link> : <span>{a.problemId}</span>}
                    <span className="small">{a.mode === 'interview' ? `Interview${a.verdict ? ` · ${a.verdict}` : ''}` : KIND_LABELS[a.kind]}</span>
                    <span className={`score ${isSolved(a) ? 'good' : ''}`}>{a.score}%</span>
                  </div>
                )
              })}
            </div>
          </section>

          <div className="danger-zone">
            {confirmReset ? (
              <>
                <span className="small">Delete all progress in this browser?</span>
                <button
                  className="danger"
                  onClick={() => {
                    resetProgress()
                    setConfirmReset(false)
                  }}
                >
                  Delete everything
                </button>
                <button onClick={() => setConfirmReset(false)}>Cancel</button>
              </>
            ) : (
              <button className="ghost small" onClick={() => setConfirmReset(true)}>
                Reset progress
              </button>
            )}
          </div>
        </>
      )}
    </main>
  )
}

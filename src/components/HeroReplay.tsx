import { RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { demoCode, demoProblem, demoPrompt, demoRewrite } from '../lib/demo'
import { loadFunction, runTests } from '../lib/grader'

const TYPE_MS = 16
const TEST_MS = 85
const PAUSE_MS = 500
const REWRITE_DELAY_MS = 2200

const show = (v: unknown) => (v === undefined ? 'undefined' : JSON.stringify(v))

type Step = { typed: number; ran: number; rewrite: boolean }

export function HeroReplay() {
  // The demo code is a constant from this repo, so it runs on the main thread, not in the grader's worker.
  const rows = useMemo(() => {
    const fn = loadFunction(demoCode, demoProblem.fnName)
    let index = 0
    return demoProblem.categories.map((c) => ({
      ...c,
      results: runTests(fn, c.tests).map((r) => ({ ...r, index: index++ })),
    }))
  }, [])
  const total = rows.reduce((n, r) => n + r.results.length, 0)
  const final: Step = { typed: demoPrompt.length, ran: total, rewrite: true }

  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [step, setStep] = useState<Step>(reduced ? final : { typed: 0, ran: 0, rewrite: false })
  const [run, setRun] = useState(0)
  const [manualTab, setManualTab] = useState<boolean | null>(null)

  useEffect(() => {
    if (reduced) return
    const typeEnd = demoPrompt.length * TYPE_MS
    const testStart = typeEnd + PAUSE_MS
    const testEnd = testStart + total * TEST_MS
    const started = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = now - started
      setStep({
        typed: Math.min(demoPrompt.length, Math.floor(t / TYPE_MS)),
        ran: Math.max(0, Math.min(total, Math.floor((t - testStart) / TEST_MS))),
        rewrite: t > testEnd + REWRITE_DELAY_MS,
      })
      if (t <= testEnd + REWRITE_DELAY_MS) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [run, total, reduced])

  const done = step.ran === total
  const passed = rows.flatMap((r) => r.results).filter((r) => r.index < step.ran && r.passed).length
  const misses = rows.filter((r) => r.results.some((x) => !x.passed))
  const rewrite = manualTab ?? step.rewrite

  const replay = () => {
    setManualTab(null)
    if (reduced) return
    setStep({ typed: 0, ran: 0, rewrite: false })
    setRun((n) => n + 1)
  }

  return (
    <figure className="replay" aria-label={`A replay of the ${demoProblem.title.toLowerCase()} drill`}>
      <section className="replay-panel replay-prompt">
        <header>
          <div className="replay-tabs" role="tablist" aria-label="Prompt">
            <button role="tab" aria-selected={!rewrite} className={!rewrite ? 'on' : ''} onClick={() => setManualTab(false)}>
              First try
            </button>
            <button role="tab" aria-selected={rewrite} className={rewrite ? 'on' : ''} onClick={() => setManualTab(true)} disabled={!done}>
              Rewrite
            </button>
          </div>
        </header>
        {rewrite ? (
          <p className="replay-text">
            {demoRewrite.map((s, i) =>
              s.fixes ? (
                <ins key={i} title={`Fixes: ${demoProblem.categories.find((c) => c.id === s.fixes)?.label}`}>
                  {s.text}
                </ins>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </p>
        ) : (
          <p className="replay-text">
            {demoPrompt.slice(0, step.typed)}
            {step.typed < demoPrompt.length && <span className="caret" aria-hidden="true" />}
          </p>
        )}
        <p className="replay-foot">
          {rewrite ? 'Each highlighted clause fixes one failed category.' : 'Sounds complete. Three examples from the brief pass.'}
        </p>
      </section>

      <section className="replay-panel replay-tests">
        <header>
          <span>{total} hidden tests</span>
          <span className="replay-count" aria-live="polite">
            {step.ran > 0 ? `${passed} / ${step.ran} pass` : 'waiting'}
          </span>
        </header>
        <ul>
          {rows.map((row) => {
            const settled = row.results.every((r) => r.index < step.ran)
            const failed = row.results.some((r) => r.index < step.ran && !r.passed)
            return (
              <li key={row.id} className={settled ? (failed ? 'row-fail' : 'row-pass') : ''}>
                <span>{row.label}</span>
                <span className="replay-cells">
                  {row.results.map((r) => (
                    <code key={r.index} className={r.index < step.ran ? (r.passed ? 'pass' : 'fail') : r.index === step.ran ? 'running' : ''}>
                      {show(r.args[0])}
                    </code>
                  ))}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="replay-panel replay-report">
        <header>
          <span>What the report says</span>
          <button className="replay-again" onClick={replay} aria-label="Replay the drill" disabled={!done}>
            <RotateCcw size={14} aria-hidden="true" />
          </button>
        </header>
        {!done && <p className="replay-wait">The code runs against every test before you see a score.</p>}
        <div className={`replay-result ${done ? 'shown' : ''}`} aria-hidden={!done}>
          <p className="replay-score">
            <strong>{passed}</strong> of {total} pass
          </p>
          <ul>
            {misses.map((m, i) => (
              <li key={m.id} style={{ animationDelay: `${i * 90}ms` }}>
                <strong>{m.label}</strong> {m.missed}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </figure>
  )
}

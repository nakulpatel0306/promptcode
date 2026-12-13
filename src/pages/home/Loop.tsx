import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { demoCode, demoProblem, demoPrompt } from '../../lib/demo'
import { loadFunction, runTests } from '../../lib/grader'
import { Rubric } from './Rubric'

const ADVANCE_MS = 5000

// One lap of the loop on the drill the hero replays.
const STEPS = [
  {
    name: 'Specify',
    hue: 'violet',
    tip: 'Write the first message like a ticket for a new teammate: the signature, a few examples, what counts as invalid, the edge cases, the constraints.',
  },
  { name: 'Run', hue: 'cyan', tip: 'Let the AI write it, then run it. Don’t read eighty lines hoping to spot the bug by eye.' },
  { name: 'Check', hue: 'coral', tip: 'Test the cases you named, then the ones you didn’t. Ask the AI to walk through a tricky input step by step.' },
  { name: 'Steer', hue: 'mint', tip: 'Correct one thing at a time and include the failing input. If the fix is one line, make it yourself.' },
]

const NODES = [
  { x: 160, y: 22 },
  { x: 298, y: 160 },
  { x: 160, y: 298 },
  { x: 22, y: 160 },
]

const results = runTests(
  loadFunction(demoCode, demoProblem.fnName),
  demoProblem.categories.flatMap((c) => c.tests),
)
const passed = results.filter((r) => r.passed).length
const failedInputs = results.filter((r) => !r.passed).map((r) => (r.args[0] === undefined ? 'undefined' : JSON.stringify(r.args[0])))

function Example({ step }: { step: number }) {
  if (step === 0) return <p className="stage-bubble">{demoPrompt}</p>
  if (step === 1)
    return (
      <pre className="stage-code">
        <code>{demoCode.trim()}</code>
      </pre>
    )
  if (step === 2)
    return (
      <div className="stage-check">
        <p>
          <strong>
            {passed} of {results.length}
          </strong>{' '}
          hidden tests pass. These inputs fail:
        </p>
        <span className="stage-chips">
          {failedInputs.map((f) => (
            <code key={f}>{f}</code>
          ))}
        </span>
      </div>
    )
  return (
    <p className="stage-bubble">
      “0s” returns null because of <code>total || null</code>. Return 0 for zero durations, and accept “1h30m” with no space between parts. Change nothing else.
    </p>
  )
}

export function Loop() {
  // Counts quarter turns and only grows, so the ring always turns forward, even from step 4 back to 1.
  const [turns, setTurns] = useState(0)
  const step = turns % STEPS.length
  const [auto, setAuto] = useState(() => typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => setTurns((t) => t + 1), ADVANCE_MS)
    return () => clearInterval(id)
  }, [auto])

  const pick = (i: number) => {
    setAuto(false)
    setTurns((t) => t + ((i - (t % STEPS.length) + STEPS.length) % STEPS.length))
  }

  const current = STEPS[step]

  return (
    <section className="home-section loop">
      <h2>How to get better at it</h2>
      <p className="section-lead">
        Good AI-assisted engineering is a loop, not a single prompt. Here is one lap of it on the drill from the top of the page.
      </p>
      <div className="loop-layout">
        <svg className="loop-ring" viewBox="0 0 320 320" role="img" aria-label="Specify, run, check, steer, then back to specify">
          <circle cx="160" cy="160" r="138" className="ring-track" />
          <g className="ring-orbit" style={{ transform: `rotate(${turns * 90}deg)` }}>
            <circle cx="160" cy="22" r="30" className={`ring-halo hue-${current.hue}`} />
          </g>
          {NODES.map((n, i) => (
            <g key={STEPS[i].name} className={`ring-node hue-${STEPS[i].hue} ${i === step ? 'on' : ''}`}>
              <circle cx={n.x} cy={n.y} r="20" />
              <text x={n.x} y={n.y + 5} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
          <text x="160" y="152" textAnchor="middle" className="ring-label">
            {current.name.toLowerCase()}
          </text>
          <text x="160" y="178" textAnchor="middle" className="ring-sub">
            step {step + 1} of 4, then repeat
          </text>
        </svg>

        <div className={`stage hue-${current.hue}`}>
          <div className="stage-tabs" role="tablist" aria-label="Loop steps">
            {STEPS.map((s, i) => (
              <button key={s.name} role="tab" aria-selected={i === step} className={`hue-${s.hue} ${i === step ? 'on' : ''}`} onClick={() => pick(i)}>
                <span>{i + 1}</span>
                {s.name}
              </button>
            ))}
          </div>
          <div className="stage-body" role="tabpanel" key={step}>
            <p className="stage-tip">{current.tip}</p>
            <Example step={step} />
          </div>
          {auto && <span className="stage-progress" key={`p${step}`} style={{ animationDuration: `${ADVANCE_MS}ms` }} />}
        </div>
      </div>

      <Rubric />
      <p className="loop-foot small muted">
        <Link to="/learn">Read the guides</Link> for each step in depth.
      </p>
    </section>
  )
}

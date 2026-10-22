import { ArrowRight, Check, KeyRound, Timer } from 'lucide-react'
import { Link } from 'react-router'
import { useOpenSettings } from '../components/settingsContext'
import { PassMark } from '../components/StatusIcon'
import { isSolved, streak, useAttempts } from '../lib/progress'
import { useSettings } from '../lib/settings'
import { problems } from '../problems'
import { KIND_LABELS, type Kind } from '../problems/types'

const TRACKS: { kind: Kind; skill: string; text: string }[] = [
  { kind: 'spec', skill: 'Specification', text: 'Describe a function in words only. Hidden tests catch every case you forgot to tell the AI.' },
  { kind: 'review', skill: 'Verification', text: 'AI-written code with planted bugs. Find them without flagging what’s fine.' },
  { kind: 'fix', skill: 'Steering', text: 'A bug report and a codebase. Get the AI to fix it without breaking anything else.' },
  { kind: 'repo', skill: 'Multi-file work', text: 'Implement a feature across several files, the way Meta’s AI-enabled round works.' },
  { kind: 'config', skill: 'Git, CI/CD and Docker', text: 'Direct the AI to write workflows, .gitignore files and Dockerfiles that would pass a senior review.' },
  { kind: 'design', skill: 'System design', text: 'Write a design an agent could build from, graded against a senior-level rubric.' },
]

export function Home() {
  const settings = useSettings()
  const openSettings = useOpenSettings()
  const attempts = useAttempts()
  const connected = !!settings.keys[settings.provider]
  const solved = new Set(attempts.filter(isSolved).map((a) => a.problemId)).size

  return (
    <main className="home">
      <section className="hero">
        <div className="hero-copy">
          <h1>
            The code is the easy part now. <span className="accent">Practice the rest.</span>
          </h1>
          <p className="lead muted">
            Meta, Canva and others now run coding rounds where you work alongside an AI, and they grade how you specify, steer and verify. PromptCode drills
            exactly that, with hidden tests that name what you missed.
          </p>
          <div className="hero-actions">
            <Link to="/problems" className="button primary">
              Start practicing <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/interview" className="button">
              Take a mock interview
            </Link>
          </div>
          {attempts.length > 0 && (
            <p className="small muted">
              {solved} of {problems.length} solved · {streak(attempts)} day streak · <Link to="/progress">your progress</Link>
            </p>
          )}
        </div>

        <figure className="demo" aria-label="Example drill result">
          <div className="demo-msg user">Write parseDuration from the brief. Return null when the input can’t be parsed.</div>
          <div className="demo-msg ai">
            Here’s the implementation.
            <span className="demo-pass">
              <Check size={14} aria-hidden="true" /> 3/3 examples pass
            </span>
          </div>
          <div className="demo-result">
            <div className="demo-score">
              <strong>57%</strong>
              <span className="muted">of hidden tests</span>
            </div>
            <ul>
              <li>
                <PassMark passed={false} size={15} /> <span>Uppercase units: mobile keyboards capitalize</span>
              </li>
              <li>
                <PassMark passed={false} size={15} /> <span>Zero durations: 0 is valid, not a failure</span>
              </li>
              <li>
                <PassMark passed={false} size={15} /> <span>Decimals: people type “1.5h”</span>
              </li>
            </ul>
          </div>
          <figcaption className="demo-review">
            <span className="grade grade-d">D</span>
            <span>
              Prompt review: <em>“Return null when it can’t be parsed” never says what can’t be parsed.</em>
            </span>
          </figcaption>
        </figure>
      </section>

      <section className="pitch">
        <h2>Feedback like LeetCode, for the skills that matter now</h2>
        <p className="muted">
          Most AI-interview prep has another AI judge your prompts. Here your instructions produce code, the code runs against hidden tests, and the report
          names the exact case you didn’t mention. Then you see the message you should have sent.
        </p>
      </section>

      <section className="track-list" aria-label="Problem types">
        {TRACKS.map((t) => (
          <Link key={t.kind} to={`/problems?kind=${t.kind}`} className="track-row">
            <span className="track-kind">{KIND_LABELS[t.kind]}</span>
            <span className="track-body">
              <strong>{t.skill}</strong>
              <span className="muted">{t.text}</span>
            </span>
            <span className="track-count small muted">{problems.filter((p) => p.kind === t.kind).length} problems</span>
            <ArrowRight size={16} className="track-arrow" aria-hidden="true" />
          </Link>
        ))}
      </section>

      <Link to="/interview" className="interview-strip">
        <Timer size={28} aria-hidden="true" />
        <span>
          <strong>Mock interview</strong>
          <span>A timed, AI-allowed round. Work however you like, answer the interviewer’s follow-ups, and get a hire or no-hire scorecard.</span>
        </span>
        <ArrowRight size={18} aria-hidden="true" />
      </Link>

      <section className="byok">
        <KeyRound size={22} aria-hidden="true" className="byok-icon" />
        <div>
          <h2>Bring your own AI</h2>
          <p className="muted">
            PromptCode runs entirely in your browser on your own Anthropic or OpenAI API key. No account, no server, nothing stored anywhere but this browser.
            Drills default to a small, cheap model, and every report shows the tokens it used.
          </p>
        </div>
        {connected ? (
          <span className="connected">
            <Check size={16} aria-hidden="true" /> Connected
          </span>
        ) : (
          <button className="primary" onClick={openSettings}>
            Connect your AI
          </button>
        )}
      </section>
    </main>
  )
}

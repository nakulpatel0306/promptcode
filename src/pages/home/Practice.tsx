import { Check, KeyRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useOpenSettings } from '../../components/settingsContext'
import { useSettings } from '../../lib/settings'
import { problems } from '../../problems'
import { KIND_LABELS, type Kind } from '../../problems/types'

const HUES: Record<Kind, string> = { spec: 'violet', review: 'coral', fix: 'amber', repo: 'cyan', config: 'mint', design: 'violet' }

const TRACKS: { kind: Kind; skill: string; text: string }[] = [
  { kind: 'spec', skill: 'Specification', text: 'Describe a function in words only. Hidden tests catch every case you forgot to tell the AI.' },
  { kind: 'review', skill: 'Verification', text: 'AI-written code with planted bugs. Find them without flagging what’s fine.' },
  { kind: 'fix', skill: 'Steering', text: 'A bug report and a codebase. Get the AI to fix it without breaking anything else.' },
  { kind: 'repo', skill: 'Multi-file work', text: 'Implement a feature across several files, the way Meta’s AI-enabled round works.' },
  { kind: 'config', skill: 'Git, CI/CD and Docker', text: 'Workflows, .gitignore files and Dockerfiles that would pass a senior review.' },
  { kind: 'design', skill: 'System design', text: 'Write a design an agent could build from, graded against a senior-level rubric.' },
]

// A 30-minute round's clock, ticking for show. It loops rather than hitting zero on someone reading the page.
function Countdown() {
  const [left, setLeft] = useState(30 * 60)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 30 * 60)), 1000)
    return () => clearInterval(id)
  }, [])
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  return (
    <span className="clock" aria-hidden="true">
      {mm}
      <span className="clock-colon">:</span>
      {ss}
    </span>
  )
}

export function Practice() {
  const settings = useSettings()
  const openSettings = useOpenSettings()
  const connected = !!settings.keys[settings.provider]

  return (
    <section className="home-section practice">
      <h2>Practice each part on its own</h2>
      <p className="section-lead">
        {problems.length} problems across six kinds of drill, from Easy to Hard. Each one isolates a single part of working with an AI so you can see exactly where
        you’re weak.
      </p>
      <div className="track-grid">
        {TRACKS.map((t) => {
          const set = problems.filter((p) => p.kind === t.kind)
          return (
            <Link key={t.kind} to={`/problems?kind=${t.kind}`} className={`track hue-${HUES[t.kind]}`}>
              <span className="track-head">
                <span className="track-kind">{KIND_LABELS[t.kind]}</span>
                <span className="track-count">{set.length}</span>
              </span>
              <strong>{t.skill}</strong>
              <span className="muted">{t.text}</span>
              <span className="track-sample">
                {set.slice(0, 3).map((p) => (
                  <span key={p.id}>{p.title}</span>
                ))}
              </span>
            </Link>
          )
        })}
      </div>

      <Link to="/interview" className="interview-strip">
        <Countdown />
        <span>
          <strong>Mock interview</strong>
          <span>
            A timed, AI-allowed round of 20 to 60 minutes, set up like Meta’s, Canva’s or a generic one. Answer the interviewer’s follow-ups and get a hire or
            no-hire scorecard.
          </span>
        </span>
        <span className="button outline">Start a round</span>
      </Link>

      <div className="byok">
        <KeyRound size={22} aria-hidden="true" className="byok-icon" />
        <div>
          <h3>Bring your own AI</h3>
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
      </div>
    </section>
  )
}

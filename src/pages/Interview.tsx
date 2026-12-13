import { Bot, ClipboardCheck, FileText, MessagesSquare, Shuffle, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { companies, findCompany } from '../companies/companies'
import { useOpenSettings } from '../components/settingsContext'
import { useAttempts } from '../lib/progress'
import { INTERVIEW_DIMENSIONS, type Assist } from '../lib/prompts'
import { useSettings } from '../lib/settings'
import { chatProblems, findProblem } from '../problems'
import { KIND_LABELS, type ChatProblem } from '../problems/types'
import { InterviewSession } from '../workspaces/InterviewSession'
import { useTitle } from '../lib/title'

const DURATIONS = [20, 30, 45, 60]
const RANDOM = 'random'
const GENERIC = 'generic'

// Interviews skip Easy problems when there's anything harder in the pool.
function pickRandom(pool: ChatProblem[]): ChatProblem {
  const harder = pool.filter((p) => p.difficulty !== 'Easy')
  const from = harder.length ? harder : pool
  return from[Math.floor(Math.random() * from.length)]
}

const STAGES = [
  { icon: FileText, title: 'Read the brief', text: 'A realistic ticket, usually vaguer than you’d like.' },
  { icon: Bot, title: 'Build with the AI', text: 'Prompt, edit the code yourself, run the examples. The clock is running.' },
  { icon: MessagesSquare, title: 'Follow-up questions', text: 'The interviewer probes a decision, something you should have checked, and an extension.' },
  { icon: ClipboardCheck, title: 'Scorecard', text: 'Hidden tests, four graded dimensions, and a hire or no-hire verdict.' },
]

export function Interview() {
  useTitle('Mock interview')
  const settings = useSettings()
  const openSettings = useOpenSettings()
  const attempts = useAttempts()
  const [params, setParams] = useSearchParams()
  const initialCompany = findCompany(params.get('company'))
  const [companySlug, setCompanySlug] = useState(initialCompany?.slug ?? GENERIC)
  const [problemId, setProblemId] = useState(RANDOM)
  const [minutes, setMinutes] = useState(initialCompany?.preset.minutes ?? 30)
  const [assist, setAssist] = useState<Assist>(initialCompany?.preset.assist ?? 'full')
  const [running, setRunning] = useState<{ id: string; key: number } | null>(null)
  const connected = !!settings.keys[settings.provider]
  const company = findCompany(companySlug)
  const pool = company ? chatProblems.filter((p) => company.preset.kinds.includes(p.kind)) : chatProblems
  const past = attempts.filter((a) => a.mode === 'interview').slice(-4).reverse()

  function pickCompany(slug: string) {
    setCompanySlug(slug)
    setProblemId(RANDOM)
    const c = findCompany(slug)
    if (c) {
      setMinutes(c.preset.minutes)
      setAssist(c.preset.assist)
      setParams({ company: slug }, { replace: true })
    } else {
      setParams({}, { replace: true })
    }
  }

  function start() {
    const id = problemId === RANDOM ? pickRandom(pool).id : problemId
    setRunning((r) => ({ id, key: (r?.key ?? 0) + 1 }))
  }

  const active = running && (findProblem(running.id) as ChatProblem | undefined)
  if (active)
    return (
      <InterviewSession
        key={running.key}
        problem={active}
        minutes={minutes}
        assist={assist}
        company={company?.slug}
        onExit={() => setRunning(null)}
      />
    )

  return (
    <main className="page interview-setup">
      <div className="page-head">
        <div>
          <h1>Mock interview</h1>
          <p className="muted lead">
            A timed, AI-allowed round modeled on Meta’s AI-enabled interview and HackerRank’s AI interviewer. Work with the AI however you like, then defend
            what you built.
          </p>
        </div>
      </div>

      <section aria-label="Interview format">
        <h2 className="group-title">Format</h2>
        <div className="format-picker" role="radiogroup">
          <button role="radio" aria-checked={companySlug === GENERIC} className={companySlug === GENERIC ? 'on' : ''} onClick={() => pickCompany(GENERIC)}>
            <span className="company-initial small" aria-hidden="true">
              <Shuffle size={14} />
            </span>
            <span>Generic</span>
          </button>
          {companies.map((c) => (
            <button key={c.slug} role="radio" aria-checked={companySlug === c.slug} className={companySlug === c.slug ? 'on' : ''} onClick={() => pickCompany(c.slug)}>
              <span className="company-initial small" aria-hidden="true">
                {c.name[0]}
              </span>
              <span>{c.name.replace(/ (AI interviewer|assessments)$/, '')}</span>
            </button>
          ))}
        </div>
        {company && (
          <p className="small muted format-note">
            {company.summary}{' '}
            <Link to={`/companies/${company.slug}`}>More about this format</Link>
          </p>
        )}
      </section>

      <div className="setup-grid">
        <section className="panel setup">
          <label>
            Problem
            <select value={problemId} onChange={(e) => setProblemId(e.target.value)}>
              <option value={RANDOM}>Surprise me ({pool.length} matching problems)</option>
              {pool.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {KIND_LABELS[p.kind]} · {p.difficulty}
                </option>
              ))}
            </select>
          </label>

          <fieldset>
            <legend>Time</legend>
            <div className="segmented four">
              {DURATIONS.map((d) => (
                <button key={d} type="button" className={minutes === d ? 'on' : ''} aria-pressed={minutes === d} onClick={() => setMinutes(d)}>
                  {d} min
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>AI assistance</legend>
            <div className="segmented">
              <button type="button" className={assist === 'full' ? 'on' : ''} aria-pressed={assist === 'full'} onClick={() => setAssist('full')}>
                Full
              </button>
              <button type="button" className={assist === 'light' ? 'on' : ''} aria-pressed={assist === 'light'} onClick={() => setAssist('light')}>
                Light
              </button>
            </div>
            <p className="small muted">
              {assist === 'full'
                ? 'The AI can write and rewrite code, the way Canva and Meta allow.'
                : 'The AI explains, debugs and answers questions but won’t write the solution, like CodeSignal’s light-touch mode.'}
            </p>
          </fieldset>

          <div className="setup-foot">
            <p className="small muted">
              <Timer size={14} aria-hidden="true" /> The timer starts immediately and submits for you when it runs out.
            </p>
            {connected ? (
              <button className="primary" onClick={start} disabled={pool.length === 0}>
                Start interview
              </button>
            ) : (
              <button className="primary" onClick={openSettings}>
                Connect your AI first
              </button>
            )}
          </div>
        </section>

        <aside className="setup-side">
          <section>
            <h2 className="group-title">How it runs</h2>
            <ol className="stages">
              {STAGES.map((s) => (
                <li key={s.title}>
                  <span className="stage-icon">
                    <s.icon size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{s.title}</strong>
                    <p className="small muted">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <h2 className="group-title">What you’re graded on</h2>
            <ul className="dimension-chips">
              {INTERVIEW_DIMENSIONS.map((d) => (
                <li key={d.id} title={d.lookFor}>
                  <strong>{d.label}</strong>
                  <span className="small muted">{d.lookFor}</span>
                </li>
              ))}
            </ul>
          </section>

          {past.length > 0 && (
            <section>
              <h2 className="group-title">Recent interviews</h2>
              <ul className="verdict-list">
                {past.map((a) => (
                  <li key={a.at}>
                    <span className="small">{findProblem(a.problemId)?.title ?? a.problemId}</span>
                    <span className={`verdict-chip v-${(a.verdict ?? '').toLowerCase().replace(/\s+/g, '-')}`}>{a.verdict ?? '—'}</span>
                    <span className="score">{a.score}%</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </main>
  )
}

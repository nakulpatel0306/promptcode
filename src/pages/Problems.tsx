import { StatusIcon } from '../components/StatusIcon'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { DifficultyBadge } from '../components/Brief'
import { problemStatus, useAttempts, type ProblemStatus } from '../lib/progress'
import { problems } from '../problems'
import { KIND_LABELS, type Difficulty, type Kind } from '../problems/types'
import { useTitle } from '../lib/title'

const KIND_HINTS: Record<Kind, string> = {
  spec: 'Describe a function in words; hidden tests grade it',
  review: 'Find the bugs in AI-written code',
  fix: 'Direct the AI to fix a bug without breaking anything',
  repo: 'Multi-file change, like Meta’s AI-enabled round',
  config: 'Git, CI/CD and Docker: direct the AI to write the config, checks grade the file',
  design: 'Write a system design an AI could build from',
}


export function Problems() {
  useTitle('Problems')
  const attempts = useAttempts()
  const [params, setParams] = useSearchParams()
  const fromUrl = params.get('kind')
  const kind: Kind | 'all' = fromUrl && fromUrl in KIND_LABELS ? (fromUrl as Kind) : 'all'
  const setKind = (k: Kind | 'all') => setParams(k === 'all' ? {} : { kind: k }, { replace: true })
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [status, setStatus] = useState<ProblemStatus | 'all'>('all')
  const [query, setQuery] = useState('')

  const rows = problems.map((p) => ({ problem: p, ...problemStatus(attempts, p.id) }))
  const q = query.trim().toLowerCase()
  const visible = rows.filter(
    ({ problem: p, status: s }) =>
      (kind === 'all' || p.kind === kind) &&
      (difficulty === 'all' || p.difficulty === difficulty) &&
      (status === 'all' || s === status) &&
      (!q || p.title.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q))),
  )
  const solved = rows.filter((r) => r.status === 'solved')

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Problems</h1>
          <p className="muted">
            {solved.length} of {problems.length} solved
          </p>
        </div>
        <div className="solved-bars">
          {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => {
            const total = rows.filter((r) => r.problem.difficulty === d).length
            const done = solved.filter((r) => r.problem.difficulty === d).length
            return (
              <div key={d} className="solved-bar">
                <span className={`difficulty ${d.toLowerCase()}`}>{d}</span>
                <div className="bar">
                  <span className={d.toLowerCase()} style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
                </div>
                <span className="small muted">
                  {done}/{total}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="kind-tabs" role="tablist">
        <button role="tab" aria-selected={kind === 'all'} className={kind === 'all' ? 'on' : ''} onClick={() => setKind('all')}>
          All
        </button>
        {(Object.keys(KIND_LABELS) as Kind[]).map((k) => (
          <button key={k} role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)} title={KIND_HINTS[k]}>
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>
      {kind !== 'all' && <p className="small muted kind-hint">{KIND_HINTS[kind]}</p>}

      <div className="filters">
        <input type="search" placeholder="Search title or tag" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search problems" />
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | 'all')} aria-label="Difficulty">
          <option value="all">Any difficulty</option>
          <option>Easy</option>
          <option>Medium</option>
          <option>Hard</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value as ProblemStatus | 'all')} aria-label="Status">
          <option value="all">Any status</option>
          <option value="new">Not started</option>
          <option value="attempted">Attempted</option>
          <option value="solved">Solved</option>
        </select>
      </div>

      <div className="problem-table" role="table">
        <div className="row head" role="row">
          <span role="columnheader" />
          <span role="columnheader">Title</span>
          <span role="columnheader">Type</span>
          <span role="columnheader">Difficulty</span>
          <span role="columnheader" className="best">
            Best
          </span>
        </div>
        {visible.map(({ problem: p, status: s, best }) => (
          <Link key={p.id} to={`/problems/${p.id}`} className="row" role="row">
            <span className="status">
              <StatusIcon status={s} />
            </span>
            <span className="title">
              {p.title}
              <span className="summary">{p.summary}</span>
            </span>
            <span className="type">{KIND_LABELS[p.kind]}</span>
            <span>
              <DifficultyBadge difficulty={p.difficulty} />
            </span>
            <span className="best">{best === null ? '—' : `${best}%`}</span>
          </Link>
        ))}
        {visible.length === 0 && <p className="muted empty-row">No problems match those filters.</p>}
      </div>
    </main>
  )
}

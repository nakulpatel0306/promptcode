import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { problemStatus, useAttempts } from '../lib/progress'
import { problems } from '../problems'
import { KIND_LABELS, type Problem } from '../problems/types'
import { DifficultyBadge } from './Brief'
import { StatusIcon } from './StatusIcon'

export function WorkspaceBar({ problem }: { problem: Problem }) {
  const attempts = useAttempts()
  const i = problems.findIndex((p) => p.id === problem.id)
  const prev = problems[i - 1]
  const next = problems[i + 1]
  const { status, best } = problemStatus(attempts, problem.id)

  return (
    <div className="workspace-bar">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/problems">Problems</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span className="crumb-kind">{KIND_LABELS[problem.kind]}</span>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">{problem.title}</span>
      </nav>
      <div className="bar-meta">
        <DifficultyBadge difficulty={problem.difficulty} />
        {status !== 'new' && (
          <span className="best-score">
            <StatusIcon status={status} />
            Best {best}%
          </span>
        )}
        <span className="bar-nav">
          {prev ? (
            <Link to={`/problems/${prev.id}`} className="icon-link" aria-label={`Previous: ${prev.title}`} title={prev.title}>
              <ChevronLeft size={16} />
            </Link>
          ) : (
            <span className="icon-link disabled" aria-hidden="true">
              <ChevronLeft size={16} />
            </span>
          )}
          <span className="small muted">
            {i + 1}/{problems.length}
          </span>
          {next ? (
            <Link to={`/problems/${next.id}`} className="icon-link" aria-label={`Next: ${next.title}`} title={next.title}>
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span className="icon-link disabled" aria-hidden="true">
              <ChevronRight size={16} />
            </span>
          )}
        </span>
      </div>
    </div>
  )
}

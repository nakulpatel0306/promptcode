import { useParams } from 'react-router'
import { findProblem } from '../problems'
import { DesignWorkspace } from '../workspaces/DesignWorkspace'
import { ReviewWorkspace } from '../workspaces/ReviewWorkspace'
import { TestedWorkspace } from '../workspaces/TestedWorkspace'
import { NotFound } from './NotFound'
import { useTitle } from '../lib/title'

export function ProblemPage() {
  const { id } = useParams()
  const problem = findProblem(id)
  useTitle(problem?.title)
  if (!problem) return <NotFound />

  // Keyed by id so moving between problems starts a fresh session.
  if (problem.kind === 'review') return <ReviewWorkspace key={problem.id} problem={problem} />
  if (problem.kind === 'design') return <DesignWorkspace key={problem.id} problem={problem} />
  return <TestedWorkspace key={problem.id} problem={problem} />
}

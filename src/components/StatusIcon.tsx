import { CircleCheck, CircleDashed, CircleX } from 'lucide-react'
import type { ProblemStatus } from '../lib/progress'

export function StatusIcon({ status, size = 16 }: { status: ProblemStatus; size?: number }) {
  if (status === 'solved') return <CircleCheck size={size} className="status-icon solved" aria-label="Solved" />
  if (status === 'attempted') return <CircleDashed size={size} className="status-icon attempted" aria-label="Attempted" />
  return <span className="status-icon" style={{ width: size, height: size }} aria-hidden="true" />
}

export function PassMark({ passed, size = 16 }: { passed: boolean; size?: number }) {
  return passed ? (
    <CircleCheck size={size} className="mark pass-icon" aria-label="Passed" />
  ) : (
    <CircleX size={size} className="mark fail-icon" aria-label="Failed" />
  )
}

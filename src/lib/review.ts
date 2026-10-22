import type { PlantedBug } from '../problems/types'

export const FALSE_FLAG_PENALTY = 10

export type ReviewResult = {
  found: boolean[]
  // Runs of adjacent flagged lines outside every bug; one mistaken region counts once.
  falseFlags: number[][]
  score: number
}

const inRange = (line: number, [start, end]: [number, number]) => line >= start && line <= end

export function scoreReview(bugs: PlantedBug[], flagged: number[]): ReviewResult {
  const found = bugs.map((bug) => flagged.some((line) => inRange(line, bug.lines)))
  const stray = [...new Set(flagged)].filter((line) => !bugs.some((b) => inRange(line, b.lines))).sort((a, b) => a - b)

  const falseFlags: number[][] = []
  for (const line of stray) {
    const last = falseFlags[falseFlags.length - 1]
    if (last && line === last[last.length - 1] + 1) last.push(line)
    else falseFlags.push([line])
  }

  const raw = (found.filter(Boolean).length / bugs.length) * 100 - falseFlags.length * FALSE_FLAG_PENALTY
  return { found, falseFlags, score: Math.max(0, Math.round(raw)) }
}

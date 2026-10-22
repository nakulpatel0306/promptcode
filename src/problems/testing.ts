import { runChecks } from '../lib/config'
import { loadFunction, loadModules, runTests } from '../lib/grader'
import type { ConfigProblem, ReviewProblem, TestedProblem } from './types'

// Used by the test suite: every tested problem ships a reference solution that must pass everything,
// and a plausible naive solution that must fail the categories we claim it catches.
export function failingCategories(problem: TestedProblem, source: string | Record<string, string>): string[] {
  const fn =
    typeof source === 'string'
      ? loadFunction(source, problem.fnName)
      : loadModules(source, problem.kind === 'repo' ? problem.entry : 'index.js', problem.fnName)
  return problem.categories.filter((c) => runTests(fn, c.tests).some((r) => !r.passed)).map((c) => c.id)
}

export function failingExamples(problem: TestedProblem, source: string | Record<string, string>): number {
  const fn =
    typeof source === 'string'
      ? loadFunction(source, problem.fnName)
      : loadModules(source, problem.kind === 'repo' ? problem.entry : 'index.js', problem.fnName)
  return runTests(fn, problem.examples).filter((r) => !r.passed).length
}

export function reviewProblemErrors(problem: ReviewProblem): string[] {
  const lineCount = problem.code.split('\n').length
  const errors: string[] = []
  problem.bugs.forEach((bug, i) => {
    const [start, end] = bug.lines
    if (start < 1 || end > lineCount || start > end) errors.push(`bug ${i} has lines ${start}-${end}, code has ${lineCount}`)
    problem.bugs.slice(i + 1).forEach((other, j) => {
      if (start <= other.lines[1] && other.lines[0] <= end) errors.push(`bugs ${i} and ${i + j + 1} overlap`)
    })
  })
  return errors
}

export function failingChecks(problem: ConfigProblem, raw: string): string[] {
  return runChecks(problem, raw)
    .filter((r) => !r.passed)
    .map((r) => r.id)
}

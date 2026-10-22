import { asArray, asRecord, get } from '../../lib/config'

// Shared readers for GitHub Actions workflows, tolerant of every shape YAML can hand us.

export type Step = Record<string, unknown>

// `on` can be a string, a list of events, or a mapping; YAML 1.1 parsers may also turn the key into `true`.
export function triggers(doc: unknown): Record<string, unknown> {
  const on = get(doc, 'on') ?? get(doc, 'true')
  if (typeof on === 'string') return { [on]: null }
  if (Array.isArray(on)) return Object.fromEntries(on.filter((e) => typeof e === 'string').map((e) => [e, null]))
  return asRecord(on)
}

export const jobs = (doc: unknown): Record<string, unknown> => asRecord(get(doc, 'jobs'))

export const steps = (job: unknown): Step[] => asArray(get(job, 'steps')).map(asRecord)

export const allSteps = (doc: unknown): Step[] => Object.values(jobs(doc)).flatMap(steps)

export const run = (step: Step): string => (typeof step.run === 'string' ? step.run : '')

export const jobRuns = (job: unknown): string => steps(job).map(run).join('\n')

export const uses = (step: Step, action: string): boolean => typeof step.uses === 'string' && step.uses.startsWith(`${action}@`)

export const strings = (value: unknown): string[] => asArray(value).map(String)

// A workflow GitHub would accept: triggers plus at least one job that runs somewhere and has steps.
export function isWorkflow(doc: unknown): boolean {
  const all = Object.values(jobs(doc))
  return (
    Object.keys(triggers(doc)).length > 0 &&
    all.length > 0 &&
    all.every((job) => get(job, 'runs-on') !== undefined && steps(job).length > 0)
  )
}

export const jobIds = (doc: unknown, match: (job: unknown) => boolean): string[] =>
  Object.entries(jobs(doc))
    .filter(([, job]) => match(job))
    .map(([id]) => id)

export const needs = (job: unknown): string[] => strings(get(job, 'needs'))

// Every job id that must finish before `id`, following needs transitively.
export function upstream(doc: unknown, id: string): Set<string> {
  const seen = new Set<string>()
  const queue = needs(jobs(doc)[id])
  while (queue.length) {
    const next = queue.pop() as string
    if (seen.has(next)) continue
    seen.add(next)
    queue.push(...needs(jobs(doc)[next]))
  }
  return seen
}

// The job's permissions, falling back to the workflow's. Undefined means GitHub's defaults apply.
export function permissions(doc: unknown, job: unknown): Record<string, string> | string | undefined {
  const value = get(job, 'permissions') ?? get(doc, 'permissions')
  if (value === undefined || value === null) return undefined
  if (typeof value === 'string') return value
  return Object.fromEntries(Object.entries(asRecord(value)).map(([k, v]) => [k, String(v)]))
}

export const grantsWrite = (perms: Record<string, string> | string | undefined, scope?: string): boolean => {
  if (perms === undefined) return true
  if (typeof perms === 'string') return perms === 'write-all'
  return Object.entries(perms).some(([k, v]) => v === 'write' && (scope === undefined || k === scope))
}

export const hasCache = (job: unknown): boolean =>
  steps(job).some(
    (s) =>
      (uses(s, 'actions/setup-node') && typeof get(s, 'with', 'cache') === 'string' && get(s, 'with', 'cache') !== '') ||
      uses(s, 'actions/cache'),
  )

export const installs = (text: string): boolean => /\bnpm (ci|install|i)\b/.test(text)

export const plainInstall = (text: string): boolean => /\bnpm (install|i)\b/.test(text)

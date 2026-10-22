import ignore from 'ignore'
import { load } from 'js-yaml'
import type { ConfigArtifact, ConfigProblem, DockerInstruction } from '../problems/types'

export function parseDockerfile(raw: string): DockerInstruction[] {
  const out: DockerInstruction[] = []
  const lines = raw.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const start = i
    let text = lines[i].trim()
    if (!text || text.startsWith('#')) continue
    // Backslash continues an instruction onto the next line.
    while (text.endsWith('\\') && i + 1 < lines.length) {
      i++
      text = `${text.slice(0, -1).trim()} ${lines[i].trim()}`
    }
    const match = text.match(/^(\w+)\s*(.*)$/)
    if (match) out.push({ op: match[1].toUpperCase(), args: match[2].trim(), line: start + 1 })
  }
  return out
}

// Throws with a readable message when the file can't be parsed; the caller reports it as a failed submission.
export function parseArtifact(problem: ConfigProblem, raw: string): ConfigArtifact {
  if (problem.format === 'yaml') {
    try {
      return { raw, doc: load(raw) }
    } catch (err) {
      throw new Error(`${problem.fileName} isn't valid YAML: ${err instanceof Error ? err.message.split('\n')[0] : String(err)}`)
    }
  }
  if (problem.format === 'gitignore') {
    const ig = ignore().add(raw)
    return { raw, ignores: (path) => ig.ignores(path) }
  }
  if (problem.format === 'dockerfile') return { raw, instructions: parseDockerfile(raw) }
  return { raw }
}

export type CheckResult = { id: string; passed: boolean; error?: string }

export function runChecks(problem: ConfigProblem, raw: string): CheckResult[] {
  const artifact = parseArtifact(problem, raw)
  return problem.categories.map((c) => {
    try {
      return { id: c.id, passed: c.check(artifact) === true }
    } catch (err) {
      return { id: c.id, passed: false, error: err instanceof Error ? err.message : String(err) }
    }
  })
}

// Small helpers for writing checks against loosely shaped YAML without a cast at every step.
export const get = (value: unknown, ...path: (string | number)[]): unknown =>
  path.reduce<unknown>((v, key) => (v !== null && typeof v === 'object' ? (v as Record<string | number, unknown>)[key] : undefined), value)

export const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])

export const asRecord = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

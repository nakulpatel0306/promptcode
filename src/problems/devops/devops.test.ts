import { describe, expect, test } from 'bun:test'
import { failingCategories, failingExamples } from '../testing'
import type { SpecProblem } from '../types'
import { branchPreviewSlug } from './branchPreviewSlug'
import { ciPathFilters } from './ciPathFilters'
import { codeowners } from './codeowners'
import { devopsProblems } from './index'
import { nextVersion } from './nextVersion'

type Case = {
  problem: SpecProblem
  reference: string
  // What an AI writes from the brief alone. It should pass the examples and miss exactly these categories.
  naive: string
  naiveMisses: string[]
}

const cases: Case[] = [
  {
    problem: branchPreviewSlug,
    reference: `
function branchPreviewSlug(branch) {
  if (typeof branch !== 'string') return null
  const slug = branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 63)
    .replace(/^-+|-+$/g, '')
  return slug || null
}`,
    naive: `
function branchPreviewSlug(branch) {
  const slug = branch
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || null
}`,
    naiveMisses: ['length', 'truncate-dash', 'non-string'],
  },
  {
    problem: nextVersion,
    reference: `
function nextVersion(current, commits) {
  if (typeof current !== 'string' || !Array.isArray(commits)) return null
  const m = /^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$/.exec(current)
  if (!m) return null
  const [major, minor, patch] = m.slice(1).map(Number)
  let bump = 0
  for (const message of commits) {
    if (typeof message !== 'string') continue
    const [subject, ...rest] = message.split('\\n')
    const header = /^([a-z]+)(\\([^()]*\\))?(!)?: \\S/i.exec(subject)
    if (!header) continue
    const type = header[1].toLowerCase()
    const breaking = header[3] || rest.some((line) => /^BREAKING[ -]CHANGE: /.test(line))
    bump = Math.max(bump, breaking ? 3 : type === 'feat' ? 2 : type === 'fix' ? 1 : 0)
  }
  if (bump === 3 && major === 0) bump = 2
  if (bump === 3) return \`\${major + 1}.0.0\`
  if (bump === 2) return \`\${major}.\${minor + 1}.0\`
  if (bump === 1) return \`\${major}.\${minor}.\${patch + 1}\`
  return null
}`,
    naive: `
function nextVersion(current, commits) {
  const m = /^(\\d+)\\.(\\d+)\\.(\\d+)$/.exec(current)
  if (!m) return null
  const [major, minor, patch] = m.slice(1).map(Number)
  let bump = 0
  for (const msg of commits) {
    if (/^(feat|fix)(\\(.+\\))?!:/.test(msg) || msg.includes('BREAKING CHANGE')) bump = Math.max(bump, 3)
    else if (msg.startsWith('feat')) bump = Math.max(bump, 2)
    else if (msg.startsWith('fix')) bump = Math.max(bump, 1)
  }
  if (bump === 0) return null
  if (bump === 3 && major === 0) bump = 2
  if (bump === 3) return \`\${major + 1}.0.0\`
  if (bump === 2) return \`\${major}.\${minor + 1}.0\`
  return \`\${major}.\${minor}.\${patch + 1}\`
}`,
    naiveMisses: ['breaking-footer', 'breaking-any-type', 'breaking-in-subject', 'type-casing', 'non-conventional', 'invalid-version'],
  },
  {
    problem: codeowners,
    reference: `
function globToRegex(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') {
        re += '(?:.*/)?'
        i += 2
      } else {
        re += '.*'
        i++
      }
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^$\\{\\}()|[\\]\\\\]/g, '\\\\$&')
  }
  return re
}

function matches(pattern, path) {
  const dirOnly = pattern.endsWith('/')
  const p = dirOnly ? pattern.slice(0, -1) : pattern
  const anchored = p.includes('/')
  const body = globToRegex(p.replace(/^\\//, ''))
  return new RegExp((anchored ? '^' : '^(?:.*/)?') + body + (dirOnly ? '/' : '(?:/|$)')).test(path)
}

function ownersFor(path, lines) {
  let owners = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const [pattern, ...rest] = trimmed.split(/\\s+/)
    if (matches(pattern, path)) owners = rest
  }
  return owners
}`,
    naive: `
function ownersFor(path, lines) {
  let owners = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const [pattern, ...rest] = trimmed.split(/\\s+/)
    if (matches(pattern, path)) owners = rest
  }
  return owners
}

function matches(pattern, path) {
  if (pattern === '*') return true
  const p = pattern.replace(/^\\//, '')
  if (p.endsWith('/')) return path.startsWith(p)
  const re = new RegExp('^' + p.replace(/\\./g, '\\\\.').replace(/\\*/g, '[^/]*') + '$')
  return re.test(path)
}`,
    naiveMisses: ['clears-ownership', 'extension-anywhere', 'dir-anywhere', 'dir-no-slash', 'double-star'],
  },
  {
    problem: ciPathFilters,
    reference: `
function globToRegex(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') {
        re += '(?:.*/)?'
        i += 2
      } else {
        re += '.*'
        i++
      }
    } else if (c === '*') re += '[^/]*'
    else re += c.replace(/[.+?^$\\{\\}()|[\\]\\\\]/g, '\\\\$&')
  }
  return new RegExp('^' + re + '$')
}

function counts(file, job) {
  let included = !job.paths
  for (const pattern of job.paths || []) {
    if (pattern.startsWith('!')) {
      if (globToRegex(pattern.slice(1)).test(file)) included = false
    } else if (globToRegex(pattern).test(file)) included = true
  }
  return included && !(job.ignore || []).some((pattern) => globToRegex(pattern).test(file))
}

function jobsToRun(changes, jobs) {
  const files = changes.flatMap((line) => line.split('\\t').slice(1))
  return jobs.filter((job) => files.some((file) => counts(file, job))).map((job) => job.name)
}`,
    naive: `
function jobsToRun(changes, jobs) {
  const files = changes.map((line) => line.split(/\\s+/)[1])
  const toRegex = (glob) =>
    new RegExp('^' + glob.replace(/\\./g, '\\\\.').replace(/\\*\\*/g, '§').replace(/\\*/g, '[^/]*').replace(/§/g, '.*') + '$')
  return jobs
    .filter((job) =>
      files.some((file) => {
        const paths = job.paths || ['**']
        const include = paths.filter((p) => !p.startsWith('!'))
        const exclude = paths.filter((p) => p.startsWith('!')).map((p) => p.slice(1))
        const ignore = job.ignore || []
        return (
          include.some((p) => toRegex(p).test(file)) &&
          !exclude.some((p) => toRegex(p).test(file)) &&
          !ignore.some((p) => toRegex(p).test(file))
        )
      }),
    )
    .map((job) => job.name)
}`,
    naiveMisses: ['double-star-zero', 'negation', 'negation-order', 'renames', 'spaces-in-paths'],
  },
]

describe('devops problems', () => {
  test('every problem in the index has a reference here', () => {
    expect(devopsProblems.map((p) => p.id)).toEqual(cases.map((c) => c.problem.id))
  })

  for (const { problem, reference, naive, naiveMisses } of cases) {
    describe(problem.id, () => {
      test('category ids are unique', () => {
        const ids = problem.categories.map((c) => c.id)
        expect(new Set(ids).size).toBe(ids.length)
      })

      test('reference solution passes the examples and every category', () => {
        expect(failingExamples(problem, reference)).toBe(0)
        expect(failingCategories(problem, reference)).toEqual([])
      })

      test('naive solution passes the examples but misses the edge cases', () => {
        expect(failingExamples(problem, naive)).toBe(0)
        expect(failingCategories(problem, naive)).toEqual(naiveMisses)
      })

      test('a stub fails the examples', () => {
        expect(failingExamples(problem, `function ${problem.fnName}() { return null }`)).toBeGreaterThan(0)
      })
    })
  }
})

import { describe, expect, test } from 'bun:test'
import type { ConfigProblem } from '../problems/types'
import { gradeConfig } from '../workspaces/useTestedSession'
import { asArray, get, parseArtifact, parseDockerfile, runChecks } from './config'

const workflow: ConfigProblem = {
  id: 'test-workflow',
  kind: 'config',
  title: 't',
  difficulty: 'Easy',
  tags: [],
  summary: '',
  brief: '',
  format: 'yaml',
  fileName: 'ci.yml',
  turnLimit: 5,
  categories: [
    { id: 'shape', label: 'Has jobs', missed: '', required: true, check: (a) => typeof get(a.doc, 'jobs') === 'object' },
    { id: 'pr', label: 'Runs on PRs', missed: '', check: (a) => JSON.stringify(get(a.doc, 'on') ?? '').includes('pull_request') },
    { id: 'boom', label: 'Throws', missed: '', check: () => asArray(undefined)[0] === (null as unknown as never).x },
  ],
}

describe('parseDockerfile', () => {
  test('joins continuations, skips comments, uppercases ops', () => {
    const out = parseDockerfile('# base\nFROM node:22-slim AS build\nrun npm ci \\\n  && npm run build\n\nCMD ["node", "server.js"]')
    expect(out).toEqual([
      { op: 'FROM', args: 'node:22-slim AS build', line: 2 },
      { op: 'RUN', args: 'npm ci && npm run build', line: 3 },
      { op: 'CMD', args: '["node", "server.js"]', line: 6 },
    ])
  })
})

describe('parseArtifact', () => {
  test('reports invalid YAML with the file name', () => {
    expect(() => parseArtifact(workflow, 'jobs: [')).toThrow("ci.yml isn't valid YAML")
  })

  test('gitignore matching', () => {
    const a = parseArtifact({ ...workflow, format: 'gitignore' }, '.env*\n!.env.example\n')
    expect([a.ignores!('.env.local'), a.ignores!('.env.example')]).toEqual([true, false])
  })
})

describe('runChecks and gradeConfig', () => {
  test('a throwing check fails instead of crashing', () => {
    expect(runChecks(workflow, 'on: [pull_request]\njobs: {}\n').map((r) => r.passed)).toEqual([true, true, false])
  })

  test('scores passed checks once required ones pass', () => {
    const s = gradeConfig(workflow, 'on: [pull_request]\njobs: {}\n')
    expect([s.score, s.examplesFailed, s.missed]).toEqual([67, 0, ['boom']])
  })

  test('a failed required check scores 0', () => {
    const s = gradeConfig(workflow, 'on: [pull_request]\n')
    expect([s.score, s.examplesFailed]).toEqual([0, 1])
  })

  test('unparseable files fail everything', () => {
    const s = gradeConfig(workflow, 'jobs: [')
    expect([s.score, s.missed]).toEqual([0, ['shape', 'pr', 'boom']])
  })
})

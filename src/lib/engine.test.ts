import { describe, expect, test } from 'bun:test'
import { problems } from '../problems'
import { urlShortener } from '../problems/design/urlShortener'
import { failingExamples } from '../problems/testing'
import { isTested } from '../problems/types'
import { deepEqual, loadModules, runTests } from './grader'
import { extractFileBlocks, extractJson } from './messages'
import { streak, type Attempt } from './progress'
import { designScore } from './prompts'
import { scoreReview } from './review'

describe('loadModules', () => {
  const files = {
    'index.js': "const { double } = require('./math.js')\nmodule.exports = { run: (x) => double(x) + 1 }",
    'math.js': 'module.exports.double = (x) => x * 2',
  }

  test('resolves relative requires with or without extension', () => {
    expect(loadModules(files, 'index.js', 'run')(5)).toBe(11)
    const noExt = { ...files, 'index.js': files['index.js'].replace("'./math.js'", "'./math'") }
    expect(loadModules(noExt, 'index.js', 'run')(1)).toBe(3)
  })

  test('reports missing modules and exports', () => {
    expect(() => loadModules({ 'index.js': "require('./nope.js')" }, 'index.js', 'run')).toThrow("Cannot find module './nope.js'")
    expect(() => loadModules(files, 'math.js', 'run')).toThrow("math.js doesn't export a function named run")
  })
})

describe('runTests', () => {
  test('compares objects deeply and isolates mutated inputs', () => {
    const results = runTests(
      (xs) => {
        const arr = xs as number[]
        arr.push(9)
        return { n: arr.length }
      },
      [
        { args: [[1, 2]], expected: { n: 3 } },
        { args: [[1, 2]], expected: { n: 3 } },
      ],
    )
    expect(results.every((r) => r.passed)).toBe(true)
  })

  test('deepEqual distinguishes arrays from objects', () => {
    expect(deepEqual([1], { 0: 1 })).toBe(false)
    expect(deepEqual({ a: [1, { b: null }] }, { a: [1, { b: null }] })).toBe(true)
  })
})

describe('extractFileBlocks', () => {
  test('reads each labelled file and ignores unlabelled blocks', () => {
    const text = 'Changes:\n```js cart.js\nA\n```\nand\n```javascript ./lib/pricing.js\nB\n```\n```js\nignored\n```'
    expect(extractFileBlocks(text)).toEqual({ 'cart.js': 'A\n', 'lib/pricing.js': 'B\n' })
  })
})

describe('extractJson', () => {
  test('reads fenced and bare JSON', () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })
    expect(extractJson('Sure! {"a":2} hope that helps')).toEqual({ a: 2 })
  })
})

describe('scoreReview', () => {
  const bugs = [
    { lines: [3, 3] as [number, number], title: 'a', explanation: '' },
    { lines: [10, 12] as [number, number], title: 'b', explanation: '' },
  ]

  test('any line in a range finds the bug', () => {
    expect(scoreReview(bugs, [3, 11])).toEqual({ found: [true, true], falseFlags: [], score: 100 })
  })

  test('adjacent false flags count once', () => {
    const r = scoreReview(bugs, [3, 5, 6, 8])
    expect(r.falseFlags).toEqual([[5, 6], [8]])
    expect(r.score).toBe(30)
  })

  test('never goes below zero', () => {
    expect(scoreReview(bugs, [1, 5, 7, 14, 16, 18]).score).toBe(0)
  })
})

describe('streak', () => {
  const at = (iso: string): Attempt => ({ problemId: 'x', kind: 'spec', mode: 'drill', at: new Date(iso).getTime(), score: 0, missed: [] })
  const now = new Date('2026-10-21T15:00:00').getTime()

  test('counts consecutive days including today', () => {
    expect(streak([at('2026-10-19T10:00'), at('2026-10-20T10:00'), at('2026-10-21T09:00')], now)).toBe(3)
  })

  test('not practicing yet today keeps yesterday’s streak', () => {
    expect(streak([at('2026-10-19T10:00'), at('2026-10-20T10:00')], now)).toBe(2)
  })

  test('a missed day resets it', () => {
    expect(streak([at('2026-10-18T10:00')], now)).toBe(0)
  })
})

describe('designScore', () => {
  test('ignores unknown ids and clamps scores', () => {
    const items = urlShortener.rubric.map((r) => ({ id: r.id, score: 2 as const, evidence: '', suggestion: '' }))
    expect(designScore(urlShortener, { items, summary: '' })).toBe(100)
    const odd = [{ id: 'made-up', score: 2 as const, evidence: '', suggestion: '' }, { ...items[0], score: 5 as unknown as 2 }]
    expect(designScore(urlShortener, { items: odd, summary: '' })).toBe(Math.round((2 / 14) * 100))
  })
})

describe('problem registry', () => {
  test('ids are unique', () => {
    const ids = problems.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('tested problems have examples and unique category ids', () => {
    for (const p of problems.filter(isTested)) {
      expect(p.examples.length).toBeGreaterThan(0)
      const ids = p.categories.map((c) => c.id)
      expect({ id: p.id, unique: new Set(ids).size === ids.length }).toEqual({ id: p.id, unique: true })
    }
  })

  test('a do-nothing answer and untouched starter code fail the visible examples', () => {
    for (const p of problems.filter(isTested)) {
      const stub = p.kind === 'repo' ? { ...p.files, [p.entry]: `module.exports = { ${p.fnName}: () => null }` } : `function ${p.fnName}() { return null }`
      expect({ id: p.id, failing: failingExamples(p, stub) > 0 }).toEqual({ id: p.id, failing: true })
      if (p.kind !== 'spec') {
        const starter = p.kind === 'repo' ? p.files : p.starterCode
        expect({ id: p.id, starterFails: failingExamples(p, starter) > 0 }).toEqual({ id: p.id, starterFails: true })
      }
    }
  })
})

import { describe, expect, test } from 'bun:test'
import { parseDuration } from '../problems/spec/parseDuration'
import { loadFunction, runTests } from './grader'
import { containsCode, extractLastCodeBlock } from './messages'

// A spec-complete answer. If the hidden tests ever disagree with each other, this stops passing.
const reference = `
function parseDuration(input) {
  if (typeof input !== 'string') return null
  const s = input.trim().toLowerCase()
  if (!s || !/^(\\d+(\\.\\d+)?[hms]\\s*)+$/.test(s)) return null
  const mult = { h: 3600, m: 60, s: 1 }
  let total = 0
  for (const [, n, u] of s.matchAll(/(\\d+(?:\\.\\d+)?)([hms])/g)) total += parseFloat(n) * mult[u]
  return total
}`

describe('parseDuration problem', () => {
  test('reference solution passes every hidden test', () => {
    const fn = loadFunction(reference, 'parseDuration')
    for (const category of parseDuration.categories) {
      const failed = runTests(fn, category.tests).filter((r) => !r.passed)
      expect({ category: category.id, failed }).toEqual({ category: category.id, failed: [] })
    }
  })

  test('a naive solution misses edge cases', () => {
    const naive = `function parseDuration(s) {
      let t = 0
      for (const [, n, u] of s.matchAll(/(\\d+)([hms])/g)) t += n * { h: 3600, m: 60, s: 1 }[u]
      return t || null
    }`
    const fn = loadFunction(naive, 'parseDuration')
    const failing = parseDuration.categories.filter((c) => runTests(fn, c.tests).some((r) => !r.passed)).map((c) => c.id)
    expect(failing).toEqual(['casing', 'zero', 'decimals', 'garbage', 'negative', 'non-string'])
  })
})

describe('loadFunction', () => {
  test('accepts arrow functions and strips exports', () => {
    expect(loadFunction('export const f = (x) => x * 2', 'f')(3)).toBe(6)
  })

  test('throws when the function is missing', () => {
    expect(() => loadFunction('const g = 1', 'f')).toThrow("doesn't define a function named f")
  })
})

describe('runTests', () => {
  test('records thrown errors as failures', () => {
    const [r] = runTests(() => {
      throw new Error('boom')
    }, [{ args: [], expected: 1 }])
    expect(r).toMatchObject({ passed: false, error: 'boom' })
  })
})

describe('containsCode', () => {
  test.each([
    'Return null if the input is empty or only whitespace.',
    'Accept `1h30m` with no spaces, and if (and only if) a unit is missing, reject it.',
    'Units are case-insensitive; decimals like 1.5h are fine.',
  ])('allows prose: %s', (msg) => expect(containsCode(msg)).toBe(false))

  test.each([
    '```js\nfoo()\n```',
    'const total = 0',
    'use (x) => x * 2',
    'if (s === "") {',
    'function parseDuration(input) {',
    'return null;',
  ])('blocks code: %s', (msg) => expect(containsCode(msg)).toBe(true))
})

describe('extractLastCodeBlock', () => {
  test('takes the last fenced block', () => {
    expect(extractLastCodeBlock('a\n```js\none\n```\nb\n```javascript\ntwo\n```')).toBe('two')
  })

  test('returns null without a block', () => {
    expect(extractLastCodeBlock('no code here')).toBeNull()
  })
})

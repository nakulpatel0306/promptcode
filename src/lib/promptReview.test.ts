import { describe, expect, test } from 'bun:test'
import { lintPrompt } from './promptLint'
import { PROMPT_DIMENSIONS, promptGrade, promptScore, type FluencyReport } from './prompts'

const report = (score: number): FluencyReport => ({
  dimensions: PROMPT_DIMENSIONS.map((d) => ({ id: d.id, score: score as 1, note: '' })),
  messages: [],
  optimalPrompt: '',
  takeaways: [],
})

describe('lintPrompt', () => {
  test('flags a short first message but not a short follow-up', () => {
    expect(lintPrompt('Build parseDuration.', true).map((i) => i.id)).toEqual(['short'])
    expect(lintPrompt('Now make units case-insensitive.', false)).toEqual([])
  })

  test('flags vague phrasing', () => {
    const ids = lintPrompt('Write a parser that handles edge cases properly and just make it work, etc.', false).map((i) => i.id)
    expect(ids.length).toBeGreaterThanOrEqual(3)
  })

  test('a precise spec passes', () => {
    const spec =
      'parseDuration(input) returns total seconds for strings like "1h 30m". Units h, m, s are case-insensitive, spaces optional, decimals allowed. Return null for empty, non-string, negative, or unitless input.'
    expect(lintPrompt(spec, true)).toEqual([])
  })
})

describe('promptScore', () => {
  test('averages judged craft with test results', () => {
    expect(promptScore(report(5), 100)).toBe(100)
    expect(promptScore(report(1), 0)).toBe(0)
    expect(promptScore(report(3), 60)).toBe(55)
  })

  test('missing or out-of-range dimensions are clamped', () => {
    expect(promptScore({ ...report(5), dimensions: [{ id: 'clarity', score: 9 as 5, note: '' }] }, 0)).toBe(10)
  })

  test('grades', () => {
    expect([95, 85, 70, 55, 20].map(promptGrade)).toEqual(['A', 'B', 'C', 'D', 'F'])
  })
})

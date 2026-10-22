import { describe, expect, test } from 'bun:test'
import { failingCategories, failingExamples } from '../testing'
import type { FixProblem } from '../types'
import { fixProblems } from './index'
import { formatFileSize } from './formatFileSize'
import { slaDueDate } from './slaDueDate'

type Case = {
  problem: FixProblem
  // A fix that addresses the bug and everything around it.
  reference: string
  // Patches only the literal symptom in the report.
  naive: string
  starterFails: string[]
  regression: string[]
  naiveFails: string[]
}

const cases: Case[] = [
  {
    problem: formatFileSize,
    reference: `function formatFileSize(bytes, decimals = 1) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return '—'
  if (bytes < 0) return '-' + formatFileSize(-bytes, decimals)
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value = value / 1024
    unitIndex++
  }
  if (unitIndex === 0) return value + ' B'
  const factor = 10 ** decimals
  let rounded = Math.round(value * factor) / factor
  if (rounded >= 1024 && unitIndex < units.length - 1) {
    rounded = Math.round((value / 1024) * factor) / factor
    unitIndex++
  }
  return rounded + ' ' + units[unitIndex]
}`,
    naive: formatFileSize.starterCode.replace('value > 1024', 'value >= 1024'),
    starterFails: ['exact-boundary', 'rounds-up'],
    regression: ['bytes', 'decimals', 'missing', 'negative', 'largest-unit'],
    naiveFails: ['rounds-up'],
  },
  {
    problem: slaDueDate,
    reference: `function slaDueDate(createdOn, priority) {
  const slaDays = { urgent: 1, high: 2, normal: 5, low: 10 }
  const days = slaDays[priority]
  if (days === undefined) return null
  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(createdOn)
  if (!match) return null
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  let counted = 0
  while (counted < days) {
    date.setUTCDate(date.getUTCDate() + 1)
    const day = date.getUTCDay()
    if (day !== 0 && day !== 6) counted++
  }
  return date.toISOString().slice(0, 10)
}`,
    naive: slaDueDate.starterCode.replace(
      'date.setUTCDate(date.getUTCDate() + fullWeeks * 7 + remainder)',
      `date.setUTCDate(date.getUTCDate() + fullWeeks * 7 + remainder)
  if (date.getUTCDay() === 6) date.setUTCDate(date.getUTCDate() + 2)
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1)`,
    ),
    starterFails: ['lands-on-weekend', 'crosses-weekend', 'weekend-created'],
    regression: ['same-week', 'whole-weeks', 'invalid'],
    naiveFails: ['crosses-weekend', 'weekend-created'],
  },
]

describe('fix problems', () => {
  test('every problem is covered', () => {
    expect(cases.map((c) => c.problem.id).sort()).toEqual(fixProblems.map((p) => p.id).sort())
  })

  for (const c of cases) {
    describe(c.problem.id, () => {
      test('reference fix passes every category and example', () => {
        expect(failingCategories(c.problem, c.reference)).toEqual([])
        expect(failingExamples(c.problem, c.reference)).toBe(0)
      })

      test('starter fails exactly the bug categories', () => {
        expect(failingCategories(c.problem, c.problem.starterCode)).toEqual(c.starterFails)
        for (const id of c.regression) expect(c.starterFails).not.toContain(id)
        const allIds = c.problem.categories.map((cat) => cat.id).sort()
        expect([...c.regression, ...c.starterFails].sort()).toEqual(allIds)
      })

      test('starter reproduces the bug in a visible example', () => {
        expect(failingExamples(c.problem, c.problem.starterCode)).toBeGreaterThan(0)
      })

      test('a symptom-only fix misses related cases', () => {
        expect(c.naive).not.toBe(c.problem.starterCode)
        expect(failingCategories(c.problem, c.naive)).toEqual(c.naiveFails)
      })
    })
  }
})

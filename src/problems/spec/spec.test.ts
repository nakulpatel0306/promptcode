import { describe, expect, test } from 'bun:test'
import { demoCode, demoMisses } from '../../lib/demo'
import { failingCategories, failingExamples } from '../testing'
import type { SpecProblem } from '../types'
import { compareVersions } from './compareVersions'
import { specProblems } from './index'
import { mergeBusy } from './mergeBusy'
import { pageList } from './pageList'
import { parseCsvLine } from './parseCsvLine'
import { parseDuration } from './parseDuration'
import { splitBill } from './splitBill'

type Case = {
  problem: SpecProblem
  reference: string
  // What an AI writes from the brief alone. It should pass the examples and miss exactly these categories.
  naive?: string
  naiveMisses?: string[]
}

const cases: Case[] = [
  {
    problem: parseDuration,
    reference: `
function parseDuration(input) {
  if (typeof input !== 'string') return null
  const s = input.trim().toLowerCase()
  if (!s || !/^(\\d+(\\.\\d+)?[hms]\\s*)+$/.test(s)) return null
  const mult = { h: 3600, m: 60, s: 1 }
  let total = 0
  for (const [, n, u] of s.matchAll(/(\\d+(?:\\.\\d+)?)([hms])/g)) total += parseFloat(n) * mult[u]
  return total
}`,
    // Also the code replayed on the home page.
    naive: demoCode,
    naiveMisses: demoMisses,
  },
  {
    problem: splitBill,
    reference: `
function splitBill(totalCents, people) {
  if (!Number.isInteger(totalCents) || totalCents < 0) return null
  if (!Number.isInteger(people) || people < 1) return null
  const base = Math.floor(totalCents / people)
  const extra = totalCents % people
  return Array.from({ length: people }, (_, i) => (i < extra ? base + 1 : base))
}`,
    naive: `
function splitBill(totalCents, people) {
  const base = Math.floor(totalCents / people)
  const remainder = totalCents - base * people
  return Array.from({ length: people }, (_, i) => (i < remainder ? base + 1 : base))
}`,
    naiveMisses: ['zero-people', 'bad-people', 'fractional-cents', 'negative-total', 'non-number'],
  },
  {
    problem: mergeBusy,
    reference: `
function mergeBusy(meetings) {
  const sorted = [...meetings].sort((a, b) => a[0] - b[0])
  const blocks = []
  for (const [start, end] of sorted) {
    const last = blocks[blocks.length - 1]
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else blocks.push([start, end])
  }
  return blocks
}`,
    naive: `
function mergeBusy(meetings) {
  const result = []
  for (const [start, end] of meetings) {
    const last = result[result.length - 1]
    if (last && start < last[1]) last[1] = end
    else result.push([start, end])
  }
  return result
}`,
    naiveMisses: ['unsorted', 'touching', 'contained'],
  },
  {
    problem: parseCsvLine,
    reference: `
function parseCsvLine(line) {
  if (typeof line !== 'string') return null
  const fields = []
  let i = 0
  while (true) {
    let value = ''
    if (line[i] === '"') {
      i++
      while (true) {
        if (i >= line.length) return null
        if (line[i] !== '"') value += line[i++]
        else if (line[i + 1] === '"') {
          value += '"'
          i += 2
        } else {
          i++
          break
        }
      }
    }
    while (i < line.length && line[i] !== ',') value += line[i++]
    fields.push(value)
    if (i >= line.length) return fields
    i++
  }
}`,
    naive: `
function parseCsvLine(line) {
  const fields = []
  let current = ''
  let inQuotes = false
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes
    else if (ch === ',' && !inQuotes) {
      fields.push(current)
      current = ''
    } else current += ch
  }
  if (inQuotes) return null
  fields.push(current)
  return fields
}`,
    naiveMisses: ['escaped-quotes', 'stray-quote', 'non-string'],
  },
  {
    problem: pageList,
    reference: `
function pageList(current, total) {
  if (!Number.isInteger(current) || !Number.isInteger(total)) return null
  if (total < 1 || current < 1 || current > total) return null
  const result = []
  for (let p = 1; p <= total; p++) {
    if (p !== 1 && p !== total && Math.abs(p - current) > 1) continue
    const prev = result.length ? result[result.length - 1] : p - 1
    if (p - prev === 2) result.push(prev + 1)
    else if (p - prev > 2) result.push('...')
    result.push(p)
  }
  return result
}`,
    naive: `
function pageList(current, total) {
  const pages = []
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) pages.push(p)
    else if (pages[pages.length - 1] !== '...') pages.push('...')
  }
  return pages
}`,
    naiveMisses: ['single-gap', 'out-of-range', 'no-pages', 'non-integer'],
  },
  {
    problem: compareVersions,
    reference: `
function parseVersion(v) {
  if (typeof v !== 'string') return null
  const m = /^v?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*))?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$/.exec(v)
  if (!m) return null
  return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.') : [] }
}

function compareIdentifiers(x, y) {
  const xNum = /^\\d+$/.test(x)
  const yNum = /^\\d+$/.test(y)
  if (xNum && yNum) return Math.sign(Number(x) - Number(y))
  if (xNum !== yNum) return xNum ? -1 : 1
  return x < y ? -1 : x > y ? 1 : 0
}

function compareVersions(a, b) {
  const va = parseVersion(a)
  const vb = parseVersion(b)
  if (!va || !vb) return null
  for (let i = 0; i < 3; i++) {
    if (va.core[i] !== vb.core[i]) return va.core[i] < vb.core[i] ? -1 : 1
  }
  if (!va.pre.length && !vb.pre.length) return 0
  if (!va.pre.length) return 1
  if (!vb.pre.length) return -1
  for (let i = 0; i < Math.max(va.pre.length, vb.pre.length); i++) {
    if (va.pre[i] === undefined) return -1
    if (vb.pre[i] === undefined) return 1
    const c = compareIdentifiers(va.pre[i], vb.pre[i])
    if (c !== 0) return c
  }
  return 0
}`,
    naive: `
function compareVersions(a, b) {
  const [coreA, preA] = a.split('-')
  const [coreB, preB] = b.split('-')
  const pa = coreA.split('.').map(Number)
  const pb = coreB.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1
    if (pa[i] < pb[i]) return -1
  }
  if (preA && !preB) return -1
  if (!preA && preB) return 1
  if (preA && preB) return preA < preB ? -1 : preA > preB ? 1 : 0
  return 0
}`,
    naiveMisses: ['prerelease-numeric', 'hyphenated-tag', 'v-prefix', 'build-metadata', 'invalid', 'partial', 'non-string'],
  },
]

describe('spec problems', () => {
  test('every problem in the index has a reference here', () => {
    expect(specProblems.map((p) => p.id)).toEqual(cases.map((c) => c.problem.id))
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

      if (naive && naiveMisses) {
        test('naive solution passes the examples but misses the edge cases', () => {
          expect(failingExamples(problem, naive)).toBe(0)
          expect(failingCategories(problem, naive)).toEqual(naiveMisses)
        })
      }
    })
  }
})

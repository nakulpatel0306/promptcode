import { describe, expect, test } from 'bun:test'
import { reviewProblemErrors } from '../testing'
import { reviewProblems } from './index'

// One marker per bug, in order. If the code is edited and a range drifts, the marker stops matching.
const markers: Record<string, string[]> = {
  'summarize-orders': ['orders.sort(', "'canceled'", 'let i = 1', 'a.spend - b.spend', 'revenue / completed.length'],
  'render-event-list': ['setUTCHours', '>= now ||', '${event.title}', '${items}'],
  'price-fetcher': ['ttlMs = 60,', 'return fetchPrice(sku)', 'attempt >= maxRetries', 'inFlight.delete(sku)'],
}

describe('review problems', () => {
  test('every problem has markers', () => {
    expect(reviewProblems.map((p) => p.id).sort()).toEqual(Object.keys(markers).sort())
  })

  for (const problem of reviewProblems) {
    describe(problem.id, () => {
      test('bug ranges are valid and disjoint', () => {
        expect(reviewProblemErrors(problem)).toEqual([])
      })

      test('each bug range contains its marker', () => {
        const lines = problem.code.split('\n')
        expect(problem.bugs.length).toBe(markers[problem.id].length)
        problem.bugs.forEach((bug, i) => {
          const [start, end] = bug.lines
          const text = lines.slice(start - 1, end).join('\n')
          expect({ bug: bug.title, found: text.includes(markers[problem.id][i]) }).toEqual({ bug: bug.title, found: true })
        })
      })

      test('ranges are tight', () => {
        for (const bug of problem.bugs) expect(bug.lines[1] - bug.lines[0]).toBeLessThan(3)
      })
    })
  }
})

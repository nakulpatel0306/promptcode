import { parseDuration } from '../problems/spec/parseDuration'

// The home page replays one real drill: a typical first prompt, the code an AI writes from it,
// and that code run against the problem's actual hidden tests. spec.test.ts checks the misses.
export const demoProblem = parseDuration

export const demoCode = `
function parseDuration(input) {
  let total = 0
  for (const part of input.split(' ')) {
    const match = part.match(/^(\\d+)([hms])$/)
    if (!match) return null
    const n = parseInt(match[1])
    total += match[2] === 'h' ? n * 3600 : match[2] === 'm' ? n * 60 : n
  }
  return total || null
}`

export const demoMisses = ['compact', 'whitespace', 'casing', 'zero', 'decimals', 'non-string']

// The rewrite, split so each added clause can be traced to the test category it fixes.
export const demoRewrite: { text: string; fixes?: string }[] = [
  { text: 'Write parseDuration(input). It takes strings like "1h 30m"' },
  { text: ', "1h30m"', fixes: 'compact' },
  { text: ' or "1.5h"', fixes: 'decimals' },
  { text: ' and returns the total in seconds. ' },
  { text: 'Extra whitespace is ignored. ', fixes: 'whitespace' },
  { text: 'Units are case-insensitive. ', fixes: 'casing' },
  { text: '"0s" is valid and returns 0. ', fixes: 'zero' },
  { text: 'Return null if it can\'t be parsed' },
  { text: ', or if input isn\'t a string. Never throw', fixes: 'non-string' },
  { text: '.' },
]

export const demoPrompt = 'Write parseDuration(input). It takes strings like "1h 30m" and returns the total in seconds. Return null if it can\'t be parsed.'

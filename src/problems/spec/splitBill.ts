import type { SpecProblem } from '../types'

export const splitBill: SpecProblem = {
  id: 'split-bill',
  kind: 'spec',
  title: 'Split a bill',
  difficulty: 'Easy',
  tags: ['Money', 'Input validation'],
  summary: 'Split a total in cents between a group so it adds up to the penny.',
  brief: `Hi! Group checkout needs a function \`splitBill(totalCents, people)\` that splits a bill between that many people and returns an array of what each person pays, in cents.

The amounts have to add up to the total exactly, and nobody should pay more than a cent more than anyone else. When it doesn't divide evenly, the first people in the list pick up the extra cents.

If the input doesn't make sense, return \`null\` and checkout will show an error.

— Dana, Payments`,
  fnName: 'splitBill',
  turnLimit: 6,
  examples: [
    { args: [1000, 4], expected: [250, 250, 250, 250] },
    { args: [1000, 3], expected: [334, 333, 333] },
    { args: [500, 1], expected: [500] },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic splits',
      missed: 'The core split from the brief doesn\'t work. Make sure leftover cents go to the first people, one each.',
      tests: [
        { args: [1000, 4], expected: [250, 250, 250, 250] },
        { args: [1000, 3], expected: [334, 333, 333] },
        { args: [500, 1], expected: [500] },
        { args: [1002, 4], expected: [251, 251, 250, 250] },
      ],
    },
    {
      id: 'zero-total',
      label: 'Zero total',
      missed: 'A fully comped bill is still valid: everyone pays 0. Watch for code that treats a total of 0 as missing.',
      tests: [{ args: [0, 3], expected: [0, 0, 0] }],
    },
    {
      id: 'tiny-total',
      label: 'More people than cents',
      missed: 'Two cents split five ways means some people pay nothing. That\'s fine, as long as it still adds up.',
      tests: [{ args: [2, 5], expected: [1, 1, 0, 0, 0] }],
    },
    {
      id: 'zero-people',
      label: 'Zero people',
      missed: 'Dividing by zero people should be null, not an empty list or Infinity. Say that at least one person is required.',
      tests: [{ args: [1000, 0], expected: null }],
    },
    {
      id: 'bad-people',
      label: 'Impossible headcounts',
      missed: 'You can\'t split between -2 or 2.5 people. Say the headcount must be a positive whole number.',
      tests: [
        { args: [1000, -2], expected: null },
        { args: [1000, 2.5], expected: null },
      ],
    },
    {
      id: 'fractional-cents',
      label: 'Fractional cents',
      missed: 'Cents are whole numbers. A total like 1000.5 means someone passed dollars or a bad value, so reject it.',
      tests: [
        { args: [1000.5, 2], expected: null },
        { args: [10.99, 3], expected: null },
      ],
    },
    {
      id: 'negative-total',
      label: 'Negative total',
      missed: 'A bill can\'t be negative; refunds are a different flow. Say negative totals are invalid.',
      tests: [{ args: [-1000, 2], expected: null }],
    },
    {
      id: 'non-number',
      label: 'Non-number input',
      missed: 'Form values arrive as strings, and missing ones as null. Say both arguments must be actual numbers.',
      tests: [
        { args: ['1000', 4], expected: null },
        { args: [null, 4], expected: null },
        { args: [1000, '4'], expected: null },
        { args: [1000, undefined], expected: null },
      ],
    },
  ],
}

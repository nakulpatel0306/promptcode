import type { FixProblem } from '../types'

export const slaDueDate: FixProblem = {
  id: 'sla-due-date',
  kind: 'fix',
  title: 'SLA due on a Saturday',
  difficulty: 'Hard',
  tags: ['Dates', 'Business days', 'Regression'],
  summary: 'Support tickets get weekend due dates. Fix the business-day math.',
  brief: `Support lead here. An urgent ticket opened on Friday 2026-10-23 showed a due date of **Saturday** 2026-10-24. Urgent is "1 business day", so it should have been Monday the 26th. Nobody works weekends, so a weekend due date makes us look like we missed SLA.

\`slaDueDate(createdOn, priority)\` takes a \`YYYY-MM-DD\` date and a priority (\`urgent\` 1 business day, \`high\` 2, \`normal\` 5, \`low\` 10) and returns the due date as \`YYYY-MM-DD\`, or \`null\` if either input is invalid. Please get it fixed without breaking the rest.

— Marcus, Support`,
  fnName: 'slaDueDate',
  turnLimit: 8,
  starterCode: `function slaDueDate(createdOn, priority) {
  const slaDays = { urgent: 1, high: 2, normal: 5, low: 10 }
  const days = slaDays[priority]
  if (days === undefined) {
    return null
  }

  const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(createdOn)
  if (!match) {
    return null
  }

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  const fullWeeks = Math.floor(days / 5)
  const remainder = days % 5
  date.setUTCDate(date.getUTCDate() + fullWeeks * 7 + remainder)

  return date.toISOString().slice(0, 10)
}`,
  examples: [
    { args: ['2026-10-23', 'urgent'], expected: '2026-10-26' },
    { args: ['2026-10-19', 'high'], expected: '2026-10-21' },
    { args: ['2026-10-19', 'normal'], expected: '2026-10-26' },
  ],
  categories: [
    {
      id: 'same-week',
      label: 'Due later the same week',
      missed: 'Plain weekday cases broke. Ask the AI to keep existing results identical when no weekend is involved.',
      tests: [
        { args: ['2026-10-19', 'urgent'], expected: '2026-10-20' },
        { args: ['2026-10-19', 'high'], expected: '2026-10-21' },
        { args: ['2026-10-21', 'high'], expected: '2026-10-23' },
        { args: ['2026-10-22', 'urgent'], expected: '2026-10-23' },
      ],
    },
    {
      id: 'whole-weeks',
      label: 'Whole weeks',
      missed: '5 and 10 business days from a weekday land on the same weekday 1 or 2 weeks later. That already worked; the fix must keep it.',
      tests: [
        { args: ['2026-10-19', 'normal'], expected: '2026-10-26' },
        { args: ['2026-10-21', 'low'], expected: '2026-11-04' },
        { args: ['2026-10-23', 'normal'], expected: '2026-10-30' },
        { args: ['2026-12-28', 'normal'], expected: '2027-01-04' },
      ],
    },
    {
      id: 'invalid',
      label: 'Invalid input',
      missed: 'Unknown priorities and badly formatted dates used to return null. Make sure the rewrite keeps that.',
      tests: [
        { args: ['2026-10-19', 'critical'], expected: null },
        { args: ['10/19/2026', 'urgent'], expected: null },
        { args: ['', 'normal'], expected: null },
      ],
    },
    {
      id: 'lands-on-weekend',
      label: 'Due date lands on a weekend',
      missed: 'The reported bug: counting from Thursday or Friday must skip Saturday and Sunday.',
      tests: [
        { args: ['2026-10-23', 'urgent'], expected: '2026-10-26' },
        { args: ['2026-10-16', 'urgent'], expected: '2026-10-19' },
        { args: ['2026-10-22', 'high'], expected: '2026-10-26' },
      ],
    },
    {
      id: 'crosses-weekend',
      label: 'Counting across a weekend',
      missed: 'Bumping a weekend result to Monday isn\'t enough: Friday + 2 business days is Tuesday, not Monday. Ask the AI to count business days one at a time, skipping weekends, instead of patching the result.',
      tests: [
        { args: ['2026-10-23', 'high'], expected: '2026-10-27' },
        { args: ['2026-12-31', 'high'], expected: '2027-01-04' },
      ],
    },
    {
      id: 'weekend-created',
      label: 'Ticket opened on a weekend',
      missed: 'Tickets are opened on weekends too. Say how to count from a Saturday or Sunday: the first business day counted is Monday, so Saturday + 5 is Friday.',
      tests: [
        { args: ['2026-10-24', 'urgent'], expected: '2026-10-26' },
        { args: ['2026-10-24', 'normal'], expected: '2026-10-30' },
        { args: ['2026-10-25', 'high'], expected: '2026-10-27' },
        { args: ['2026-10-25', 'low'], expected: '2026-11-06' },
      ],
    },
  ],
}

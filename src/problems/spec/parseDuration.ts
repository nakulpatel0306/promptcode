import type { SpecProblem } from '../types'

export const parseDuration: SpecProblem = {
  id: 'parse-duration',
  kind: 'spec',
  title: 'Parse a duration',
  difficulty: 'Easy',
  tags: ['Parsing', 'Input validation'],
  summary: 'Turn what users type, like "1h 30m", into seconds.',
  brief: `Hey! For the new timer feature we need a function \`parseDuration(input)\` that turns what users type into a total number of seconds.

People type things like \`1h 30m\`, \`45s\`, or \`2h\`. We support hours, minutes and seconds.

If we can't make sense of what they typed, return \`null\` and the UI will show an error. Thanks!

— Priya, PM`,
  fnName: 'parseDuration',
  turnLimit: 8,
  examples: [
    { args: ['1h 30m'], expected: 5400 },
    { args: ['45s'], expected: 45 },
    { args: ['2h'], expected: 7200 },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic inputs',
      missed: 'The core format from the brief doesn\'t work. Make sure the AI handles all three units together.',
      tests: [
        { args: ['1h 30m'], expected: 5400 },
        { args: ['45s'], expected: 45 },
        { args: ['2h'], expected: 7200 },
        { args: ['1h 30m 15s'], expected: 5415 },
      ],
    },
    {
      id: 'compact',
      label: 'No spaces between parts',
      missed: 'Users type "1h30m" as often as "1h 30m". Say that spacing between parts is optional.',
      tests: [
        { args: ['1h30m'], expected: 5400 },
        { args: ['2m30s'], expected: 150 },
      ],
    },
    {
      id: 'whitespace',
      label: 'Extra whitespace',
      missed: 'Real input has leading, trailing and repeated spaces. Ask for it to be tolerated.',
      tests: [{ args: ['  1h   30m  '], expected: 5400 }],
    },
    {
      id: 'casing',
      label: 'Uppercase units',
      missed: 'Mobile keyboards capitalize. Units should be case-insensitive.',
      tests: [{ args: ['1H 30M'], expected: 5400 }],
    },
    {
      id: 'zero',
      label: 'Zero durations',
      missed: '0 is a valid answer, not a failure. Watch for code that treats a falsy total as invalid.',
      tests: [
        { args: ['0s'], expected: 0 },
        { args: ['0h 0m'], expected: 0 },
      ],
    },
    {
      id: 'decimals',
      label: 'Decimal values',
      missed: 'People write "1.5h". Decide whether decimals are allowed and tell the AI.',
      tests: [
        { args: ['1.5h'], expected: 5400 },
        { args: ['0.5m'], expected: 30 },
      ],
    },
    {
      id: 'empty',
      label: 'Empty input',
      missed: 'An empty or blank string should be null, not 0.',
      tests: [
        { args: [''], expected: null },
        { args: ['   '], expected: null },
      ],
    },
    {
      id: 'garbage',
      label: 'Invalid text',
      missed: 'The whole string must be valid. Partial matches like "1h abc" should be rejected, not half-parsed.',
      tests: [
        { args: ['abc'], expected: null },
        { args: ['1x'], expected: null },
        { args: ['h'], expected: null },
        { args: ['1h abc'], expected: null },
      ],
    },
    {
      id: 'bare-number',
      label: 'Number without a unit',
      missed: '"90" is ambiguous (seconds? minutes?). Say that a unit is required.',
      tests: [{ args: ['90'], expected: null }],
    },
    {
      id: 'negative',
      label: 'Negative values',
      missed: 'A timer can\'t run for -5 minutes. Say negatives are invalid.',
      tests: [{ args: ['-5m'], expected: null }],
    },
    {
      id: 'non-string',
      label: 'Non-string input',
      missed: 'Callers will pass null, undefined or numbers by mistake. It should return null, not throw.',
      tests: [
        { args: [null], expected: null },
        { args: [undefined], expected: null },
        { args: [90], expected: null },
      ],
    },
  ],
}

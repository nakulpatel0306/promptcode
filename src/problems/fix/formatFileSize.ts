import type { FixProblem } from '../types'

export const formatFileSize: FixProblem = {
  id: 'format-file-size',
  kind: 'fix',
  title: 'File size shows 1024 KB',
  difficulty: 'Easy',
  tags: ['Formatting', 'Boundaries', 'Rounding'],
  summary: 'A 1 MB upload is labelled "1024 KB". Fix it without breaking the rest.',
  brief: `Hey, QA here. In the uploads list, a file that's exactly 1 MB (\`1048576\` bytes) shows as \`1024 KB\`. It should say \`1 MB\`.

Everything else in that column looks right to me, so please don't change how other sizes display. The function is \`formatFileSize(bytes, decimals)\` below.

— Dana, QA`,
  fnName: 'formatFileSize',
  turnLimit: 6,
  starterCode: `function formatFileSize(bytes, decimals = 1) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) {
    return '—'
  }
  if (bytes < 0) {
    return '-' + formatFileSize(-bytes, decimals)
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unitIndex = 0

  while (value > 1024 && unitIndex < units.length - 1) {
    value = value / 1024
    unitIndex++
  }

  if (unitIndex === 0) {
    return value + ' B'
  }

  const factor = 10 ** decimals
  const rounded = Math.round(value * factor) / factor
  return rounded + ' ' + units[unitIndex]
}`,
  examples: [
    { args: [1048576], expected: '1 MB' },
    { args: [1536], expected: '1.5 KB' },
    { args: [500], expected: '500 B' },
  ],
  categories: [
    {
      id: 'bytes',
      label: 'Sizes under 1 KB',
      missed: 'Small files stopped showing in bytes. Tell the AI the fix is limited to the unit boundary and everything else must stay as is.',
      tests: [
        { args: [0], expected: '0 B' },
        { args: [500], expected: '500 B' },
        { args: [1023], expected: '1023 B' },
      ],
    },
    {
      id: 'decimals',
      label: 'Decimal places',
      missed: 'The fix changed how fractional sizes round or display. Ask the AI to keep the `decimals` behaviour and no trailing zeros.',
      tests: [
        { args: [1536], expected: '1.5 KB' },
        { args: [2048], expected: '2 KB' },
        { args: [1600, 2], expected: '1.56 KB' },
        { args: [5000000], expected: '4.8 MB' },
      ],
    },
    {
      id: 'missing',
      label: 'Missing values',
      missed: 'Rows without a size used to show a dash. Make sure the AI keeps the null/undefined/NaN handling.',
      tests: [
        { args: [null], expected: '—' },
        { args: [undefined], expected: '—' },
        { args: [NaN], expected: '—' },
      ],
    },
    {
      id: 'negative',
      label: 'Negative sizes',
      missed: 'Size deltas can be negative. The sign handling was there before the fix and needs to survive it.',
      tests: [{ args: [-1536], expected: '-1.5 KB' }],
    },
    {
      id: 'largest-unit',
      label: 'Beyond the largest unit',
      missed: 'TB is the largest unit, so huge sizes stay in TB. Don\'t let the AI add units nobody asked for.',
      tests: [
        { args: [1024 ** 5], expected: '1024 TB' },
        { args: [1.5 * 1024 ** 5], expected: '1536 TB' },
      ],
    },
    {
      id: 'exact-boundary',
      label: 'Exactly one unit',
      missed: 'The reported bug: a size of exactly 1024 of a unit should move up to the next unit, for every unit, not just MB.',
      tests: [
        { args: [1024], expected: '1 KB' },
        { args: [1048576], expected: '1 MB' },
        { args: [1073741824], expected: '1 GB' },
        { args: [-1048576], expected: '-1 MB' },
      ],
    },
    {
      id: 'rounds-up',
      label: 'Rounds up to the next unit',
      missed: '1048575 bytes is 1023.999 KB, which rounds to "1024 KB": the same bug, reached by rounding. Ask the AI to check the boundary after rounding, not just before.',
      tests: [
        { args: [1048575], expected: '1 MB' },
        { args: [1048575, 2], expected: '1 MB' },
        { args: [1073741823], expected: '1 GB' },
      ],
    },
  ],
}

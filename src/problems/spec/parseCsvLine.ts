import type { SpecProblem } from '../types'

export const parseCsvLine: SpecProblem = {
  id: 'parse-csv-line',
  kind: 'spec',
  title: 'Parse a CSV line',
  difficulty: 'Medium',
  tags: ['Parsing', 'Imports'],
  summary: 'Split one line of a spreadsheet export into its fields.',
  brief: `Hi! We're adding contact import from spreadsheet exports. I need \`parseCsvLine(line)\` that takes one line and returns an array of the field values as strings.

Fields are separated by commas. Some fields are wrapped in double quotes, usually because the value itself has a comma in it, like \`"Lovelace, Ada"\`. The quotes aren't part of the value.

If a line is broken (a quoted field that never closes), return \`null\` so we can flag that row.

— Sam, Growth`,
  fnName: 'parseCsvLine',
  turnLimit: 7,
  examples: [
    { args: ['Ada,Lovelace,London'], expected: ['Ada', 'Lovelace', 'London'] },
    { args: ['"Lovelace, Ada",London'], expected: ['Lovelace, Ada', 'London'] },
    { args: ['"Ada,London'], expected: null },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic lines',
      missed: 'The core format from the brief doesn\'t work. Commas split fields, and quotes around a field are stripped.',
      tests: [
        { args: ['Ada,Lovelace,London'], expected: ['Ada', 'Lovelace', 'London'] },
        { args: ['"Lovelace, Ada",London'], expected: ['Lovelace, Ada', 'London'] },
        { args: ['"Ada","London"'], expected: ['Ada', 'London'] },
        { args: ['single'], expected: ['single'] },
      ],
    },
    {
      id: 'escaped-quotes',
      label: 'Quotes inside quoted fields',
      missed: 'In CSV a literal quote inside a quoted field is written as two quotes (""). Tell the AI to turn "" back into ".',
      tests: [
        { args: ['"She said ""hi""",x'], expected: ['She said "hi"', 'x'] },
        { args: ['""""'], expected: ['"'] },
        { args: ['"a ""b"", c",d'], expected: ['a "b", c', 'd'] },
      ],
    },
    {
      id: 'empty-fields',
      label: 'Empty fields',
      missed: 'Blank cells export as nothing between commas. They must stay as empty strings so the columns still line up.',
      tests: [
        { args: ['a,,c'], expected: ['a', '', 'c'] },
        { args: [','], expected: ['', ''] },
        { args: ['a,"",c'], expected: ['a', '', 'c'] },
      ],
    },
    {
      id: 'trailing-comma',
      label: 'Trailing comma',
      missed: 'A trailing comma means the last column is empty. Don\'t drop it, or the row comes back one field short.',
      tests: [{ args: ['a,b,'], expected: ['a', 'b', ''] }],
    },
    {
      id: 'comma-edges',
      label: 'Commas at the edge of quotes',
      missed: 'A quoted value can start or end with a comma. Only commas outside quotes separate fields.',
      tests: [
        { args: ['",",x'], expected: [',', 'x'] },
        { args: ['x,", y"'], expected: ['x', ', y'] },
      ],
    },
    {
      id: 'stray-quote',
      label: 'Quote in the middle of a value',
      missed: 'Quotes only mean something at the start of a field. A value like 27" Monitor is just text, not the start of a quoted field.',
      tests: [
        { args: ['27" Monitor,black'], expected: ['27" Monitor', 'black'] },
        { args: ['O"Neil,Pat'], expected: ['O"Neil', 'Pat'] },
      ],
    },
    {
      id: 'unclosed',
      label: 'Unclosed quotes',
      missed: 'A quoted field that never closes is a broken row. It should be null, not a best-effort guess.',
      tests: [
        { args: ['"abc'], expected: null },
        { args: ['a,"b,c'], expected: null },
        { args: ['"'], expected: null },
      ],
    },
    {
      id: 'non-string',
      label: 'Non-string input',
      missed: 'Importers hand over undefined for missing rows. It should return null, not throw.',
      tests: [
        { args: [null], expected: null },
        { args: [undefined], expected: null },
      ],
    },
  ],
}

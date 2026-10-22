import type { SpecProblem } from '../types'

export const mergeBusy: SpecProblem = {
  id: 'merge-busy',
  kind: 'spec',
  title: 'Merge busy blocks',
  difficulty: 'Medium',
  tags: ['Calendars', 'Intervals'],
  summary: 'Collapse a day of meetings into the blocks where someone is busy.',
  brief: `Hey, for the availability view we want to show one grey bar per stretch of time someone is busy, instead of every meeting stacked on top of each other.

Can you write \`mergeBusy(meetings)\`? Each meeting is \`[start, end]\` in minutes since midnight, so \`[540, 600]\` is 9:00 to 10:00. Return the busy blocks as the same kind of pairs, earliest first, with overlapping meetings combined into one block.

— Jonas`,
  fnName: 'mergeBusy',
  turnLimit: 7,
  examples: [
    { args: [[[540, 600], [570, 660]]], expected: [[540, 660]] },
    { args: [[[540, 600], [720, 780]]], expected: [[540, 600], [720, 780]] },
    { args: [[[540, 600], [570, 660], [900, 960]]], expected: [[540, 660], [900, 960]] },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic merging',
      missed: 'The core merge from the brief doesn\'t work. Overlapping meetings should become one block; separate ones stay separate.',
      tests: [
        { args: [[[540, 600], [570, 660]]], expected: [[540, 660]] },
        { args: [[[540, 600], [720, 780]]], expected: [[540, 600], [720, 780]] },
        { args: [[[540, 600], [570, 660], [900, 960]]], expected: [[540, 660], [900, 960]] },
      ],
    },
    {
      id: 'unsorted',
      label: 'Unsorted input',
      missed: 'Calendar APIs don\'t promise any order. Say the input may be unsorted and must be sorted by start time first.',
      tests: [
        { args: [[[600, 660], [540, 570]]], expected: [[540, 570], [600, 660]] },
        { args: [[[630, 700], [900, 960], [540, 640]]], expected: [[540, 700], [900, 960]] },
      ],
    },
    {
      id: 'touching',
      label: 'Back-to-back meetings',
      missed: 'A meeting ending at 10:00 and one starting at 10:00 leave no free time. Say that touching blocks merge too.',
      tests: [
        { args: [[[540, 600], [600, 660]]], expected: [[540, 660]] },
        { args: [[[600, 660], [540, 600], [660, 720]]], expected: [[540, 720]] },
      ],
    },
    {
      id: 'contained',
      label: 'Meeting inside another',
      missed: 'A short call inside a long workshop must not cut the block short. The merged end is the later of the two ends.',
      tests: [
        { args: [[[540, 720], [600, 630]]], expected: [[540, 720]] },
        { args: [[[540, 720], [600, 630], [700, 710]]], expected: [[540, 720]] },
      ],
    },
    {
      id: 'chain',
      label: 'Chains of overlaps',
      missed: 'Overlaps can chain across many meetings. Keep extending the current block, not just comparing neighbors.',
      tests: [{ args: [[[540, 600], [590, 650], [640, 700], [690, 750]]], expected: [[540, 750]] }],
    },
    {
      id: 'duplicates',
      label: 'Duplicate meetings',
      missed: 'The same meeting often appears twice (two calendars, one invite). Duplicates should collapse into one block.',
      tests: [
        { args: [[[540, 600], [540, 600]]], expected: [[540, 600]] },
        { args: [[[540, 600], [540, 700]]], expected: [[540, 700]] },
      ],
    },
    {
      id: 'empty',
      label: 'Empty and single days',
      missed: 'A free day is an empty list, and a single meeting comes back as-is. Watch for code that reads past the end.',
      tests: [
        { args: [[]], expected: [] },
        { args: [[[540, 600]]], expected: [[540, 600]] },
      ],
    },
  ],
}

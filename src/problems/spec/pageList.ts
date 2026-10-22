import type { SpecProblem } from '../types'

export const pageList: SpecProblem = {
  id: 'page-list',
  kind: 'spec',
  title: 'Pagination with ellipses',
  difficulty: 'Medium',
  tags: ['UI logic', 'Input validation'],
  summary: 'Decide which page numbers a pager shows, and where the "..." go.',
  brief: `Hey! The search results pager is getting a refresh. I need \`pageList(current, total)\` that returns what the pager should render, left to right.

Always show the first page, the last page, the current page, and the pages right next to the current one. Hidden pages in between become a \`'...'\` entry. So page 5 of 10 is \`[1, '...', 4, 5, 6, '...', 10]\`.

Pages start at 1. If the inputs don't make sense, return \`null\`.

— Mei, Design`,
  fnName: 'pageList',
  turnLimit: 8,
  examples: [
    { args: [5, 10], expected: [1, '...', 4, 5, 6, '...', 10] },
    { args: [8, 20], expected: [1, '...', 7, 8, 9, '...', 20] },
    { args: [2, 3], expected: [1, 2, 3] },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic pagers',
      missed: 'The core layout from the brief doesn\'t work. First, last, current and its neighbors, with "..." for the gaps.',
      tests: [
        { args: [5, 10], expected: [1, '...', 4, 5, 6, '...', 10] },
        { args: [8, 20], expected: [1, '...', 7, 8, 9, '...', 20] },
        { args: [2, 3], expected: [1, 2, 3] },
      ],
    },
    {
      id: 'near-start',
      label: 'Near the first page',
      missed: 'On page 1 or 2 there\'s nothing hidden on the left. Make sure there\'s no "..." before page 2 and no repeated page 1.',
      tests: [
        { args: [1, 10], expected: [1, 2, '...', 10] },
        { args: [2, 10], expected: [1, 2, 3, '...', 10] },
      ],
    },
    {
      id: 'near-end',
      label: 'Near the last page',
      missed: 'The same applies at the end: no "..." right before the last page and no repeated last page.',
      tests: [
        { args: [10, 10], expected: [1, '...', 9, 10] },
        { args: [9, 10], expected: [1, '...', 8, 9, 10] },
      ],
    },
    {
      id: 'single-gap',
      label: 'Gap of one page',
      missed: 'A "..." that hides a single page takes as much room as the page itself. Ask for the page number to be shown instead.',
      tests: [
        { args: [4, 10], expected: [1, 2, 3, 4, 5, '...', 10] },
        { args: [7, 10], expected: [1, '...', 6, 7, 8, 9, 10] },
        { args: [4, 7], expected: [1, 2, 3, 4, 5, 6, 7] },
      ],
    },
    {
      id: 'tiny',
      label: 'One or two pages',
      missed: 'With one page, first, last and current are the same page. Each page should appear once.',
      tests: [
        { args: [1, 1], expected: [1] },
        { args: [1, 2], expected: [1, 2] },
        { args: [2, 2], expected: [1, 2] },
      ],
    },
    {
      id: 'out-of-range',
      label: 'Current page out of range',
      missed: 'Page 0 or page 11 of 10 comes from a stale or edited URL. Say the current page must be between 1 and total.',
      tests: [
        { args: [0, 10], expected: null },
        { args: [11, 10], expected: null },
        { args: [-1, 10], expected: null },
      ],
    },
    {
      id: 'no-pages',
      label: 'Invalid totals',
      missed: 'A total of 0 or a negative total has no valid current page. Say total must be at least 1.',
      tests: [
        { args: [1, 0], expected: null },
        { args: [1, -5], expected: null },
      ],
    },
    {
      id: 'non-integer',
      label: 'Non-integer input',
      missed: 'Page numbers parsed from a URL can be "3" or 2.5. Say both arguments must be whole numbers.',
      tests: [
        { args: [2.5, 10], expected: null },
        { args: ['3', 10], expected: null },
        { args: [3, null], expected: null },
      ],
    },
  ],
}

import type { SpecProblem } from '../types'

const long = 'feature/' + 'x'.repeat(80)

export const branchPreviewSlug: SpecProblem = {
  id: 'branch-preview-slug',
  kind: 'spec',
  title: 'Preview URL slug',
  difficulty: 'Easy',
  tags: ['Git', 'CI/CD', 'Strings'],
  summary: 'Turn a git branch name into the subdomain for its preview deploy.',
  brief: `Hey! Every branch gets a preview deploy at \`https://<slug>.preview.acme.dev\`. I need \`branchPreviewSlug(branch)\` to turn the git branch name into that slug.

Lowercase it, and turn slashes, underscores and anything else that isn't a letter or digit into dashes. Keep it tidy, no runs of dashes. So \`feature/login-page\` becomes \`feature-login-page\`.

If a branch name leaves nothing usable, return \`null\` and we'll skip the preview.

— Jo, Platform`,
  fnName: 'branchPreviewSlug',
  turnLimit: 6,
  examples: [
    { args: ['feature/login-page'], expected: 'feature-login-page' },
    { args: ['Fix/JIRA-123_Crash'], expected: 'fix-jira-123-crash' },
    { args: ['main'], expected: 'main' },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic branch names',
      missed: 'The core conversion from the brief doesn\'t work. Lowercase it and swap separators for dashes.',
      tests: [
        { args: ['feature/login-page'], expected: 'feature-login-page' },
        { args: ['Fix/JIRA-123_Crash'], expected: 'fix-jira-123-crash' },
        { args: ['main'], expected: 'main' },
      ],
    },
    {
      id: 'casing',
      label: 'Uppercase branches',
      missed: 'DNS names are lowercase. Make sure every letter is lowercased, not just the first.',
      tests: [{ args: ['HOTFIX/Prod-Outage'], expected: 'hotfix-prod-outage' }],
    },
    {
      id: 'separators',
      label: 'Dots, spaces and symbols',
      missed: 'Branch names can hold dots, @ and more. Only a-z, 0-9 and dashes are allowed in a hostname.',
      tests: [
        { args: ['chore/bump deps@v2.1'], expected: 'chore-bump-deps-v2-1' },
        { args: ['release/2024.10'], expected: 'release-2024-10' },
      ],
    },
    {
      id: 'collapse',
      label: 'Runs of separators',
      missed: 'Several separators in a row should become a single dash.',
      tests: [
        { args: ['fix//double__under'], expected: 'fix-double-under' },
        { args: ['a - b'], expected: 'a-b' },
      ],
    },
    {
      id: 'trim',
      label: 'Leading and trailing dashes',
      missed: 'A hostname label can\'t start or end with a dash. Trim them off after converting.',
      tests: [
        { args: ['-wip-'], expected: 'wip' },
        { args: ['_private/'], expected: 'private' },
        { args: ['feature/x.'], expected: 'feature-x' },
      ],
    },
    {
      id: 'length',
      label: 'Long branch names',
      missed: 'A DNS label is at most 63 characters, and long branch names are common. Say the slug must be cut to 63.',
      tests: [
        { args: [long], expected: 'feature-' + 'x'.repeat(55) },
        { args: ['a'.repeat(63)], expected: 'a'.repeat(63) },
      ],
    },
    {
      id: 'truncate-dash',
      label: 'Cut lands on a dash',
      missed: 'Cutting to 63 characters can leave a dash at the end, which is invalid again. Trim after truncating, not just before.',
      tests: [
        { args: ['a'.repeat(62) + '--b'], expected: 'a'.repeat(62) },
        { args: ['feat/' + 'y'.repeat(57) + '/more'], expected: 'feat-' + 'y'.repeat(57) },
      ],
    },
    {
      id: 'empty',
      label: 'Nothing usable',
      missed: 'A name made only of separators converts to an empty string. That should be null, not "".',
      tests: [
        { args: [''], expected: null },
        { args: ['///'], expected: null },
        { args: ['__--__'], expected: null },
      ],
    },
    {
      id: 'non-string',
      label: 'Missing branch name',
      missed: 'Detached HEAD builds have no branch, so this gets null or undefined. Return null instead of throwing.',
      tests: [
        { args: [null], expected: null },
        { args: [undefined], expected: null },
      ],
    },
  ],
}

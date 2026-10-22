import type { SpecProblem } from '../types'

const file = [
  '# Default owners',
  '*             @acme/eng',
  '*.md          @acme/docs',
  '/src/api/     @acme/backend',
  '/infra/       @acme/platform @dana',
]

export const codeowners: SpecProblem = {
  id: 'codeowners',
  kind: 'spec',
  title: 'Who owns this file?',
  difficulty: 'Medium',
  tags: ['Git', 'Globs', 'Parsing'],
  summary: 'Resolve a file\'s reviewers from a CODEOWNERS file, the way GitHub does.',
  brief: `Hey, our internal PR tool should show who needs to review each file. Can you get the AI to write \`ownersFor(path, lines)\`?

\`path\` is a file path from the repo root, like \`src/api/users.ts\`. \`lines\` is our CODEOWNERS file split into lines. Ours currently looks like this:

\`\`\`
# Default owners
*             @acme/eng
*.md          @acme/docs
/src/api/     @acme/backend
/infra/       @acme/platform @dana
\`\`\`

Return the file's owners as an array, in the order they're listed, or an empty array if nobody owns it. It needs to give the same answer GitHub would, since that's who actually gets requested.

— Sam, Developer Experience`,
  fnName: 'ownersFor',
  turnLimit: 8,
  examples: [
    { args: ['src/api/users.ts', file], expected: ['@acme/backend'] },
    { args: ['README.md', file], expected: ['@acme/docs'] },
    { args: ['infra/terraform/main.tf', file], expected: ['@acme/platform', '@dana'] },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic lookups',
      missed: 'The lookups from the brief don\'t work. Each line is a pattern followed by owners.',
      tests: [
        { args: ['src/api/users.ts', file], expected: ['@acme/backend'] },
        { args: ['README.md', file], expected: ['@acme/docs'] },
        { args: ['infra/terraform/main.tf', file], expected: ['@acme/platform', '@dana'] },
        { args: ['package.json', file], expected: ['@acme/eng'] },
      ],
    },
    {
      id: 'last-match-wins',
      label: 'Last match wins',
      missed: 'In CODEOWNERS the last matching line wins, not the first or the most specific. Say that order matters.',
      tests: [
        { args: ['src/api/users.ts', ['/src/api/ @backend', '* @everyone']], expected: ['@everyone'] },
        { args: ['src/api/users.ts', ['* @everyone', '/src/ @web', '/src/api/ @backend']], expected: ['@backend'] },
        { args: ['src/api/users.ts', ['/src/api/ @backend', '/src/ @web']], expected: ['@web'] },
      ],
    },
    {
      id: 'comments',
      label: 'Comments and blank lines',
      missed: 'Lines starting with # and blank lines aren\'t rules. Make sure they\'re skipped.',
      tests: [
        { args: ['app.js', ['# owners', '', '   ', '*.js @js', '# *.js @nobody']], expected: ['@js'] },
      ],
    },
    {
      id: 'no-match',
      label: 'No matching rule',
      missed: 'A file that matches nothing has no owners. Return an empty array, not null or undefined.',
      tests: [
        { args: ['src/app.ts', ['*.md @docs']], expected: [] },
        { args: ['src/app.ts', []], expected: [] },
      ],
    },
    {
      id: 'clears-ownership',
      label: 'Rule with no owners',
      missed: 'A later pattern with no owners removes ownership for those files. It still counts as the last match.',
      tests: [
        { args: ['apps/github/index.ts', ['/apps/ @octocat', '/apps/github']], expected: [] },
        { args: ['apps/web/index.ts', ['/apps/ @octocat', '/apps/github']], expected: ['@octocat'] },
      ],
    },
    {
      id: 'extension-anywhere',
      label: 'Patterns without a slash',
      missed: 'A pattern with no slash, like *.md, matches at any depth, not only in the root.',
      tests: [
        { args: ['docs/guide/intro.md', ['* @eng', '*.md @docs']], expected: ['@docs'] },
        { args: ['packages/ui/Makefile', ['* @eng', 'Makefile @build']], expected: ['@build'] },
      ],
    },
    {
      id: 'anchored',
      label: 'Patterns starting with /',
      missed: 'A leading slash anchors the pattern to the repo root, so /build/ must not match src/build/.',
      tests: [
        { args: ['src/build/util.js', ['* @eng', '/build/ @release']], expected: ['@eng'] },
        { args: ['build/util.js', ['* @eng', '/build/ @release']], expected: ['@release'] },
      ],
    },
    {
      id: 'middle-slash',
      label: 'Patterns with a slash inside',
      missed: 'Like .gitignore, a pattern with a slash anywhere but the end is relative to the root even without a leading /.',
      tests: [
        { args: ['packages/web/src/api/client.ts', ['* @eng', 'src/api/ @backend']], expected: ['@eng'] },
        { args: ['src/api/client.ts', ['* @eng', 'src/api/ @backend']], expected: ['@backend'] },
      ],
    },
    {
      id: 'dir-anywhere',
      label: 'Directory patterns',
      missed: 'A pattern like logs/ means a directory named logs anywhere in the tree, and everything inside it.',
      tests: [
        { args: ['services/api/logs/today.txt', ['* @eng', 'logs/ @ops']], expected: ['@ops'] },
        { args: ['logs/today.txt', ['* @eng', 'logs/ @ops']], expected: ['@ops'] },
        { args: ['src/catalogs.txt', ['* @eng', 'logs/ @ops']], expected: ['@eng'] },
      ],
    },
    {
      id: 'dir-no-slash',
      label: 'Directories without a trailing slash',
      missed: 'When a pattern names a directory, it covers every file under it, even without a trailing slash.',
      tests: [
        { args: ['scripts/deploy/run.sh', ['* @eng', '/scripts @ops']], expected: ['@ops'] },
        { args: ['pkg/docs/setup.txt', ['* @eng', 'docs @writers']], expected: ['@writers'] },
      ],
    },
    {
      id: 'double-star',
      label: 'Double-star patterns',
      missed: '** matches across directories, including zero of them: /apps/**/*.ts covers apps/main.ts too.',
      tests: [
        { args: ['apps/main.ts', ['* @eng', '/apps/**/*.ts @ts']], expected: ['@ts'] },
        { args: ['apps/web/src/main.ts', ['* @eng', '/apps/**/*.ts @ts']], expected: ['@ts'] },
        { args: ['lib/x/fixtures/b/c.json', ['* @eng', '**/fixtures/** @qa']], expected: ['@qa'] },
      ],
    },
    {
      id: 'whitespace',
      label: 'Tabs and extra spaces',
      missed: 'Owners are separated by any whitespace, tabs included, and lines may have trailing spaces.',
      tests: [
        { args: ['app.js', ['*.js\t@js\t\t@web  ']], expected: ['@js', '@web'] },
      ],
    },
  ],
}

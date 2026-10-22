import type { SpecProblem } from '../types'

const jobs = [
  { name: 'web', paths: ['apps/web/**', 'packages/ui/**'] },
  { name: 'api', paths: ['services/api/**'], ignore: ['**/*.md'] },
  { name: 'docs', paths: ['docs/**', '*.md'] },
]

export const ciPathFilters: SpecProblem = {
  id: 'ci-path-filters',
  kind: 'spec',
  title: 'CI path filters',
  difficulty: 'Hard',
  tags: ['CI/CD', 'Git', 'Globs'],
  summary: 'Decide which monorepo CI jobs a pull request should trigger.',
  brief: `Our monorepo CI runs every job on every PR and it's way too slow. I want \`jobsToRun(changes, jobs)\` to pick which jobs a PR actually needs.

\`changes\` is the output of \`git diff --name-status origin/main...HEAD\`, one string per line, like \`M\\tsrc/app.ts\`. \`jobs\` is our config, for example:

\`\`\`
[
  { name: 'web', paths: ['apps/web/**', 'packages/ui/**'] },
  { name: 'api', paths: ['services/api/**'], ignore: ['**/*.md'] },
  { name: 'docs', paths: ['docs/**', '*.md'] },
]
\`\`\`

A job runs if at least one changed file matches its \`paths\` and doesn't match its \`ignore\`. A job with no \`paths\` treats every file as matching. Patterns should work like GitHub Actions path filters: \`*\` stays inside one folder, \`**\` spans folders, and a \`!\` in front of a \`paths\` entry excludes.

Return the names of the jobs to run, in config order.

— Tomás, DevInfra`,
  fnName: 'jobsToRun',
  turnLimit: 10,
  examples: [
    { args: [['M\tapps/web/src/App.tsx'], jobs], expected: ['web'] },
    { args: [['M\tservices/api/README.md', 'A\tdocs/deploy.md'], jobs], expected: ['docs'] },
    { args: [['M\tREADME.md', 'M\tservices/api/server.ts', 'M\tpackages/ui/button.tsx'], jobs], expected: ['web', 'api', 'docs'] },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic filtering',
      missed: 'The filtering from the brief doesn\'t work. A job runs once if any changed file matches, and names come back in config order.',
      tests: [
        { args: [['M\tapps/web/src/App.tsx'], jobs], expected: ['web'] },
        { args: [['M\tservices/api/README.md', 'A\tdocs/deploy.md'], jobs], expected: ['docs'] },
        { args: [['M\tREADME.md', 'M\tservices/api/server.ts', 'M\tpackages/ui/button.tsx', 'M\tapps/web/a.ts'], jobs], expected: ['web', 'api', 'docs'] },
        { args: [['M\tscripts/release.sh'], jobs], expected: [] },
      ],
    },
    {
      id: 'double-star-zero',
      label: '** matching zero folders',
      missed: '** can match no folders at all: src/**/*.ts covers src/index.ts as well as src/a/b.ts.',
      tests: [
        { args: [['M\tsrc/index.ts'], [{ name: 'ts', paths: ['src/**/*.ts'] }]], expected: ['ts'] },
        { args: [['M\tsrc/lib/deep/util.ts'], [{ name: 'ts', paths: ['src/**/*.ts'] }]], expected: ['ts'] },
        { args: [['M\tconfig.yml'], [{ name: 'yml', paths: ['**/*.yml'] }]], expected: ['yml'] },
      ],
    },
    {
      id: 'star-one-level',
      label: '* stays in one folder',
      missed: '* never crosses a slash, so *.md only matches files in the root and src/* doesn\'t reach src/a/b.ts.',
      tests: [
        { args: [['M\tdocs/guide.md'], [{ name: 'root-docs', paths: ['*.md'] }]], expected: [] },
        { args: [['M\tsrc/a/b.ts'], [{ name: 'top', paths: ['src/*'] }]], expected: [] },
        { args: [['M\tsrc/b.ts'], [{ name: 'top', paths: ['src/*'] }]], expected: ['top'] },
      ],
    },
    {
      id: 'dotfiles',
      label: 'Dotfiles and dot folders',
      missed: 'Files like .github/workflows/ci.yml and .eslintrc are real changes. Make sure wildcards match names starting with a dot.',
      tests: [
        { args: [['M\t.github/workflows/ci.yml'], [{ name: 'ci', paths: ['.github/**'] }]], expected: ['ci'] },
        { args: [['M\t.vscode/settings.json'], [{ name: 'json', paths: ['**/*.json'] }]], expected: ['json'] },
        { args: [['M\t.eslintrc'], [{ name: 'lint', paths: ['*'] }]], expected: ['lint'] },
      ],
    },
    {
      id: 'negation',
      label: 'Excluding with !',
      missed: 'A "!" entry in paths removes files that earlier entries matched.',
      tests: [
        { args: [['M\tsrc/README.md'], [{ name: 'src', paths: ['src/**', '!src/**/*.md'] }]], expected: [] },
        { args: [['M\tsrc/README.md', 'M\tsrc/app.ts'], [{ name: 'src', paths: ['src/**', '!src/**/*.md'] }]], expected: ['src'] },
      ],
    },
    {
      id: 'negation-order',
      label: 'Order of ! patterns',
      missed: 'GitHub evaluates paths in order: a positive pattern after a "!" re-includes what it matches. The last matching entry decides.',
      tests: [
        {
          args: [['M\tsrc/legacy/api/handler.ts'], [{ name: 'src', paths: ['src/**', '!src/legacy/**', 'src/legacy/api/**'] }]],
          expected: ['src'],
        },
        {
          args: [['M\tsrc/legacy/old.ts'], [{ name: 'src', paths: ['src/**', '!src/legacy/**', 'src/legacy/api/**'] }]],
          expected: [],
        },
        { args: [['M\tsrc/app.ts'], [{ name: 'src', paths: ['!src/**', 'src/**'] }]], expected: ['src'] },
      ],
    },
    {
      id: 'ignore',
      label: 'Ignore patterns',
      missed: 'A file matched by ignore doesn\'t count, but other files can still trigger the job.',
      tests: [
        { args: [['M\tservices/api/docs/setup.md'], jobs], expected: [] },
        { args: [['M\tservices/api/docs/setup.md', 'M\tservices/api/db.ts'], jobs], expected: ['api'] },
      ],
    },
    {
      id: 'ignore-only',
      label: 'Jobs with only ignore',
      missed: 'A job with no paths still honours ignore: if every changed file is ignored, it doesn\'t run.',
      tests: [
        { args: [['M\tdocs/a.md', 'M\tREADME.md'], [{ name: 'all', ignore: ['docs/**', '*.md'] }]], expected: [] },
        { args: [['M\tdocs/a.md', 'M\tsrc/app.ts'], [{ name: 'all', ignore: ['docs/**', '*.md'] }]], expected: ['all'] },
      ],
    },
    {
      id: 'renames',
      label: 'Renamed files',
      missed: 'A rename line is R<score>, old path, new path. Moving a file affects both places, so check both paths.',
      tests: [
        { args: [['R087\tsrc/util.ts\tlib/util.ts'], [{ name: 'src', paths: ['src/**'] }, { name: 'lib', paths: ['lib/**'] }]], expected: ['src', 'lib'] },
        { args: [['R100\tdocs/old.md\tapps/web/notes.md'], jobs], expected: ['web', 'docs'] },
      ],
    },
    {
      id: 'deleted',
      label: 'Deleted files',
      missed: 'Deleting a file is a change too. Lines with status D still count.',
      tests: [
        { args: [['D\tservices/api/legacy.ts'], jobs], expected: ['api'] },
        { args: [['D\tpackages/ui/old.tsx', 'M\tscripts/x.sh'], jobs], expected: ['web'] },
      ],
    },
    {
      id: 'spaces-in-paths',
      label: 'Paths with spaces',
      missed: 'Fields are tab-separated and file names can contain spaces. Split on tabs, not on any whitespace.',
      tests: [
        { args: [['M\tdocs/getting started.md'], [{ name: 'docs', paths: ['docs/*.md'] }]], expected: ['docs'] },
        { args: [['A\tapps/web/My Page.tsx'], jobs], expected: ['web'] },
      ],
    },
    {
      id: 'empty-changes',
      label: 'No changes',
      missed: 'An empty diff, or one with only a trailing blank line, triggers nothing.',
      tests: [
        { args: [[], jobs], expected: [] },
        { args: [[''], jobs], expected: [] },
      ],
    },
  ],
}

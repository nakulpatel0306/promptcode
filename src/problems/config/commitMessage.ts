import type { ConfigArtifact, ConfigProblem } from '../types'

const HEADER = /^([a-z]+)(\(([^()\s]+)\))?(!)?: (\S.*)$/
const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert']

const lines = ({ raw }: ConfigArtifact) => raw.replace(/\r/g, '').trim().split('\n')
const header = (a: ConfigArtifact) => HEADER.exec(lines(a)[0])
const subject = (a: ConfigArtifact) => header(a)?.[5] ?? ''
const afterHeader = (a: ConfigArtifact) => lines(a).slice(1).join('\n')

export const commitMessage: ConfigProblem = {
  id: 'commit-message',
  kind: 'config',
  title: 'Commit message for a breaking change',
  difficulty: 'Easy',
  tags: ['Git'],
  summary: 'Write a Conventional Commit that tells the changelog, and the people reading it, what broke.',
  brief: `Could you write the commit message for my change? We follow Conventional Commits, and the release tooling builds the changelog and the version bump from them.

This is in the monorepo, under \`services/billing-api\`. I replaced the \`userId\` query parameter on \`GET /v2/invoices\` with \`accountId\`. Users and accounts were merged into one model in the billing migration, so \`userId\` doesn't mean anything any more. Requests that still send \`userId\` now get a 400.

It's for issue #482.

— Theo`,
  format: 'text',
  fileName: 'COMMIT_EDITMSG',
  turnLimit: 6,
  categories: [
    {
      id: 'header-format',
      label: 'Conventional header',
      missed: 'The first line must be `type(scope): subject` with a lowercase Conventional Commits type like `feat` or `fix`, and nothing before it (no code fences or quotes).',
      required: true,
      check: (a) => {
        const h = header(a)
        return h !== null && TYPES.includes(h[1])
      },
    },
    {
      id: 'scope',
      label: 'Scoped to the service',
      missed: 'In a monorepo the changelog groups by scope. Say which service this is: `feat(billing-api): ...`.',
      check: (a) => (header(a)?.[3] ?? '') !== '',
    },
    {
      id: 'header-length',
      label: 'Header fits in 72 characters',
      missed: 'Long headers get cut off in `git log --oneline` and GitHub. Keep the first line to 72 characters and put detail in the body.',
      check: (a) => lines(a)[0].length <= 72,
    },
    {
      id: 'imperative',
      label: 'Imperative mood',
      missed: 'Write the subject as a command: "replace", not "replaced" or "replaces". It completes the sentence "this commit will...".',
      check: (a) => {
        const first = subject(a).split(/\s+/)[0]?.toLowerCase() ?? ''
        return first !== '' && !/ed$/.test(first) && !/^(adds|fixes|renames|changes|updates|removes|replaces|makes|uses|moves|drops|switches)$/.test(first)
      },
    },
    {
      id: 'no-period',
      label: 'No trailing period',
      missed: 'The subject is a title, not a sentence: no full stop at the end.',
      check: (a) => subject(a) !== '' && !subject(a).endsWith('.'),
    },
    {
      id: 'body',
      label: 'Body after a blank line',
      missed: 'A one-line message hides the context. Ask for a body, separated from the header by one blank line (git uses it to split subject from body).',
      check: (a) => lines(a).length >= 3 && lines(a)[1].trim() === '' && lines(a)[2].trim() !== '',
    },
    {
      id: 'body-why',
      label: 'Explains why',
      missed: 'The diff shows what changed; the message should say why. Mention that users and accounts were merged.',
      check: (a) => /merg|consolidat|unif|combin/i.test(afterHeader(a)),
    },
    {
      id: 'breaking',
      label: 'Marked as breaking',
      missed: 'Old clients now get a 400, so this breaks the API. Mark it with `!` in the header or a `BREAKING CHANGE:` footer so the release tooling bumps the major version.',
      check: (a) => header(a)?.[4] === '!' || /^BREAKING[ -]CHANGE: \S/m.test(afterHeader(a)),
    },
    {
      id: 'issue-ref',
      label: 'Closes the issue',
      missed: 'Reference the issue in a footer like `Closes #482` so GitHub links it and closes it on merge.',
      check: (a) => /^(close[sd]?|fix(es|ed)?|resolve[sd]?|refs?)\b:? #482\b/im.test(afterHeader(a)),
    },
    {
      id: 'wrapped',
      label: 'Body wrapped at 72',
      missed: 'Git doesn\'t wrap message bodies, so long lines run off the edge of terminals. Ask for the body hard-wrapped at 72 characters.',
      check: (a) => lines(a).slice(1).every((l) => l.length <= 72),
    },
  ],
}

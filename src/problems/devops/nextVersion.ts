import type { SpecProblem } from '../types'

export const nextVersion: SpecProblem = {
  id: 'next-version',
  kind: 'spec',
  title: 'Next release version',
  difficulty: 'Medium',
  tags: ['Git', 'CI/CD', 'Semver'],
  summary: 'Work out the next semver release from Conventional Commit messages.',
  brief: `Hi! We're automating releases and I need \`nextVersion(current, commits)\`. \`current\` is the latest release tag, like \`1.4.2\`, and \`commits\` is the list of full commit messages (subject, body and footers) merged since then.

We use Conventional Commits, so a \`fix\` is a patch bump, a \`feat\` is a minor bump, and a breaking change is a major bump. Return the new version as a string.

Two house rules: packages still on \`0.x\` treat a breaking change as a minor bump, and if nothing since the last release needs one (only chores, docs, CI tweaks and so on), return \`null\` so the bot skips the release. Same if the tag isn't a valid version.

— Dana, Release Eng`,
  fnName: 'nextVersion',
  turnLimit: 8,
  examples: [
    { args: ['1.4.2', ['fix: handle empty cart']], expected: '1.4.3' },
    { args: ['1.4.2', ['fix: typo in header', 'feat: add dark mode']], expected: '1.5.0' },
    { args: ['1.4.2', ['feat!: drop Node 16 support']], expected: '2.0.0' },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic bumps',
      missed: 'The core rules from the brief don\'t work. fix bumps patch, feat bumps minor, and a "!" bumps major.',
      tests: [
        { args: ['1.4.2', ['fix: handle empty cart']], expected: '1.4.3' },
        { args: ['1.4.2', ['feat: add dark mode']], expected: '1.5.0' },
        { args: ['1.4.2', ['feat!: drop Node 16 support']], expected: '2.0.0' },
      ],
    },
    {
      id: 'highest-wins',
      label: 'Mixed commits',
      missed: 'One release covers every commit: the biggest bump wins and the lower parts reset to 0. Bumps don\'t add up per commit.',
      tests: [
        { args: ['1.4.2', ['fix: a', 'feat: b', 'fix: c', 'feat: d']], expected: '1.5.0' },
        { args: ['1.4.2', ['feat: a', 'fix!: b', 'feat: c']], expected: '2.0.0' },
        { args: ['3.9.9', ['fix: a', 'fix: b']], expected: '3.9.10' },
      ],
    },
    {
      id: 'scope',
      label: 'Scoped commits',
      missed: 'Conventional Commits allow a scope, like feat(api): ... or fix(ui)!: .... Point the AI at the full header format.',
      tests: [
        { args: ['1.4.2', ['feat(api): add /users endpoint']], expected: '1.5.0' },
        { args: ['1.4.2', ['fix(ui)!: rename Button props']], expected: '2.0.0' },
        { args: ['1.4.2', ['fix(deps): bump lodash']], expected: '1.4.3' },
      ],
    },
    {
      id: 'breaking-footer',
      label: 'BREAKING CHANGE footer',
      missed: 'A breaking change can also be declared in a "BREAKING CHANGE:" (or "BREAKING-CHANGE:") footer instead of a "!". Say the footers count.',
      tests: [
        { args: ['1.4.2', ['feat: new config format\n\nBREAKING CHANGE: the old keys are gone']], expected: '2.0.0' },
        { args: ['1.4.2', ['fix: stricter parsing\n\nRejects trailing commas now.\n\nBREAKING-CHANGE: invalid JSON throws']], expected: '2.0.0' },
      ],
    },
    {
      id: 'breaking-any-type',
      label: 'Breaking changes on other types',
      missed: 'Any commit type can be breaking. chore!: or a refactor with a BREAKING CHANGE footer is still a major bump.',
      tests: [
        { args: ['1.4.2', ['chore!: drop Node 16 support']], expected: '2.0.0' },
        { args: ['1.4.2', ['refactor: move config loader\n\nBREAKING CHANGE: loadConfig is now async']], expected: '2.0.0' },
      ],
    },
    {
      id: 'breaking-in-subject',
      label: 'Words that only look breaking',
      missed: '"BREAKING CHANGE" only counts as a footer at the start of a line after the subject. A subject that mentions it is not a major bump.',
      tests: [
        { args: ['1.4.2', ['fix: stop logging BREAKING CHANGE warnings twice']], expected: '1.4.3' },
        { args: ['1.4.2', ['docs: explain when to write BREAKING CHANGE: in a commit']], expected: null },
      ],
    },
    {
      id: 'type-casing',
      label: 'Capitalized types',
      missed: 'The spec says commit types aren\'t case-sensitive, and people do write "Feat:" or "FIX:".',
      tests: [
        { args: ['1.4.2', ['Feat: add export button']], expected: '1.5.0' },
        { args: ['1.4.2', ['FIX: null check']], expected: '1.4.3' },
      ],
    },
    {
      id: 'non-conventional',
      label: 'Messages that aren\'t Conventional Commits',
      missed: 'Merge commits and "fixed the bug" aren\'t fixes. Only an exact type followed by ": " counts, so "feature:" and "fixed" shouldn\'t match.',
      tests: [
        { args: ['1.4.2', ['fixed the login bug', 'Merge pull request #12 from acme/feat-x']], expected: null },
        { args: ['1.4.2', ['feature: add login page']], expected: null },
        { args: ['1.4.2', ['fixup! feat: add login page', 'chore: lint']], expected: null },
      ],
    },
    {
      id: 'no-release',
      label: 'Nothing to release',
      missed: 'Chores, docs and an empty list mean no release. Return null rather than the current version.',
      tests: [
        { args: ['1.4.2', ['chore: bump deps', 'docs: update README', 'ci: cache bun install']], expected: null },
        { args: ['1.4.2', []], expected: null },
      ],
    },
    {
      id: 'pre-1-0',
      label: 'Packages on 0.x',
      missed: 'On 0.x a breaking change only bumps the minor, while feat and fix behave as usual.',
      tests: [
        { args: ['0.3.1', ['feat!: rewrite the API']], expected: '0.4.0' },
        { args: ['0.3.1', ['fix: x\n\nBREAKING CHANGE: y']], expected: '0.4.0' },
        { args: ['0.3.1', ['feat: add search']], expected: '0.4.0' },
        { args: ['0.3.1', ['fix: off by one']], expected: '0.3.2' },
      ],
    },
    {
      id: 'invalid-version',
      label: 'Invalid tags',
      missed: 'A tag must be exactly MAJOR.MINOR.PATCH. Partial versions, leading zeros, junk and a missing tag all return null.',
      tests: [
        { args: ['1.4', ['feat: x']], expected: null },
        { args: ['latest', ['feat: x']], expected: null },
        { args: ['01.4.2', ['feat: x']], expected: null },
        { args: [null, ['feat: x']], expected: null },
      ],
    },
  ],
}

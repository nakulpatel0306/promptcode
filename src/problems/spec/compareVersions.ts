import type { SpecProblem } from '../types'

export const compareVersions: SpecProblem = {
  id: 'compare-versions',
  kind: 'spec',
  title: 'Compare versions',
  difficulty: 'Hard',
  tags: ['Semver', 'Parsing'],
  summary: 'Order two semantic versions, pre-release tags and all.',
  brief: `Hey, the "update available" banner needs \`compareVersions(a, b)\`. Return \`-1\` if \`a\` is older than \`b\`, \`1\` if it's newer, and \`0\` if they're the same version.

Our versions follow semver, like \`1.4.2\` or \`2.0.0-beta.1\`, and a pre-release comes before the real release. Some of the strings come straight from our git tags.

If either one isn't a valid version, return \`null\` and we just won't show the banner.

— Marcus, Platform`,
  fnName: 'compareVersions',
  turnLimit: 10,
  examples: [
    { args: ['1.2.3', '1.2.4'], expected: -1 },
    { args: ['2.0.0', '1.9.9'], expected: 1 },
    { args: ['2.0.0-beta', '2.0.0'], expected: -1 },
  ],
  categories: [
    {
      id: 'basic',
      label: 'Basic comparisons',
      missed: 'The core comparison from the brief doesn\'t work. Compare major, then minor, then patch, and put pre-releases before the release.',
      tests: [
        { args: ['1.2.3', '1.2.4'], expected: -1 },
        { args: ['2.0.0', '1.9.9'], expected: 1 },
        { args: ['2.0.0-beta', '2.0.0'], expected: -1 },
        { args: ['1.2.3', '1.2.3'], expected: 0 },
      ],
    },
    {
      id: 'multi-digit',
      label: 'Multi-digit numbers',
      missed: 'Version parts are numbers, not text: 1.10.0 is newer than 1.9.0. Say each part compares numerically.',
      tests: [
        { args: ['1.10.0', '1.9.0'], expected: 1 },
        { args: ['1.2.9', '1.2.10'], expected: -1 },
      ],
    },
    {
      id: 'prerelease-order',
      label: 'Ordering pre-releases',
      missed: 'Two pre-releases of the same version compare by their tags: alpha before beta before rc.',
      tests: [
        { args: ['1.0.0-alpha', '1.0.0-beta'], expected: -1 },
        { args: ['1.0.0-rc.1', '1.0.0-beta.2'], expected: 1 },
        { args: ['1.0.0-beta.1', '1.0.0-beta.1'], expected: 0 },
      ],
    },
    {
      id: 'prerelease-numeric',
      label: 'Numbers inside pre-release tags',
      missed: 'beta.10 is newer than beta.2. Semver splits tags on dots and compares numeric parts as numbers.',
      tests: [
        { args: ['1.0.0-beta.2', '1.0.0-beta.10'], expected: -1 },
        { args: ['1.0.0-rc.11', '1.0.0-rc.9'], expected: 1 },
      ],
    },
    {
      id: 'prerelease-length',
      label: 'Longer pre-release tags',
      missed: 'When one tag is a prefix of the other, the shorter one comes first: alpha before alpha.1. Point the AI at the semver precedence rules.',
      tests: [
        { args: ['1.0.0-alpha', '1.0.0-alpha.1'], expected: -1 },
        { args: ['1.0.0-alpha.1.1', '1.0.0-alpha.1'], expected: 1 },
      ],
    },
    {
      id: 'numeric-vs-text',
      label: 'Numeric vs text identifiers',
      missed: 'In semver a numeric identifier always sorts before a text one, so alpha.1 comes before alpha.beta.',
      tests: [
        { args: ['1.0.0-alpha.1', '1.0.0-alpha.beta'], expected: -1 },
        { args: ['1.0.0-rc.x', '1.0.0-rc.100'], expected: 1 },
      ],
    },
    {
      id: 'hyphenated-tag',
      label: 'Hyphens inside the tag',
      missed: 'Only the first hyphen starts the pre-release tag; "rc-2" is a single identifier. Splitting on every hyphen loses part of it.',
      tests: [
        { args: ['1.0.0-rc-2', '1.0.0-rc-1'], expected: 1 },
        { args: ['1.0.0-pre-release.2', '1.0.0-pre-release.1'], expected: 1 },
      ],
    },
    {
      id: 'v-prefix',
      label: 'Git tags with a "v"',
      missed: 'Git tags are usually written v1.2.3. Say a leading "v" is allowed and ignored.',
      tests: [
        { args: ['v1.2.3', '1.2.3'], expected: 0 },
        { args: ['v2.0.0', '1.9.9'], expected: 1 },
        { args: ['v1.2.3', 'v1.2.4'], expected: -1 },
      ],
    },
    {
      id: 'build-metadata',
      label: 'Build metadata',
      missed: 'Anything after a "+" is build metadata, which semver says to ignore when comparing. Strip it before comparing.',
      tests: [
        { args: ['1.0.0+build.5', '1.0.0'], expected: 0 },
        { args: ['1.0.1+build.5', '1.0.0'], expected: 1 },
        { args: ['1.0.0-beta+exp.sha.5114f85', '1.0.0-beta'], expected: 0 },
      ],
    },
    {
      id: 'invalid',
      label: 'Invalid versions',
      missed: 'Garbage should be null, not silently compared as 0. Say both strings must be fully valid semver.',
      tests: [
        { args: ['abc', '1.0.0'], expected: null },
        { args: ['1.x.0', '1.0.0'], expected: null },
        { args: ['', '1.0.0'], expected: null },
        { args: ['1.0.0', '1.0.0-'], expected: null },
      ],
    },
    {
      id: 'partial',
      label: 'Partial versions',
      missed: 'Semver always has three parts, so "1.2" isn\'t valid. Say partial versions return null rather than being padded.',
      tests: [
        { args: ['1.2', '1.2.0'], expected: null },
        { args: ['1', '2.0.0'], expected: null },
      ],
    },
    {
      id: 'non-string',
      label: 'Non-string input',
      missed: 'A missing tag arrives as null or undefined. It should return null, not throw.',
      tests: [
        { args: [null, '1.0.0'], expected: null },
        { args: ['1.0.0', undefined], expected: null },
        { args: [1, '1.0.0'], expected: null },
      ],
    },
  ],
}

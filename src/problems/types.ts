export type TestCase = {
  args: unknown[]
  expected: unknown
}

export type Category = {
  id: string
  label: string
  // Shown after submit when the category fails: what the user should have told the AI.
  missed: string
  tests: TestCase[]
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type Kind = 'spec' | 'fix' | 'repo' | 'config' | 'review' | 'design'

type Base = {
  id: string
  title: string
  difficulty: Difficulty
  tags: string[]
  // One line for the problem list.
  summary: string
  // Markdown-ish: paragraphs, `inline code` and fenced blocks.
  brief: string
}

// Tested problems: the user directs the AI, then hidden tests run against the result.
type Tested = Base & {
  fnName: string
  turnLimit: number
  examples: TestCase[]
  categories: Category[]
}

export type SpecProblem = Tested & { kind: 'spec' }

export type FixProblem = Tested & {
  kind: 'fix'
  // The buggy implementation the user starts from. Declares fnName as a plain function.
  starterCode: string
}

export type RepoProblem = Tested & {
  kind: 'repo'
  // CommonJS-style modules: each file uses require('./other.js') and module.exports.
  files: Record<string, string>
  // fnName is read from this module's exports.
  entry: string
}

export type PlantedBug = {
  // 1-indexed, inclusive. Flagging any line in the range counts as finding the bug.
  lines: [number, number]
  title: string
  explanation: string
}

export type ReviewProblem = Base & {
  kind: 'review'
  code: string
  bugs: PlantedBug[]
}

export type RubricItem = {
  id: string
  label: string
  // What a strong answer covers; given to the grading model, shown to the user afterwards.
  lookFor: string
}

export type DesignProblem = Base & {
  kind: 'design'
  rubric: RubricItem[]
}

export type ConfigFormat = 'yaml' | 'gitignore' | 'dockerfile' | 'text'

export type DockerInstruction = { op: string; args: string; line: number }

// What a config check receives: the raw file plus the parse that matches the problem's format.
export type ConfigArtifact = {
  raw: string
  doc?: unknown
  ignores?: (path: string) => boolean
  instructions?: DockerInstruction[]
}

export type ConfigCheck = {
  id: string
  label: string
  missed: string
  // Required checks gate the score, like a tested problem's examples: fail one and the attempt scores 0.
  required?: boolean
  check: (artifact: ConfigArtifact) => boolean
}

// Config problems: the user directs the AI to write a file (a workflow, .gitignore, Dockerfile, commit message)
// and checks run against the parsed result.
export type ConfigProblem = Base & {
  kind: 'config'
  format: ConfigFormat
  fileName: string
  turnLimit: number
  // An existing file to change, for "fix this workflow" style problems.
  starter?: string
  categories: ConfigCheck[]
}

export type Problem = SpecProblem | FixProblem | RepoProblem | ConfigProblem | ReviewProblem | DesignProblem

// Problems worked through a chat with the AI and graded per category.
export type ChatProblem = TestedProblem | ConfigProblem

export type TestedProblem = SpecProblem | FixProblem | RepoProblem

export const KIND_LABELS: Record<Kind, string> = {
  spec: 'Spec it',
  fix: 'Fix it',
  repo: 'Repo',
  config: 'Config it',
  review: 'Review it',
  design: 'Design it',
}

export const isTested = (p: Problem): p is TestedProblem => p.kind === 'spec' || p.kind === 'fix' || p.kind === 'repo'

export const isChat = (p: Problem): p is ChatProblem => isTested(p) || p.kind === 'config'

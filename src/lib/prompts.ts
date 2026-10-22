import type { ChatProblem, DesignProblem } from '../problems/types'
import type { ChatMessage } from './providers'

export type Mode = 'drill' | 'interview'
export type Assist = 'full' | 'light'

const codeBlock = (code: string) => '```javascript\n' + code.trim() + '\n```'

const fileBlocks = (files: Record<string, string>) =>
  Object.entries(files)
    .map(([path, code]) => '```js ' + path + '\n' + code.trim() + '\n```')
    .join('\n\n')

const FORMAT_NAMES = { yaml: 'YAML', gitignore: '.gitignore', dockerfile: 'Dockerfile', text: 'plain text' }

function taskContext(problem: ChatProblem): string {
  if (problem.kind === 'config') {
    const starting = problem.starter ? ` Here is the current file:\n\n\`\`\`\n${problem.starter.trim()}\n\`\`\`` : ''
    return `The developer is directing you to write \`${problem.fileName}\` (${FORMAT_NAMES[problem.format]}).${starting}`
  }
  if (problem.kind === 'fix') {
    return `The developer is fixing a bug in this existing function \`${problem.fnName}\`:\n\n${codeBlock(problem.starterCode)}`
  }
  if (problem.kind === 'repo') {
    return `The developer is working in this small CommonJS codebase. Files use require('./x.js') and module.exports. Tests call \`${problem.fnName}\` exported from ${problem.entry}.\n\n${fileBlocks(problem.files)}`
  }
  return `The developer is directing you to implement a JavaScript function named \`${problem.fnName}\`.`
}

function outputRules(problem: ChatProblem): string {
  if (problem.kind === 'config') {
    return `Whenever you write or change the file, output the complete \`${problem.fileName}\` in a single fenced code block, nothing else in the block. Include only what the developer asked for: no extra jobs, steps, settings, comments or best-practice additions they did not request.`
  }
  if (problem.kind === 'repo') {
    return 'Whenever you change code, output every changed file in full, each in its own fenced block whose info line is `js <path>` (for example ```js cart.js). Plain JavaScript only, CommonJS modules, no new dependencies.'
  }
  return `Whenever you write or change code, include the complete function \`${problem.fnName}\` in a single \`\`\`javascript block. Plain JavaScript only: no TypeScript, imports, exports, or external libraries.`
}

export function assistantPrompt(problem: ChatProblem, mode: Mode, assist: Assist): string {
  const intro =
    mode === 'drill'
      ? 'You are the AI coding assistant in a practice drill.'
      : 'You are the AI coding assistant available to a candidate during a technical interview that allows AI tools.'

  const scope =
    problem.kind === 'fix' || (problem.kind === 'config' && problem.starter)
      ? 'Change what the developer asks for. Keep all other behavior exactly as it is unless they ask you to change it.'
      : "Implement what the developer asks for. Do not add handling for cases they haven't mentioned; their job is to think of those, so if something is unspecified, pick the simplest behavior."

  const light =
    'You are in light-assist mode: answer questions, explain errors and concepts, and point at documentation-level details. You may show snippets of at most 5 lines. Never write the whole solution or a complete function, even if asked; say that light assist does not allow it.'

  const editing =
    mode === 'interview'
      ? '\n\nThe candidate can also edit the code directly. When their message starts with a [Current code] section, treat that as the latest version.'
      : ''

  return `${intro} ${taskContext(problem)}

${assist === 'light' ? light : `${scope}\n\n${outputRules(problem)}`}${editing}

Keep explanations short.`
}

// In interviews the candidate edits code too, so the AI is shown the current version alongside their message.
export function withCurrentCode(message: string, code: string | Record<string, string>): string {
  const rendered = typeof code === 'string' ? codeBlock(code) : fileBlocks(code)
  return `[Current code]\n${rendered}\n\n[Message]\n${message}`
}

export const FLUENCY_TAGS = ['requirements', 'edge-case', 'constraint', 'example', 'clarifying', 'verification', 'debugging', 'vague', 'delegating', 'redundant'] as const

export type FluencyTag = (typeof FLUENCY_TAGS)[number]

export const PROMPT_DIMENSIONS = [
  { id: 'clarity', label: 'Clarity', lookFor: 'Unambiguous wording; the AI never had to guess what was meant.' },
  { id: 'completeness', label: 'Completeness', lookFor: 'Covered the requirements and edge cases the hidden tests check, before the AI got them wrong.' },
  { id: 'precision', label: 'Precision', lookFor: 'Exact rules, values and examples instead of adjectives like "properly" or "robust".' },
  { id: 'verification', label: 'Verification', lookFor: 'Checked the AI output (asked it to walk through cases, questioned suspicious code) rather than accepting it.' },
  { id: 'efficiency', label: 'Efficiency', lookFor: 'Front-loaded the spec; few messages, no repetition or back-and-forth that a better first message would have avoided.' },
] as const

export type FluencyReport = {
  dimensions: { id: string; score: 1 | 2 | 3 | 4 | 5; note: string }[]
  messages: { index: number; tags: FluencyTag[]; issue: string; rewrite: string }[]
  optimalPrompt: string
  takeaways: string[]
}

const transcriptText = (messages: ChatMessage[]) =>
  messages
    .map((m, i) => `${m.role === 'user' ? `[#${i}] DEVELOPER` : 'AI'}:\n${m.content}`)
    .join('\n\n---\n\n')

export const GRADER_SYSTEM =
  'You are a strict, fair senior engineer grading practice exercises. Base every judgment on evidence in the material given. Respond with JSON only, inside a ```json block.'

export function fluencyPrompt(problem: ChatProblem, messages: ChatMessage[], missed: string[], testScore: number): string {
  const categories = problem.categories
    .map((c) => `- ${c.label} [${missed.includes(c.id) ? 'FAILED' : 'passed'}]: ${c.missed}`)
    .join('\n')
  const used = messages.filter((m) => m.role === 'user').length

  return `A developer practiced directing an AI coding assistant. They may not write code; they must specify the work in words. Grade their prompting strictly.

Task brief:
${problem.brief}

The hidden test categories (the developer could not see these) and whether the final code passed them:
${categories}

Hidden test score: ${testScore}%. Messages used: ${used} of ${problem.turnLimit}.

Transcript (developer messages are numbered):

${transcriptText(messages)}

Grade strictly. Calibration: most first attempts land at 2-3 per dimension. A 5 means a senior engineer could not meaningfully improve it. Completeness above 3 requires naming most of the categories above before the AI got them wrong; a FAILED category the developer never mentioned caps completeness at 3. Vague words ("properly", "handle edge cases", "make it work") cap clarity and precision at 3.

Dimensions (score 1-5 each, one-sentence note citing message numbers):
${PROMPT_DIMENSIONS.map((d) => `- ${d.id}: ${d.lookFor}`).join('\n')}

For EVERY developer message: 1-3 tags from [${FLUENCY_TAGS.join(', ')}], the single biggest issue in one sentence (or "None" if it was strong), and a rewrite: the stronger version of that same message, in plain words, no code, as the developer should have sent it at that point in the conversation.

Then write optimalPrompt: the ideal FIRST message for this task, as the developer would type it. Plain words, no code, no code fences. It must cover every hidden category above (without mentioning tests), state the function signature and return shape, give 2-3 concrete input/output examples, and say what to do with invalid input. Use short lines or "- " bullets. Aim for 80-180 words.

Finally up to 3 takeaways: the habits that would most raise this developer's score next time, each one sentence and specific.

Return JSON:
{"dimensions":[{"id":"clarity","score":3,"note":"..."}],"messages":[{"index":0,"tags":["requirements"],"issue":"...","rewrite":"..."}],"optimalPrompt":"...","takeaways":["..."]}`
}

// Half the prompt score is what the AI's code actually did; half is the judged craft. Vague prompts that
// happen to pass, or polished prompts that miss cases, both land in the middle.
export function promptScore(report: FluencyReport, testScore: number): number {
  const scores = PROMPT_DIMENSIONS.map((d) => {
    const raw = Number(report.dimensions.find((x) => x.id === d.id)?.score ?? 1)
    return Math.min(5, Math.max(1, Number.isFinite(raw) ? raw : 1))
  })
  const judged = ((scores.reduce((a, b) => a + b, 0) / scores.length - 1) / 4) * 100
  return Math.round(judged * 0.5 + testScore * 0.5)
}

export function promptGrade(score: number): string {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 65) return 'C'
  if (score >= 50) return 'D'
  return 'F'
}

export type DesignGrade = {
  items: { id: string; score: 0 | 1 | 2; evidence: string; suggestion: string }[]
  summary: string
}

// Models occasionally invent rubric ids or out-of-range scores; only known items count, clamped to 0-2.
export function designScore(problem: DesignProblem, grade: DesignGrade): number {
  const total = problem.rubric.reduce((sum, r) => {
    const score = Number(grade.items.find((i) => i.id === r.id)?.score ?? 0)
    return sum + Math.min(2, Math.max(0, Number.isFinite(score) ? score : 0))
  }, 0)
  return Math.round((total / (problem.rubric.length * 2)) * 100)
}

export function designPrompt(problem: DesignProblem, answer: string): string {
  return `Grade this system design answer.

Problem:
${problem.brief}

Rubric (score each item 0 = missing, 1 = partial, 2 = solid):
${problem.rubric.map((r) => `- ${r.id} (${r.label}): ${r.lookFor}`).join('\n')}

Answer:
"""
${answer}
"""

Be strict: a passing mention without specifics is a 1. For each item give a short quote or paraphrase as evidence ("not addressed" if missing) and one concrete suggestion.

Return JSON: {"items":[{"id":"...","score":0,"evidence":"...","suggestion":"..."}],"summary":"two sentences"}`
}

export type InterviewQuestions = { questions: string[] }

export function followUpPrompt(problem: ChatProblem, messages: ChatMessage[], finalCode: string, testSummary: string): string {
  return `You are interviewing a candidate who just finished an AI-assisted coding task.

Task:
${problem.brief}

Their conversation with the AI assistant:

${transcriptText(messages)}

Final code:
${finalCode}

Hidden test results: ${testSummary}

Ask exactly 3 follow-up questions a good interviewer would ask, the way HackerRank and Meta AI-enabled rounds do: probe one decision they made, one thing the AI produced that they should have verified, and one edge case or extension. Questions must be specific to this transcript and code, one or two sentences each.

Return JSON: {"questions":["...","...","..."]}`
}

export const INTERVIEW_DIMENSIONS = [
  { id: 'framing', label: 'Problem framing', lookFor: 'Clarified requirements and constraints before or while prompting.' },
  { id: 'steering', label: 'Steering the AI', lookFor: 'Gave the AI precise, incremental instructions and corrected it when it went wrong.' },
  { id: 'verification', label: 'Verification', lookFor: 'Checked the AI output: tested it, read it, caught mistakes instead of accepting code verbatim.' },
  { id: 'communication', label: 'Communication', lookFor: 'Follow-up answers were clear, correct and showed understanding of the code.' },
] as const

export type InterviewEvaluation = {
  scores: { id: string; score: 1 | 2 | 3 | 4; reason: string }[]
  verdict: 'Strong hire' | 'Hire' | 'Lean no hire' | 'No hire'
  summary: string
}

export function evaluationPrompt(
  problem: ChatProblem,
  messages: ChatMessage[],
  finalCode: string,
  testSummary: string,
  qa: { question: string; answer: string }[],
  minutesUsed: number,
): string {
  return `Evaluate a candidate's AI-assisted coding interview.

Task:
${problem.brief}

Conversation with the AI assistant:

${transcriptText(messages)}

Final code:
${finalCode}

Hidden test results: ${testSummary}
Time used: ${minutesUsed} minutes.

Follow-up Q&A:
${qa.map((x, i) => `Q${i + 1}: ${x.question}\nA${i + 1}: ${x.answer || '(no answer)'}`).join('\n\n')}

Score each dimension 1 (weak) to 4 (strong) with a one-sentence reason grounded in evidence:
${INTERVIEW_DIMENSIONS.map((d) => `- ${d.id} (${d.label}): ${d.lookFor}`).join('\n')}

Then give an overall verdict (one of "Strong hire", "Hire", "Lean no hire", "No hire") weighing test results heavily, and a two-sentence summary.

Return JSON: {"scores":[{"id":"framing","score":3,"reason":"..."}],"verdict":"Hire","summary":"..."}`
}

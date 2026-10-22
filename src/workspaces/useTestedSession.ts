import { useState } from 'react'
import { parseArtifact, runChecks } from '../lib/config'
import type { Source } from '../lib/grader.worker'
import type { TestResult } from '../lib/grader'
import { extractFileBlocks, extractLastCodeBlock } from '../lib/messages'
import { assistantPrompt, withCurrentCode, type Assist, type Mode } from '../lib/prompts'
import { describeError, sendChat, type ChatMessage } from '../lib/providers'
import { gradeInWorker } from '../lib/runner'
import { useSettings } from '../lib/settings'
import type { ChatProblem, ConfigProblem, TestedProblem } from '../problems/types'

// Spec and fix problems hold a single function under this name; repos use their real file paths.
export const SOLUTION_FILE = 'solution.js'

function initialFiles(problem: ChatProblem): Record<string, string> {
  if (problem.kind === 'repo') return { ...problem.files }
  if (problem.kind === 'fix') return { [SOLUTION_FILE]: problem.starterCode }
  if (problem.kind === 'config') return problem.starter ? { [problem.fileName]: problem.starter } : {}
  return {}
}

const mainFile = (problem: ChatProblem) => (problem.kind === 'config' ? problem.fileName : SOLUTION_FILE)

export function sourceFor(problem: TestedProblem, files: Record<string, string>): Source {
  return problem.kind === 'repo' ? { files, entry: problem.entry } : { code: files[SOLUTION_FILE] ?? '' }
}

export function codeForPrompt(problem: ChatProblem, files: Record<string, string>): string {
  return problem.kind === 'repo'
    ? Object.entries(files)
        .map(([path, code]) => `// ${path}\n${code}`)
        .join('\n\n')
    : (files[mainFile(problem)] ?? '(no code)')
}

export type Submission = { results: TestResult[][]; missed: string[]; score: number; examplesFailed: number }

// Edge cases only count once the brief's own examples work; otherwise a function that returns null
// for everything would collect every "invalid input" test.
export function scoreResults(problem: ChatProblem, examples: TestResult[], results: TestResult[][]): Submission {
  const all = results.flat()
  const examplesFailed = examples.filter((r) => !r.passed).length
  return {
    results,
    examplesFailed,
    missed: problem.categories.filter((_, i) => results[i].some((r) => !r.passed)).map((c) => c.id),
    score: examplesFailed ? 0 : Math.round((all.filter((r) => r.passed).length / all.length) * 100),
  }
}

// Config checks run in the page: they parse the file (never execute it) and run our own predicates.
// Each check becomes one pseudo-test so reports treat both kinds the same way.
export function gradeConfig(problem: ConfigProblem, raw: string): Submission {
  let passed: boolean[]
  try {
    const results = runChecks(problem, raw)
    passed = results.map((r) => r.passed)
  } catch {
    passed = problem.categories.map(() => false)
  }
  const results = passed.map((ok) => [{ args: [], expected: true, actual: ok, passed: ok }])
  const required = problem.categories.map((c, i) => ({ ...results[i][0], passed: !c.required || passed[i] }))
  return scoreResults(problem, required, results)
}

export function useTestedSession(problem: ChatProblem, mode: Mode, assist: Assist) {
  const settings = useSettings()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  // What the AI actually received; differs from `messages` when interview edits are attached.
  const [sent, setSent] = useState<ChatMessage[]>([])
  const [tokens, setTokens] = useState(0)
  const [files, setFiles] = useState(() => initialFiles(problem))
  const [editedSinceSend, setEditedSinceSend] = useState(false)
  const [sending, setSending] = useState(false)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exampleResults, setExampleResults] = useState<TestResult[] | null>(null)
  // Config problems have no runnable examples; "check syntax" reports whether the file parses instead.
  const [syntax, setSyntax] = useState<{ ok: boolean; text: string } | null>(null)
  const [submission, setSubmission] = useState<Submission | null>(null)

  const hasCode = Object.values(files).some((c) => c.trim())
  const turnsUsed = messages.filter((m) => m.role === 'user').length

  function applyReply(text: string) {
    // Light assist only returns short snippets; those must never replace the candidate's own code.
    if (assist === 'light') return false
    if (problem.kind === 'repo') {
      const changed = extractFileBlocks(text)
      if (Object.keys(changed).length) setFiles((f) => ({ ...f, ...changed }))
      return Object.keys(changed).length > 0
    }
    const code = extractLastCodeBlock(text)
    if (code) setFiles({ [mainFile(problem)]: code + (problem.kind === 'config' ? '\n' : '') })
    return code !== null
  }

  async function send(text: string): Promise<boolean> {
    const shown: ChatMessage[] = [...messages, { role: 'user', content: text }]
    const content = mode === 'interview' && editedSinceSend ? withCurrentCode(text, problem.kind === 'repo' ? files : (files[mainFile(problem)] ?? '')) : text
    const history: ChatMessage[] = [...sent, { role: 'user', content }]
    setMessages(shown)
    setSending(true)
    setError(null)
    try {
      const reply = await sendChat(settings, assistantPrompt(problem, mode, assist), history)
      setMessages([...shown, { role: 'assistant', content: reply.text }])
      setSent([...history, { role: 'assistant', content: reply.text }])
      setTokens((t) => t + reply.inputTokens + reply.outputTokens)
      setEditedSinceSend(false)
      if (applyReply(reply.text)) {
        setExampleResults(null)
        setSyntax(null)
      }
      return true
    } catch (err) {
      // A failed call shouldn't cost the user a turn.
      setMessages(messages)
      setError(describeError(err, settings))
      return false
    } finally {
      setSending(false)
    }
  }

  function editFile(path: string, code: string) {
    setFiles((f) => ({ ...f, [path]: code }))
    setEditedSinceSend(true)
    setExampleResults(null)
    setSyntax(null)
  }

  async function grade(problem: TestedProblem, groups: TestedProblem['examples'][]) {
    setRunning(true)
    setError(null)
    try {
      return await gradeInWorker(sourceFor(problem, files), problem.fnName, groups)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      return null
    } finally {
      setRunning(false)
    }
  }

  async function runExamples() {
    if (problem.kind === 'config') {
      try {
        const artifact = parseArtifact(problem, files[problem.fileName] ?? '')
        const detail = artifact.instructions ? `${artifact.instructions.length} instructions` : `${(artifact.raw.match(/\S.*$/gm) ?? []).length} lines`
        setSyntax({ ok: true, text: `${problem.fileName} parses (${detail}).` })
      } catch (err) {
        setSyntax({ ok: false, text: err instanceof Error ? err.message : String(err) })
      }
      return
    }
    const results = await grade(problem, [problem.examples])
    if (results) setExampleResults(results[0])
  }

  // Returns the submission so callers (the interview flow) can continue without waiting for a re-render.
  async function submit(): Promise<Submission | null> {
    if (problem.kind === 'config') {
      const scored = gradeConfig(problem, files[problem.fileName] ?? '')
      setSubmission(scored)
      return scored
    }
    const results = await grade(problem, [problem.examples, ...problem.categories.map((c) => c.tests)])
    if (!results) return null
    const [examples, ...categories] = results
    const scored = scoreResults(problem, examples, categories)
    setSubmission(scored)
    return scored
  }

  function reset() {
    setMessages([])
    setSent([])
    setTokens(0)
    setFiles(initialFiles(problem))
    setEditedSinceSend(false)
    setError(null)
    setExampleResults(null)
    setSyntax(null)
    setSubmission(null)
  }

  return {
    messages,
    tokens,
    files,
    hasCode,
    turnsUsed,
    sending,
    running,
    error,
    exampleResults,
    syntax,
    submission,
    send,
    editFile,
    runExamples,
    submit,
    reset,
    addTokens: (n: number) => setTokens((t) => t + n),
  }
}

export type TestedSession = ReturnType<typeof useTestedSession>

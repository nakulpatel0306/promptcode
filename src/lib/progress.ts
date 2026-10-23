import { useSyncExternalStore } from 'react'
import { KIND_LABELS, type Kind } from '../problems/types'

export type Attempt = {
  problemId: string
  kind: Kind
  mode: 'drill' | 'interview'
  at: number
  // 0-100
  score: number
  turns?: number
  tokens?: number
  // Category or rubric item ids the user missed, for the "most missed" stats.
  missed: string[]
  verdict?: string
  // Company format the mock interview was set up for, if any.
  company?: string
  // Set later, if the user asks for a prompt review of this attempt.
  promptScore?: number
}

const STORAGE_KEY = 'promptcode.progress'
const listeners = new Set<() => void>()
let attempts: Attempt[] = read()

// Progress lives only in this browser, so storage failures degrade to an in-memory session.
function read(): Attempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function write(next: Attempt[]) {
  attempts = next
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Kept in memory for this session.
  }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useAttempts(): Attempt[] {
  return useSyncExternalStore(subscribe, () => attempts)
}

export function recordAttempt(attempt: Attempt) {
  write([...attempts, attempt])
}

export function annotateAttempt(problemId: string, at: number, patch: Partial<Attempt>) {
  write(attempts.map((a) => (a.problemId === problemId && a.at === at ? { ...a, ...patch } : a)))
}

export const isSolved = (a: Attempt) => (a.kind === 'design' ? a.score >= 80 : a.score === 100)

export type ProblemStatus = 'solved' | 'attempted' | 'new'

export function problemStatus(all: Attempt[], problemId: string): { status: ProblemStatus; best: number | null } {
  const mine = all.filter((a) => a.problemId === problemId)
  if (!mine.length) return { status: 'new', best: null }
  return { status: mine.some(isSolved) ? 'solved' : 'attempted', best: Math.max(...mine.map((a) => a.score)) }
}

const dayKey = (t: number) => new Date(t).toLocaleDateString('en-CA')

export function streak(all: Attempt[], now = Date.now()): number {
  const days = new Set(all.map((a) => dayKey(a.at)))
  const DAY = 86_400_000
  // Not having practiced yet today doesn't break the streak until the day is over.
  let cursor = days.has(dayKey(now)) ? now : now - DAY
  let count = 0
  while (days.has(dayKey(cursor))) {
    count++
    cursor -= DAY
  }
  return count
}

export function exportProgress(): string {
  return JSON.stringify({ app: 'promptcode', version: 1, attempts }, null, 2)
}

// Imported entries get persisted and the progress page reads every field, so one
// hand-edited or truncated attempt would otherwise break that page on every load.
function isAttempt(a: unknown): a is Attempt {
  if (!a || typeof a !== 'object') return false
  const x = a as Record<string, unknown>
  return (
    typeof x.problemId === 'string' &&
    typeof x.kind === 'string' &&
    Object.hasOwn(KIND_LABELS, x.kind) &&
    (x.mode === 'drill' || x.mode === 'interview') &&
    Number.isFinite(x.at) &&
    Number.isFinite(x.score) &&
    Array.isArray(x.missed) &&
    x.missed.every((m) => typeof m === 'string')
  )
}

export function importProgress(json: string): number {
  let data: { app?: string; attempts?: unknown[] }
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error("That file isn't valid JSON.")
  }
  if (data?.app !== 'promptcode' || !Array.isArray(data.attempts)) throw new Error("That file isn't a PromptCode export.")
  const seen = new Set(attempts.map((a) => `${a.problemId}:${a.at}`))
  const fresh: Attempt[] = []
  for (const a of data.attempts.filter(isAttempt)) {
    const key = `${a.problemId}:${a.at}`
    if (seen.has(key)) continue
    seen.add(key)
    fresh.push(a)
  }
  write([...attempts, ...fresh].sort((a, b) => a.at - b.at))
  return fresh.length
}

export function resetProgress() {
  write([])
}

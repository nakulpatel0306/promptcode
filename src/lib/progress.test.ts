import { beforeEach, describe, expect, test } from 'bun:test'
import { exportProgress, importProgress, resetProgress, type Attempt } from './progress'

const attempt = (problemId: string, at: number): Attempt => ({ problemId, kind: 'spec', mode: 'drill', at, score: 100, missed: [] })
const file = (attempts: unknown[]) => JSON.stringify({ app: 'promptcode', version: 1, attempts })
const stored = () => (JSON.parse(exportProgress()) as { attempts: Attempt[] }).attempts

describe('importProgress', () => {
  beforeEach(resetProgress)

  test('round-trips an export and skips attempts already saved', () => {
    expect(importProgress(file([attempt('a', 2), attempt('b', 1)]))).toBe(2)
    const backup = exportProgress()
    expect(importProgress(backup)).toBe(0)
    expect(stored().map((a) => a.problemId)).toEqual(['b', 'a'])
  })

  test('counts a duplicate inside the same file once', () => {
    expect(importProgress(file([attempt('a', 1), attempt('a', 1)]))).toBe(1)
    expect(stored()).toHaveLength(1)
  })

  test('drops malformed attempts instead of persisting them', () => {
    const { missed: _, ...noMissed } = attempt('c', 3)
    const added = importProgress(file([attempt('a', 1), { problemId: 'b', at: 2 }, noMissed, { ...attempt('d', 4), kind: 'quiz' }, null]))
    expect(added).toBe(1)
    expect(stored().map((a) => a.problemId)).toEqual(['a'])
  })

  test('rejects files that are not JSON or not an export', () => {
    expect(() => importProgress('not json')).toThrow("That file isn't valid JSON.")
    expect(() => importProgress('null')).toThrow("That file isn't a PromptCode export.")
    expect(() => importProgress(JSON.stringify({ attempts: [] }))).toThrow("That file isn't a PromptCode export.")
  })
})

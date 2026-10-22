import type { TestCase } from '../problems/types'
import { loadFunction, loadModules, runTests } from './grader'

export type Source = { code: string } | { files: Record<string, string>; entry: string }

export type GradeRequest = { source: Source; fnName: string; groups: TestCase[][] }

self.onmessage = (e: MessageEvent<GradeRequest>) => {
  const { source, fnName, groups } = e.data
  try {
    const fn = 'code' in source ? loadFunction(source.code, fnName) : loadModules(source.files, source.entry, fnName)
    self.postMessage({ ok: true, groups: groups.map((tests) => runTests(fn, tests)) })
  } catch (err) {
    self.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) })
  }
}

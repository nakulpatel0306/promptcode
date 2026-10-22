import type { TestCase } from '../problems/types'
import type { TestResult } from './grader'
import type { GradeRequest, Source } from './grader.worker'

const TIMEOUT_MS = 3000

// Generated code is untrusted and may loop forever, so it runs in a worker we can kill.
export function gradeInWorker(source: Source, fnName: string, groups: TestCase[][]): Promise<TestResult[][]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./grader.worker.ts', import.meta.url), { type: 'module' })
    const timer = setTimeout(() => {
      worker.terminate()
      reject(new Error(`Tests timed out after ${TIMEOUT_MS / 1000}s. The code probably has an infinite loop.`))
    }, TIMEOUT_MS)

    worker.onmessage = (e: MessageEvent<{ ok: true; groups: TestResult[][] } | { ok: false; error: string }>) => {
      clearTimeout(timer)
      worker.terminate()
      if (e.data.ok) resolve(e.data.groups)
      else reject(new Error(e.data.error))
    }
    worker.onerror = (e) => {
      clearTimeout(timer)
      worker.terminate()
      reject(new Error(e.message || 'The code failed to load.'))
    }

    const request: GradeRequest = { source, fnName, groups }
    worker.postMessage(request)
  })
}

import type { TestCase } from '../problems/types'

export type TestResult = {
  args: unknown[]
  expected: unknown
  actual?: unknown
  error?: string
  passed: boolean
}

type Fn = (...args: unknown[]) => unknown

const stripExports = (code: string) => code.replace(/^\s*export\s+(default\s+)?/gm, '')

// AI output is meant to be a plain function declaration, but models sometimes add exports anyway.
export function loadFunction(code: string, fnName: string): Fn {
  const fn = new Function(`${stripExports(code)}\nreturn typeof ${fnName} === 'function' ? ${fnName} : undefined;`)()
  if (typeof fn !== 'function') throw new Error(`The code doesn't define a function named ${fnName}.`)
  return fn
}

const normalize = (path: string) => path.replace(/^\.\//, '')

// A minimal CommonJS loader so multi-file repos can require each other without a bundler.
export function loadModules(files: Record<string, string>, entry: string, fnName: string): Fn {
  const cache = new Map<string, { exports: Record<string, unknown> }>()

  function load(path: string): Record<string, unknown> {
    const name = normalize(path.endsWith('.js') ? path : `${path}.js`)
    const cached = cache.get(name)
    if (cached) return cached.exports
    if (!(name in files)) throw new Error(`Cannot find module './${name}'.`)
    const module = { exports: {} as Record<string, unknown> }
    cache.set(name, module)
    new Function('require', 'module', 'exports', files[name])(load, module, module.exports)
    return module.exports
  }

  const fn = load(entry)[fnName]
  if (typeof fn !== 'function') throw new Error(`${entry} doesn't export a function named ${fnName}.`)
  return fn as Fn
}

export function runTests(fn: Fn, tests: TestCase[]): TestResult[] {
  return tests.map(({ args, expected }) => {
    try {
      // Tests may pass objects; give each run a fresh copy so one test can't mutate another's input.
      const actual = fn(...structuredClone(args))
      return { args, expected, actual, passed: deepEqual(actual, expected) }
    } catch (err) {
      return { args, expected, error: err instanceof Error ? err.message : String(err), passed: false }
    }
  })
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
}

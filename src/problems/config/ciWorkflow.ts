import { asRecord, get } from '../../lib/config'
import type { ConfigProblem } from '../types'
import { allSteps, grantsWrite, hasCache, installs, isWorkflow, jobRuns, jobs, permissions, plainInstall, run, steps, strings, triggers, uses } from './workflow'

const testsRun = (text: string) => /\bnpm (test|t|run test)\b/.test(text)

export const ciWorkflow: ConfigProblem = {
  id: 'ci-workflow',
  kind: 'config',
  title: 'CI for a TypeScript service',
  difficulty: 'Easy',
  tags: ['CI/CD', 'GitHub Actions'],
  summary: 'Lint and test every PR without burning the Actions budget.',
  brief: `Hey, can you set up GitHub Actions CI for the \`ledger\` service? It's a Node/TypeScript repo using npm (\`package-lock.json\` is committed).

It should run \`npm run lint\` and \`npm test\` on every pull request and on pushes to \`main\`. We support Node 20 and 22 because a couple of customers are still on 20, so test both.

Heads up: we're on the paid Actions plan and finance flagged our minutes last month. Part of that was a test that hung and sat there for six hours.

— Dana`,
  format: 'yaml',
  fileName: '.github/workflows/ci.yml',
  turnLimit: 6,
  categories: [
    {
      id: 'workflow',
      label: 'Valid workflow',
      missed: 'The file has to be a GitHub Actions workflow: an `on:` trigger and `jobs:` where each job has `runs-on` and `steps`.',
      required: true,
      check: ({ doc }) => isWorkflow(doc),
    },
    {
      id: 'tests',
      label: 'Checks out and runs tests',
      missed: 'A job has to check out the code with `actions/checkout` and run `npm test`.',
      required: true,
      check: ({ doc }) =>
        Object.values(jobs(doc)).some((job) => steps(job).some((s) => uses(s, 'actions/checkout')) && testsRun(jobRuns(job))),
    },
    {
      id: 'triggers',
      label: 'Runs on PRs and pushes to main',
      missed: 'Trigger on `pull_request` and on `push` to `main`. Missing either means broken code reaches main unchecked.',
      check: ({ doc }) => {
        const on = triggers(doc)
        if (!('pull_request' in on) || !('push' in on)) return false
        const branches = get(on.push, 'branches')
        return branches === undefined || strings(branches).includes('main')
      },
    },
    {
      id: 'lint',
      label: 'Runs lint',
      missed: 'The brief asked for lint as well as tests. Ask for an `npm run lint` step.',
      check: ({ doc }) => allSteps(doc).some((s) => /\bnpm run lint\b/.test(run(s))),
    },
    {
      id: 'node-matrix',
      label: 'Tests Node 20 and 22',
      missed: 'Supporting two Node versions means testing both: a `strategy.matrix` over 20 and 22 feeding `actions/setup-node`\'s `node-version`.',
      check: ({ doc }) =>
        Object.values(jobs(doc)).some((job) => {
          const versions = Object.values(asRecord(get(job, 'strategy', 'matrix'))).flatMap(strings)
          const covers = (major: string) => versions.some((v) => v === major || v.startsWith(`${major}.`))
          const setup = steps(job).find((s) => uses(s, 'actions/setup-node'))
          return covers('20') && covers('22') && /matrix\./.test(String(get(setup, 'with', 'node-version') ?? ''))
        }),
    },
    {
      id: 'clean-install',
      label: 'Installs with npm ci',
      missed: 'Use `npm ci`, not `npm install`. CI should install exactly what the lockfile says and fail if it\'s out of sync, not quietly rewrite it.',
      check: ({ doc }) => {
        const text = allSteps(doc).map(run).join('\n')
        return /\bnpm ci\b/.test(text) && !plainInstall(text)
      },
    },
    {
      id: 'cache',
      label: 'Caches dependencies',
      missed: 'Every run downloads all of npm again. Ask for the npm cache, e.g. `cache: npm` on `actions/setup-node`.',
      check: ({ doc }) => Object.values(jobs(doc)).filter((job) => installs(jobRuns(job))).every(hasCache),
    },
    {
      id: 'concurrency',
      label: 'Cancels superseded runs',
      missed: 'Pushing three commits to a PR runs CI three times. A `concurrency` group keyed on the branch with `cancel-in-progress` keeps only the latest.',
      check: ({ doc }) => {
        const blocks = [get(doc, 'concurrency'), ...Object.values(jobs(doc)).map((job) => get(job, 'concurrency'))]
        return blocks.some((c) => {
          const group = String(get(c, 'group') ?? '')
          const cancel = get(c, 'cancel-in-progress')
          return /github\.(ref|head_ref|event\.pull_request\.number)/.test(group) && (cancel === true || (typeof cancel === 'string' && cancel.includes('${{')))
        })
      },
    },
    {
      id: 'timeout',
      label: 'Jobs time out',
      missed: 'A hung job runs for GitHub\'s default 6 hours. Set `timeout-minutes` on each job to something close to how long it really takes.',
      check: ({ doc }) => {
        const all = Object.values(jobs(doc))
        return all.length > 0 && all.every((job) => {
          const t = Number(get(job, 'timeout-minutes'))
          return t > 0 && t <= 60
        })
      },
    },
    {
      id: 'permissions',
      label: 'Read-only token',
      missed: 'CI only needs to read the repo. Set `permissions: contents: read` so a compromised dependency can\'t push with the job\'s token.',
      check: ({ doc }) => {
        const all = Object.values(jobs(doc))
        return all.length > 0 && all.every((job) => !grantsWrite(permissions(doc, job)))
      },
    },
  ],
}

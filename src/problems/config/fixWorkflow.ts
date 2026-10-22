import { asRecord, get } from '../../lib/config'
import type { ConfigProblem } from '../types'
import { allSteps, hasCache, installs, isWorkflow, jobIds, jobRuns, jobs, plainInstall, run, steps, strings, triggers, upstream, uses, type Step } from './workflow'

const deploysStep = (s: Step) => run(s).includes('wrangler deploy') || uses(s, 'cloudflare/wrangler-action')
const isDeploy = (job: unknown) => steps(job).some(deploysStep)
const isTest = (job: unknown) => /\bnpm (test|t|run test)\b/.test(jobRuns(job)) && !isDeploy(job)

export const fixWorkflow: ConfigProblem = {
  id: 'fix-workflow',
  kind: 'config',
  title: 'CI that deploys from PRs',
  difficulty: 'Medium',
  tags: ['CI/CD', 'GitHub Actions', 'Regression'],
  summary: 'Slow pipeline, surprise deploys. Fix the workflow without breaking what works.',
  brief: `Our pipeline has gotten painful. It's slow, and every PR seems to run everything twice. Worse, a couple of times the site got deployed from someone's PR branch, and I'm fairly sure something went live last week while the tests were red.

Production should only ever be what's on \`main\`. The workflow is below; can you sort it out without breaking the parts that work?

— Lena`,
  format: 'yaml',
  fileName: '.github/workflows/ci.yml',
  turnLimit: 8,
  starter: `name: CI

on:
  push:
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
      - run: npm run lint
      - run: npm test

  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm install
      - run: npm run build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
`,
  categories: [
    {
      id: 'workflow',
      label: 'Valid workflow with test and deploy',
      missed: 'The fixed file still needs to be a workflow with a job that runs the tests and a job that runs `wrangler deploy`.',
      required: true,
      check: ({ doc }) => isWorkflow(doc) && jobIds(doc, isTest).length > 0 && jobIds(doc, isDeploy).length > 0,
    },
    {
      id: 'deploy-main-only',
      label: 'Deploys only from main',
      missed: 'The deploy job runs on every event. Gate it with `if: github.ref == \'refs/heads/main\'` (or check `github.event_name == \'push\'` once push is limited to main).',
      check: ({ doc }) => {
        const pushMainOnly = strings(get(triggers(doc).push, 'branches')).join() === 'main'
        return jobIds(doc, isDeploy).every((id) => {
          const cond = String(get(jobs(doc)[id], 'if') ?? '')
          if (/refs\/heads\/main|ref_name\s*==\s*'main'/.test(cond)) return true
          return pushMainOnly && /event_name\s*==\s*'push'|event_name\s*!=\s*'pull_request'/.test(cond)
        })
      },
    },
    {
      id: 'deploy-needs-test',
      label: 'Deploy waits for tests',
      missed: 'Jobs run in parallel by default, so deploy shipped while tests were still failing. Add `needs: test` to the deploy job.',
      check: ({ doc }) => {
        const tests = jobIds(doc, isTest)
        return jobIds(doc, isDeploy).every((id) => tests.some((t) => upstream(doc, id).has(t)))
      },
    },
    {
      id: 'no-double-runs',
      label: 'Push limited to main',
      missed: 'With `push:` unfiltered, every commit to a PR branch triggers both `push` and `pull_request`. Limit `push` to `branches: [main]`.',
      check: ({ doc }) => {
        const push = triggers(doc).push
        const branches = strings(get(push, 'branches'))
        return branches.includes('main') && !branches.some((b) => b === '*' || b === '**')
      },
    },
    {
      id: 'clean-install',
      label: 'Installs with npm ci',
      missed: '`npm install` re-resolves the dependency tree on every run. `npm ci` installs straight from the lockfile: faster and reproducible.',
      check: ({ doc }) => {
        const text = allSteps(doc).map(run).join('\n')
        return /\bnpm ci\b/.test(text) && !plainInstall(text)
      },
    },
    {
      id: 'cache',
      label: 'Caches dependencies',
      missed: 'Both jobs download every package from scratch. Ask for `cache: npm` on `actions/setup-node`.',
      check: ({ doc }) => {
        const installing = Object.values(jobs(doc)).filter((job) => installs(jobRuns(job)))
        return installing.length > 0 && installing.every(hasCache)
      },
    },
    {
      id: 'pr-still-runs',
      label: 'PRs still get CI',
      missed: 'Removing the `pull_request` trigger stops PR deploys by also stopping PR checks. Keep it and gate the deploy job instead.',
      check: ({ doc }) => 'pull_request' in triggers(doc),
    },
    {
      id: 'lint-test-kept',
      label: 'Lint and tests still run',
      missed: 'The fix dropped a check that was working. The test job should still run `npm run lint` and `npm test`.',
      check: ({ doc }) => jobIds(doc, (job) => isTest(job) && /\bnpm run lint\b/.test(jobRuns(job))).length > 0,
    },
    {
      id: 'deploy-kept',
      label: 'Deploy still builds with its token',
      missed: 'The deploy job must still `npm run build` before `wrangler deploy`, with `CLOUDFLARE_API_TOKEN` from secrets.',
      check: ({ doc }) =>
        jobIds(doc, isDeploy).some((id) => {
          const list = steps(jobs(doc)[id])
          const build = list.findIndex((s) => /\bnpm run build\b/.test(run(s)))
          const deploy = list.findIndex(deploysStep)
          const step = list[deploy]
          const token = String(
            asRecord(step?.env).CLOUDFLARE_API_TOKEN ?? get(step, 'with', 'apiToken') ?? get(jobs(doc)[id], 'env', 'CLOUDFLARE_API_TOKEN') ?? '',
          )
          return build !== -1 && build < deploy && /secrets\.CLOUDFLARE_API_TOKEN/.test(token)
        }),
    },
  ],
}

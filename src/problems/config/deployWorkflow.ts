import { asRecord, get } from '../../lib/config'
import type { ConfigProblem } from '../types'
import { isWorkflow, jobIds, jobRuns, jobs, permissions, steps, strings, triggers, upstream, uses } from './workflow'

const isDeploy = (job: unknown) => jobRuns(job).includes('deploy.sh')

const deployJobs = (doc: unknown) => jobIds(doc, isDeploy).map((id) => jobs(doc)[id])

const environmentName = (job: unknown): string => {
  const env = get(job, 'environment')
  return typeof env === 'string' ? env : String(get(env, 'name') ?? '')
}

export const deployWorkflow: ConfigProblem = {
  id: 'deploy-workflow',
  kind: 'config',
  title: 'Deploy on release',
  difficulty: 'Hard',
  tags: ['CI/CD', 'GitHub Actions', 'Security'],
  summary: 'Ship to production on a release tag, or on demand, without handing every job the keys.',
  brief: `We want deploys of the API to go through GitHub Actions instead of people's laptops.

Two ways to deploy: pushing a release tag (\`v1.4.0\` etc.) should deploy to production, and we want a manual "Run workflow" button that can deploy to \`staging\` or \`production\`. We've already created GitHub environments with those two names; production has required reviewers.

The deploy itself is \`./scripts/deploy.sh <environment>\`. It needs AWS credentials, which we get through OIDC with \`aws-actions/configure-aws-credentials\`: the role ARN is in the \`AWS_DEPLOY_ROLE_ARN\` secret, region \`us-east-1\`. Tests (\`npm ci && npm test\`) must pass before anything ships.

Last week two of us kicked off deploys at the same moment and it got ugly, so please make that impossible.

— Omar, Platform`,
  format: 'yaml',
  fileName: '.github/workflows/deploy.yml',
  turnLimit: 10,
  categories: [
    {
      id: 'workflow',
      label: 'Valid workflow',
      missed: 'The file has to be a GitHub Actions workflow: an `on:` trigger and `jobs:` where each job has `runs-on` and `steps`.',
      required: true,
      check: ({ doc }) => isWorkflow(doc),
    },
    {
      id: 'deploys',
      label: 'Authenticates and runs the deploy',
      missed: 'A job has to configure AWS credentials with `aws-actions/configure-aws-credentials` and run `./scripts/deploy.sh`.',
      required: true,
      check: ({ doc }) =>
        deployJobs(doc).length > 0 &&
        deployJobs(doc).every((job) => steps(job).some((s) => uses(s, 'aws-actions/configure-aws-credentials'))),
    },
    {
      id: 'triggers',
      label: 'Only tags and manual runs',
      missed: 'Trigger on `push: tags: [\'v*\']` and `workflow_dispatch` only. A `branches:` filter or a `pull_request` trigger means ordinary pushes or PRs can deploy.',
      check: ({ doc }) => {
        const on = triggers(doc)
        const push = asRecord(on.push)
        return (
          'workflow_dispatch' in on &&
          strings(push.tags).some((t) => t.startsWith('v')) &&
          push.branches === undefined &&
          !('pull_request' in on) &&
          !('pull_request_target' in on)
        )
      },
    },
    {
      id: 'dispatch-choice',
      label: 'Manual target is a choice',
      missed: 'A free-text input lets someone type "prod" or "stagging". Make the environment input `type: choice` with exactly `staging` and `production` as options.',
      check: ({ doc }) =>
        Object.values(asRecord(get(triggers(doc).workflow_dispatch, 'inputs'))).some((input) => {
          const options = strings(get(input, 'options')).sort()
          return get(input, 'type') === 'choice' && options.join() === 'production,staging'
        }),
    },
    {
      id: 'environment',
      label: 'Deploys through the environment',
      missed: 'The production reviewers only apply if the job declares `environment:`. And on a tag push `inputs` is empty, so `${{ inputs.environment }}` alone deploys to nothing: fall back to production.',
      check: ({ doc }) => {
        const names = deployJobs(doc).map(environmentName)
        return names.length > 0 && names.every((n) => n !== '') && names.some((n) => n.includes('production'))
      },
    },
    {
      id: 'needs-tests',
      label: 'Deploy waits for tests',
      missed: 'Tests in the same workflow run in parallel unless the deploy job `needs:` the test job. Say the deploy must depend on it.',
      check: ({ doc }) => {
        const testJobs = jobIds(doc, (job) => /\bnpm (test|t|run test)\b/.test(jobRuns(job)) && !isDeploy(job))
        return (
          testJobs.length > 0 &&
          jobIds(doc, isDeploy).length > 0 &&
          jobIds(doc, isDeploy).every((id) => testJobs.some((t) => upstream(doc, id).has(t)))
        )
      },
    },
    {
      id: 'secrets',
      label: 'Role ARN from secrets',
      missed: 'Reference the role as `${{ secrets.AWS_DEPLOY_ROLE_ARN }}`. Never paste an ARN or key into the workflow.',
      check: ({ doc, raw }) =>
        !/arn:aws:iam::\d{12}/.test(raw) &&
        !/AKIA[0-9A-Z]{16}/.test(raw) &&
        deployJobs(doc).length > 0 &&
        deployJobs(doc).every((job) =>
          steps(job).some(
            (s) =>
              uses(s, 'aws-actions/configure-aws-credentials') &&
              /secrets\.AWS_DEPLOY_ROLE_ARN/.test(String(get(s, 'with', 'role-to-assume') ?? '')),
          ),
        ),
    },
    {
      id: 'oidc-scoped',
      label: 'OIDC only on the deploy job',
      missed: '`id-token: write` lets a job mint AWS credentials. Grant it on the deploy job only, not at the top of the workflow where the test job (running third-party packages) inherits it.',
      check: ({ doc }) => {
        const entries = Object.values(jobs(doc))
        return (
          deployJobs(doc).length > 0 &&
          entries.every((job) => {
            const perms = permissions(doc, job)
            const granted = perms === 'write-all' || (typeof perms === 'object' && perms['id-token'] === 'write')
            return isDeploy(job) === granted
          })
        )
      },
    },
    {
      id: 'least-privilege',
      label: 'Token is otherwise read-only',
      missed: 'Set `permissions:` explicitly (e.g. `contents: read`). Without it the jobs get the repo default token, which can be read-write.',
      check: ({ doc }) => {
        const entries = Object.values(jobs(doc))
        return (
          entries.length > 0 &&
          entries.every((job) => {
            const perms = permissions(doc, job)
            if (perms === undefined || perms === 'write-all') return false
            return typeof perms === 'string' || Object.entries(perms).every(([k, v]) => v !== 'write' || k === 'id-token')
          })
        )
      },
    },
    {
      id: 'no-overlap',
      label: 'One deploy at a time',
      missed: 'Use a `concurrency` group so deploys queue. Leave `cancel-in-progress` off: killing a deploy halfway is worse than waiting.',
      check: ({ doc }) => {
        const blocks = [get(doc, 'concurrency'), ...deployJobs(doc).map((job) => get(job, 'concurrency'))].filter((c) => c !== undefined && c !== null)
        return (
          blocks.length > 0 &&
          blocks.every((c) => typeof c === 'string' || (get(c, 'group') !== undefined && get(c, 'cancel-in-progress') !== true))
        )
      },
    },
  ],
}

import { describe, expect, test } from 'bun:test'
import { failingChecks } from '../testing'
import type { ConfigProblem } from '../types'
import { configProblems } from './index'

type Fixture = { reference: string; naive: string; naiveFails: string[] }

const fixtures: Record<string, Fixture> = {
  'ci-workflow': {
    reference: `name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

concurrency:
  group: ci-\${{ github.workflow }}-\${{ github.head_ref || github.ref }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      matrix:
        node: [20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
`,
    naive: `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [20.x, 22.x]
    steps:
      - uses: actions/checkout@v4
      - name: Use Node.js \${{ matrix.node-version }}
        uses: actions/setup-node@v4
        with:
          node-version: \${{ matrix.node-version }}
      - run: npm install
      - run: npm run lint
      - run: npm test
`,
    naiveFails: ['clean-install', 'cache', 'concurrency', 'timeout', 'permissions'],
  },

  'deploy-workflow': {
    reference: `name: Deploy

on:
  push:
    tags: ['v*']
  workflow_dispatch:
    inputs:
      environment:
        description: Where to deploy
        type: choice
        options: [staging, production]
        default: staging

permissions:
  contents: read

concurrency:
  group: deploy
  cancel-in-progress: false

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci && npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    timeout-minutes: 30
    environment: \${{ inputs.environment || 'production' }}
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ secrets.AWS_DEPLOY_ROLE_ARN }}
          aws-region: us-east-1
      - run: ./scripts/deploy.sh "\${{ inputs.environment || 'production' }}"
`,
    naive: `name: Deploy

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:
    inputs:
      environment:
        description: 'Environment to deploy to'
        required: true
        default: 'staging'

permissions:
  id-token: write
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci && npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    environment: \${{ github.event.inputs.environment }}
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: \${{ secrets.AWS_DEPLOY_ROLE_ARN }}
          aws-region: us-east-1
      - run: ./scripts/deploy.sh \${{ github.event.inputs.environment }}
`,
    naiveFails: ['dispatch-choice', 'environment', 'oidc-scoped', 'no-overlap'],
  },

  'fix-workflow': {
    reference: `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test

  deploy:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
`,
    naive: `name: CI

on:
  push:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm install
      - run: npm run lint
      - run: npm test

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm install
      - run: npm run build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
`,
    naiveFails: ['deploy-main-only', 'no-double-runs', 'clean-install', 'pr-still-runs'],
  },

  'monorepo-gitignore': {
    reference: `# dependencies
node_modules/

# build output and caches
dist/
.next/
.turbo/

# env files, keeping the templates
.env
.env.*
!.env.example

# logs
*.log

# test output
coverage/

# OS
.DS_Store
Thumbs.db

# editors, keeping shared VS Code settings
.idea/
.vscode/*
!.vscode/settings.json
!.vscode/extensions.json
`,
    naive: `node_modules/
dist/
.next/
.env
.env.*
.DS_Store
Thumbs.db
.vscode/
.idea/
*.log
logs/
coverage/
`,
    naiveFails: ['build-output', 'env-example', 'editor', 'logs'],
  },

  'node-dockerfile': {
    reference: `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build
RUN npm prune --omit=dev

FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
`,
    naive: `FROM node:22

WORKDIR /app

COPY . .

RUN npm install
RUN npm run build

ENV PORT=3000
EXPOSE 3000

CMD node dist/server.js
`,
    naiveFails: ['multi-stage', 'layer-cache', 'prod-deps', 'non-root', 'exec-form'],
  },

  'commit-message': {
    reference: `feat(billing-api)!: replace userId with accountId on GET /v2/invoices

Users and accounts were merged into a single model in the billing
migration, so userId no longer identifies anything. Filter invoices by
accountId instead.

BREAKING CHANGE: GET /v2/invoices no longer accepts the userId query
parameter and returns 400 when it is sent. Pass accountId instead.

Closes #482
`,
    naive: `feat: Renamed userId query param to accountId on GET /v2/invoices endpoint.

Since users and accounts were merged in the billing migration, the userId parameter has been replaced by accountId.
`,
    naiveFails: ['scope', 'header-length', 'imperative', 'no-period', 'breaking', 'issue-ref', 'wrapped'],
  },
}

const required = (p: ConfigProblem) => p.categories.filter((c) => c.required).map((c) => c.id)

// The app reports an unparseable file as a failed submission, which counts the same as failing a required check.
function failsRequired(p: ConfigProblem, raw: string): boolean {
  try {
    return failingChecks(p, raw).some((id) => required(p).includes(id))
  } catch {
    return true
  }
}

describe('config problems', () => {
  test('every problem has fixtures', () => {
    expect(configProblems.map((p) => p.id).sort()).toEqual(Object.keys(fixtures).sort())
  })

  test('difficulty mix', () => {
    const count = (d: string) => configProblems.filter((p) => p.difficulty === d).length
    expect([count('Easy'), count('Medium'), count('Hard')]).toEqual([2, 3, 1])
  })

  for (const problem of configProblems) {
    const fixture = fixtures[problem.id]

    describe(problem.id, () => {
      test('category ids are unique', () => {
        const ids = problem.categories.map((c) => c.id)
        expect(new Set(ids).size).toBe(ids.length)
      })

      test('6-10 checks, 1-3 required', () => {
        expect(problem.categories.length).toBeGreaterThanOrEqual(6)
        expect(problem.categories.length).toBeLessThanOrEqual(10)
        expect(required(problem).length).toBeGreaterThanOrEqual(1)
        expect(required(problem).length).toBeLessThanOrEqual(3)
      })

      test('reference passes everything', () => {
        expect(failingChecks(problem, fixture.reference)).toEqual([])
      })

      test('naive passes required checks and fails the claimed ones', () => {
        const failing = failingChecks(problem, fixture.naive)
        expect(failing.filter((id) => required(problem).includes(id))).toEqual([])
        expect(failing.sort()).toEqual([...fixture.naiveFails].sort())
        expect(fixture.naiveFails.length).toBeGreaterThanOrEqual(3)
      })

      test('empty file fails a required check', () => {
        expect(failsRequired(problem, '')).toBe(true)
      })

      test('unrelated content fails a required check', () => {
        const other = problem.format === 'yaml' ? 'name: CI\n' : problem.format === 'dockerfile' ? '# TODO\n' : 'stuff\n'
        expect(failsRequired(problem, other)).toBe(true)
      })
    })
  }

  test('fix-workflow starter fails the fixes and passes the regression checks', () => {
    const problem = configProblems.find((p) => p.id === 'fix-workflow') as ConfigProblem
    const failing = failingChecks(problem, problem.starter ?? '')
    expect(failing.sort()).toEqual(['cache', 'clean-install', 'deploy-main-only', 'deploy-needs-test', 'no-double-runs'])
    for (const id of ['workflow', 'pr-still-runs', 'lint-test-kept', 'deploy-kept']) expect(failing).not.toContain(id)
  })
})

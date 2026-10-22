import type { ConfigArtifact, ConfigProblem } from '../types'

const ignoresAll = ({ ignores }: ConfigArtifact, paths: string[]) => ignores !== undefined && paths.every((p) => ignores(p))
const keepsAll = ({ ignores }: ConfigArtifact, paths: string[]) => ignores !== undefined && paths.every((p) => !ignores(p))

export const monorepoGitignore: ConfigProblem = {
  id: 'monorepo-gitignore',
  kind: 'config',
  title: 'Monorepo .gitignore',
  difficulty: 'Medium',
  tags: ['Git'],
  summary: 'Keep secrets and build output out of git without hiding real files.',
  brief: `Our root \`.gitignore\` is a mess. Last week someone committed \`apps/api/.env.production\`, and before that a whole \`node_modules\` from \`packages/ui\`. Can you write a fresh one?

Layout: a pnpm + Turborepo monorepo. \`apps/web\` is Next.js, \`apps/api\` compiles to \`dist/\`, and each package in \`packages/*\` builds to its own \`dist/\`. Packages include \`packages/ui\` and \`packages/logger\` (its code lives in \`src/logs/\`). Tests write coverage reports.

We do commit \`.env.example\` files so people know which variables to set, and we share our VS Code \`settings.json\` and \`extensions.json\`. People use all sorts of editors and OSes.

— Sam`,
  format: 'gitignore',
  fileName: '.gitignore',
  turnLimit: 8,
  categories: [
    {
      id: 'deps',
      label: 'node_modules everywhere',
      missed: 'Ignore `node_modules` at every level, not just the root. A leading slash (`/node_modules`) only matches the top.',
      required: true,
      check: (a) => ignoresAll(a, ['node_modules/react/index.js', 'apps/web/node_modules/next/package.json', 'packages/ui/node_modules/.bin/tsc']),
    },
    {
      id: 'keeps-source',
      label: 'Source and config stay tracked',
      missed: 'A pattern is hiding real files. Source under `src/`, every `package.json`, `turbo.json` and the workspace config must stay tracked.',
      required: true,
      check: (a) =>
        keepsAll(a, [
          'package.json',
          'apps/api/package.json',
          'turbo.json',
          'pnpm-workspace.yaml',
          'README.md',
          '.gitignore',
          'apps/web/src/app/page.tsx',
          'apps/api/src/server.ts',
          'packages/ui/src/index.ts',
          'packages/ui/src/button/Button.tsx',
        ]),
    },
    {
      id: 'build-output',
      label: 'Build output and caches',
      missed: 'Ignore every package\'s `dist/`, Next.js\'s `.next/`, and Turborepo\'s `.turbo/` cache (it appears in each package too).',
      check: (a) =>
        ignoresAll(a, [
          'apps/api/dist/server.js',
          'packages/ui/dist/index.js',
          'packages/logger/dist/index.d.ts',
          'apps/web/.next/cache/webpack/index.pack',
          '.turbo/cookies/1.cookie',
          'packages/ui/.turbo/turbo-build.log',
        ]),
    },
    {
      id: 'env-files',
      label: 'Env files in every package',
      missed: 'Secrets live in `.env`, `.env.local`, `.env.production` and friends, in any app. Ignore `.env` and `.env.*` at every level.',
      check: (a) => ignoresAll(a, ['.env', '.env.local', 'apps/api/.env', 'apps/api/.env.production', 'apps/web/.env.local', 'apps/web/.env.development.local']),
    },
    {
      id: 'env-example',
      label: '.env.example stays tracked',
      missed: '`.env.*` also matches `.env.example`. Add a negation (`!.env.example`) after it so the templates stay in git.',
      check: (a) => keepsAll(a, ['.env.example', 'apps/api/.env.example', 'apps/web/.env.example']),
    },
    {
      id: 'os-files',
      label: 'OS junk',
      missed: 'Ask for OS files at any depth: macOS `.DS_Store` and Windows `Thumbs.db`.',
      check: (a) => ignoresAll(a, ['.DS_Store', 'apps/web/public/.DS_Store', 'Thumbs.db']),
    },
    {
      id: 'editor',
      label: 'Editor files, shared VS Code settings kept',
      missed: 'Ignoring `.vscode/` hides the shared settings, and git can\'t re-include a file inside an ignored directory. Use `.vscode/*` then `!.vscode/settings.json` and `!.vscode/extensions.json`; ignore `.idea/` too.',
      check: (a) =>
        ignoresAll(a, ['.idea/workspace.xml', '.vscode/launch.json']) && keepsAll(a, ['.vscode/settings.json', '.vscode/extensions.json']),
    },
    {
      id: 'logs',
      label: 'Logs, not the logger',
      missed: 'Ignore `*.log` files, but a bare `logs/` pattern also matches `packages/logger/src/logs/`, which is source. Anchor it or stick to `*.log`.',
      check: (a) =>
        ignoresAll(a, ['npm-debug.log', 'pnpm-debug.log', 'apps/api/error.log']) &&
        keepsAll(a, ['packages/logger/src/logs/format.ts', 'packages/logger/src/logs/index.ts']),
    },
    {
      id: 'coverage',
      label: 'Coverage reports',
      missed: 'Test coverage output (`coverage/`) is generated in each package. Ignore it everywhere.',
      check: (a) => ignoresAll(a, ['coverage/lcov.info', 'packages/ui/coverage/index.html', 'apps/api/coverage/lcov-report/index.html']),
    },
    {
      id: 'lockfile',
      label: 'Lockfile committed',
      missed: 'The lockfile is what makes installs reproducible. Never ignore `pnpm-lock.yaml`.',
      check: (a) => keepsAll(a, ['pnpm-lock.yaml']),
    },
  ],
}

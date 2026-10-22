import type { ConfigArtifact, ConfigProblem, DockerInstruction } from '../types'

// Instructions grouped by build stage, one array per FROM.
function stages({ instructions = [] }: ConfigArtifact): DockerInstruction[][] {
  const out: DockerInstruction[][] = []
  for (const ins of instructions) {
    if (ins.op === 'FROM') out.push([])
    out[out.length - 1]?.push(ins)
  }
  return out
}

const finalStage = (a: ConfigArtifact) => stages(a).at(-1) ?? []

const stageNames = (a: ConfigArtifact) =>
  stages(a)
    .map((s) => s[0].args.match(/\bAS\s+(\S+)/i)?.[1]?.toLowerCase())
    .filter((n): n is string => n !== undefined)

const image = (from: DockerInstruction) => from.args.split(/\s+/).find((w) => !w.startsWith('--')) ?? ''

const isInstall = (ins: DockerInstruction) => ins.op === 'RUN' && /\bnpm (ci|install|i)\b/.test(ins.args)

const isProdInstall = (ins: DockerInstruction) =>
  ins.op === 'RUN' && /\bnpm (ci|install|i|prune)\b[^&;|]*(--omit[= ]dev|--only[= ]prod|--production)/.test(ins.args)

// ENV and ARG accept `KEY=value KEY2=value` or `KEY value`.
const declaredNames = (ins: DockerInstruction) =>
  ins.args.includes('=') ? [...ins.args.matchAll(/([A-Za-z_]\w*)=/g)].map((m) => m[1]) : [ins.args.split(/\s+/)[0]]

const startCommands = (a: ConfigArtifact) => finalStage(a).filter((i) => i.op === 'CMD' || i.op === 'ENTRYPOINT')

export const nodeDockerfile: ConfigProblem = {
  id: 'node-dockerfile',
  kind: 'config',
  title: 'Containerize a Node API',
  difficulty: 'Medium',
  tags: ['Docker', 'Security'],
  summary: 'A Dockerfile for a TypeScript API that is small, fast to rebuild, and passes a security scan.',
  brief: `Can you write a Dockerfile for the orders API? We're moving it onto the k8s cluster.

It's TypeScript with npm: \`npm run build\` compiles \`src/\` to \`dist/\`, and it starts with \`node dist/server.js\`. It listens on port 3000. We run Node 22 everywhere.

It needs \`DATABASE_URL\` at runtime; k8s injects that. The security team scans every image before it's allowed on the cluster, and the CI build gets slow when the image rebuilds from scratch on every commit.

— Ines`,
  format: 'dockerfile',
  fileName: 'Dockerfile',
  turnLimit: 8,
  categories: [
    {
      id: 'builds',
      label: 'Builds and starts the server',
      missed: 'The Dockerfile needs a `FROM` image, has to run `npm run build`, and end with a `CMD` that starts `dist/server.js`.',
      required: true,
      check: (a) =>
        stages(a).length > 0 &&
        (a.instructions ?? []).some((i) => i.op === 'RUN' && /\bnpm run build\b/.test(i.args)) &&
        startCommands(a).some((i) => /dist\/server\.js|npm["',\s]+start/.test(i.args)),
    },
    {
      id: 'pinned-base',
      label: 'Base image pinned to Node 22',
      missed: '`node` or `node:latest` changes under you on the next pull. Pin the tag to the version you run, e.g. `node:22-alpine` or `node:22.11-slim`.',
      check: (a) => {
        const names = stageNames(a)
        const bases = stages(a)
          .map((s) => image(s[0]))
          .filter((img) => !names.includes(img.toLowerCase()))
        return bases.length > 0 && bases.every((img) => /^(docker\.io\/)?(library\/)?node:22([.-]|$)/.test(img) || img.includes('@sha256:'))
      },
    },
    {
      id: 'multi-stage',
      label: 'Multi-stage build',
      missed: 'Compilers, dev dependencies and `src/` don\'t belong in the runtime image. Build in one stage and `COPY --from` only `dist/` and production deps into a slim final stage.',
      check: (a) => stages(a).length >= 2 && finalStage(a).some((i) => i.op === 'COPY' && /--from=/.test(i.args)),
    },
    {
      id: 'layer-cache',
      label: 'Dependencies install before source',
      missed: '`COPY . .` before `npm ci` means any code change reinstalls every dependency. Copy `package.json` and `package-lock.json` first, install, then copy the source.',
      check: (a) => {
        const installing = stages(a).filter((s) => s.some(isInstall))
        return (
          installing.length > 0 &&
          installing.every((s) => {
            const at = s.findIndex(isInstall)
            const before = s.slice(0, at).filter((i) => i.op === 'COPY' || i.op === 'ADD')
            const manifests = before.some((i) => /package(\*|-lock)?\.json/.test(i.args))
            const source = before.some((i) => !/--from=/.test(i.args) && /(^|\s)(\.\/?|src\/?)\s+\S+$/.test(i.args))
            return manifests && !source
          })
        )
      },
    },
    {
      id: 'prod-deps',
      label: 'Production dependencies only',
      missed: 'The final image ships every devDependency (TypeScript, test tools), which bloats it and fails scans. Install with `npm ci --omit=dev` or `npm prune --omit=dev` for the runtime.',
      check: (a) => {
        const final = finalStage(a)
        if (final.some(isProdInstall)) return true
        const prodEnv = final.findIndex((i) => i.op === 'ENV' && /NODE_ENV[= ]+"?production/.test(i.args))
        const install = final.findIndex(isInstall)
        if (install !== -1) return prodEnv !== -1 && prodEnv < install
        return (a.instructions ?? []).some(isProdInstall)
      },
    },
    {
      id: 'non-root',
      label: 'Runs as a non-root user',
      missed: 'Containers run as root unless told otherwise, and scanners flag it. Switch to an unprivileged user (the Node images ship `node`) with `USER`.',
      check: (a) => {
        const user = finalStage(a).filter((i) => i.op === 'USER').at(-1)
        return user !== undefined && !/^(root|0)(:|$)/.test(user.args)
      },
    },
    {
      id: 'expose',
      label: 'Declares the port',
      missed: 'Add `EXPOSE 3000` so the image documents the port it listens on.',
      check: (a) => finalStage(a).some((i) => i.op === 'EXPOSE' && /\b3000\b/.test(i.args)),
    },
    {
      id: 'exec-form',
      label: 'Exec-form CMD',
      missed: 'Shell-form `CMD node dist/server.js` runs under `/bin/sh`, which swallows SIGTERM, so k8s kills the pod hard after 30s. Use the JSON array form: `CMD ["node", "dist/server.js"]`.',
      check: (a) => startCommands(a).length > 0 && startCommands(a).every((i) => i.args.startsWith('[')),
    },
    {
      id: 'no-secrets',
      label: 'No secrets baked in',
      missed: 'Values set with `ENV` or `ARG` are readable by anyone who pulls the image. Leave `DATABASE_URL` and other secrets out; k8s provides them at runtime.',
      check: (a) =>
        !(a.instructions ?? []).some(
          (i) => (i.op === 'ENV' || i.op === 'ARG') && declaredNames(i).some((n) => /DATABASE_URL|PASSWORD|SECRET|TOKEN|API_KEY/i.test(n)),
        ),
    },
  ],
}

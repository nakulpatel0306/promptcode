# promptcode

LeetCode-style practice for coding interviews where AI is allowed.

Companies like Meta and Canva now run rounds where you work alongside an AI, and they grade how you specify, steer and verify, not whether you can type a solution from memory. promptcode drills exactly that. You direct an AI in plain words, the code it writes runs against hidden tests, and the report names the exact case you forgot to mention.

## Problem types

- **Spec it**: describe a function in words only. Hidden edge-case tests grade what the AI builds.
- **Review it**: AI-written code with planted bugs. Flag the lines; wrong flags cost points.
- **Fix it**: a bug report and existing code. Get the AI to fix it without breaking anything else.
- **Repo**: a feature across a small multi-file codebase, like Meta's AI-enabled round.
- **Config it**: GitHub Actions workflows, `.gitignore`, Dockerfiles and commit messages, graded by checks on the parsed file.
- **Design it**: a system design an agent could build from, graded against a rubric.

Plus timed **mock interviews** (full or light AI assist, follow-up questions, a hire/no-hire scorecard), **company formats**, a strict **prompt review** with an optimal first message, progress tracking and short guides.

## Bring your own AI

promptcode runs entirely in the browser on your own Anthropic or OpenAI API key. There is no backend and no account: the key and your progress stay in your browser's local storage, and requests go straight to the provider you choose. Progress can be exported and imported as JSON.

## Development

```sh
bun install
bun dev        # http://localhost:5173
bun test       # engine, scoring, and a reference + naive solution for every problem
bun run build
bun run lint
```

Generated code runs in a Web Worker with a timeout. Config files are parsed, never executed.

### Adding a problem

Each problem is one file under `src/problems/<kind>/`, registered in that folder's `index.ts`. Tested problems ship a reference solution that must pass every hidden test and a naive solution that must fail the categories it is meant to catch; see the `*.test.ts` file next to each set.

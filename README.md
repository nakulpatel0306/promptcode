# PromptCode - LeetCode For AI-Allowed Interviews

LeetCode-style practice for coding interviews where AI is allowed.

**[Open it in your browser](https://nakulpatel0306.github.io/promptcode/)**

Companies like Meta and Canva now run rounds where you work alongside an AI, and they grade
how you specify, steer and verify, not whether you can type a solution from memory.
PromptCode drills exactly that. You direct an AI in plain words, the code it writes runs
against hidden tests, and the report names the exact case you forgot to mention.

![The home page: the headline and a replay of a Parse a Duration drill run against 23 hidden tests](docs/home.png)

## At a Glance

- **Stack:** TypeScript, React, React Router, Vite, the Anthropic and OpenAI SDKs, js-yaml
  and `ignore` for config checks, Lenis for smooth scrolling on the home page, Bun (package
  manager and tests)
- **Platforms:** any modern browser, desktop or phone
- **Runs on:** your own Anthropic or OpenAI API key, straight from the browser; no backend
  or account
- **State:** Actively maintained; hosted on GitHub Pages, deployed on every push to `main`

## Features

- **25 problems across six types:** spec, review, fix, multi-file repo, config and system
  design, Easy to Hard
- **Hidden edge-case tests:** each failed category says what you should have told the AI
- **Turn limits:** spec, fix, repo and config problems cap how many messages you send
- **Prompt review:** a strict grade of your messages on clarity, completeness, precision,
  verification and efficiency, with rewrites and an optimal first message
- **Live prompt lint:** flags vague phrases like "handle edge cases" or "make it work" as
  you type
- **Mock interviews:** 20 to 60 minutes, full or light AI assist, follow-up questions from
  the interviewer, and a hire or no-hire scorecard
- **Company formats:** what Meta, Canva, Shopify, Google, HackerRank's AI interviewer and
  CodeSignal assessments are reported to run, each with a matching mock interview preset
- **The case for it, with sources:** the home page lays out how the job changed, the four
  skills an AI can't cover for you, and what controlled studies (GitHub, METR, Anthropic,
  Stanford) and the Stack Overflow survey found about developers working with AI
- **A live replay on the home page:** a typical first prompt for Parse a Duration, the code
  an AI writes from it run against the problem's real hidden tests, the report, and the
  rewrite that fixes each miss. The test suite checks that the replayed code misses exactly
  what the page says it does
- **Try it from the home page:** write your own first message for the same drill, see which
  of its ten edge cases it names (a rough keyword check), then send it straight into the
  real drill, where the code is run against the hidden tests
- **Progress:** solved problems, best scores and a day streak, exportable as JSON
- **Guides:** six short reads, from how AI-allowed interviews work to prompting for CI/CD
  and Docker

## Problem Types

- **Spec it**: describe a function in words only. Hidden edge-case tests grade what the AI
  builds. Includes git and CI-flavored tasks like branch preview slugs, next versions,
  CODEOWNERS and CI path filters.
- **Review it**: AI-written code with planted bugs. Flag the lines; wrong flags cost points.
- **Fix it**: a bug report and existing code. Get the AI to fix it without breaking anything
  else.
- **Repo**: a feature across a small multi-file codebase, like Meta's AI-enabled round.
- **Config it**: GitHub Actions workflows, `.gitignore`, Dockerfiles and commit messages,
  graded by checks on the parsed file.
- **Design it**: a system design an agent could build from, graded against a rubric.

## How Grading Works

- **Tested problems** (spec, fix, repo): the AI's code runs in a Web Worker against the
  hidden tests, with a 3 second timeout for infinite loops. The score is the share of tests
  passed, and edge cases only count once the brief's own examples pass, so a function that
  returns `null` for everything scores zero.
- **Config problems**: the file is parsed, never executed, and checked against the
  problem's rules. Fail a required check and the attempt scores zero.
- **Review problems**: scored in the browser. Each planted bug you flag adds to the score;
  each separate run of wrongly flagged lines costs 10 points.
- **Design problems and prompt reviews**: graded by your chosen model against a fixed
  rubric, with strict calibration.

## Bring Your Own AI

PromptCode runs entirely in the browser on your own Anthropic or OpenAI API key. There is
no backend and no account: the key and your progress stay in your browser's local storage,
and requests go straight to the provider you choose. The model for each provider can be
changed in settings. Progress can be exported and imported as JSON.

## Project Structure

```
.
├── src/
│   ├── problems/          # The problem library, one folder per type
│   │   ├── spec/          # Spec it
│   │   ├── devops/        # Spec it problems about git, CI and releases
│   │   ├── review/        # Review it
│   │   ├── fix/           # Fix it
│   │   ├── repo/          # Multi-file repos
│   │   ├── config/        # Config it
│   │   ├── design/        # Design it
│   │   ├── types.ts       # Problem, test category and rubric types
│   │   └── index.ts       # Registers every set
│   ├── lib/
│   │   ├── providers.ts   # Anthropic and OpenAI calls from the browser
│   │   ├── prompts.ts     # System prompts, prompt review and interview grading
│   │   ├── grader.ts      # Loads AI code and runs the tests
│   │   ├── runner.ts      # Runs the grader in a Web Worker with a timeout
│   │   ├── config.ts      # Parses and checks YAML, .gitignore and Dockerfiles
│   │   ├── review.ts      # Scores flagged lines in Review it
│   │   ├── promptLint.ts  # Instant checks for vague prompts
│   │   ├── demo.ts        # The drill the home page replays
│   │   ├── progress.ts    # Attempts, streaks, export and import
│   │   └── settings.ts    # Provider, keys and models in local storage
│   ├── workspaces/        # Drill and interview screens for each problem type
│   ├── pages/             # Home, Problems, Interview, Companies, Progress, Learn
│   │   └── home/          # The landing page's sections and the research findings
│   ├── components/        # Chat, code view, test report, prompt review, settings
│   ├── companies/         # Company interview formats and presets
│   ├── learn/             # Guides
│   └── main.tsx           # Routes
└── public/
```

## Running Locally

Needs [Bun](https://bun.sh), and an Anthropic or OpenAI API key to use the AI.

1. Clone the repo:
   ```sh
   git clone https://github.com/nakulpatel0306/promptcode.git
   cd promptcode
   ```
2. Install and start the dev server:
   ```sh
   bun install
   bun dev
   ```
   Open http://localhost:5173 and add your API key in settings.
3. Run the checks:
   ```sh
   bun test         # engine, scoring, and a reference + naive solution for every tested problem
   bun run lint
   bun run build    # typecheck and production build
   ```

## Deploying

`.github/workflows/pages.yml` runs the tests, builds and publishes `dist` to GitHub Pages on
every push to `main` (or by hand from the Actions tab). Production builds use the
`/promptcode/` base path, and the build copies `index.html` to `404.html` so deep links
like `/promptcode/problems/<id>` load the app instead of GitHub's 404 page. To serve it
from a different repo name or domain, change `base` in `vite.config.ts`.

## Contributing

### Adding a problem

Each problem is one file under `src/problems/<kind>/`, registered in that folder's
`index.ts`. Tested problems ship a reference solution that must pass every hidden test and
a naive solution that must fail the categories it is meant to catch; see the `*.test.ts`
file next to each set.

## License

MIT, see [LICENSE](LICENSE).

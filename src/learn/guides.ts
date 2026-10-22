import type { Kind } from '../problems/types'

export type GuideEntry = {
  slug: string
  title: string
  summary: string
  minutes: number
  topic: 'Interviews' | 'Prompting' | 'Verification' | 'DevOps' | 'Design'
  // Problem types that drill what the guide teaches.
  practice: Kind[]
  body: string
}

export const guides: GuideEntry[] = [
  {
    slug: 'ai-allowed-interviews',
    title: 'How AI-allowed interviews work',
    summary: 'What Meta, Canva, HackerRank and CodeSignal actually grade when AI is on the table.',
    minutes: 4,
    topic: 'Interviews',
    practice: ['spec', 'repo'],
    body: `More companies now let candidates use AI in coding interviews, and some expect it. The interview didn't get easier. It moved: writing syntax from memory matters less, and judgment matters more.

## Who does this

- **Canva** replaced a CS-fundamentals round with an AI-assisted coding round, allowing tools like Copilot, Cursor and Claude.
- **Meta** added an AI-enabled round: a multi-file project in CoderPad with an assistant built in.
- **HackerRank's AI interviewer** runs the whole session: a task in a real repo, an AI assistant, follow-up questions, and a scored report.
- **CodeSignal** embeds an assistant in its IDE. Employers choose between full collaboration and a light-touch mode that only explains and debugs.

Policies change and vary by round, so always ask your recruiter what's allowed.

## What gets graded

HackerRank calls it "AI fluency": how you frame the problem for the AI, how you check its output, and how you steer it to a solution. In practice, interviewers look at four things:

1. **Framing.** Did you pin down requirements and edge cases before generating code, or after it broke?
2. **Steering.** Were your instructions precise and incremental, or one giant "solve this"?
3. **Verification.** Did you read and test what the AI wrote, or accept it verbatim?
4. **Communication.** Can you explain the code and defend its decisions in follow-up questions?

Transcripts show patterns. Pasting the whole problem and accepting the first answer reads as over-reliance, even if the tests pass.

## How to practice here

- **Spec it** and **Repo** drills train framing: hidden tests catch every edge case you forgot to mention.
- **Review it** trains verification: find the bugs AI code actually ships with.
- **Fix it** trains steering: change behaviour without breaking anything else.
- **Mock interview** puts it together under a clock, with follow-up questions and a scorecard.`,
  },
  {
    slug: 'plan-build-review',
    title: 'Plan, build, review',
    summary: 'A simple loop for working with an AI that interviewers recognize as senior.',
    minutes: 3,
    topic: 'Prompting',
    practice: ['spec', 'fix'],
    body: `The fastest way to look junior with an AI is to paste the problem and hope. The fastest way to look senior is to work in a visible loop.

## Plan (before any code)

Restate the problem in your own words. List inputs, outputs, and the cases that could go wrong. Decide what "invalid" means. Say it out loud in an interview; write it into your first prompt in a drill.

A good first message often reads like a mini spec:

- What the function takes and returns
- The happy-path examples
- The rules for edge cases: empty input, wrong types, boundaries, duplicates
- Constraints: performance, no dependencies, must not mutate input

## Build (in small steps)

Ask for one coherent piece at a time. In multi-file work, name the files and say where logic should live. If the AI does something you didn't ask for, say so; drift compounds.

## Review (every time)

Read the code before running it. Then run the examples. Then try to break it: the edge cases from your plan, plus anything the code itself makes you suspicious of. When something's wrong, describe the behaviour you want, not just "it's broken".

## Why it works

Each phase leaves evidence in the transcript. Interviewers grading AI fluency can see that you thought first, directed precisely, and verified. That's the whole job now.`,
  },
  {
    slug: 'edge-case-checklist',
    title: 'The edge-case checklist',
    summary: 'The cases AI skips unless you ask. Run through these before you hit send.',
    minutes: 3,
    topic: 'Prompting',
    practice: ['spec'],
    body: `An AI implements what you ask for. The gaps it leaves are almost always the same few categories. Run through this list for every task.

## Inputs

- **Empty**: empty string, empty array, whitespace only
- **Wrong type**: null, undefined, a number where a string was expected
- **Boundaries**: zero, one, exactly at a limit, one past it
- **Negative and huge values**: is -1 allowed? What about 10^12?
- **Formatting**: extra spaces, mixed case, a leading "v" or trailing unit
- **Duplicates and ordering**: unsorted input, repeated items, overlapping ranges

## Arithmetic

- **Rounding**: money in cents, remainders that must add back up
- **Floating point**: 0.1 + 0.2, comparing floats
- **Falsy zero**: code like \`total || null\` turns a valid 0 into "invalid"

## Time

- **Time zones**: local vs UTC, "today" at midnight
- **Weekends and holidays** in business-day math
- **Inclusive vs exclusive** ranges

## Behaviour

- **Mutation**: does it modify the caller's array?
- **Partial validity**: is "1h abc" half-parsed or rejected?
- **Errors**: return null, throw, or default? Pick one and say it.

You don't need every item every time. The skill is noticing which ones the brief is silent on, and deciding before the AI decides for you.`,
  },
  {
    slug: 'reviewing-ai-code',
    title: 'Reviewing AI code',
    summary: 'The bugs AI-written code ships with, and how to spot them fast.',
    minutes: 4,
    topic: 'Verification',
    practice: ['review'],
    body: `AI code looks clean, which is exactly why its bugs survive review. The structure is right; the details are where it slips.

## The usual suspects

- **Off-by-one**: loops starting at 1, \`<=\` vs \`<\`, retry counts one short
- **Mutation**: \`array.sort()\` sorts the caller's array in place
- **Spelling and constants**: \`'canceled'\` vs \`'cancelled'\`, seconds vs milliseconds
- **Async**: \`return promise\` inside \`try\` without \`await\`, so errors skip the catch
- **Cleanup**: state reset only on success, not in \`finally\`
- **Logic operators**: \`||\` where \`&&\` was meant in a filter
- **Dates**: \`setUTCHours\` when the product means the user's local day
- **Security**: user input interpolated into HTML or queries
- **Empty input**: averages that divide by zero

## How to review

1. Re-read the ticket first. Most bugs are a mismatch between what was asked and what was built.
2. Check every constant and string literal against the ticket.
3. Trace one normal input and one weird input through the code by hand.
4. Look at every loop boundary and every comparison.
5. Ask "what if this throws?" at each await and external call.

## Don't flag style

In Review it drills, wrong flags cost points, just like a reviewer who blocks a PR over naming. Flag behaviour that's wrong for the ticket.`,
  },
  {
    slug: 'prompting-for-devops',
    title: 'Prompting for git, CI/CD and Docker',
    summary: 'Config files are where AI output looks right and quietly isn’t. What to spell out every time.',
    minutes: 4,
    topic: 'DevOps',
    practice: ['config'],
    body: `Ask an AI for "a CI workflow" and you'll get one that runs. It will also run on every branch, with write permissions, an unpinned toolchain, no cache, and no way to cancel a stale run. None of that fails a demo. All of it fails a review.

## Workflows

Say exactly when it runs and when it must not:

- **Triggers**: push to main and pull requests, or tags only for deploys. Say "never on pull_request" for anything that deploys.
- **Permissions**: \`contents: read\` by default; grant \`id-token: write\` only to the job that deploys.
- **Pinning**: a specific Node or Python major, and actions pinned to a version.
- **Speed**: dependency caching, \`npm ci\` instead of \`npm install\`, and a concurrency group that cancels in-progress runs.
- **Safety nets**: \`timeout-minutes\`, and deploy jobs that \`needs:\` the test job.
- **Secrets**: always \`\${{ secrets.NAME }}\`, never pasted values.

## .gitignore

The edge cases are patterns, not files:

- Directories anywhere (\`node_modules/\`) versus only at the root (\`/build\`).
- Ignoring \`.env\` and \`.env.*\` while keeping \`.env.example\` with a negation.
- Never ignoring lockfiles or source folders by accident with a broad pattern.

## Dockerfiles

- A pinned base image tag, never \`latest\`.
- Copy the package manifests and install before copying the source, so dependency layers cache.
- Multi-stage: build tools in one stage, only production dependencies in the final one.
- A non-root \`USER\`, an \`EXPOSE\`, and exec-form \`CMD ["node", "server.js"]\`.
- No secrets in \`ENV\` or \`ARG\`.

## Commit messages

If the team uses Conventional Commits, say so: \`type(scope): subject\`, imperative mood, under 72 characters, a body that explains why, and a \`BREAKING CHANGE:\` footer when an API changes.

## The pattern

AI fills gaps with the most common example it has seen, and the most common example is a tutorial. Your prompt is what turns a tutorial into production config.`,
  },
  {
    slug: 'design-for-agents',
    title: 'System design when an AI builds it',
    summary: 'Writing designs precise enough that an agent could implement them.',
    minutes: 3,
    topic: 'Design',
    practice: ['design'],
    body: `When an AI agent does the building, your design doc is the prompt. Vague designs get vague systems.

## Start with numbers

Turn the brief into estimates: users, requests per second at peak, data size per year. "30 million clicks a day" is about 350 per second on average, and several times that at peak. Numbers justify every later decision.

## Name the components and the boundaries

For each component, say what it owns, what it calls, and what calls it. Agents build what you name; they guess at what you don't.

## Write the data model

Tables or documents, keys, and the queries they must serve. This is where most ambiguity hides.

## Make the trade-offs explicit

Caching strategy, consistency, sync vs async work, what happens when a dependency is down. Say what you chose and why, in a sentence each.

## Cover failure and abuse

Retries, idempotency, rate limits, bad input from outside. These are the sections graders look for and the ones first drafts skip.

The Design it problems grade your answer against a rubric like a senior interviewer would. Use the feedback to find the sections you habitually leave out.`,
  },
]

export const findGuide = (slug: string | undefined) => guides.find((g) => g.slug === slug)

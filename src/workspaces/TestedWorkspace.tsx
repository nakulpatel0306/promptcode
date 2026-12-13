import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Brief } from '../components/Brief'
import { Chat } from '../components/Chat'
import { CodeView } from '../components/CodeView'
import { ExampleResults } from '../components/ExampleResults'
import { PromptReview } from '../components/PromptReview'
import { TestReport } from '../components/TestReport'
import { WorkspaceBar } from '../components/WorkspaceBar'
import { recordAttempt } from '../lib/progress'
import type { ChatProblem } from '../problems/types'
import { useTestedSession } from './useTestedSession'

const GUIDE: Record<ChatProblem['kind'], { intro: string; checklist: string[] }> = {
  spec: {
    intro: "You can't write code here. Describe the function well enough that the AI gets it right, including the cases the brief doesn't mention.",
    checklist: [
      'The signature and the exact return value, including its type',
      'Two or three concrete input → output examples',
      'What counts as invalid, and what to return then',
      'Edge cases: empty, whitespace, casing, zero, negatives, boundaries',
      'Constraints, like not mutating the input',
    ],
  },
  fix: {
    intro: 'Tell the AI what is wrong and how it should behave instead. Words only. The hidden tests also check that nothing else broke.',
    checklist: [
      'The input that reproduces the bug, and the output you expect',
      'The rule the code should follow, not just the one failing case',
      'Neighbouring cases the same mistake could affect',
      'What must stay exactly as it is',
    ],
  },
  config: {
    intro: 'Direct the AI to write the file. It adds only what you ask for, so anything a senior engineer would expect has to come from you.',
    checklist: [
      'When it should run, and when it must not',
      'Pinned versions instead of "latest"',
      'Least privilege: permissions, users, secrets handling',
      'Speed: caching, cancelling stale runs, small images',
      'What it must never include or ignore',
    ],
  },
  repo: {
    intro: 'The AI can see every file and will edit them for you. Direct the change in words, file by file if it helps.',
    checklist: [
      'Where the new logic should live, and which files change',
      'The feature rules, with concrete numbers',
      'How it interacts with existing behavior (ordering, stacking, rounding)',
      'Invalid and empty inputs, and what happens then',
    ],
  },
}

export function TestedWorkspace({ problem }: { problem: ChatProblem }) {
  const session = useTestedSession(problem, 'drill', 'full')
  const { submission } = session
  const [attemptAt, setAttemptAt] = useState<number | null>(null)
  const [tab, setTab] = useState<'review' | 'chat'>('review')
  const [params] = useSearchParams()

  async function submit() {
    const result = await session.submit()
    if (!result) return
    const at = Date.now()
    setAttemptAt(at)
    setTab('review')
    recordAttempt({
      problemId: problem.id,
      kind: problem.kind,
      mode: 'drill',
      at,
      score: result.score,
      turns: session.turnsUsed,
      tokens: session.tokens,
      missed: result.missed,
    })
  }

  function reset() {
    session.reset()
    setAttemptAt(null)
  }

  const tabs = submission && (
    <div className="seg-tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'review'} className={tab === 'review' ? 'on' : ''} onClick={() => setTab('review')}>
        Prompt review
      </button>
      <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>
        Conversation
      </button>
    </div>
  )

  return (
    <div className="workspace">
      <WorkspaceBar problem={problem} />
      <main className="layout">
        <div className="column">
          <Brief problem={problem} />
          {submission ? (
            <TestReport
              problem={problem}
              submission={submission}
              turnsUsed={session.turnsUsed}
              tokens={session.tokens}
              actions={<button onClick={reset}>Try again</button>}
            />
          ) : (
            <section className="panel code">
              <header>
                <h2>{problem.kind === 'repo' ? 'Files' : problem.kind === 'config' ? problem.fileName : problem.kind === 'fix' ? 'Code' : 'Current code'}</h2>
                <div className="actions">
                  <button disabled={!session.hasCode || session.running} onClick={session.runExamples}>
                    {problem.kind === 'config' ? 'Check syntax' : 'Run examples'}
                  </button>
                  <button className="primary" disabled={!session.hasCode || session.running} onClick={submit}>
                    Submit
                  </button>
                </div>
              </header>
              <CodeView files={session.files} empty={problem.kind === 'config' ? `The AI's ${problem.fileName} shows up here.` : undefined} />
              {session.exampleResults && <ExampleResults results={session.exampleResults} />}
              {session.syntax && <p className={`banner ${session.syntax.ok ? 'good' : 'bad'}`}>{session.syntax.text}</p>}
              <p className="small muted">
                {problem.kind === 'config'
                  ? 'Submit runs the hidden checks against the file, once per attempt.'
                  : 'Examples come from the brief. Submit runs the hidden tests, once per attempt.'}
              </p>
            </section>
          )}
        </div>

        {submission && tab === 'review' ? (
          <section className="panel review-panel">
            <header>
              <h2>Your prompting</h2>
              {tabs}
            </header>
            <PromptReview
              problem={problem}
              messages={session.messages}
              missed={submission.missed}
              testScore={submission.score}
              attemptAt={attemptAt}
              onTokens={session.addTokens}
            />
          </section>
        ) : (
          <Chat
            messages={session.messages}
            turnsLeft={problem.turnLimit - session.turnsUsed}
            sending={session.sending}
            locked={!!submission}
            error={session.error}
            intro={GUIDE[problem.kind].intro}
            checklist={GUIDE[problem.kind].checklist}
            onSend={session.send}
            title={submission ? 'Your prompting' : 'Direct the AI'}
            headerExtra={tabs || undefined}
            initialDraft={params.get('draft') ?? ''}
          />
        )}
      </main>
    </div>
  )
}

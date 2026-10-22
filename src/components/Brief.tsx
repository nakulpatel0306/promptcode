import { KIND_LABELS, type Problem } from '../problems/types'
import { RichText } from './RichText'

export function DifficultyBadge({ difficulty }: { difficulty: Problem['difficulty'] }) {
  return <span className={`difficulty ${difficulty.toLowerCase()}`}>{difficulty}</span>
}

export function Brief({ problem }: { problem: Problem }) {
  return (
    <section className="panel brief">
      <header>
        <h2>{problem.title}</h2>
        <div className="badges">
          <DifficultyBadge difficulty={problem.difficulty} />
          <span className="pill">{KIND_LABELS[problem.kind]}</span>
        </div>
      </header>
      <RichText text={problem.brief} />
    </section>
  )
}

import { Link } from 'react-router'
import { HeroReplay } from '../../components/HeroReplay'
import { isSolved, streak, useAttempts } from '../../lib/progress'
import { problems } from '../../problems'

export function Hero() {
  const attempts = useAttempts()
  const solved = new Set(attempts.filter(isSolved).map((a) => a.problemId)).size

  return (
    <section className="hero">
      <div className="hero-grid" data-speed="0.35" aria-hidden="true" />
      <div className="hero-glow" data-speed="0.15" aria-hidden="true" />
      <h1 data-speed="0.08">
        <span>The AI can write the code.</span>
        <span className="hero-question">Can you tell it what to write?</span>
      </h1>
      <div className="hero-copy">
        <p className="lead">
          Interviews and jobs now assume you build with an AI. What’s left to test is the part it can’t do for you: framing the problem, saying exactly what you
          want, and proving the result works. PromptCode is practice for that part, graded by hidden tests instead of another model’s opinion.
        </p>
        <div className="hero-actions">
          <Link to="/problems" className="button primary large">
            Start practicing
          </Link>
          <a href="#research" className="button large">
            Read the research
          </a>
        </div>
        {attempts.length > 0 && (
          <p className="small muted">
            {solved} of {problems.length} solved, {streak(attempts)} day streak. <Link to="/progress">See your progress</Link>
          </p>
        )}
      </div>
      <div data-speed="-0.06">
        <HeroReplay />
      </div>
      <p className="replay-caption small muted">
        A real drill, replayed. The first prompt sounds complete and the brief’s three examples pass. The hidden tests disagree.
      </p>
    </section>
  )
}

import { PROMPT_DIMENSIONS } from '../../lib/prompts'

const HUES = ['violet', 'coral', 'amber', 'cyan', 'mint']

// The hard limits the grader's calibration rules put on a score (see GRADER_SYSTEM in lib/prompts.ts).
const CAPS: Record<string, string> = {
  clarity: 'Capped at 3 if you use vague words like “properly” or “handle edge cases”.',
  completeness: 'Capped at 3 if a failed test category was never mentioned.',
  precision: 'Capped at 3 by the same vague words as clarity.',
}

export function Rubric() {
  return (
    <div className="rubric">
      <div className="rubric-intro">
        <h3>What your prompts are graded on</h3>
        <p>After each drill a strict review scores your messages from 1 to 5 on each dimension and rewrites the ones that cost you. Most first attempts land at 2 or 3.</p>
      </div>
      <ul className="rubric-tiles">
        {PROMPT_DIMENSIONS.map((d, i) => (
          <li key={d.id} className={`hue-${HUES[i]}`}>
            <h4>{d.label}</h4>
            <p>{d.lookFor}</p>
            {CAPS[d.id] && <p className="rubric-cap">{CAPS[d.id]}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

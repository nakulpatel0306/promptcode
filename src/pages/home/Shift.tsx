import { Link } from 'react-router'
import { demoCode, demoProblem } from '../../lib/demo'
import { loadFunction, runTests } from '../../lib/grader'

const THEN = ['Recalling the algorithm', 'Typing it from memory', 'Knowing every API by heart', 'Writing the boilerplate']
const NOW = [
  'Turning a vague ticket into exact rules',
  'Naming the edge cases before the AI guesses',
  'Reading code you didn’t write and finding the bug',
  'Knowing when to stop prompting and fix it yourself',
]

// The demo drill's real outcome, computed the same way the hero replay does.
const hiddenResults = runTests(
  loadFunction(demoCode, demoProblem.fnName),
  demoProblem.categories.flatMap((c) => c.tests),
)
const HIDDEN = hiddenResults.length
const HIDDEN_PASSED = hiddenResults.filter((r) => r.passed).length

export function Shift() {
  return (
    <>
      <section className="home-section shift" id="shift">
        <h2>The job moved up a level.</h2>
        <p className="section-lead">
          When an AI can produce a working function in seconds, writing code stops being the scarce skill. The scarce skill is everything around it: knowing what
          the function should do in the cases nobody wrote down, and noticing when code that looks right isn’t.
        </p>
        <div className="then-now">
          <div className="era era-then hue-coral">
            <h3>What used to set you apart</h3>
            <ul>
              {THEN.map((t) => (
                <li key={t}>
                  <s>{t}</s>
                </li>
              ))}
            </ul>
          </div>
          <div className="era era-now hue-mint">
            <h3>What sets you apart now</h3>
            <ul>
              {NOW.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="shift-note muted">
          Interviews are following. Meta is reported to have added an AI-enabled coding round in October 2025, and Canva replaced its CS fundamentals round with an
          AI-assisted one in June 2025. <Link to="/companies">See how each company runs it</Link>
        </p>
      </section>

      <section className="home-section skills">
        <h2>Four things the AI can’t do for you</h2>
        <p className="section-lead">Every example below comes from a real drill in the library.</p>
        <div className="bento">
          <article className="bento-card wide hue-violet">
            <header>
              <h3>Specify</h3>
              <p>The model fills every gap with its most likely guess. Name the cases yourself.</p>
            </header>
            <div className="bento-visual chat-visual">
              <p className="bubble vague">Return null if it can’t be parsed.</p>
              <p className="bubble-note bad-note">What can’t be parsed? The AI decides, and “0s” comes back null.</p>
              <p className="bubble exact">“0s” is valid and returns 0. Units are case-insensitive. Non-strings return null, never throw.</p>
              <p className="bubble-note good-note">Every case is now a rule the hidden tests can check.</p>
            </div>
          </article>

          <article className="bento-card hue-amber">
            <header>
              <h3>Decompose</h3>
              <p>One big ask gets one big answer you can’t review.</p>
            </header>
            <div className="bento-visual steps-visual">
              <p className="big-ask">
                <s>Add coupon codes to checkout.</s>
              </p>
              <ol>
                <li>Add the coupon rules to coupons.js</li>
                <li>Apply them in index.js</li>
                <li>Show me the order of discounts and tax</li>
                <li>Then, and only then, touch pricing.js</li>
              </ol>
            </div>
          </article>

          <article className="bento-card hue-coral">
            <header>
              <h3>Verify</h3>
              <p>Passing the examples is not passing.</p>
            </header>
            <div className="bento-visual meter-visual">
              <div className="meter">
                <span>Examples from the brief</span>
                <strong>3 / 3</strong>
                <span className="cells">
                  {[0, 1, 2].map((i) => (
                    <i key={i} className="pass" />
                  ))}
                </span>
              </div>
              <div className="meter">
                <span>Hidden tests</span>
                <strong>
                  {HIDDEN_PASSED} / {HIDDEN}
                </strong>
                <span className="cells">
                  {Array.from({ length: HIDDEN }, (_, i) => (
                    <i key={i} className={i < HIDDEN_PASSED ? 'pass' : 'fail'} />
                  ))}
                </span>
              </div>
            </div>
          </article>

          <article className="bento-card wide hue-cyan">
            <header>
              <h3>Judge</h3>
              <p>Plausible code and correct code look the same until you read it like a reviewer.</p>
            </header>
            <div className="bento-visual code-visual">
              <pre>
                <code>
                  <span className="ln">6</span>
                  {'    const n = parseInt(match[1])\n'}
                  <span className="ln">7</span>
                  {"    total += match[2] === 'h' ? n * 3600 : match[2] === 'm' ? n * 60 : n\n"}
                  <span className="ln">8</span>
                  {'  }\n'}
                  <span className="flagged">
                    <span className="ln">9</span>
                    {'  return total || null'}
                  </span>
                </code>
              </pre>
              <p className="flag-note">Line 9: 0 is falsy, so a zero-second timer comes back as null.</p>
            </div>
          </article>
        </div>
      </section>
    </>
  )
}

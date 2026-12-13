import { findings, timeStudies } from './findings'

// The axis runs from 60% less time to 60% more, so the longest bar (55.8%) nearly fills its side.
const AXIS = 60

export function Research() {
  return (
    <section className="research-band" id="research">
      <div className="band-glow" data-speed="0.3" aria-hidden="true" />
      <div className="home-section research">
        <h2>Same tools, opposite results</h2>
        <p className="section-lead">
          The studies so far agree on one thing: AI makes some developers faster and others slower, more confident and less correct. The tool doesn’t decide
          which. How you use it does.
        </p>

        <figure className="time-chart">
          <figcaption>
            <strong>Time to finish a task with AI, compared with no AI</strong>
            <span className="time-legend">
              <span className="less">Less time</span>
              <span className="more">More time</span>
            </span>
          </figcaption>
          <ul>
            {timeStudies.map((t) => {
              const width = `${(Math.abs(t.change) / AXIS) * 50}%`
              const side = t.change < 0 ? 'less' : 'more'
              return (
                <li key={t.label} className={`time-row ${side} ${t.believed ? 'believed' : ''}`}>
                  <span className="time-label">
                    <strong>{t.label}</strong>
                    <a href={t.href} target="_blank" rel="noreferrer">
                      {t.source}
                    </a>
                  </span>
                  <span className="time-track">
                    <span className="time-bar" style={{ width }}>
                      <span className="time-value">
                        {t.change < 0 ? '−' : '+'}
                        {Math.abs(t.change)}%
                      </span>
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="time-note">
            The METR developers were measured 19% slower, yet estimated afterward that AI had made them 20% faster. The Copilot task was small and well specified;
            the METR tasks were real issues in large codebases the developers knew well.
          </p>
        </figure>

        <ul className="finding-cards">
          {findings.map((f, i) => (
            <li key={f.href} className={`finding-card hue-${f.hue}`} data-speed={-0.04 * i}>
              <p className="finding-figure">
                <strong>{f.figure}</strong>
                <span>{f.unit}</span>
              </p>
              <p className="finding-claim">{f.claim}</p>
              <p className="finding-takeaway">{f.takeaway}</p>
              <a className="finding-source small" href={f.href} target="_blank" rel="noreferrer">
                {f.source}
              </a>
            </li>
          ))}
        </ul>
        <p className="research-close">
          Well-scoped asks, real questions and checking the output are what separate the fast, correct group from the rest. They’re skills, so they can be
          practiced.
        </p>
      </div>
    </section>
  )
}

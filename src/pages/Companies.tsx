import { ArrowRight, Info } from 'lucide-react'
import { Link } from 'react-router'
import { companies, NO_AI_NOTE } from '../companies/companies'
import { useTitle } from '../lib/title'

export function Companies() {
  useTitle('Company formats')
  const hiring = companies.filter((c) => c.type === 'company')
  const platforms = companies.filter((c) => c.type === 'platform')

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Companies</h1>
          <p className="muted lead">
            What AI-allowed interviews look like at specific companies and on the platforms they use, and a mock interview set up to match each one.
          </p>
        </div>
      </div>

      <section className="company-group">
        <h2 className="group-title">Companies</h2>
        <div className="company-grid">
          {hiring.map((c) => (
            <Link key={c.slug} to={`/companies/${c.slug}`} className="company-card">
              <span className="company-initial" aria-hidden="true">
                {c.name[0]}
              </span>
              <span className="company-name">{c.name}</span>
              <span className="company-stance">{c.stance}</span>
              <span className="company-summary muted">{c.summary}</span>
              <span className={`confidence ${c.confidence.toLowerCase()}`}>{c.confidence}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="company-group">
        <h2 className="group-title">Interview platforms</h2>
        <p className="muted small group-note">Many companies run their AI-allowed rounds on these, so the format follows the platform.</p>
        <div className="company-grid two">
          {platforms.map((c) => (
            <Link key={c.slug} to={`/companies/${c.slug}`} className="company-card">
              <span className="company-initial" aria-hidden="true">
                {c.name[0]}
              </span>
              <span className="company-name">{c.name}</span>
              <span className="company-stance">{c.stance}</span>
              <span className="company-summary muted">{c.summary}</span>
              <span className={`confidence ${c.confidence.toLowerCase()}`}>{c.confidence}</span>
            </Link>
          ))}
        </div>
      </section>

      <aside className="note">
        <Info size={18} aria-hidden="true" />
        <div>
          <p>
            {NO_AI_NOTE.text} Policies change and differ by round, so confirm with your recruiter. Everything here comes from public reporting as of October
            2026; “reported” means we couldn’t find the company saying it themselves.
          </p>
          <p className="small">
            {NO_AI_NOTE.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && ' · '}
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </span>
            ))}
          </p>
        </div>
      </aside>

      <Link to="/interview" className="arrow-link">
        Or run a generic mock interview <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </main>
  )
}

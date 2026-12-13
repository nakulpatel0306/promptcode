import { ArrowLeft, ArrowRight, Timer } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { DifficultyBadge } from '../components/Brief'
import { StatusIcon } from '../components/StatusIcon'
import { findCompany } from '../companies/companies'
import { problemStatus, useAttempts } from '../lib/progress'
import { problems } from '../problems'
import { KIND_LABELS } from '../problems/types'
import { NotFound } from './NotFound'
import { useTitle } from '../lib/title'

export function Company() {
  const { slug } = useParams()
  const company = findCompany(slug)
  useTitle(company && `${company.name} interview`)
  const attempts = useAttempts()
  if (!company) return <NotFound />

  const recommended = problems.filter((p) => company.preset.kinds.includes(p.kind)).slice(0, 6)
  const mine = attempts.filter((a) => a.mode === 'interview' && a.company === company.slug)

  return (
    <main className="page company-page">
      <Link to="/companies" className="small arrow-link">
        <ArrowLeft size={14} aria-hidden="true" /> All companies
      </Link>

      <header className="company-hero">
        <span className="company-initial large" aria-hidden="true">
          {company.name[0]}
        </span>
        <div>
          <div className="company-tags">
            <span className="pill">{company.stance}</span>
            <span className={`confidence ${company.confidence.toLowerCase()}`}>{company.confidence}</span>
          </div>
          <h1>{company.name}</h1>
          <p className="lead muted">{company.summary}</p>
        </div>
      </header>

      <div className="company-layout">
        <div className="company-main">
          <section>
            <h2 className="section-title">The format</h2>
            <ul className="fact-list">
              {company.format.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="section-title">What they look for</h2>
            <ul className="fact-list">
              {company.grades.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="section-title">How to prepare</h2>
            <ol className="tip-list">
              {company.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="section-title">Practice these</h2>
            <div className="mini-problems">
              {recommended.map((p) => (
                <Link key={p.id} to={`/problems/${p.id}`} className="mini-problem">
                  <StatusIcon status={problemStatus(attempts, p.id).status} />
                  <span>{p.title}</span>
                  <span className="small muted">{KIND_LABELS[p.kind]}</span>
                  <DifficultyBadge difficulty={p.difficulty} />
                </Link>
              ))}
            </div>
          </section>
          <p className="small muted sources">
            Sources:{' '}
            {company.sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && ' · '}
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </span>
            ))}
            . Formats change and vary by role; confirm with your recruiter.
          </p>
        </div>

        <aside className="company-side">
          <div className="panel preset">
            <Timer size={22} aria-hidden="true" className="preset-icon" />
            <h2>Practice this format</h2>
            <p className="muted small">A mock interview set up to resemble {company.name}’s round. Our approximation, not their exact interview.</p>
            <dl>
              <div>
                <dt>Time</dt>
                <dd>{company.preset.minutes} minutes</dd>
              </div>
              <div>
                <dt>AI assist</dt>
                <dd>{company.preset.assist === 'full' ? 'Full' : 'Light'}</dd>
              </div>
              <div>
                <dt>Problems</dt>
                <dd>{company.preset.kinds.map((k) => KIND_LABELS[k]).join(', ')}</dd>
              </div>
            </dl>
            <Link to={`/interview?company=${company.slug}`} className="button primary">
              Set up interview <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {mine.length > 0 && (
            <div className="panel">
              <h2>Your {company.name} mocks</h2>
              <ul className="verdict-list">
                {mine
                  .slice(-5)
                  .reverse()
                  .map((a) => (
                    <li key={a.at}>
                      <span className="small muted">{new Date(a.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                      <span className={`verdict-chip v-${(a.verdict ?? '').toLowerCase().replace(/\s+/g, '-')}`}>{a.verdict ?? '—'}</span>
                      <span className="score">{a.score}%</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}

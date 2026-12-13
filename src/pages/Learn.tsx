import { ArrowRight, BookOpen, GitBranch } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { guides, type GuideEntry } from '../learn/guides'
import { KIND_LABELS } from '../problems/types'
import { useTitle } from '../lib/title'

const TOPICS = ['All', 'Interviews', 'Prompting', 'Verification', 'DevOps', 'Design'] as const

const CHEATSHEET = [
  { title: 'Inputs', items: ['empty and whitespace', 'wrong types, null', 'casing and formatting'] },
  { title: 'Numbers', items: ['zero is valid', 'negatives', 'rounding and cents'] },
  { title: 'Time', items: ['time zones', 'inclusive ranges', 'weekends'] },
  { title: 'Config', items: ['when it must not run', 'pinned versions', 'least privilege'] },
]

function PracticeLinks({ guide }: { guide: GuideEntry }) {
  return (
    <span className="practice-links">
      {guide.practice.map((k) => (
        <Link key={k} to={`/problems?kind=${k}`} className="tag-link">
          {KIND_LABELS[k]}
        </Link>
      ))}
    </span>
  )
}

export function Learn() {
  useTitle('Learn')
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('All')
  const [featured, ...rest] = guides
  const visible = (topic === 'All' ? rest : guides.filter((g) => g.topic === topic)).filter((g) => topic !== 'All' || g !== featured)

  return (
    <main className="page learn">
      <div className="page-head">
        <div>
          <h1>Learn</h1>
          <p className="muted lead">Short guides on the skills AI-allowed interviews grade. Read one, then drill it on the problems it links to.</p>
        </div>
      </div>

      <div className="learn-layout">
        <div>
          {topic === 'All' && (
            <Link to={`/learn/${featured.slug}`} className="featured-guide">
              <span className="featured-label">
                <BookOpen size={15} aria-hidden="true" /> Start here
              </span>
              <h2>{featured.title}</h2>
              <p>{featured.summary}</p>
              <span className="featured-meta">
                {featured.minutes} min read <ArrowRight size={16} aria-hidden="true" />
              </span>
            </Link>
          )}

          <div className="topic-chips" role="tablist" aria-label="Topics">
            {TOPICS.map((t) => (
              <button key={t} role="tab" aria-selected={topic === t} className={topic === t ? 'on' : ''} onClick={() => setTopic(t)}>
                {t}
              </button>
            ))}
          </div>

          <div className="guide-list">
            {visible.map((g) => (
              <article key={g.slug} className="guide-row">
                <Link to={`/learn/${g.slug}`} className="guide-link">
                  <span className="guide-topic">{g.topic}</span>
                  <h2>{g.title}</h2>
                  <p className="muted">{g.summary}</p>
                </Link>
                <div className="guide-foot">
                  <span className="small muted">{g.minutes} min read</span>
                  <span className="small muted">Practice:</span>
                  <PracticeLinks guide={g} />
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="learn-side">
          <section className="panel cheatsheet">
            <h2>Edge cases at a glance</h2>
            <p className="small muted">What the AI skips unless you say it. The full list is in the checklist guide.</p>
            <div className="cheat-grid">
              {CHEATSHEET.map((c) => (
                <div key={c.title}>
                  <h3>{c.title}</h3>
                  <ul>
                    {c.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <Link to="/learn/edge-case-checklist" className="arrow-link small">
              Open the checklist <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </section>

          <Link to="/companies" className="panel side-link">
            <h2>Interviewing somewhere specific?</h2>
            <p className="small muted">Formats for Meta, Canva, Shopify, Google, HackerRank and CodeSignal, each with a matching mock interview.</p>
            <span className="arrow-link small">
              Companies <ArrowRight size={14} aria-hidden="true" />
            </span>
          </Link>

          <Link to="/problems?kind=config" className="panel side-link">
            <GitBranch size={18} aria-hidden="true" className="side-icon" />
            <h2>New: git and CI/CD drills</h2>
            <p className="small muted">Direct the AI to write workflows, .gitignore files and Dockerfiles that pass a senior review.</p>
          </Link>
        </aside>
      </div>
    </main>
  )
}

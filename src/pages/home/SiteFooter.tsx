import { Link } from 'react-router'
import { GitHubMark } from '../../components/GitHubMark'
import { Logo } from '../../components/Logo'
import { guides } from '../../learn/guides'
import { REPO_URL } from '../../lib/links'

const PRACTICE = [
  { to: '/problems', label: 'Problems' },
  { to: '/interview', label: 'Mock interview' },
  { to: '/companies', label: 'Company formats' },
  { to: '/progress', label: 'Your progress' },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-lead">
          <Logo />
          <p>Practice for the part of software engineering the AI can’t do for you. Open source, and it runs entirely in your browser.</p>
          <a className="footer-github" href={REPO_URL} target="_blank" rel="noreferrer">
            <GitHubMark size={16} />
            Source on GitHub
          </a>
        </div>
        <nav className="footer-col" aria-label="Practice">
          <h2>Practice</h2>
          {PRACTICE.map((l) => (
            <Link key={l.to} to={l.to}>
              {l.label}
            </Link>
          ))}
        </nav>
        <nav className="footer-col" aria-label="Guides">
          <h2>Guides</h2>
          {guides.slice(0, 4).map((g) => (
            <Link key={g.slug} to={`/learn/${g.slug}`}>
              {g.title}
            </Link>
          ))}
        </nav>
        <nav className="footer-col" aria-label="Project">
          <h2>Project</h2>
          <a href="#research">The research</a>
          <a href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">
            How grading works
          </a>
          <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
            MIT license
          </a>
          <a href="https://nakul-patel.dev" target="_blank" rel="noreferrer">
            Built by Nakul Patel
          </a>
        </nav>
      </div>
      <div className="footer-mark" aria-hidden="true">
        <span data-speed="0.08">promptcode</span>
      </div>
      <div className="footer-base">
        <span>Bring your own Anthropic or OpenAI key. No account, no server.</span>
        <span>© 2026 Nakul Patel</span>
      </div>
    </footer>
  )
}

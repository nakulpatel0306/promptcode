import { KeyRound } from 'lucide-react'
import { GitHubMark } from './GitHubMark'
import { Logo } from './Logo'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { REPO_URL } from '../lib/links'
import { modelFor } from '../lib/providers'
import { saveSettings, useSettings } from '../lib/settings'
import { SettingsPanel } from './SettingsPanel'
import { OpenSettings } from './settingsContext'

const NAV = [
  { to: '/problems', label: 'Problems' },
  { to: '/interview', label: 'Mock interview' },
  { to: '/companies', label: 'Companies' },
  { to: '/progress', label: 'Progress' },
  { to: '/learn', label: 'Learn' },
]

// The bar is see-through over the top of the home page and turns to glass once the page scrolls.
function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return scrolled
}

export function Layout() {
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const connected = !!settings.keys[settings.provider]
  const { pathname } = useLocation()
  const scrolled = useScrolled()
  const home = pathname === '/'

  return (
    <OpenSettings.Provider value={() => setOpen(true)}>
      <header className={`topbar ${home && !scrolled ? 'clear' : ''}`}>
        <div className="topbar-shell">
          <Link to="/" className="logo" aria-label="PromptCode home">
            <Logo />
          </Link>
          <nav>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-actions">
            <a href={REPO_URL} className="topbar-github" target="_blank" rel="noreferrer" aria-label="Source on GitHub">
              <GitHubMark />
            </a>
            <button className={`model ${connected ? 'connected-model' : ''}`} onClick={() => setOpen(true)}>
              {connected ? <span className="dot" /> : <KeyRound size={14} aria-hidden="true" />}
              {connected ? modelFor(settings) : 'Connect AI'}
            </button>
            {home && (
              <Link to="/problems" className="button primary topbar-cta">
                Start practicing
              </Link>
            )}
          </div>
        </div>
      </header>
      <Outlet />
      {open && <SettingsPanel settings={settings} onChange={saveSettings} onClose={() => setOpen(false)} />}
    </OpenSettings.Provider>
  )
}

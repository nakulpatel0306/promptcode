import { Logo } from './Logo'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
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

export function Layout() {
  const settings = useSettings()
  const [open, setOpen] = useState(false)
  const connected = !!settings.keys[settings.provider]

  return (
    <OpenSettings.Provider value={() => setOpen(true)}>
      <header className="topbar">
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
        <button className={`ghost model ${connected ? '' : 'disconnected'}`} onClick={() => setOpen(true)}>
          <span className="dot" />
          {connected ? modelFor(settings) : 'Connect your AI'}
        </button>
      </header>
      <Outlet />
      {open && <SettingsPanel settings={settings} onChange={saveSettings} onClose={() => setOpen(false)} />}
    </OpenSettings.Provider>
  )
}

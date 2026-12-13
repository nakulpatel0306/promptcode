import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { useTitle } from '../lib/title'

export function NotFound() {
  useTitle('Page not found')
  return (
    <main className="narrow center-block">
      <h1>Nothing here</h1>
      <p className="muted">That page doesn't exist.</p>
      <Link to="/problems" className="arrow-link">
        Browse problems <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </main>
  )
}

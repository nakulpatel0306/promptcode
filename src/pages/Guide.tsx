import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { RichText } from '../components/RichText'
import { findGuide, guides } from '../learn/guides'
import { KIND_LABELS } from '../problems/types'
import { NotFound } from './NotFound'
import { useTitle } from '../lib/title'

export function Guide() {
  const { slug } = useParams()
  const guide = findGuide(slug)
  useTitle(guide?.title)
  if (!guide) return <NotFound />
  const next = guides[guides.indexOf(guide) + 1]

  return (
    <main className="narrow article">
      <Link to="/learn" className="small arrow-link">
        <ArrowLeft size={14} aria-hidden="true" /> All guides
      </Link>
      <span className="guide-topic">
        {guide.topic} · {guide.minutes} min read
      </span>
      <h1>{guide.title}</h1>
      <p className="muted lead">{guide.summary}</p>
      <RichText text={guide.body} />
      <div className="article-foot">
        <Link to={`/problems?kind=${guide.practice[0]}`} className="button primary">
          Practice: {KIND_LABELS[guide.practice[0]]}
        </Link>
        {next && (
          <Link to={`/learn/${next.slug}`} className="arrow-link">
            Next: {next.title} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>
    </main>
  )
}

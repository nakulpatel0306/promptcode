import type { ReactNode } from 'react'

// Just enough formatting for briefs, chat and guides: paragraphs, ## headings, - lists, > quotes, **bold**, `inline code`, fenced blocks.
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    return part
  })
}

export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>
}

function block(text: string, key: string): ReactNode {
  if (text.startsWith('## ')) return <h3 key={key}>{inline(text.slice(3))}</h3>
  const lines = text.split('\n')
  if (lines.every((l) => l.startsWith('>'))) {
    return (
      <blockquote key={key}>
        <RichText text={lines.map((l) => l.replace(/^> ?/, '')).join('\n')} />
      </blockquote>
    )
  }
  if (lines.every((l) => /^[-*] /.test(l))) {
    return (
      <ul key={key}>
        {lines.map((l, i) => (
          <li key={i}>{inline(l.slice(2))}</li>
        ))}
      </ul>
    )
  }
  if (lines.every((l) => /^\d+\. /.test(l))) {
    return (
      <ol key={key}>
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(/^\d+\. /, ''))}</li>
        ))}
      </ol>
    )
  }
  return <p key={key}>{inline(text)}</p>
}

export function RichText({ text }: { text: string }) {
  // split() with two capture groups yields [text, info, code, text, info, code, ...].
  const parts = text.split(/```([^\n]*)\n?([\s\S]*?)```/g)
  return (
    <div className="rich">
      {parts.map((part, i) =>
        i % 3 === 1 ? null : i % 3 === 2 ? (
          <figure key={i} className="code-block">
            {/\.\w+$/.test(parts[i - 1].trim()) && <figcaption>{parts[i - 1].trim().split(/\s+/).pop()}</figcaption>}
            <pre>{part.trimEnd()}</pre>
          </figure>
        ) : (
          part
            .split(/\n{2,}/)
            .map((p) => p.trim())
            .filter(Boolean)
            .map((p, j) => block(p, `${i}-${j}`))
        ),
      )}
    </div>
  )
}

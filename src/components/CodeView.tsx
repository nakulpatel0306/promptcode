import { useState } from 'react'

type Props = {
  files: Record<string, string>
  editable?: boolean
  onEdit?: (path: string, code: string) => void
  empty?: string
}

export function CodeView({ files, editable, onEdit, empty = "The AI's latest code shows up here." }: Props) {
  const paths = Object.keys(files)
  const [active, setActive] = useState(paths[0])
  const current = active && active in files ? active : paths[0]

  if (!paths.length) return <p className="muted">{empty}</p>

  return (
    <div className="codeview">
      {paths.length > 1 && (
        <div className="tabs" role="tablist">
          {paths.map((p) => (
            <button key={p} role="tab" aria-selected={p === current} className={p === current ? 'on' : ''} onClick={() => setActive(p)}>
              {p}
            </button>
          ))}
        </div>
      )}
      {editable ? (
        <textarea
          className="source editor"
          spellCheck={false}
          value={files[current]}
          onChange={(e) => onEdit?.(current, e.target.value)}
          aria-label={`Edit ${current}`}
        />
      ) : (
        <pre className="source">{files[current]}</pre>
      )}
    </div>
  )
}

import { ArrowUp, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { containsCode } from '../lib/messages'
import { lintPrompt } from '../lib/promptLint'
import type { ChatMessage } from '../lib/providers'
import { RichText } from './RichText'

type Props = {
  messages: ChatMessage[]
  turnsLeft: number
  sending: boolean
  locked: boolean
  error: string | null
  // Interviews allow code in messages; drills are words only.
  allowCode?: boolean
  title?: string
  intro?: string
  // Shown before the first message: what a strong opening message covers.
  checklist?: string[]
  onSend: (text: string) => Promise<boolean>
  // Rendered instead of the header pill, e.g. tabs once the drill is submitted.
  headerExtra?: ReactNode
  // A first message drafted elsewhere, like the home page's try-it box.
  initialDraft?: string
}

export function Chat({ messages, turnsLeft, sending, locked, error, allowCode, title = 'Direct the AI', intro, checklist, onSend, headerExtra, initialDraft = '' }: Props) {
  const [draft, setDraft] = useState(initialDraft)
  const endRef = useRef<HTMLDivElement>(null)
  const isFirst = !messages.some((m) => m.role === 'user')
  const hasCode = !allowCode && containsCode(draft)
  const issues = allowCode ? [] : lintPrompt(draft, isFirst)
  const canSend = draft.trim() && !hasCode && !sending && !locked && turnsLeft > 0

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, sending])

  async function send() {
    if (!canSend) return
    const text = draft.trim()
    setDraft('')
    if (!(await onSend(text))) setDraft(text)
  }

  return (
    <section className="panel chat">
      <header>
        <h2>{title}</h2>
        {headerExtra ?? (
          <span className={`pill ${turnsLeft <= 2 ? 'warn' : ''}`}>
            {turnsLeft} {turnsLeft === 1 ? 'message' : 'messages'} left
          </span>
        )}
      </header>

      <div className="log">
        {messages.length === 0 && (
          <div className="chat-empty">
            {intro && <p>{intro}</p>}
            {checklist && (
              <>
                <h3>A strong first message covers</h3>
                <ul className="check-list">
                  {checklist.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <span className="who">{m.role === 'user' ? 'You' : 'AI'}</span>
            <RichText text={m.content} />
          </div>
        ))}
        {sending && (
          <div className="msg assistant thinking" aria-live="polite">
            <span className="typing">
              <span />
              <span />
              <span />
            </span>
            AI is working
          </div>
        )}
        {error && <div className="msg error">{error}</div>}
        <div ref={endRef} />
      </div>

      {!locked && (
        <div className="composer">
          {(hasCode || issues.length > 0) && (
            <ul className="lint" aria-live="polite">
              {hasCode && (
                <li className="blocking">
                  <TriangleAlert size={14} aria-hidden="true" />
                  That looks like code. In drills you describe the behavior in words.
                </li>
              )}
              {issues.map((issue) => (
                <li key={issue.id}>
                  <TriangleAlert size={14} aria-hidden="true" />
                  {issue.message}
                </li>
              ))}
            </ul>
          )}
          <div className="composer-box">
            <textarea
              value={draft}
              placeholder={turnsLeft === 0 ? 'Out of messages. Submit what you have.' : 'Describe what you want…'}
              disabled={turnsLeft === 0}
              rows={3}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send()
              }}
              aria-label="Message to the AI"
            />
            <button className="primary send" disabled={!canSend} onClick={send} aria-label="Send">
              <ArrowUp size={18} />
            </button>
          </div>
          <p className="small muted composer-hint">⌘↵ to send · every message counts against your score</p>
        </div>
      )}
    </section>
  )
}

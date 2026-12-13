// The mark: a speech bubble (talking to the AI) holding a terminal prompt (the code it writes).
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <path
        d="M8 3h16a5 5 0 0 1 5 5v11a5 5 0 0 1-5 5H14.5l-6.2 4.6a.8.8 0 0 1-1.3-.64V24A5 5 0 0 1 3 19V8a5 5 0 0 1 5-5Z"
        fill="var(--accent)"
      />
      <path d="m10.5 10 4.5 3.5-4.5 3.5" fill="none" stroke="var(--accent-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 17.5h5" stroke="var(--accent-ink)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="logo-lockup">
      <LogoMark size={27} />
      <span className="wordmark">
        prompt<span>code</span>
      </span>
    </span>
  )
}

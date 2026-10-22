import type { DesignProblem } from '../types'

export const urlShortener: DesignProblem = {
  id: 'design-url-shortener',
  kind: 'design',
  title: 'Short links for a marketing team',
  difficulty: 'Medium',
  tags: ['Storage', 'Caching', 'Scale'],
  summary: 'Design a link shortener that survives a viral campaign.',
  brief: `Marketing wants our own short links (\`go.acme.co/x7Kp2\`) instead of a third-party service, mostly so they can see click analytics.

They expect around 50k new links a month, but one campaign last year got 30 million clicks in a day, so redirects need to be fast and never go down. Links can optionally expire.

Write the design you'd hand to an AI agent to build. Cover the parts you think matter; an AI reviewer will grade it.

— Marcus, Eng Manager`,
  rubric: [
    {
      id: 'requirements',
      label: 'Requirements and scale',
      lookFor:
        'Separates functional (create, redirect, expiry, analytics) from non-functional needs, notices reads vastly outnumber writes, and turns 30M clicks/day into a rough peak QPS (~350/s average, several times that at peak).',
    },
    {
      id: 'key-generation',
      label: 'Short code generation',
      lookFor:
        'A concrete scheme (counter + base62, or random codes with collision checks), the code length it implies for the expected volume, and how collisions or guessability are handled.',
    },
    {
      id: 'data-model',
      label: 'Data model and storage',
      lookFor: 'A schema for links (code, target URL, created_at, expires_at, owner) and a justified choice of datastore keyed by code.',
    },
    {
      id: 'redirect-path',
      label: 'Fast redirect path',
      lookFor:
        'Caching hot links (CDN or in-memory cache), 301 vs 302 trade-off (302 keeps analytics accurate), and keeping the redirect path free of slow work.',
    },
    {
      id: 'analytics',
      label: 'Click analytics',
      lookFor: 'Recording clicks asynchronously (queue or log pipeline) rather than writing to the main DB on every redirect, plus what gets captured.',
    },
    {
      id: 'expiry',
      label: 'Expiry handling',
      lookFor: 'Checking expires_at on redirect (and in cache TTLs), what an expired link returns, and cleanup.',
    },
    {
      id: 'failure',
      label: 'Failure modes and abuse',
      lookFor:
        'What happens if the cache or DB is down, rate limiting link creation, and blocking malicious target URLs (phishing/malware).',
    },
  ],
}

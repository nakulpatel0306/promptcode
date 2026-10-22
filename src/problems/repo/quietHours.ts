import type { RepoProblem } from '../types'

const night = { quietHours: { start: '22:00', end: '07:00' } }
const lunch = { quietHours: { start: '13:00', end: '14:00' } }

const push = (id: string, at: number, extra: Record<string, unknown> = {}) => ({ id, channel: 'push', at, ...extra })
const sms = (id: string, at: number, extra: Record<string, unknown> = {}) => ({ id, channel: 'sms', at, ...extra })
const email = (id: string, at: number, extra: Record<string, unknown> = {}) => ({ id, channel: 'email', at, ...extra })
const out = (id: string, channel: string, deliverAt: number) => ({ id, channel, deliverAt })

export const quietHours: RepoProblem = {
  id: 'quiet-hours',
  kind: 'repo',
  title: 'Quiet hours for notifications',
  difficulty: 'Hard',
  tags: ['Scheduling', 'Time zones', 'Business rules'],
  summary: 'Hold notifications during a user\'s quiet hours in a scheduler that already does digests and dedupe.',
  brief: `Users keep complaining about getting pinged at 3am. Can we add quiet hours to the notification scheduler?

Settings get a new \`quietHours: { start: '22:00', end: '07:00' }\`, same clock format as \`digestAt\`. Anything that would go out during quiet hours gets held and delivered when quiet hours end.

\`schedule(notifications, settings)\` should keep returning the same shape. Reminder: \`at\` and \`deliverAt\` are minutes since midnight UTC on day 0, and \`settings.utcOffset\` is the user's offset from UTC in minutes.

— Dana, Platform`,
  fnName: 'schedule',
  entry: 'index.js',
  turnLimit: 12,
  files: {
    'time.js': `const DAY = 24 * 60

function parseClock(text) {
  const [hours, minutes] = text.split(':').map(Number)
  return hours * 60 + minutes
}

function toLocal(at, utcOffset = 0) {
  return at + utcOffset
}

function fromLocal(local, utcOffset = 0) {
  return local - utcOffset
}

// First moment at or after \`at\` when the user's wall clock reads \`clock\` minutes past midnight.
function nextLocalOccurrence(at, clock, utcOffset = 0) {
  const local = toLocal(at, utcOffset)
  const candidate = Math.floor(local / DAY) * DAY + clock
  return fromLocal(candidate >= local ? candidate : candidate + DAY, utcOffset)
}

module.exports = { DAY, parseClock, toLocal, fromLocal, nextLocalOccurrence }
`,
    'channels.js': `const CHANNELS = ['push', 'sms', 'email']

const PRIORITY_RANK = { urgent: 0, normal: 1, low: 2 }

function isEnabled(channel, settings) {
  if (!CHANNELS.includes(channel)) return false
  const muted = settings.muted || []
  return !muted.includes(channel)
}

function priorityRank(priority) {
  return PRIORITY_RANK[priority || 'normal']
}

module.exports = { CHANNELS, isEnabled, priorityRank }
`,
    'delivery.js': `const { parseClock, nextLocalOccurrence } = require('./time.js')

const DEFAULT_DIGEST_AT = '08:00'

// Digest emails wait for the user's daily digest instead of going out one by one.
function deliveryTime(notification, settings) {
  if (notification.channel === 'email' && notification.digest) {
    const clock = parseClock(settings.digestAt || DEFAULT_DIGEST_AT)
    return nextLocalOccurrence(notification.at, clock, settings.utcOffset)
  }
  return notification.at
}

function withDeliveryTime(notification, settings) {
  return { ...notification, deliverAt: deliveryTime(notification, settings) }
}

module.exports = { deliveryTime, withDeliveryTime }
`,
    'index.js': `const { isEnabled, priorityRank } = require('./channels.js')
const { withDeliveryTime } = require('./delivery.js')

const DEDUPE_WINDOW = 60

function byDelivery(a, b) {
  return a.deliverAt - b.deliverAt || priorityRank(a.priority) - priorityRank(b.priority) || a.id.localeCompare(b.id)
}

// Repeats of the same alert on the same channel inside the window are noise; only the first goes out.
function dedupe(sorted) {
  const lastSent = {}
  return sorted.filter((n) => {
    if (!n.key) return true
    const slot = n.channel + ':' + n.key
    if (slot in lastSent && n.deliverAt - lastSent[slot] < DEDUPE_WINDOW) return false
    lastSent[slot] = n.deliverAt
    return true
  })
}

function schedule(notifications, settings = {}) {
  const deliveries = notifications
    .filter((n) => isEnabled(n.channel, settings))
    .map((n) => withDeliveryTime(n, settings))
    .sort(byDelivery)
  return dedupe(deliveries).map((n) => ({ id: n.id, channel: n.channel, deliverAt: n.deliverAt }))
}

module.exports = { schedule }
`,
  },
  examples: [
    {
      args: [[push('n1', 800), push('n2', 700), sms('n3', 830)], lunch],
      expected: [out('n2', 'push', 700), out('n1', 'push', 840), out('n3', 'sms', 840)],
    },
    { args: [[push('n1', 1380)], night], expected: [out('n1', 'push', 1860)] },
    { args: [[push('n1', 1380), email('n2', 1200)], {}], expected: [out('n2', 'email', 1200), out('n1', 'push', 1380)] },
  ],
  categories: [
    {
      id: 'channels',
      label: 'Channels and ordering unchanged',
      missed: 'Muting, unknown channels or ordering broke. Ask the AI to keep the existing pipeline in index.js intact and only add a step.',
      tests: [
        {
          args: [[push('n1', 600), sms('n2', 500), email('n3', 550), { id: 'n4', channel: 'fax', at: 100 }], { muted: ['sms'] }],
          expected: [out('n3', 'email', 550), out('n1', 'push', 600)],
        },
        {
          args: [[push('n1', 600), push('n2', 600, { priority: 'urgent' })], {}],
          expected: [out('n2', 'push', 600), out('n1', 'push', 600)],
        },
      ],
    },
    {
      id: 'digest-dedupe',
      label: 'Digests and dedupe unchanged',
      missed: 'Digest batching or dedupe changed. Tell the AI those features must behave exactly as before when quiet hours aren\'t set.',
      tests: [
        {
          args: [[email('n1', 1500, { digest: true }), email('n2', 1500)], { digestAt: '08:00' }],
          expected: [out('n2', 'email', 1500), out('n1', 'email', 1920)],
        },
        {
          args: [[email('n1', 600, { digest: true })], { digestAt: '09:00', utcOffset: -300 }],
          expected: [out('n1', 'email', 840)],
        },
        {
          args: [
            [
              push('n1', 100, { key: 'build' }),
              push('n2', 130, { key: 'build' }),
              push('n3', 170, { key: 'build' }),
              email('n4', 130, { key: 'build' }),
            ],
            {},
          ],
          expected: [out('n1', 'push', 100), out('n4', 'email', 130), out('n3', 'push', 170)],
        },
      ],
    },
    {
      id: 'basic',
      label: 'Daytime quiet hours',
      missed: 'Notifications inside a simple window weren\'t held to its end. Describe the core behaviour precisely: held until `end`, not dropped.',
      tests: [
        {
          args: [[push('n1', 800), push('n2', 700), sms('n3', 830)], lunch],
          expected: [out('n2', 'push', 700), out('n1', 'push', 840), out('n3', 'sms', 840)],
        },
      ],
    },
    {
      id: 'overnight',
      label: 'Window crossing midnight',
      missed: '22:00 to 07:00 crosses midnight. Spell out that a notification at 23:00 is held until 07:00 the next day, not 07:00 the same day.',
      tests: [
        { args: [[push('n1', 1380)], night], expected: [out('n1', 'push', 1860)] },
        { args: [[push('n1', 1560)], night], expected: [out('n1', 'push', 1860)] },
        { args: [[push('n1', 1000)], night], expected: [out('n1', 'push', 1000)] },
      ],
    },
    {
      id: 'boundaries',
      label: 'Exactly at start or end',
      missed: 'Say whether the window includes its edges. Here quiet hours start at `start` and are over at `end`.',
      tests: [
        { args: [[push('n1', 1320)], night], expected: [out('n1', 'push', 1860)] },
        { args: [[push('n1', 420)], night], expected: [out('n1', 'push', 420)] },
        { args: [[push('n1', 419)], night], expected: [out('n1', 'push', 420)] },
      ],
    },
    {
      id: 'multi-day',
      label: 'Later days',
      missed: 'Times run across many days. Ask for the window to repeat every day, not just on day 0.',
      tests: [
        { args: [[push('n1', 5720)], night], expected: [out('n1', 'push', 6180)] },
        { args: [[push('n1', 2940)], night], expected: [out('n1', 'push', 3300)] },
      ],
    },
    {
      id: 'urgent',
      label: 'Urgent notifications',
      missed: 'Security codes and outage alerts can\'t wait until morning. Say `priority: \'urgent\'` bypasses quiet hours; everything else is held.',
      tests: [
        { args: [[push('n1', 1380, { priority: 'urgent' })], night], expected: [out('n1', 'push', 1380)] },
        { args: [[sms('n1', 60, { priority: 'urgent' })], night], expected: [out('n1', 'sms', 60)] },
        { args: [[push('n1', 1380, { priority: 'low' })], night], expected: [out('n1', 'push', 1860)] },
      ],
    },
    {
      id: 'email-exempt',
      label: 'Email isn\'t held',
      missed: 'Email doesn\'t buzz anyone\'s phone. Say quiet hours only apply to push and SMS.',
      tests: [
        {
          args: [[email('n1', 1380), push('n2', 1380)], night],
          expected: [out('n1', 'email', 1380), out('n2', 'push', 1860)],
        },
        {
          args: [[email('n1', 1380, { digest: true })], { ...night, digestAt: '06:30' }],
          expected: [out('n1', 'email', 1830)],
        },
      ],
    },
    {
      id: 'timezone',
      label: 'User\'s local time',
      missed: 'Quiet hours are on the user\'s wall clock, like `digestAt`. Tell the AI to apply `utcOffset` (the helpers in time.js already do).',
      tests: [
        { args: [[push('n1', 1260)], { ...night, utcOffset: 120 }], expected: [out('n1', 'push', 1740)] },
        { args: [[push('n1', 1500)], { ...night, utcOffset: 120 }], expected: [out('n1', 'push', 1740)] },
        { args: [[push('n1', 120)], { ...night, utcOffset: -300 }], expected: [out('n1', 'push', 120)] },
        { args: [[push('n1', 300)], { ...night, utcOffset: -300 }], expected: [out('n1', 'push', 720)] },
      ],
    },
    {
      id: 'held-order',
      label: 'Held notifications in order',
      missed: 'Held notifications must be sorted by their new delivery time alongside everything else, with urgent first on ties.',
      tests: [
        {
          args: [
            [push('n1', 1400), push('n2', 1800), email('n3', 1700), push('n4', 1900), push('n5', 1850, { priority: 'urgent' })],
            night,
          ],
          expected: [
            out('n3', 'email', 1700),
            out('n5', 'push', 1850),
            out('n1', 'push', 1860),
            out('n2', 'push', 1860),
            out('n4', 'push', 1900),
          ],
        },
        {
          args: [[push('n1', 1400), push('n2', 1860, { priority: 'urgent' })], night],
          expected: [out('n2', 'push', 1860), out('n1', 'push', 1860)],
        },
      ],
    },
    {
      id: 'held-dedupe',
      label: 'Dedupe after holding',
      missed: 'Three copies of the same alert held overnight all land at 07:00. Ask for dedupe to run on the held delivery times.',
      tests: [
        {
          args: [
            [
              push('n1', 1340, { key: 'deploy' }),
              push('n2', 1600, { key: 'deploy' }),
              push('n3', 1890, { key: 'deploy' }),
              sms('n4', 1500, { key: 'deploy' }),
            ],
            night,
          ],
          expected: [out('n1', 'push', 1860), out('n4', 'sms', 1860)],
        },
      ],
    },
    {
      id: 'empty-window',
      label: 'Start equals end',
      missed: 'A window like 09:00 to 09:00 is a mis-set preference. Say it means no quiet hours, not a 24-hour mute.',
      tests: [
        {
          args: [[push('n1', 540), push('n2', 1380)], { quietHours: { start: '09:00', end: '09:00' } }],
          expected: [out('n1', 'push', 540), out('n2', 'push', 1380)],
        },
      ],
    },
  ],
}

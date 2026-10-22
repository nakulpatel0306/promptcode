import type { ReviewProblem } from '../types'

export const renderEventList: ReviewProblem = {
  id: 'render-event-list',
  kind: 'review',
  title: 'Upcoming events sidebar',
  difficulty: 'Medium',
  tags: ['HTML', 'Dates', 'Security'],
  summary: 'Review an AI-written HTML renderer for user-created calendar events.',
  brief: `Your AI assistant wrote this for the ticket below. Review it before it ships.

> **WEB-418:** Render the "Upcoming" sidebar. \`renderEventList(events, now)\` takes events shaped \`{ title, startsAt, location, attendees }\` (\`startsAt\` is an ISO string in UTC, \`attendees\` an array of names) and \`now\`, a \`Date\`.
>
> Show events starting between now and 7 days from now, soonest first, at most 10. Each item gets a day label in the **user's local time**: \`Today\`, \`Tomorrow\`, or the weekday name. Show the first 3 attendees and \`+N others\` for the rest.
>
> Titles, locations and attendee names are all typed by users. Return an HTML string.

Click every line that contains a bug.`,
  code: `const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_MS = 24 * 60 * 60 * 1000

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function dayLabel(date, now) {
  const startOfToday = new Date(now)
  startOfToday.setUTCHours(0, 0, 0, 0)
  const diffDays = Math.floor((date - startOfToday) / DAY_MS)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  return WEEKDAYS[date.getDay()]
}

function attendeeSummary(attendees) {
  const shown = attendees.slice(0, 3).map(escapeHtml).join(', ')
  const others = attendees.length - 3
  return others > 0 ? \`\${shown} +\${others} others\` : shown
}

function renderEventList(events, now) {
  const horizon = now.getTime() + 7 * DAY_MS
  const upcoming = events
    .map((event) => ({ ...event, start: new Date(event.startsAt) }))
    .filter((event) => event.start >= now || event.start <= horizon)
    .sort((a, b) => a.start - b.start)
    .slice(0, 10)

  if (upcoming.length === 0) {
    return '<p class="empty">No upcoming events</p>'
  }

  const items = upcoming.map((event) => \`
    <li class="event">
      <span class="event-day">\${dayLabel(event.start, now)}</span>
      <strong class="event-title">\${event.title}</strong>
      <span class="event-location">\${escapeHtml(event.location)}</span>
      <span class="event-people">\${attendeeSummary(event.attendees)}</span>
    </li>\`)

  return \`<ul class="event-list">\${items}</ul>\`
}`,
  bugs: [
    {
      lines: [14, 14],
      title: 'Day boundary computed in UTC',
      explanation:
        '`setUTCHours(0, ...)` finds midnight UTC, not the user\'s midnight. For anyone west or east of UTC, events near midnight get the wrong Today/Tomorrow label. Use `setHours(0, 0, 0, 0)`.',
    },
    {
      lines: [31, 31],
      title: 'Window filter uses || instead of &&',
      explanation:
        'Every date is either after now or before the horizon, so this keeps everything: past events and events months away both show up. Both conditions must hold.',
    },
    {
      lines: [42, 42],
      title: 'Event title is not escaped',
      explanation:
        'Location and attendees go through `escapeHtml`, but the title is interpolated raw. A title like `<img src=x onerror=...>` runs script in every viewer\'s sidebar.',
    },
    {
      lines: [47, 47],
      title: 'Array interpolated into the string',
      explanation:
        '`items` is an array; putting it in a template literal calls `toString()`, which joins with commas. Every item is followed by a stray `,` in the page. Use `items.join(\'\')`.',
    },
  ],
}

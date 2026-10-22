import type { DesignProblem } from '../types'

export const notifications: DesignProblem = {
  id: 'design-notifications',
  kind: 'design',
  title: 'A notification service',
  difficulty: 'Hard',
  tags: ['Queues', 'Reliability', 'Rate limiting'],
  summary: 'Send push, email and SMS without spamming or losing messages.',
  brief: `Every team is sending notifications their own way and users are getting spammed. We want one service that other teams call to notify a user, and it decides how to deliver: push, email or SMS.

Users must be able to mute channels and set quiet hours. Some notifications are critical (password resets) and must arrive; marketing ones can be dropped. We have about 20 million users.

Write the design you'd hand to an AI agent to build. An AI reviewer will grade it.

— Aisha, Staff Engineer`,
  rubric: [
    {
      id: 'api',
      label: 'API for other teams',
      lookFor: 'A clear send API (user, type/template, priority, payload, idempotency key) and whether it is sync or async for callers.',
    },
    {
      id: 'preferences',
      label: 'Preferences and quiet hours',
      lookFor: 'Where per-user channel preferences and quiet hours live, time zones, and that critical messages can bypass quiet hours.',
    },
    {
      id: 'queueing',
      label: 'Queueing and priority',
      lookFor: 'A queue between intake and delivery, separate priorities or queues so marketing floods cannot delay critical messages.',
    },
    {
      id: 'delivery',
      label: 'Delivery and retries',
      lookFor: 'Per-channel workers calling providers (APNs/FCM, email, SMS), retries with backoff, dead-letter handling, and fallback to another channel for critical messages.',
    },
    {
      id: 'dedup',
      label: 'Deduplication and rate limits',
      lookFor: 'Idempotency keys so retries do not double-send, plus per-user frequency caps to stop spam.',
    },
    {
      id: 'scale',
      label: 'Scale estimates',
      lookFor: 'Rough volume from 20M users (messages/day, peak per second) and how workers scale horizontally.',
    },
    {
      id: 'observability',
      label: 'Tracking and observability',
      lookFor: 'Delivery status per message (queued, sent, delivered, failed), provider webhooks, and alerting when critical delivery fails.',
    },
  ],
}

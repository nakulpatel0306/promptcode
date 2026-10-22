import type { ReviewProblem } from '../types'

export const priceFetcher: ReviewProblem = {
  id: 'price-fetcher',
  kind: 'review',
  title: 'Cached price fetcher',
  difficulty: 'Hard',
  tags: ['Async', 'Caching', 'Retries'],
  summary: 'Review an AI-written caching and retry wrapper around a flaky pricing API.',
  brief: `Your AI assistant wrote this for the ticket below. Review it before it ships.

> **API-77:** The pricing service is slow and flaky. Wrap it: \`createPriceFetcher(fetchPrice, options)\` returns an async \`getPrice(sku, { quantity, discountPercent })\` that resolves to the line total in cents, rounded to the nearest cent. \`fetchPrice(sku)\` returns a promise of the unit price in cents.
>
> - Cache successful prices for \`ttlMs\`, default **60 seconds**.
> - Concurrent calls for the same SKU share one in-flight request.
> - Retry failures up to \`maxRetries\` times (default 2, so at most 3 attempts), backing off 100ms, 200ms, 400ms…
> - Never cache a failure: after a request fails for good, the next call for that SKU tries again.

Click every line that contains a bug.`,
  code: `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function createPriceFetcher(fetchPrice, { ttlMs = 60, maxRetries = 2 } = {}) {
  const cache = new Map()
  const inFlight = new Map()

  async function fetchWithRetry(sku) {
    let attempt = 0
    while (true) {
      try {
        return fetchPrice(sku)
      } catch (err) {
        attempt++
        if (attempt >= maxRetries) throw err
        await sleep(100 * 2 ** (attempt - 1))
      }
    }
  }

  async function loadUnitPrice(sku) {
    const cached = cache.get(sku)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.price
    }
    if (inFlight.has(sku)) {
      return inFlight.get(sku)
    }

    const request = fetchWithRetry(sku)
    inFlight.set(sku, request)
    const price = await request
    inFlight.delete(sku)
    cache.set(sku, { price, expiresAt: Date.now() + ttlMs })
    return price
  }

  async function getPrice(sku, { quantity = 1, discountPercent = 0 } = {}) {
    const unitPrice = await loadUnitPrice(sku)
    const total = unitPrice * quantity * (100 - discountPercent)
    return Math.round(total / 100)
  }

  return getPrice
}`,
  bugs: [
    {
      lines: [3, 3],
      title: 'TTL default is 60 milliseconds',
      explanation:
        'The ticket says 60 seconds, but `ttlMs` is compared against `Date.now()`, which is in milliseconds. `60` means the cache expires almost immediately. It should be `60_000`.',
    },
    {
      lines: [11, 11],
      title: 'Missing await inside try',
      explanation:
        '`return fetchPrice(sku)` hands back the promise without awaiting it, so a rejection happens outside the `try` and the `catch` never runs. Nothing is ever retried. Use `return await fetchPrice(sku)`.',
    },
    {
      lines: [14, 14],
      title: 'One retry too few',
      explanation:
        'With `>=`, the second failure throws: that\'s 2 attempts, not the 3 the ticket asks for. It should be `attempt > maxRetries`.',
    },
    {
      lines: [31, 32],
      title: 'Failed requests stay in flight forever',
      explanation:
        'If `request` rejects, `inFlight.delete` never runs. Every later call for that SKU gets the same rejected promise, so the failure is effectively cached. Clean up in a `finally`.',
    },
  ],
}

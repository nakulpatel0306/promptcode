import type { ReviewProblem } from '../types'

export const summarizeOrders: ReviewProblem = {
  id: 'summarize-orders',
  kind: 'review',
  title: 'Order summary widget',
  difficulty: 'Easy',
  tags: ['Arrays', 'Sorting', 'Mutation'],
  summary: 'Review an AI-written revenue summary for the admin dashboard.',
  brief: `Your AI assistant wrote this for the ticket below. Review it before it ships.

> **DASH-212:** The admin dashboard needs \`summarizeOrders(orders)\`. Each order is \`{ id, customerId, total, status, createdAt }\`, with \`total\` in cents and \`createdAt\` an ISO string. Ignore orders whose status is \`'cancelled'\`.
>
> Return \`{ revenue, orderCount, averageOrder, topCustomers, lastOrderAt }\`. \`topCustomers\` is the 5 biggest spenders, highest first, as \`{ customerId, spend }\`. \`averageOrder\` is rounded to the cent and is \`0\` when there are no orders. \`lastOrderAt\` is the \`createdAt\` of the newest order, or \`null\`.
>
> The same \`orders\` array feeds the table next to the widget, which shows it in its original order.

Click every line that contains a bug.`,
  code: `function summarizeOrders(orders) {
  const sorted = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  const completed = sorted.filter((order) => order.status !== 'canceled')

  let revenue = 0
  for (let i = 1; i < completed.length; i++) {
    revenue += completed[i].total
  }

  const spendByCustomer = new Map()
  for (const order of completed) {
    const current = spendByCustomer.get(order.customerId) ?? 0
    spendByCustomer.set(order.customerId, current + order.total)
  }

  const topCustomers = [...spendByCustomer.entries()]
    .map(([customerId, spend]) => ({ customerId, spend }))
    .sort((a, b) => a.spend - b.spend)
    .slice(0, 5)

  const averageOrder = Math.round(revenue / completed.length)

  return {
    revenue,
    orderCount: completed.length,
    averageOrder,
    topCustomers,
    lastOrderAt: completed.length > 0 ? completed[0].createdAt : null,
  }
}`,
  bugs: [
    {
      lines: [2, 2],
      title: 'Sorts the caller\'s array in place',
      explanation:
        '`Array.prototype.sort` mutates. The table that shares `orders` will suddenly render newest-first. Copy first: `[...orders].sort(...)` or `orders.toSorted(...)`.',
    },
    {
      lines: [3, 3],
      title: 'Status spelled differently from the data',
      explanation:
        'The ticket says `\'cancelled\'`; the filter checks `\'canceled\'`, so nothing is ever excluded and cancelled orders count as revenue.',
    },
    {
      lines: [6, 6],
      title: 'Revenue loop skips the first order',
      explanation: 'The loop starts at `i = 1`, so the newest order is never added to revenue.',
    },
    {
      lines: [18, 18],
      title: 'Top customers sorted lowest first',
      explanation:
        '`a.spend - b.spend` sorts ascending, so `slice(0, 5)` returns the five smallest spenders. It should be `b.spend - a.spend`.',
    },
    {
      lines: [21, 21],
      title: 'Average is NaN with no orders',
      explanation: 'With no completed orders this is `0 / 0`, which is `NaN`, not the `0` the ticket asks for.',
    },
  ],
}

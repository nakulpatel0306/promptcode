import { describe, expect, test } from 'bun:test'
import { failingCategories, failingExamples } from '../testing'
import { checkoutCoupons } from './checkoutCoupons'
import { quietHours } from './quietHours'

const couponTable = `const COUPONS = {
  SAVE10: { type: 'percent', value: 10 },
  WELCOME5: { type: 'fixed', value: 500 },
  BIG20: { type: 'percent', value: 20, minSubtotal: 10000 },
  SUMMER15: { type: 'percent', value: 15, validUntil: '2026-08-31' },
}
`

const checkoutReference = {
  ...checkoutCoupons.files,
  'coupons.js': `${couponTable}
function normalizeCode(code) {
  return typeof code === 'string' ? code.trim().toUpperCase() : ''
}

function couponDiscount(code, { subtotal, remaining, date }) {
  const coupon = Object.hasOwn(COUPONS, code) ? COUPONS[code] : null
  if (!coupon) return 0
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) return 0
  if (coupon.validUntil && (!date || date > coupon.validUntil)) return 0
  const amount = coupon.type === 'percent' ? Math.round((remaining * coupon.value) / 100) : coupon.value
  return Math.min(amount, remaining)
}

module.exports = { COUPONS, normalizeCode, couponDiscount }
`,
  'index.js': `const { normalizeItems, subtotal, itemCount } = require('./cart.js')
const { memberDiscount, shippingFor, taxFor } = require('./pricing.js')
const { normalizeCode, couponDiscount } = require('./coupons.js')

const totalOf = (discounts) => discounts.reduce((sum, d) => sum + d.amount, 0)

function checkout(cart, options = {}) {
  const items = normalizeItems(cart.items)
  const sub = subtotal(items)
  const discounts = []

  if (options.member) {
    const amount = memberDiscount(sub)
    if (amount > 0) discounts.push({ label: 'Member 5%', amount })
  }

  const code = normalizeCode(options.coupon)
  const couponAmount = couponDiscount(code, { subtotal: sub, remaining: sub - totalOf(discounts), date: options.date })
  if (couponAmount > 0) discounts.push({ label: code, amount: couponAmount })

  const discounted = sub - totalOf(discounts)
  const shipping = shippingFor(sub, itemCount(items))
  const tax = taxFor(discounted)

  return { subtotal: sub, discounts, shipping, tax, total: discounted + shipping + tax }
}

module.exports = { checkout }
`,
}

const checkoutNaive = {
  ...checkoutCoupons.files,
  'coupons.js': `${couponTable}
function findCoupon(code) {
  return COUPONS[code] || null
}

function couponAmount(coupon, amount) {
  return coupon.type === 'percent' ? Math.round((amount * coupon.value) / 100) : coupon.value
}

module.exports = { COUPONS, findCoupon, couponAmount }
`,
  'index.js': checkoutCoupons.files['index.js']
    .replace(
      "require('./pricing.js')",
      "require('./pricing.js')\nconst { findCoupon, couponAmount } = require('./coupons.js')",
    )
    .replace(
      '  const discounted',
      `  const coupon = findCoupon(options.coupon)
  if (coupon) discounts.push({ label: options.coupon, amount: couponAmount(coupon, sub) })

  const discounted`,
    ),
}

const quietReference = {
  ...quietHours.files,
  'delivery.js': `const { DAY, parseClock, toLocal, nextLocalOccurrence } = require('./time.js')

const DEFAULT_DIGEST_AT = '08:00'
const QUIET_CHANNELS = ['push', 'sms']

function deliveryTime(notification, settings) {
  if (notification.channel === 'email' && notification.digest) {
    const clock = parseClock(settings.digestAt || DEFAULT_DIGEST_AT)
    return nextLocalOccurrence(notification.at, clock, settings.utcOffset)
  }
  return notification.at
}

function holdForQuietHours(notification, at, settings) {
  const quiet = settings.quietHours
  if (!quiet || notification.priority === 'urgent' || !QUIET_CHANNELS.includes(notification.channel)) return at
  const start = parseClock(quiet.start)
  const end = parseClock(quiet.end)
  if (start === end) return at
  const minute = ((toLocal(at, settings.utcOffset) % DAY) + DAY) % DAY
  const inside = start < end ? minute >= start && minute < end : minute >= start || minute < end
  return inside ? nextLocalOccurrence(at, end, settings.utcOffset) : at
}

function withDeliveryTime(notification, settings) {
  return { ...notification, deliverAt: holdForQuietHours(notification, deliveryTime(notification, settings), settings) }
}

module.exports = { deliveryTime, withDeliveryTime }
`,
}

const quietNaive = {
  ...quietHours.files,
  'delivery.js': quietHours.files['delivery.js']
    .replace("const { parseClock, nextLocalOccurrence }", "const { DAY, parseClock, nextLocalOccurrence }")
    .replace(
      '  return notification.at\n}',
      `  const at = notification.at
  if (settings.quietHours) {
    const start = parseClock(settings.quietHours.start)
    const end = parseClock(settings.quietHours.end)
    const minute = at % DAY
    const inQuiet = start < end ? minute >= start && minute < end : minute >= start || minute < end
    if (inQuiet) return at - minute + end + (minute >= end ? DAY : 0)
  }
  return at
}`,
    ),
}

describe('checkout coupons', () => {
  test('naive edits actually changed the starter', () => {
    expect(checkoutNaive['index.js']).toContain('findCoupon(options.coupon)')
  })

  test('reference passes every category', () => {
    expect(failingCategories(checkoutCoupons, checkoutReference)).toEqual([])
  })

  test('starter passes the regression categories only', () => {
    expect(failingCategories(checkoutCoupons, checkoutCoupons.files)).toEqual([
      'percent',
      'fixed',
      'code-format',
      'minimum-spend',
      'expiry',
      'fixed-cap',
      'stacking',
      'rounding',
    ])
  })

  test('naive implementation passes the examples but misses the edge cases', () => {
    expect(failingExamples(checkoutCoupons, checkoutNaive)).toBe(0)
    expect(failingCategories(checkoutCoupons, checkoutNaive)).toEqual([
      'code-format',
      'minimum-spend',
      'expiry',
      'fixed-cap',
      'stacking',
      'empty-cart',
    ])
  })
})

describe('quiet hours', () => {
  test('naive edits actually changed the starter', () => {
    expect(quietNaive['delivery.js']).toContain('inQuiet')
  })

  test('reference passes every category', () => {
    expect(failingCategories(quietHours, quietReference)).toEqual([])
  })

  test('starter passes the regression categories only', () => {
    expect(failingCategories(quietHours, quietHours.files)).toEqual([
      'basic',
      'overnight',
      'boundaries',
      'multi-day',
      'urgent',
      'email-exempt',
      'timezone',
      'held-order',
      'held-dedupe',
    ])
  })

  test('naive implementation passes the examples but misses the edge cases', () => {
    expect(failingExamples(quietHours, quietNaive)).toBe(0)
    expect(failingCategories(quietHours, quietNaive)).toEqual([
      'urgent',
      'email-exempt',
      'timezone',
      'held-order',
      'empty-window',
    ])
  })
})

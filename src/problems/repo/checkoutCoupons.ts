import type { RepoProblem } from '../types'

const cartA = { items: [{ sku: 'mug', price: 1250, qty: 2 }] }
const cartB = { items: [{ sku: 'tee', price: 2000, qty: 3 }] }
const cartBig = { items: [{ sku: 'lamp', price: 5000, qty: 2 }] }
const cartSmall = { items: [{ sku: 'sticker', price: 300, qty: 1 }] }
const cartOdd = { items: [{ sku: 'book', price: 1999, qty: 1 }] }
const emptyCart = { items: [] }
const today = '2026-10-21'

const cartANoCoupon = { subtotal: 2500, discounts: [], shipping: 599, tax: 200, total: 3299 }
const cartASave10 = {
  subtotal: 2500,
  discounts: [{ label: 'SAVE10', amount: 250 }],
  shipping: 599,
  tax: 180,
  total: 3029,
}
const cartAWelcome5 = {
  subtotal: 2500,
  discounts: [{ label: 'WELCOME5', amount: 500 }],
  shipping: 599,
  tax: 160,
  total: 2759,
}
const emptySummary = { subtotal: 0, discounts: [], shipping: 0, tax: 0, total: 0 }

export const checkoutCoupons: RepoProblem = {
  id: 'checkout-coupons',
  kind: 'repo',
  title: 'Coupon codes at checkout',
  difficulty: 'Medium',
  tags: ['E-commerce', 'Money', 'Business rules'],
  summary: 'Wire marketing\'s coupon codes into an existing checkout without breaking the member discount.',
  brief: `Hey! Marketing wants coupon codes at checkout for the launch. They've already put the codes in \`coupons.js\`, so it's mostly wiring.

\`checkout(cart, options)\` should take the code the customer typed as \`options.coupon\` and apply it. Applied coupons go in \`discounts\` like the member discount does, labelled with the code, e.g. \`{ label: 'SAVE10', amount: 250 }\`.

All money is in cents. The order date comes in as \`options.date\` (\`YYYY-MM-DD\`) if you need it. Thanks!

— Sam, Growth`,
  fnName: 'checkout',
  entry: 'index.js',
  turnLimit: 10,
  files: {
    'cart.js': `function normalizeItems(items) {
  return (items || []).filter((item) => item.qty > 0)
}

function lineTotal(item) {
  return item.price * item.qty
}

function subtotal(items) {
  return items.reduce((sum, item) => sum + lineTotal(item), 0)
}

function itemCount(items) {
  return items.reduce((sum, item) => sum + item.qty, 0)
}

module.exports = { normalizeItems, lineTotal, subtotal, itemCount }
`,
    'pricing.js': `const TAX_RATE = 0.08
const SHIPPING_FEE = 599
const FREE_SHIPPING_FROM = 5000
const MEMBER_RATE = 0.05

function memberDiscount(amount) {
  return Math.round(amount * MEMBER_RATE)
}

// Free shipping is advertised on the sticker price, so it ignores discounts.
function shippingFor(subtotal, itemCount) {
  if (itemCount === 0) return 0
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE
}

function taxFor(amount) {
  return Math.round(amount * TAX_RATE)
}

module.exports = { memberDiscount, shippingFor, taxFor }
`,
    'coupons.js': `// Maintained by marketing. Fixed values are in cents, percent values are whole percents.
const COUPONS = {
  SAVE10: { type: 'percent', value: 10 },
  WELCOME5: { type: 'fixed', value: 500 },
  BIG20: { type: 'percent', value: 20, minSubtotal: 10000 },
  SUMMER15: { type: 'percent', value: 15, validUntil: '2026-08-31' },
}

function findCoupon(code) {
  return COUPONS[code] || null
}

module.exports = { COUPONS, findCoupon }
`,
    'index.js': `const { normalizeItems, subtotal, itemCount } = require('./cart.js')
const { memberDiscount, shippingFor, taxFor } = require('./pricing.js')

function checkout(cart, options = {}) {
  const items = normalizeItems(cart.items)
  const sub = subtotal(items)
  const discounts = []

  if (options.member) {
    const amount = memberDiscount(sub)
    if (amount > 0) discounts.push({ label: 'Member 5%', amount })
  }

  const discounted = sub - discounts.reduce((sum, d) => sum + d.amount, 0)
  const shipping = shippingFor(sub, itemCount(items))
  const tax = taxFor(discounted)

  return { subtotal: sub, discounts, shipping, tax, total: discounted + shipping + tax }
}

module.exports = { checkout }
`,
  },
  examples: [
    { args: [cartA, { coupon: 'SAVE10', date: today }], expected: cartASave10 },
    {
      args: [cartB, { coupon: 'WELCOME5', date: today }],
      expected: { subtotal: 6000, discounts: [{ label: 'WELCOME5', amount: 500 }], shipping: 0, tax: 440, total: 5940 },
    },
    { args: [cartA, { date: today }], expected: cartANoCoupon },
  ],
  categories: [
    {
      id: 'existing-totals',
      label: 'Existing totals unchanged',
      missed: 'Orders without a coupon came out different. Ask the AI to leave the no-coupon path exactly as it was.',
      tests: [
        { args: [cartA], expected: cartANoCoupon },
        { args: [cartB], expected: { subtotal: 6000, discounts: [], shipping: 0, tax: 480, total: 6480 } },
        {
          args: [{ items: [{ sku: 'pen', price: 1000, qty: 1 }, { sku: 'cap', price: 500, qty: 0 }] }],
          expected: { subtotal: 1000, discounts: [], shipping: 599, tax: 80, total: 1679 },
        },
        { args: [emptyCart], expected: emptySummary },
      ],
    },
    {
      id: 'member-discount',
      label: 'Member discount still works',
      missed: 'The member discount broke. Tell the AI coupons are added alongside it, not instead of it.',
      tests: [
        {
          args: [cartB, { member: true }],
          expected: { subtotal: 6000, discounts: [{ label: 'Member 5%', amount: 300 }], shipping: 0, tax: 456, total: 6156 },
        },
        {
          args: [cartA, { member: true }],
          expected: { subtotal: 2500, discounts: [{ label: 'Member 5%', amount: 125 }], shipping: 599, tax: 190, total: 3164 },
        },
        { args: [emptyCart, { member: true }], expected: emptySummary },
      ],
    },
    {
      id: 'percent',
      label: 'Percentage coupons',
      missed: 'Percent coupons didn\'t come off the order. Point the AI at the `type` field in coupons.js.',
      tests: [
        { args: [cartA, { coupon: 'SAVE10', date: today }], expected: cartASave10 },
        {
          args: [cartB, { coupon: 'SAVE10', date: today }],
          expected: { subtotal: 6000, discounts: [{ label: 'SAVE10', amount: 600 }], shipping: 0, tax: 432, total: 5832 },
        },
      ],
    },
    {
      id: 'fixed',
      label: 'Fixed-amount coupons',
      missed: 'Fixed coupons are cents off, not percent off. Make sure the AI handles both types.',
      tests: [{ args: [cartA, { coupon: 'WELCOME5', date: today }], expected: cartAWelcome5 }],
    },
    {
      id: 'code-format',
      label: 'Codes typed loosely',
      missed: 'Customers type "save10" or paste " SAVE10 ". Ask for codes to be trimmed and case-insensitive, with the label in canonical uppercase.',
      tests: [
        { args: [cartA, { coupon: ' save10 ', date: today }], expected: cartASave10 },
        { args: [cartA, { coupon: 'Welcome5', date: today }], expected: cartAWelcome5 },
      ],
    },
    {
      id: 'unknown-code',
      label: 'Unknown or blank codes',
      missed: 'A code that doesn\'t exist should be ignored, not crash checkout or add an empty discount.',
      tests: [
        { args: [cartA, { coupon: 'NOPE', date: today }], expected: cartANoCoupon },
        { args: [cartA, { coupon: '', date: today }], expected: cartANoCoupon },
        { args: [cartA, { coupon: null, date: today }], expected: cartANoCoupon },
      ],
    },
    {
      id: 'minimum-spend',
      label: 'Minimum spend',
      missed: 'BIG20 has a `minSubtotal` in coupons.js. Tell the AI to honour every rule in that table, and that hitting the minimum exactly counts.',
      tests: [
        { args: [cartA, { coupon: 'BIG20', date: today }], expected: cartANoCoupon },
        {
          args: [cartBig, { coupon: 'BIG20', date: today }],
          expected: { subtotal: 10000, discounts: [{ label: 'BIG20', amount: 2000 }], shipping: 0, tax: 640, total: 8640 },
        },
      ],
    },
    {
      id: 'expiry',
      label: 'Expired coupons',
      missed: 'SUMMER15 has a `validUntil`. Say expired codes are ignored and that the last valid day still counts.',
      tests: [
        {
          args: [cartA, { coupon: 'SUMMER15', date: '2026-08-31' }],
          expected: { subtotal: 2500, discounts: [{ label: 'SUMMER15', amount: 375 }], shipping: 599, tax: 170, total: 2894 },
        },
        { args: [cartA, { coupon: 'SUMMER15', date: '2026-09-01' }], expected: cartANoCoupon },
      ],
    },
    {
      id: 'fixed-cap',
      label: 'Discount larger than the order',
      missed: '$5 off a $3 order shouldn\'t pay the customer. Say a discount can never exceed what\'s left to pay.',
      tests: [
        {
          args: [cartSmall, { coupon: 'WELCOME5', date: today }],
          expected: { subtotal: 300, discounts: [{ label: 'WELCOME5', amount: 300 }], shipping: 599, tax: 0, total: 599 },
        },
      ],
    },
    {
      id: 'stacking',
      label: 'Coupon plus member discount',
      missed: 'Decide how coupons stack with the member discount. Here the member discount comes first and the coupon applies to what\'s left.',
      tests: [
        {
          args: [cartB, { member: true, coupon: 'SAVE10', date: today }],
          expected: {
            subtotal: 6000,
            discounts: [
              { label: 'Member 5%', amount: 300 },
              { label: 'SAVE10', amount: 570 },
            ],
            shipping: 0,
            tax: 410,
            total: 5540,
          },
        },
        {
          args: [cartSmall, { member: true, coupon: 'WELCOME5', date: today }],
          expected: {
            subtotal: 300,
            discounts: [
              { label: 'Member 5%', amount: 15 },
              { label: 'WELCOME5', amount: 285 },
            ],
            shipping: 599,
            tax: 0,
            total: 599,
          },
        },
      ],
    },
    {
      id: 'rounding',
      label: 'Rounding to the cent',
      missed: 'Percentages of odd amounts produce fractions of a cent. Say discounts round to the nearest cent, like the member discount.',
      tests: [
        {
          args: [cartOdd, { coupon: 'SAVE10', date: today }],
          expected: { subtotal: 1999, discounts: [{ label: 'SAVE10', amount: 200 }], shipping: 599, tax: 144, total: 2542 },
        },
        {
          args: [cartOdd, { coupon: 'SUMMER15', date: '2026-07-01' }],
          expected: { subtotal: 1999, discounts: [{ label: 'SUMMER15', amount: 300 }], shipping: 599, tax: 136, total: 2434 },
        },
      ],
    },
    {
      id: 'empty-cart',
      label: 'Coupon on an empty cart',
      missed: 'The member discount skips zero amounts. Ask for coupons to follow the same rule so an empty cart doesn\'t list a $0 coupon.',
      tests: [
        { args: [emptyCart, { coupon: 'SAVE10', date: today }], expected: emptySummary },
        { args: [emptyCart, { coupon: 'WELCOME5', date: today }], expected: emptySummary },
      ],
    },
  ],
}

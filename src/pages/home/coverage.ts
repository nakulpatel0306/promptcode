// A rough keyword check for the home page's try-it box: does a first message name each edge case
// of Parse a Duration? The real drill doesn't guess from words; it runs the AI's code.
export const COVERAGE: Record<string, RegExp> = {
  compact: /no spaces?|without (a )?spaces?|spaces? (are |is )?optional|optional spac|1h30m|\d[hms]\d/i,
  whitespace: /whitespace|trim|extra spaces?|leading|trailing/i,
  casing: /case[- ]?insensitive|upper ?case|lower ?case|capital|\bcasing\b|\b1H\b/i,
  zero: /\bzero\b|\b0s\b|returns? 0\b|\b0 (is|seconds)/i,
  decimals: /decimal|fraction|\d\.\d|float/i,
  empty: /empty|blank/i,
  garbage: /invalid|garbage|gibberish|partial|unknown unit|whole string|anything else/i,
  'bare-number': /without (a )?unit|unit (is )?required|requires? a unit|no unit|bare number|missing unit/i,
  negative: /negative|minus|-\d/i,
  'non-string': /non-?string|not a string|isn.?t a string|typeof|undefined|wrong type/i,
}

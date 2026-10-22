// In drills the whole exercise is directing the AI in words, so messages that contain code are rejected.
// Inline backticks (`1h 30m`) stay allowed; they're how people quote examples.
const CODE_LINE = [
  /=>/,
  /[;{}]\s*$/,
  /\bfunction\s*\w*\s*\(/,
  /\b(const|let|var)\s+\w+\s*=/,
  /\bif\s*\(.*\)\s*\{/,
  /\breturn\s+[^\s.,!?]+\s*[;)]/,
]

export function containsCode(message: string): boolean {
  if (message.includes('```')) return true
  return message.split('\n').some((line) => CODE_LINE.some((re) => re.test(line)))
}

export function extractLastCodeBlock(text: string): string | null {
  const blocks = [...text.matchAll(/```[\w-]*[^\n]*\n([\s\S]*?)```/g)]
  return blocks.length ? blocks[blocks.length - 1][1].trim() : null
}

// Repo problems: the AI labels each file it changes with its path on the fence line, e.g. ```js cart.js
export function extractFileBlocks(text: string): Record<string, string> {
  const files: Record<string, string> = {}
  for (const [, path, body] of text.matchAll(/```[\w-]*[ \t]+\.?\/?([\w./-]+\.js)[ \t]*\n([\s\S]*?)```/g)) {
    files[path] = body.trim() + '\n'
  }
  return files
}

export function extractJson<T>(text: string): T {
  const fenced = text.match(/```(?:json)?\s*\n([\s\S]*?)```/)
  const raw = fenced ? fenced[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)
  return JSON.parse(raw) as T
}

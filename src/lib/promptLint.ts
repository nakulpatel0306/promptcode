export type LintIssue = { id: string; message: string }

const VAGUE: { re: RegExp; message: string }[] = [
  { re: /\bhandle (all |the |any )?(edge|corner) cases\b/i, message: '"Handle edge cases" makes the AI guess. Name each one and the behavior you want.' },
  { re: /\bmake (it|this|sure it) work(s)?\b/i, message: '"Make it work" gives no target. Describe the expected behavior.' },
  { re: /\b(properly|correctly|appropriately|robust(ly)?)\b/i, message: 'Words like "properly" don\'t say what correct means. Spell out the rule.' },
  { re: /\b(etc\.?|and so on|stuff like that|or whatever)\s*$|\b(etc\.?|and so on|stuff like that|or whatever)[,.]/i, message: '"Etc." hides cases. List them, or say there are no others.' },
  { re: /\b(just|simply) (do|make|write|fix|build)\b/i, message: '"Just do X" skips the requirements. Say what done looks like.' },
  { re: /\bsomething like\b/i, message: '"Something like" invites the AI to improvise. Be exact.' },
  { re: /\b(as needed|if needed|if necessary)\b/i, message: '"As needed" leaves the decision to the AI. Decide it.' },
]

const FIRST_MESSAGE_MIN_WORDS = 15

// Cheap, instant checks while typing. They don't block sending; the prompt review scores the same habits.
export function lintPrompt(text: string, isFirstMessage: boolean): LintIssue[] {
  const issues: LintIssue[] = []
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  if (isFirstMessage && words > 0 && words < FIRST_MESSAGE_MIN_WORDS) {
    issues.push({
      id: 'short',
      message: `A first message under ${FIRST_MESSAGE_MIN_WORDS} words isn't a spec. Cover inputs, outputs, and what counts as invalid.`,
    })
  }
  for (const [i, rule] of VAGUE.entries()) {
    if (rule.re.test(text)) issues.push({ id: `vague-${i}`, message: rule.message })
  }
  return issues
}

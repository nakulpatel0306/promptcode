// Every figure here is from the linked source; keep the wording as narrow as the study's.

const COPILOT = 'https://arxiv.org/abs/2302.06590'
const METR = 'https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/'

// Change in time to finish with AI; negative is less time.
export const timeStudies: { label: string; change: number; source: string; href: string; believed?: boolean }[] = [
  { label: 'A small, well-specified task', change: -55.8, source: 'GitHub Copilot experiment, 2023', href: COPILOT },
  { label: 'Real issues in large, familiar repos', change: 19, source: 'METR randomized trial, 2025', href: METR },
  { label: 'What those same developers believed', change: -20, source: 'METR, post-study estimate', href: METR, believed: true },
]

export type Finding = {
  figure: string
  unit: string
  claim: string
  takeaway: string
  source: string
  href: string
  hue: 'amber' | 'coral' | 'violet'
}

export const findings: Finding[] = [
  {
    figure: '17%',
    unit: 'lower quiz scores',
    claim: 'Engineers who learned a new library with AI help scored 17% lower on a quiz about it afterward. Those who asked the AI conceptual questions, instead of handing it the task, scored higher.',
    takeaway: 'Delegating everything trades understanding for speed. Asking good questions doesn’t.',
    source: 'Anthropic, randomized trial, 2026',
    href: 'https://www.anthropic.com/research/AI-assistance-coding-skills',
    hue: 'amber',
  },
  {
    figure: '4 of 5',
    unit: 'tasks less secure',
    claim: 'People with an AI assistant wrote less secure code on four of five tasks, and were more likely to believe their code was secure.',
    takeaway: 'The confidence comes from the tool. The checking has to come from you.',
    source: 'Perry et al., Stanford, ACM CCS 2023',
    href: 'https://arxiv.org/abs/2211.03622',
    hue: 'coral',
  },
  {
    figure: '46%',
    unit: 'don’t trust the output',
    claim: 'Of developers say they don’t trust the accuracy of AI output, up from 31% a year earlier, while 84% use or plan to use AI tools.',
    takeaway: 'Nearly everyone uses it. Fewer are sure it’s right. Verification is the gap.',
    source: 'Stack Overflow Developer Survey, 2025',
    href: 'https://stackoverflow.blog/2025/07/29/developers-remain-willing-but-reluctant-to-use-ai-the-2025-developer-survey-results-are-here',
    hue: 'violet',
  },
]

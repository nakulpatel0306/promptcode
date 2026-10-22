import type { Assist } from '../lib/prompts'
import type { Kind } from '../problems/types'

export type Confidence = 'Announced' | 'Reported'

export type CompanyProfile = {
  slug: string
  name: string
  // What kind of entry this is: a hiring company, or a platform many companies run interviews on.
  type: 'company' | 'platform'
  stance: string
  confidence: Confidence
  summary: string
  format: string[]
  grades: string[]
  tips: string[]
  // Settings for a mock interview that resembles this format. Ours, not the company's.
  preset: { minutes: number; assist: Assist; kinds: Kind[] }
  sources: { label: string; url: string }[]
}

// Public reporting as of October 2026. Formats change and vary by role; the page tells users to confirm with
// their recruiter, and every claim here is marked as announced by the company or reported by others.
export const companies: CompanyProfile[] = [
  {
    slug: 'meta',
    name: 'Meta',
    type: 'company',
    stance: 'AI-enabled round',
    confidence: 'Reported',
    summary: 'Meta added an AI-enabled coding round in October 2025, reportedly replacing one of the two traditional coding rounds.',
    format: [
      'A multi-file project in CoderPad rather than a single algorithm question.',
      'An AI assistant built into the editor.',
      'Candidate reports suggest the assistant answers in chat and may not edit files for you.',
    ],
    grades: ['Working in an unfamiliar multi-file codebase', 'Directing the assistant precisely', 'Verifying what it suggests before relying on it'],
    tips: [
      'Read the code before prompting. Name the files and functions you want changed.',
      'Ask for one change at a time and run it.',
      'Be ready to make edits yourself if the assistant only explains.',
    ],
    preset: { minutes: 45, assist: 'full', kinds: ['repo', 'fix'] },
    sources: [
      { label: 'Vinit Shahdeo: AI coding interviews in 2026', url: 'https://vinitshahdeo.substack.com/p/ai-assisted-coding-interviews-what-it-means-to-be-an-engineer' },
      { label: 'Interview Coder: allowed vs caught', url: 'https://www.interviewcoder.co/blog/using-ai-for-coding-interviews' },
    ],
  },
  {
    slug: 'canva',
    name: 'Canva',
    type: 'company',
    stance: 'AI expected',
    confidence: 'Announced',
    summary:
      'Canva published its policy in June 2025, replacing its CS fundamentals round with an AI-assisted coding round for backend, frontend and machine learning candidates.',
    format: [
      'An AI-assisted coding round in place of the CS fundamentals interview.',
      'Copilot, Cursor and Claude are permitted.',
      'Later reporting says Canva moved from allowing AI to expecting it.',
    ],
    grades: ['Using AI the way you would on the job', 'Judgment about what to accept from the AI', 'Clear reasoning about trade-offs'],
    tips: [
      'Practice with the same tool you will use in the interview.',
      'Narrate why you accept or reject each suggestion.',
      'Spend your own time on design and edge cases; let the AI type.',
    ],
    preset: { minutes: 45, assist: 'full', kinds: ['spec', 'repo'] },
    sources: [{ label: 'Final Round AI: companies that allow AI', url: 'https://www.finalroundai.com/blog/companies-that-allow-ai-during-interviews' }],
  },
  {
    slug: 'shopify',
    name: 'Shopify',
    type: 'company',
    stance: 'AI allowed',
    confidence: 'Reported',
    summary: 'Several sources list Shopify as allowing AI in at least one technical round. We found no primary Shopify source confirming the details.',
    format: ['Reportedly you can bring your own IDE.', 'Cursor and GitHub Copilot are reportedly allowed.'],
    grades: ['Prompt quality', 'Verifying output', 'Recovering from bad generations'],
    tips: [
      'Expect at least one wrong generation. Show how you notice it and steer back.',
      'Keep prompts scoped; regenerate small pieces, not the whole file.',
    ],
    preset: { minutes: 45, assist: 'full', kinds: ['repo', 'config', 'fix'] },
    sources: [
      { label: 'Final Round AI: companies that allow AI', url: 'https://www.finalroundai.com/blog/companies-that-allow-ai-during-interviews' },
      { label: 'DEV: vibe coding interview guide', url: 'https://dev.to/truongpx396/vibe-coding-interview-guide-ace-ai-assisted-coding-assessments-1gbh' },
    ],
  },
  {
    slug: 'google',
    name: 'Google',
    type: 'company',
    stance: 'Piloting',
    confidence: 'Reported',
    summary: 'Google is reported to be piloting a Gemini-assisted round in 2026, while most of its loops still prohibit AI in standard coding rounds.',
    format: ['A reported pilot, not the default loop.', 'Most coding rounds still expect you to code without AI.'],
    grades: ['Fundamentals still matter most', 'Using an assistant without leaning on it'],
    tips: ['Prepare for both formats: AI-free fundamentals and an assisted round.', 'In assisted rounds, explain the solution before asking for code.'],
    preset: { minutes: 30, assist: 'light', kinds: ['spec', 'fix'] },
    sources: [{ label: 'Final Round AI: companies that allow AI', url: 'https://www.finalroundai.com/blog/companies-that-allow-ai-during-interviews' }],
  },
  {
    slug: 'hackerrank',
    name: 'HackerRank AI interviewer',
    type: 'platform',
    stance: 'AI interviewer',
    confidence: 'Announced',
    summary:
      'HackerRank’s AI interviewer, Chakra, became generally available in October 2026. Companies including Snowflake and Capgemini used it in beta, according to HackerRank.',
    format: [
      'A task inside a real code repository.',
      'An integrated AI assistant you can use freely.',
      'Follow-up questions from the AI interviewer, then a scored report for the hiring team.',
    ],
    grades: ['“AI fluency”: framing the problem for the AI, checking its output, steering it', 'Critical thinking and judgment', 'Answers to follow-up questions'],
    tips: [
      'State your reasoning before prompting; transcripts show the order you worked in.',
      'Dense, solution-seeking prompts and near-verbatim acceptance read as over-reliance.',
      'Unauthorized tools and second devices are flagged.',
    ],
    preset: { minutes: 45, assist: 'full', kinds: ['repo', 'spec', 'config'] },
    sources: [
      { label: 'TechCrunch: HackerRank’s AI interviewer', url: 'https://techcrunch.com/2026/10/05/hackerranks-ai-interviewer-offers-a-glimpse-into-what-job-interviews-could-become/' },
      { label: 'HackerRank support: AI-assisted interviews', url: 'https://support.hackerrank.com/articles/5821380141-ai-assisted-interviews' },
    ],
  },
  {
    slug: 'codesignal',
    name: 'CodeSignal assessments',
    type: 'platform',
    stance: 'Full or light assist',
    confidence: 'Announced',
    summary:
      'CodeSignal embeds its AI assistant, Cosmo, in the assessment IDE. Employers choose between full collaboration and a light-touch mode, and it added agentic coding assessments in April 2026.',
    format: [
      'Cosmo built into the IDE.',
      'Full mode: Cosmo actively helps solve the problem.',
      'Light mode: help with the IDE, syntax errors and documentation only.',
    ],
    grades: ['What you build with the assistant', 'How you use it within the mode you are given'],
    tips: ['Ask the employer which mode is enabled.', 'In light mode, practice writing the code yourself and using the AI only to unblock.'],
    preset: { minutes: 30, assist: 'light', kinds: ['spec', 'fix'] },
    sources: [
      { label: 'CodeSignal: AI-assisted assessments', url: 'https://codesignal.com/blog/introducing-ai-assisted-coding-assessments-interviews/' },
      { label: 'CodeSignal support: Cosmo', url: 'https://support.codesignal.com/hc/en-us/articles/16957386089879-Evaluate-test-takers-AI-skills-with-Cosmo' },
    ],
  },
]

export const NO_AI_NOTE = {
  text: 'Some companies are reported to still ban AI in live coding rounds, including Amazon, Stripe and Jane Street.',
  sources: [
    { label: 'Interview Coder: allowed vs caught', url: 'https://www.interviewcoder.co/blog/using-ai-for-coding-interviews' },
    { label: 'Final Round AI: companies that allow AI', url: 'https://www.finalroundai.com/blog/companies-that-allow-ai-during-interviews' },
  ],
}

export const findCompany = (slug: string | null | undefined) => companies.find((c) => c.slug === slug)

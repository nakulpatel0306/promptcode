import { configProblems } from './config'
import { designProblems } from './design'
import { devopsProblems } from './devops'
import { fixProblems } from './fix'
import { repoProblems } from './repo'
import { reviewProblems } from './review'
import { specProblems } from './spec'
import { isChat, isTested, type Problem } from './types'

export const problems: Problem[] = [...specProblems, ...devopsProblems, ...reviewProblems, ...fixProblems, ...repoProblems, ...configProblems, ...designProblems]

export const testedProblems = problems.filter(isTested)

export const chatProblems = problems.filter(isChat)

export const findProblem = (id: string | undefined) => problems.find((p) => p.id === id)

import { ciWorkflow } from './ciWorkflow'
import { commitMessage } from './commitMessage'
import { deployWorkflow } from './deployWorkflow'
import { fixWorkflow } from './fixWorkflow'
import { monorepoGitignore } from './monorepoGitignore'
import { nodeDockerfile } from './nodeDockerfile'

export const configProblems = [ciWorkflow, commitMessage, monorepoGitignore, nodeDockerfile, fixWorkflow, deployWorkflow]

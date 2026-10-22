import { compareVersions } from './compareVersions'
import { mergeBusy } from './mergeBusy'
import { pageList } from './pageList'
import { parseCsvLine } from './parseCsvLine'
import { parseDuration } from './parseDuration'
import { splitBill } from './splitBill'

export const specProblems = [parseDuration, splitBill, mergeBusy, parseCsvLine, pageList, compareVersions]

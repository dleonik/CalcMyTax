import { clamp, D, Decimal, max0, pct, sum, ZERO, type Num } from '../../money'
import type { ContractType, ContributionGroup } from '../../types'
import {
  RETA_BRACKETS, RETA_COMPANY_DIRECTOR_MIN_BASE, RETA_FLAT_RATE_MONTHLY, RETA_GENERIC_EXPENSES_PCT,
  RETA_GENERIC_EXPENSES_PCT_COMPANY, RETA_RATE, RG, type RetaBracket,
} from './rules'

export interface RgContribution {
  monthlyBase: Decimal
  employee: Decimal
  employer: Decimal
}

/**
 * Annual Régimen General contributions for one employee.
 * Base = annual pay / 12 (extra payments prorated), clamped to the group minimum (scaled by work time) and the max base.
 */
export function rgContributions(
  annualPay: Num,
  contract: ContractType,
  group: ContributionGroup,
  workTimePct: Num,
  atEpRate: Num,
): RgContribution {
  const monthlyPay = D(annualPay).div(12)
  const minBase = D(RG.minBaseMonthly[group]).mul(pct(workTimePct))
  const base = clamp(monthlyPay, minBase, RG.maxBaseMonthly)
  const e = RG.employee
  const r = RG.employer
  const unempEmployee = contract === 'indefinite' ? e.unemploymentIndefinite : e.unemploymentTemporary
  const unempEmployer = contract === 'indefinite' ? r.unemploymentIndefinite : r.unemploymentTemporary
  const employeeRate = sum([e.common, e.mei, e.training, unempEmployee])
  const employerRate = sum([r.common, r.mei, r.fogasa, r.training, unempEmployer, atEpRate])

  // Solidarity contribution on monthly pay above the max base.
  let solEmployee = ZERO
  let solEmployer = ZERO
  let lower = D(RG.maxBaseMonthly)
  for (const t of RG.solidarity) {
    const upper = t.upTo === null ? monthlyPay : Decimal.min(monthlyPay, t.upTo)
    const slice = max0(upper.minus(lower))
    solEmployee = solEmployee.plus(slice.mul(pct(t.employee)))
    solEmployer = solEmployer.plus(slice.mul(pct(t.employer)))
    if (t.upTo !== null) lower = D(t.upTo)
  }

  return {
    monthlyBase: base,
    employee: base.mul(pct(employeeRate)).plus(solEmployee).mul(12),
    employer: base.mul(pct(employerRate)).plus(solEmployer).mul(12),
  }
}

export function retaBracket(monthlyNet: Num): RetaBracket {
  const n = D(monthlyNet)
  return RETA_BRACKETS.find((b) => b.upTo === null || n.lte(b.upTo)) ?? RETA_BRACKETS[RETA_BRACKETS.length - 1]
}

export interface RetaResult {
  monthlyNetForBracket: Decimal
  bracket: RetaBracket
  bracketIndex: number
  base: Decimal
  monthly: Decimal
  annual: Decimal
  flatRate: boolean
}

/**
 * RETA fee for one year.
 * annualNetBeforeFee: net income before the RETA fee itself (art. 308 LGSS adds the fee back).
 * company: true for company directors (3 % generic expenses and an assumed 1,000 € minimum base).
 */
export function reta(
  annualNetBeforeFee: Num,
  opts: { baseOverride?: number | null; flatRate?: boolean; company?: boolean } = {},
): RetaResult {
  const generic = opts.company ? RETA_GENERIC_EXPENSES_PCT_COMPANY : RETA_GENERIC_EXPENSES_PCT
  const monthlyNet = max0(D(annualNetBeforeFee)).mul(1 - generic / 100).div(12)
  const bracket = retaBracket(monthlyNet)
  const bracketIndex = RETA_BRACKETS.indexOf(bracket)
  let minBase = D(bracket.minBase)
  if (opts.company) minBase = Decimal.max(minBase, RETA_COMPANY_DIRECTOR_MIN_BASE)
  const base = opts.baseOverride ? clamp(D(opts.baseOverride), minBase, bracket.maxBase) : minBase
  const monthly = opts.flatRate ? D(RETA_FLAT_RATE_MONTHLY) : base.mul(pct(RETA_RATE))
  return {
    monthlyNetForBracket: monthlyNet,
    bracket,
    bracketIndex,
    base,
    monthly,
    annual: monthly.mul(12),
    flatRate: !!opts.flatRate,
  }
}

import { D, Decimal, pct, sum, ZERO } from '../../money'
import type { Expense, ExpenseSummary, Frequency } from '../../types'
import { CAPITALIZE_ABOVE, DEPRECIATION_PCT } from './rules'

const PER_YEAR: Record<Frequency, number> = { monthly: 12, quarterly: 4, annual: 1, 'one-time': 1 }

export interface ExpenseCalc {
  cash: Decimal
  deductible: Decimal
  nonDeductible: Decimal
  capitalized: Decimal
  depreciation: Decimal
  recoverableVat: Decimal
}

/** One expense for one year. Amounts are entered without VAT. */
export function calcExpense(e: Expense): ExpenseCalc {
  const base = D(e.amount).mul(PER_YEAR[e.frequency])
  const vat = base.mul(pct(e.vatRate))
  const use = pct(Math.min(Math.max(e.businessUsePct, 0), 100))
  const recoverableVat = e.vatRecoverable ? vat.mul(use) : ZERO
  const cash = base.plus(vat)
  // Business part of the cost, including VAT that cannot be recovered.
  const businessCost = base.plus(vat).mul(use).minus(recoverableVat)
  const depRate = DEPRECIATION_PCT[e.category]
  const isAsset = e.frequency === 'one-time' && depRate !== undefined && base.gt(CAPITALIZE_ABOVE)
  let deductible = ZERO
  let capitalized = ZERO
  let depreciation = ZERO
  if (e.deductible) {
    if (isAsset) {
      depreciation = businessCost.mul(pct(depRate!))
      deductible = depreciation
      capitalized = businessCost.minus(depreciation)
    } else {
      deductible = businessCost
    }
  }
  const nonDeductible = cash.minus(recoverableVat).minus(deductible).minus(capitalized)
  return { cash, deductible, nonDeductible, capitalized, depreciation, recoverableVat }
}

export function summarizeExpenses(list: Expense[]): ExpenseSummary & { raw: ExpenseCalc } {
  const calcs = list.map(calcExpense)
  const raw: ExpenseCalc = {
    cash: sum(calcs.map((c) => c.cash)),
    deductible: sum(calcs.map((c) => c.deductible)),
    nonDeductible: sum(calcs.map((c) => c.nonDeductible)),
    capitalized: sum(calcs.map((c) => c.capitalized)),
    depreciation: sum(calcs.map((c) => c.depreciation)),
    recoverableVat: sum(calcs.map((c) => c.recoverableVat)),
  }
  const n = (x: Decimal) => x.toDecimalPlaces(2).toNumber()
  return {
    cashTotal: n(raw.cash),
    deductible: n(raw.deductible),
    nonDeductible: n(raw.nonDeductible),
    capitalized: n(raw.capitalized),
    depreciation: n(raw.depreciation),
    recoverableVat: n(raw.recoverableVat),
    raw,
  }
}

import { D, Decimal, max0, progressive, sum, ZERO, type Num } from '../../money'
import type { Personal } from '../../types'
import {
  SAVINGS_HALF_SCALE, STATE_MINIMOS, STATE_SCALE, VC_MINIMOS, VC_SCALE,
  WORK_OTHER_EXPENSES, WORK_REDUCTION, type Minimos,
} from './rules'

/** Personal and family allowance (arts. 57–61 LIRPF; Valencian art. 2 bis Ley 13/1997). */
export function minimo(p: Personal, m: Minimos): Decimal {
  let total = D(m.personal)
  if (p.age > 65) total = total.plus(m.over65)
  if (p.age > 75) total = total.plus(m.over75)
  const share = p.childrenShared ? 0.5 : 1
  for (let i = 0; i < p.children; i++) {
    total = total.plus(D(m.children[Math.min(i, 3)]).mul(share))
  }
  total = total.plus(D(m.under3).mul(Math.min(p.childrenUnder3, p.children)).mul(share))
  total = total.plus(D(m.ascendant65).mul(p.ascendants65))
  total = total.plus(D(m.ascendant75).mul(Math.min(p.ascendants75, p.ascendants65)))
  if (p.disability === 33) total = total.plus(m.disability33)
  if (p.disability === 65) total = total.plus(m.disability65).plus(m.disabilityAssistance)
  return total
}

/** Art. 20 LIRPF reduction, based on net work income before the 2,000 € "other expenses". */
export function workReduction(netWork: Num, otherIncome: Num): Decimal {
  const r = WORK_REDUCTION
  const n = D(netWork)
  if (D(otherIncome).gt(r.otherIncomeLimit) || n.lte(0)) return ZERO
  if (n.lte(r.t1)) return D(r.max)
  if (n.lte(r.t2)) return max0(D(r.max).minus(D(r.slope1).mul(n.minus(r.t1))))
  if (n.lte(r.t3)) return max0(D(r.base2).minus(D(r.slope2).mul(n.minus(r.t2))))
  return ZERO
}

/**
 * Net reduced work income (rendimiento neto reducido del trabajo).
 * gross − deductible contributions = net; then − 2,000 € other expenses − art. 20 reduction (never below 0).
 */
export function netWorkIncome(gross: Num, contributions: Num, otherIncome: Num = 0) {
  const net = max0(D(gross).minus(contributions))
  const otherExp = Decimal.min(net, WORK_OTHER_EXPENSES)
  const reduction = Decimal.min(workReduction(net, otherIncome), net.minus(otherExp))
  return { net, otherExpenses: otherExp, reduction, reduced: max0(net.minus(otherExp).minus(reduction)) }
}

export interface IrpfResult {
  stateGeneral: Decimal
  regionalGeneral: Decimal
  stateSavings: Decimal
  regionalSavings: Decimal
  general: Decimal
  savings: Decimal
  total: Decimal
  minimoState: Decimal
  minimoRegional: Decimal
}

function quota(general: Decimal, savings: Decimal, min: Decimal, scale: typeof STATE_SCALE) {
  const minOnGeneral = Decimal.min(min, general)
  const minOnSavings = Decimal.min(min.minus(minOnGeneral), savings)
  const g = max0(progressive(general, scale).minus(progressive(minOnGeneral, scale)))
  const s = max0(progressive(savings, SAVINGS_HALF_SCALE).minus(progressive(minOnSavings, SAVINGS_HALF_SCALE)))
  return { g, s }
}

/**
 * IRPF cuota íntegra (state + Valencian) for a resident in Comunitat Valenciana.
 * Deductions from the quota (housing, regional credits, etc.) are not modelled.
 */
export function irpf(generalBase: Num, savingsBase: Num, p: Personal): IrpfResult {
  const g = max0(D(generalBase))
  const s = max0(D(savingsBase))
  const minState = minimo(p, STATE_MINIMOS)
  const minReg = minimo(p, VC_MINIMOS)
  const st = quota(g, s, minState, STATE_SCALE)
  const rg = quota(g, s, minReg, VC_SCALE)
  return {
    stateGeneral: st.g,
    regionalGeneral: rg.g,
    stateSavings: st.s,
    regionalSavings: rg.s,
    general: st.g.plus(rg.g),
    savings: st.s.plus(rg.s),
    total: sum([st.g, rg.g, st.s, rg.s]),
    minimoState: minState,
    minimoRegional: minReg,
  }
}

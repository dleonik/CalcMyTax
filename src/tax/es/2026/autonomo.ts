import { D, Decimal, max0, pct, toMoney } from '../../money'
import type { Line, Result, Scenario } from '../../types'
import { summarizeExpenses } from './expenses'
import { irpf } from './irpf'
import { summarizePayroll } from './payroll'
import { HARD_TO_JUSTIFY, RETA_RATE } from './rules'
import { reta } from './socialSecurity'
import { vatSummary } from './vat'

export function calcAutonomo(s: Scenario): Result {
  const warnings: string[] = []
  const revenue = D(s.revenueAnnual)
  const exp = summarizeExpenses(s.expenses)
  const pay = summarizePayroll(s.employees)
  const payroll = pay.employerCost

  const netBeforeFee = revenue.minus(exp.raw.deductible).minus(payroll)
  const fee = reta(netBeforeFee, { baseOverride: s.autonomo.retaBaseMonthly, flatRate: s.autonomo.flatRate })
  if (s.autonomo.flatRate) warnings.push('w.flatRate')

  const netPrev = netBeforeFee.minus(fee.annual)
  let hardToJustify = new Decimal(0)
  if (revenue.lt(HARD_TO_JUSTIFY.maxRevenue)) {
    hardToJustify = Decimal.min(max0(netPrev).mul(pct(HARD_TO_JUSTIFY.pct)), HARD_TO_JUSTIFY.cap)
  } else {
    warnings.push('w.normalDirect')
  }
  const activityNet = netPrev.minus(hardToJustify)
  if (activityNet.lt(0)) warnings.push('w.loss')
  const tax = irpf(activityNet, 0, s.personal)

  const cashCosts = exp.raw.cash.minus(exp.raw.recoverableVat)
  const netPersonal = revenue.minus(cashCosts).minus(payroll).minus(fee.annual).minus(tax.total)
  const profitBeforeOwner = revenue.minus(exp.raw.deductible).minus(payroll)
  const totalTaxes = tax.total.plus(fee.annual)
  const effective = profitBeforeOwner.gt(0) ? totalTaxes.div(profitBeforeOwner) : new Decimal(0)

  const m = toMoney
  const lines: Line[] = [
    { key: 'revenue', label: 'l.revenue', amount: m(revenue) },
    { key: 'deductible', label: 'l.deductibleExpenses', amount: -m(exp.raw.deductible) },
    { key: 'payroll', label: 'l.employeeCosts', amount: -m(payroll), sourceId: 'ordenCotizacion' },
    { key: 'reta', label: 'l.retaFee', amount: -m(fee.annual), sourceId: 'ordenCotizacion',
      note: s.autonomo.flatRate ? 'n.flatRate' : `n.retaBracket|${fee.bracketIndex + 1}|${m(fee.monthlyNetForBracket)}|${m(fee.base)}|${RETA_RATE}` },
    { key: 'netPrev', label: 'l.netBeforeHard', amount: m(netPrev), kind: 'sub' },
    { key: 'hard', label: 'l.hardToJustify', amount: -m(hardToJustify), sourceId: 'rdl43_2026' },
    { key: 'activityNet', label: 'l.activityNet', amount: m(activityNet), kind: 'sub', sourceId: 'lirpf' },
    { key: 'minState', label: 'l.minimoState', amount: m(tax.minimoState), kind: 'info', sourceId: 'lirpf' },
    { key: 'minReg', label: 'l.minimoRegional', amount: m(tax.minimoRegional), kind: 'info', sourceId: 'gvaMinimos' },
    { key: 'irpfState', label: 'l.irpfState', amount: -m(tax.stateGeneral), sourceId: 'lirpf' },
    { key: 'irpfReg', label: 'l.irpfRegional', amount: -m(tax.regionalGeneral), sourceId: 'gvaLey5_2026' },
    { key: 'nonDed', label: 'l.nonDeductibleCash', amount: -m(exp.raw.nonDeductible.plus(exp.raw.capitalized)), note: 'n.cashOnly' },
    { key: 'net', label: 'l.netPersonal', amount: m(netPersonal), kind: 'total' },
  ]

  return {
    structure: 'autonomo',
    revenue: m(revenue),
    expenses: exp,
    payroll: pay.summary,
    profitBeforeOwner: m(profitBeforeOwner),
    ownerSS: m(fee.annual),
    personalIncomeTax: m(tax.total),
    corporateTax: 0,
    dividendTax: 0,
    totalTaxes: m(totalTaxes),
    netPersonalAnnual: m(netPersonal),
    retainedProfit: 0,
    effectiveRate: effective.toDecimalPlaces(4).toNumber(),
    vat: vatSummary(revenue, s.revenueVatRate, exp.raw.recoverableVat),
    lines,
    warnings,
  }
}

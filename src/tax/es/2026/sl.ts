import { D, Decimal, max0, pct, sum, toMoney } from '../../money'
import type { Line, Result, Scenario } from '../../types'
import { summarizeExpenses } from './expenses'
import { irpf, netWorkIncome } from './irpf'
import { summarizePayroll } from './payroll'
import { DIVIDEND_WITHHOLDING_PCT, IS, LEGAL_RESERVE } from './rules'
import { reta } from './socialSecurity'
import { vatSummary } from './vat'

/** Corporate income tax for 2026 (art. 29 LIS, DT 44ª). Turnover is used as the size test. */
export function corporateTax(base: Decimal, turnover: Decimal, newCompany: boolean): { tax: Decimal; rate: string } {
  if (base.lte(0)) return { tax: new Decimal(0), rate: '0%' }
  if (newCompany) return { tax: base.mul(pct(IS.newCompany)), rate: `${IS.newCompany}%` }
  if (turnover.lt(IS.micro.threshold)) {
    const first = Decimal.min(base, IS.micro.firstTranche)
    const rest = max0(base.minus(IS.micro.firstTranche))
    return { tax: first.mul(pct(IS.micro.low)).plus(rest.mul(pct(IS.micro.high))), rate: `${IS.micro.low}% / ${IS.micro.high}%` }
  }
  if (turnover.lt(IS.small.threshold)) return { tax: base.mul(pct(IS.small.rate)), rate: `${IS.small.rate}%` }
  return { tax: base.mul(pct(IS.general)), rate: `${IS.general}%` }
}

/** Legal reserve allocation (arts. 274 and 4 LSC). */
export function legalReserveAllocation(profit: Decimal, capital: number, reserve: number): Decimal {
  if (profit.lte(0)) return new Decimal(0)
  const L = LEGAL_RESERVE
  if (capital < L.lowCapitalThreshold) {
    const missing = max0(D(L.lowCapitalThreshold).minus(capital).minus(reserve))
    const alloc = Decimal.min(profit.mul(pct(L.lowCapitalPct)), missing)
    // Once the 3,000 € threshold is reached, the general 10 % rule still applies up to 20 % of capital.
    return alloc
  }
  const missing = max0(D(capital).mul(pct(L.capPctOfCapital)).minus(reserve))
  return Decimal.min(profit.mul(pct(L.pctOfProfit)), missing)
}

export function calcSL(s: Scenario): Result {
  const warnings: string[] = []
  const o = s.sl
  const revenue = D(s.revenueAnnual)
  const exp = summarizeExpenses(s.expenses)
  const pay = summarizePayroll(s.employees)
  const payroll = pay.employerCost

  const salary = D(o.directorSalaryAnnual)
  const fee = o.directorInReta
    ? reta(salary, { baseOverride: o.directorRetaBaseMonthly, company: true })
    : null
  const feeAnnual = fee ? fee.annual : new Decimal(0)
  if (fee) warnings.push('w.directorBase')

  const profitBeforeTax = revenue.minus(exp.raw.deductible).minus(payroll).minus(salary).minus(feeAnnual)
  if (profitBeforeTax.lt(0)) warnings.push('w.slLoss')
  const cit = corporateTax(profitBeforeTax, revenue, o.newCompany)
  // Accounting profit also bears the non-deductible part of expenses.
  const profitAfterTax = profitBeforeTax.minus(exp.raw.nonDeductible).minus(cit.tax)
  const reserveAlloc = legalReserveAllocation(profitAfterTax, o.shareCapital, o.legalReserve)
  const distributable = max0(profitAfterTax.minus(reserveAlloc))
  const dividends = distributable.mul(pct(Math.min(Math.max(o.dividendPct, 0), 100)))

  const totalPct = sum(o.shareholders.map((x) => x.pct))
  if (o.shareholders.length && !totalPct.eq(100)) warnings.push('w.shares')
  const ownerPct = o.shareholders.length ? o.shareholders[0].pct : 100
  const ownerDiv = dividends.mul(pct(ownerPct))

  // The company pays the director's RETA fee: it is work income in kind and, at the same time,
  // a deductible contribution for the director, so both cancel out in the director's IRPF.
  const work = netWorkIncome(salary, 0, ownerDiv)
  const taxAll = irpf(work.reduced, ownerDiv, s.personal)
  const taxNoDiv = irpf(work.reduced, 0, s.personal)
  const dividendTax = taxAll.total.minus(taxNoDiv.total)
  const personalTax = taxNoDiv.total

  const netPersonal = salary.minus(taxAll.total).plus(ownerDiv)
  const retained = profitAfterTax.minus(dividends)
  const profitBeforeOwner = revenue.minus(exp.raw.deductible).minus(payroll)
  const totalTaxes = sum([cit.tax, taxAll.total, feeAnnual])
  const effective = profitBeforeOwner.gt(0) ? totalTaxes.div(profitBeforeOwner) : new Decimal(0)

  const m = toMoney
  const lines: Line[] = [
    { key: 'revenue', label: 'l.revenue', amount: m(revenue) },
    { key: 'deductible', label: 'l.deductibleExpenses', amount: -m(exp.raw.deductible) },
    { key: 'payroll', label: 'l.employeeCosts', amount: -m(payroll), sourceId: 'ordenCotizacion' },
    { key: 'salary', label: 'l.directorSalary', amount: -m(salary) },
    ...(fee
      ? [{ key: 'reta', label: 'l.directorReta', amount: -m(feeAnnual), sourceId: 'ordenCotizacion', note: `n.directorReta|${m(fee.base)}` } as Line]
      : []),
    { key: 'pbt', label: 'l.profitBeforeTax', amount: m(profitBeforeTax), kind: 'sub' },
    { key: 'cit', label: 'l.corporateTax', amount: -m(cit.tax), sourceId: 'aeatIS', note: `n.citRate|${cit.rate}` },
    ...(exp.raw.nonDeductible.gt(0) ? [{ key: 'nonDed', label: 'l.nonDeductible', amount: -m(exp.raw.nonDeductible) } as Line] : []),
    { key: 'pat', label: 'l.profitAfterTax', amount: m(profitAfterTax), kind: 'sub' },
    { key: 'reserve', label: 'l.legalReserve', amount: -m(reserveAlloc), sourceId: 'lsc' },
    { key: 'distributable', label: 'l.distributable', amount: m(distributable), kind: 'sub' },
    { key: 'dividends', label: 'l.dividendsPaid', amount: -m(dividends) },
    { key: 'retained', label: 'l.retained', amount: m(retained), kind: 'sub' },
    { key: 'ownerSalary', label: 'l.ownerSalary', amount: m(salary) },
    { key: 'workNet', label: 'l.workNetReduced', amount: m(work.reduced), kind: 'info', sourceId: 'lirpf',
      note: `n.workReduction|${m(work.otherExpenses)}|${m(work.reduction)}` },
    { key: 'irpfState', label: 'l.irpfState', amount: -m(taxNoDiv.stateGeneral), sourceId: 'lirpf' },
    { key: 'irpfReg', label: 'l.irpfRegional', amount: -m(taxNoDiv.regionalGeneral), sourceId: 'gvaLey5_2026' },
    { key: 'ownerDiv', label: 'l.ownerDividends', amount: m(ownerDiv), note: `n.withholding|${DIVIDEND_WITHHOLDING_PCT}` },
    { key: 'divTax', label: 'l.dividendTax', amount: -m(dividendTax), sourceId: 'lirpf' },
    { key: 'net', label: 'l.netPersonal', amount: m(netPersonal), kind: 'total' },
  ]

  return {
    structure: 'sl',
    revenue: m(revenue),
    expenses: exp,
    payroll: pay.summary,
    profitBeforeOwner: m(profitBeforeOwner),
    ownerSS: m(feeAnnual),
    personalIncomeTax: m(personalTax),
    corporateTax: m(cit.tax),
    dividendTax: m(dividendTax),
    totalTaxes: m(totalTaxes),
    netPersonalAnnual: m(netPersonal),
    retainedProfit: m(retained),
    effectiveRate: effective.toDecimalPlaces(4).toNumber(),
    vat: vatSummary(revenue, s.revenueVatRate, exp.raw.recoverableVat),
    lines,
    warnings,
    sl: {
      profitBeforeTax: m(profitBeforeTax),
      profitAfterTax: m(profitAfterTax),
      legalReserveAllocation: m(reserveAlloc),
      distributable: m(distributable),
      dividendsTotal: m(dividends),
      ownerDividendsGross: m(ownerDiv),
      ownerDividendsNet: m(ownerDiv.minus(dividendTax)),
      directorSalary: m(salary),
      corporateRate: cit.rate,
    },
  }
}

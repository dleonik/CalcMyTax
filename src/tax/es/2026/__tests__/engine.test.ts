import { describe, expect, it } from 'vitest'
import { D, progressive } from '../../../money'
import { calculate } from '..'
import { calcExpense } from '../expenses'
import { irpf, minimo, workReduction } from '../irpf'
import { STATE_MINIMOS, STATE_SCALE, VC_MINIMOS } from '../rules'
import { corporateTax, legalReserveAllocation } from '../sl'
import { reta, rgContributions } from '../socialSecurity'
import { baseScenario } from './fixtures'

const single = baseScenario().personal

describe('IRPF', () => {
  it('applies the state scale progressively (art. 63 LIRPF)', () => {
    // 12,450×9.5% + 7,750×12% + 9,800×15%
    expect(progressive(30000, STATE_SCALE).toNumber()).toBeCloseTo(3582.75, 2)
  })

  it('computes state + Valencian quota for 30,000 € general base, single', () => {
    const r = irpf(30000, 0, single)
    expect(r.stateGeneral.toNumber()).toBeCloseTo(3582.75 - 527.25, 2)
    // VC: 12,000×8.8% + 10,000×11.7% + 8,000×14.6% − 6,105×8.8%
    expect(r.regionalGeneral.toNumber()).toBeCloseTo(3394 - 537.24, 2)
  })

  it('taxes savings income at 19 % / 21 % (state + regional halves)', () => {
    const r = irpf(30000, 10000, single)
    expect(r.savings.toNumber()).toBeCloseTo(1980, 2)
  })

  it('moves unused allowance to the savings base', () => {
    const r = irpf(0, 10000, single)
    // 5,550 state allowance used on savings: (10,000 − 5,550) effectively taxed
    expect(r.general.toNumber()).toBe(0)
    expect(r.stateSavings.toNumber()).toBeCloseTo(990 - 5550 * 0.095, 2)
  })

  it('builds family allowances', () => {
    const p = { ...single, children: 2, childrenUnder3: 1 }
    expect(minimo(p, STATE_MINIMOS).toNumber()).toBe(5550 + 2400 + 2700 + 2800)
    expect(minimo(p, VC_MINIMOS).toNumber()).toBe(6105 + 2640 + 2970 + 3080)
    expect(minimo({ ...p, childrenShared: true }, STATE_MINIMOS).toNumber()).toBe(5550 + (2400 + 2700 + 2800) / 2)
  })

  it('applies the work-income reduction (art. 20 LIRPF)', () => {
    expect(workReduction(14000, 0).toNumber()).toBe(7302)
    expect(workReduction(16000, 0).toNumber()).toBeCloseTo(7302 - 1.75 * 1148, 2)
    expect(workReduction(25000, 0).toNumber()).toBe(0)
    expect(workReduction(14000, 7000).toNumber()).toBe(0)
  })
})

describe('Social security', () => {
  it('computes Régimen General contributions for 30,000 € indefinite', () => {
    const r = rgContributions(30000, 'indefinite', '4-7', 100, 1)
    expect(r.employee.toNumber()).toBeCloseTo(2500 * 0.065 * 12, 2) // 4.70+0.15+0.10+1.55
    expect(r.employer.toNumber()).toBeCloseTo(2500 * 0.3165 * 12, 2) // 23.60+0.75+0.20+0.60+5.50+1.00
  })

  it('caps the base and adds the solidarity contribution', () => {
    const r = rgContributions(72000, 'indefinite', '4-7', 100, 1)
    expect(r.monthlyBase.toNumber()).toBe(5101.2)
    const sol = (510.12 * 0.0019 + 388.68 * 0.0021) * 12
    expect(r.employee.toNumber()).toBeCloseTo(5101.2 * 0.065 * 12 + sol, 2)
  })

  it('applies the minimum base for part-time staff proportionally', () => {
    const r = rgContributions(6000, 'indefinite', '4-7', 50, 1)
    expect(r.monthlyBase.toNumber()).toBeCloseTo(712.2, 2)
  })

  it('picks the RETA bracket from net income ×0.93 and uses its minimum base', () => {
    const r = reta(30000) // 30,000×0.93/12 = 2,325 → bracket 2,030–2,330
    expect(r.bracket.minBase).toBe(1274.51)
    expect(r.annual.toNumber()).toBeCloseTo(1274.51 * 0.315 * 12, 2)
  })

  it('respects a chosen RETA base within the bracket limits', () => {
    expect(reta(30000, { baseOverride: 2000 }).base.toNumber()).toBe(2000)
    expect(reta(30000, { baseOverride: 9999 }).base.toNumber()).toBe(2330)
  })
})

describe('Corporate tax and company law', () => {
  it('applies 2026 micro-company rates 19 % / 21 %', () => {
    expect(corporateTax(D(100000), D(500000), false).tax.toNumber()).toBe(20000)
  })
  it('applies 15 % for new companies', () => {
    expect(corporateTax(D(100000), D(500000), true).tax.toNumber()).toBe(15000)
  })
  it('applies 23 % for reduced-size entities and 0 on losses', () => {
    expect(corporateTax(D(100000), D(2000000), false).tax.toNumber()).toBe(23000)
    expect(corporateTax(D(-5000), D(2000000), false).tax.toNumber()).toBe(0)
  })
  it('allocates the legal reserve', () => {
    expect(legalReserveAllocation(D(10000), 3000, 0).toNumber()).toBe(600)
    expect(legalReserveAllocation(D(10000), 3000, 600).toNumber()).toBe(0)
    expect(legalReserveAllocation(D(10000), 1, 0).toNumber()).toBe(2000)
  })
})

describe('Expenses', () => {
  it('depreciates equipment bought once and recovers its VAT', () => {
    const r = calcExpense({ id: 'x', category: 'equipment', name: 'Laptop', amount: 2000, frequency: 'one-time',
      vatRate: 21, businessUsePct: 100, deductible: true, vatRecoverable: true })
    expect(r.depreciation.toNumber()).toBe(500)
    expect(r.capitalized.toNumber()).toBe(1500)
    expect(r.recoverableVat.toNumber()).toBe(420)
    expect(r.nonDeductible.toNumber()).toBe(0)
  })
  it('annualizes and splits business use', () => {
    const r = calcExpense({ id: 'x', category: 'utilities', name: 'Phone', amount: 50, frequency: 'monthly',
      vatRate: 21, businessUsePct: 50, deductible: true, vatRecoverable: true })
    expect(r.deductible.toNumber()).toBe(300)
    expect(r.recoverableVat.toNumber()).toBe(63)
    expect(r.nonDeductible.toNumber()).toBe(363)
  })
})

describe('Autónomo end to end', () => {
  it('computes 60,000 € revenue without expenses', () => {
    const r = calculate(baseScenario())
    // RETA: 60,000×0.93/12 = 4,650 → bracket 4,050–6,000, base 1,732.03
    expect(r.ownerSS).toBeCloseTo(1732.03 * 0.315 * 12, 1)
    // Net 53,452.93 − 3,000 hard-to-justify cap = 50,452.93
    expect(r.personalIncomeTax).toBeCloseTo(irpf(60000 - r.ownerSS - 3000, 0, single).total.toNumber(), 1)
    expect(r.personalIncomeTax).toBeCloseTo(13145.9, 0)
    expect(r.netPersonalAnnual).toBeCloseTo(60000 - r.ownerSS - r.personalIncomeTax, 1)
    expect(r.vat.payable).toBe(12600)
  })
})

describe('SL end to end', () => {
  const s = baseScenario({
    structure: 'sl',
    revenueAnnual: 120000,
    expenses: [{ id: 'e', category: 'software', name: 'SaaS', amount: 500, frequency: 'monthly', vatRate: 21,
      businessUsePct: 100, deductible: true, vatRecoverable: true }],
    employees: [{ id: 'p', title: 'Dev', count: 1, grossAnnual: 30000, bonusAnnual: 0, payments: 14, contract: 'indefinite',
      workTimePct: 100, group: '4-7', atEpRate: 1 }],
    sl: { ...baseScenario().sl, directorSalaryAnnual: 24000, dividendPct: 100 },
  })

  it('does not double count: every euro of revenue ends somewhere', () => {
    const r = calculate(s)
    const sl = r.sl!
    const lhs = r.revenue - r.expenses.deductible - r.expenses.nonDeductible - r.payroll.employerCost
    const rhs = r.netPersonalAnnual + r.ownerSS + r.corporateTax + r.personalIncomeTax + r.dividendTax + r.retainedProfit
    expect(rhs).toBeCloseTo(lhs, 1)
    expect(r.retainedProfit).toBeCloseTo(sl.legalReserveAllocation, 1) // all distributable paid out
  })

  it('keeps profit in the company when dividends are 0 %', () => {
    const r = calculate({ ...s, sl: { ...s.sl, dividendPct: 0 } })
    expect(r.dividendTax).toBe(0)
    expect(r.retainedProfit).toBe(r.sl!.profitAfterTax)
  })

  it('uses the simple-mode inputs', () => {
    const r = calculate({ ...s, simple: { expensesAnnual: 6000, employees: 1, avgSalary: 30000 } }, 'simple')
    expect(r.expenses.deductible).toBe(6000)
    expect(r.payroll.gross).toBe(30000)
  })
})

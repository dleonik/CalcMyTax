import type { Mode, Result, Scenario } from '../../types'
import { calcAutonomo } from './autonomo'
import { calcSL } from './sl'

export { SOURCES, YEAR } from './rules'

/** Turn Simple-mode inputs into the detailed structures the calculators use. */
export function effectiveScenario(s: Scenario, mode: Mode): Scenario {
  if (mode === 'advanced') return s
  return {
    ...s,
    expenses: s.simple.expensesAnnual > 0
      ? [{ id: 'simple', category: 'other', name: 'Expenses', amount: s.simple.expensesAnnual, frequency: 'annual',
          vatRate: 0, businessUsePct: 100, deductible: true, vatRecoverable: false }]
      : [],
    employees: s.simple.employees > 0
      ? [{ id: 'simple', title: 'Employees', count: s.simple.employees, grossAnnual: s.simple.avgSalary, bonusAnnual: 0,
          payments: 14, contract: 'indefinite', workTimePct: 100, group: '4-7', atEpRate: 1 }]
      : [],
  }
}

export function calculate(s: Scenario, mode: Mode = 'advanced'): Result {
  const e = effectiveScenario(s, mode)
  return e.structure === 'autonomo' ? calcAutonomo(e) : calcSL(e)
}

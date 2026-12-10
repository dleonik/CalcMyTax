import type { Scenario } from '../../../types'

export function baseScenario(over: Partial<Scenario> = {}): Scenario {
  return {
    id: 't', name: 'test', country: 'ES', region: 'VC', year: 2026, structure: 'autonomo',
    revenueAnnual: 60000, revenueVatRate: 21, expenses: [], employees: [],
    personal: { age: 35, children: 0, childrenUnder3: 0, childrenShared: false, ascendants65: 0, ascendants75: 0, disability: 0 },
    autonomo: { retaBaseMonthly: null, flatRate: false },
    sl: { newCompany: false, directorSalaryAnnual: 0, directorInReta: true, directorRetaBaseMonthly: null, dividendPct: 100,
      shareholders: [{ id: 'o', name: 'Owner', pct: 100 }], shareCapital: 3000, legalReserve: 600 },
    simple: { expensesAnnual: 0, employees: 0, avgSalary: 0 },
    ...over,
  }
}

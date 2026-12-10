import type { Expense, EmployeeGroup, Mode, Scenario, Structure } from './tax/types'

export const uid = () => Math.random().toString(36).slice(2, 10)

export function newExpense(): Expense {
  return { id: uid(), category: 'software', name: '', amount: 50, frequency: 'monthly', vatRate: 21, businessUsePct: 100, deductible: true, vatRecoverable: true }
}

export function newEmployee(): EmployeeGroup {
  return { id: uid(), title: 'Developer', count: 1, grossAnnual: 30000, bonusAnnual: 0, payments: 14, contract: 'indefinite', workTimePct: 100, group: '4-7', atEpRate: 1 }
}

export function defaultScenario(structure: Structure): Scenario {
  return {
    id: uid(),
    name: structure === 'autonomo' ? 'Autónomo' : 'SL',
    country: 'ES',
    region: 'VC',
    year: 2026,
    structure,
    revenueAnnual: 80000,
    revenueVatRate: 21,
    expenses: [
      { id: uid(), category: 'software', name: 'SaaS', amount: 150, frequency: 'monthly', vatRate: 21, businessUsePct: 100, deductible: true, vatRecoverable: true },
      { id: uid(), category: 'professional', name: 'Gestoría', amount: 120, frequency: 'monthly', vatRate: 21, businessUsePct: 100, deductible: true, vatRecoverable: true },
      { id: uid(), category: 'equipment', name: 'Laptop', amount: 2000, frequency: 'one-time', vatRate: 21, businessUsePct: 100, deductible: true, vatRecoverable: true },
    ],
    employees: [],
    personal: { age: 35, children: 0, childrenUnder3: 0, childrenShared: false, ascendants65: 0, ascendants75: 0, disability: 0 },
    autonomo: { retaBaseMonthly: null, flatRate: false },
    sl: {
      newCompany: false,
      directorSalaryAnnual: 30000,
      directorInReta: true,
      directorRetaBaseMonthly: null,
      dividendPct: 100,
      shareholders: [{ id: uid(), name: 'Me', pct: 100 }],
      shareCapital: 3000,
      legalReserve: 0,
    },
    simple: { expensesAnnual: 6000, employees: 0, avgSalary: 30000 },
  }
}

/** Fields shared between scenarios while "linked" is on. */
export const SHARED_KEYS = ['revenueAnnual', 'revenueVatRate', 'expenses', 'employees', 'personal', 'simple'] as const

export interface AppState {
  version: 1
  mode: Mode
  linked: boolean
  scenarios: [Scenario, Scenario]
}

export function defaultState(): AppState {
  return { version: 1, mode: 'simple', linked: true, scenarios: [defaultScenario('autonomo'), defaultScenario('sl')] }
}

const KEY = 'cmt-state'
const SAVED = 'cmt-saved'

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s.version === 1 && s.scenarios?.length === 2) return s
    }
  } catch { /* ignore broken storage */ }
  return defaultState()
}

export function persistState(s: AppState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage full or blocked */ }
}

export interface SavedEntry { id: string; name: string; savedAt: string; state: AppState }

export function listSaved(): SavedEntry[] {
  try { return JSON.parse(localStorage.getItem(SAVED) ?? '[]') } catch { return [] }
}
export function writeSaved(list: SavedEntry[]) {
  try { localStorage.setItem(SAVED, JSON.stringify(list)) } catch { /* ignore */ }
}

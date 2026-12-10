// Shared input/output types. Country rule packs live in ./es/<year>/.

export type Frequency = 'monthly' | 'quarterly' | 'annual' | 'one-time'
export type Structure = 'autonomo' | 'sl'

export type ExpenseCategory =
  | 'rent'
  | 'utilities'
  | 'cloud'
  | 'software'
  | 'equipment'
  | 'contractors'
  | 'professional'
  | 'marketing'
  | 'vehicles'
  | 'travel'
  | 'meals'
  | 'insurance'
  | 'banking'
  | 'training'
  | 'other'

export interface Expense {
  id: string
  category: ExpenseCategory
  name: string
  /** Amount per period, VAT excluded. */
  amount: number
  frequency: Frequency
  /** VAT rate in percent charged by the supplier (0, 4, 10, 21). */
  vatRate: number
  /** Share used for the business, 0–100. */
  businessUsePct: number
  /** Deductible for income/corporate tax. */
  deductible: boolean
  /** Input VAT can be recovered in the VAT return. */
  vatRecoverable: boolean
}

export type ContractType = 'indefinite' | 'temporary'
export type ContributionGroup = '1' | '2' | '3' | '4-7'

export interface EmployeeGroup {
  id: string
  title: string
  count: number
  /** Gross annual salary per employee, bonuses excluded. */
  grossAnnual: number
  /** Annual bonus per employee. */
  bonusAnnual: number
  /** Number of salary payments per year (12 or 14). Only affects the monthly payslip. */
  payments: 12 | 14
  contract: ContractType
  /** 100 = full time. */
  workTimePct: number
  group: ContributionGroup
  /** Workplace accident & occupational disease premium (AT/EP), percent. Depends on the activity code. */
  atEpRate: number
}

export interface Personal {
  age: number
  children: number
  childrenUnder3: number
  /** Child allowance shared 50/50 with the other parent. */
  childrenShared: boolean
  /** Ascendants over 65 living with the taxpayer. */
  ascendants65: number
  ascendants75: number
  /** Taxpayer disability degree: 0, 33 (33–64 %), 65 (65 % or more). */
  disability: 0 | 33 | 65
}

export interface Shareholder {
  id: string
  name: string
  pct: number
}

export interface AutonomoOptions {
  /** Monthly RETA contribution base. null = minimum base of the income bracket. */
  retaBaseMonthly: number | null
  /** New autónomo flat rate (first 12 months). */
  flatRate: boolean
}

export interface SlOptions {
  /** Company in its first or second year with a positive tax base. */
  newCompany: boolean
  directorSalaryAnnual: number
  /** The director is registered in RETA (company pays the fee). */
  directorInReta: boolean
  directorRetaBaseMonthly: number | null
  /** Share of distributable profit paid as dividends, 0–100. */
  dividendPct: number
  /** Shareholders; the first one is the owner whose personal taxes are computed. */
  shareholders: Shareholder[]
  shareCapital: number
  /** Legal reserve already accumulated. */
  legalReserve: number
}

export interface SimpleInputs {
  expensesAnnual: number
  employees: number
  avgSalary: number
}

export interface Scenario {
  id: string
  name: string
  country: 'ES'
  region: string
  year: number
  structure: Structure
  revenueAnnual: number
  /** VAT charged on sales, percent. */
  revenueVatRate: number
  expenses: Expense[]
  employees: EmployeeGroup[]
  personal: Personal
  autonomo: AutonomoOptions
  sl: SlOptions
  simple: SimpleInputs
}

export type Mode = 'simple' | 'advanced'

// ----- outputs -----

export type SourceStatus = 'official' | 'cross-checked' | 'unverified'

export interface Source {
  id: string
  title: string
  url: string
  year: number
  /** official: read on the official page; cross-checked: official norm cited, figures checked against secondary summaries; unverified: assumption. */
  status: SourceStatus
  note?: string
}

export interface Line {
  key: string
  /** Translation key or literal label. */
  label: string
  amount: number
  sourceId?: string
  note?: string
  /** Visual hint: sub-total or result line. */
  kind?: 'total' | 'sub' | 'info'
}

export interface ExpenseSummary {
  cashTotal: number
  deductible: number
  nonDeductible: number
  capitalized: number
  depreciation: number
  recoverableVat: number
}

export interface PayrollRow {
  id: string
  title: string
  count: number
  gross: number
  employeeSS: number
  employerSS: number
  irpf: number
  net: number
  employerCost: number
  monthlyPayslipNet: number
}

export interface PayrollSummary {
  rows: PayrollRow[]
  gross: number
  employeeSS: number
  employerSS: number
  irpf: number
  net: number
  employerCost: number
}

export interface Result {
  structure: Structure
  revenue: number
  expenses: ExpenseSummary
  payroll: PayrollSummary
  /** Profit before owner pay and owner taxes: revenue − deductible expenses − employee costs. */
  profitBeforeOwner: number
  ownerSS: number
  personalIncomeTax: number
  corporateTax: number
  dividendTax: number
  totalTaxes: number
  netPersonalAnnual: number
  retainedProfit: number
  effectiveRate: number
  vat: { output: number; input: number; payable: number }
  lines: Line[]
  warnings: string[]
  sl?: {
    profitBeforeTax: number
    profitAfterTax: number
    legalReserveAllocation: number
    distributable: number
    dividendsTotal: number
    ownerDividendsGross: number
    ownerDividendsNet: number
    directorSalary: number
    corporateRate: string
  }
}

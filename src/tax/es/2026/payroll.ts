import { D, sum, toMoney } from '../../money'
import type { EmployeeGroup, PayrollRow, PayrollSummary, Personal } from '../../types'
import { irpf, netWorkIncome } from './irpf'
import { rgContributions } from './socialSecurity'

/** Default personal situation used to estimate employee withholding. */
export const EMPLOYEE_DEFAULT_PERSONAL: Personal = {
  age: 35, children: 0, childrenUnder3: 0, childrenShared: false, ascendants65: 0, ascendants75: 0, disability: 0,
}

/**
 * One employee group. IRPF withholding is estimated as the yearly IRPF quota of a single person
 * without children living in Comunitat Valenciana — not the official withholding algorithm.
 */
export function payrollRow(g: EmployeeGroup) {
  const gross = D(g.grossAnnual).plus(g.bonusAnnual)
  const ss = rgContributions(gross, g.contract, g.group, g.workTimePct, g.atEpRate)
  const work = netWorkIncome(gross, ss.employee)
  const tax = irpf(work.reduced, 0, EMPLOYEE_DEFAULT_PERSONAL).total
  const net = gross.minus(ss.employee).minus(tax)
  const employerCost = gross.plus(ss.employer)
  const n = Math.max(0, Math.floor(g.count))
  const row: PayrollRow = {
    id: g.id,
    title: g.title,
    count: n,
    gross: toMoney(gross.mul(n)),
    employeeSS: toMoney(ss.employee.mul(n)),
    employerSS: toMoney(ss.employer.mul(n)),
    irpf: toMoney(tax.mul(n)),
    net: toMoney(net.mul(n)),
    employerCost: toMoney(employerCost.mul(n)),
    // Net of a regular monthly payslip for one employee (bonus excluded).
    monthlyPayslipNet: toMoney(
      D(g.grossAnnual).minus(ss.employee.plus(tax).mul(D(g.grossAnnual).div(gross.isZero() ? 1 : gross))).div(g.payments),
    ),
  }
  return { row, employerCost: employerCost.mul(n) }
}

export function summarizePayroll(groups: EmployeeGroup[]) {
  const rows = groups.map(payrollRow)
  const r = rows.map((x) => x.row)
  const summary: PayrollSummary = {
    rows: r,
    gross: toMoney(sum(r.map((x) => x.gross))),
    employeeSS: toMoney(sum(r.map((x) => x.employeeSS))),
    employerSS: toMoney(sum(r.map((x) => x.employerSS))),
    irpf: toMoney(sum(r.map((x) => x.irpf))),
    net: toMoney(sum(r.map((x) => x.net))),
    employerCost: toMoney(sum(r.map((x) => x.employerCost))),
  }
  return { summary, employerCost: sum(rows.map((x) => x.employerCost)) }
}

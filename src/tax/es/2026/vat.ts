import { D, Decimal, pct, toMoney, type Num } from '../../money'

/** VAT is kept apart from income taxes: it is collected for the State and does not change profit. */
export function vatSummary(revenue: Num, rate: Num, input: Decimal) {
  const output = D(revenue).mul(pct(rate))
  return { output: toMoney(output), input: toMoney(input), payable: toMoney(output.minus(input)) }
}

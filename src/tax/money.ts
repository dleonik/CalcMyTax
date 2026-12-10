import Decimal from 'decimal.js'

Decimal.set({ precision: 28, rounding: Decimal.ROUND_HALF_UP })

export { Decimal }
export type Num = Decimal.Value

export const D = (v: Num | undefined | null): Decimal => new Decimal(v ?? 0)
export const ZERO = new Decimal(0)

export const sum = (xs: Num[]): Decimal => xs.reduce<Decimal>((a, x) => a.plus(x), ZERO)
export const max0 = (x: Decimal): Decimal => Decimal.max(x, 0)
export const clamp = (x: Decimal, lo: Num, hi: Num): Decimal => Decimal.min(Decimal.max(x, lo), hi)
export const pct = (rate: Num): Decimal => D(rate).div(100)
/** Round to cents and convert to a JS number, for display only. */
export const toMoney = (x: Decimal): number => x.toDecimalPlaces(2).toNumber()

export interface Bracket {
  /** Upper limit of the bracket (exclusive of the next); null = no limit. */
  upTo: number | null
  /** Marginal rate in percent. */
  rate: number
}

/** Tax due on `base` under a progressive scale (cumulative brackets). */
export function progressive(base: Num, scale: Bracket[]): Decimal {
  let rest = max0(D(base))
  let lower = ZERO
  let tax = ZERO
  for (const b of scale) {
    if (rest.lte(0)) break
    const width = b.upTo === null ? rest : Decimal.min(rest, D(b.upTo).minus(lower))
    tax = tax.plus(width.mul(pct(b.rate)))
    rest = rest.minus(width)
    if (b.upTo !== null) lower = D(b.upTo)
  }
  return tax
}

/** Marginal rate (percent) that applies to the last euro of `base`. */
export function marginalRate(base: Num, scale: Bracket[]): number {
  const b = D(base)
  for (const br of scale) if (br.upTo === null || b.lt(br.upTo)) return br.rate
  return scale[scale.length - 1].rate
}

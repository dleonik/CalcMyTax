import { LOCALE, type Lang } from './i18n'

export const eur = (lang: Lang, n: number, digits = 0) => {
  const f = 10 ** digits
  const v = Math.round(n * f) / f || 0 // avoids "-€0"
  return new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v)
}

export const pctFmt = (lang: Lang, n: number) =>
  new Intl.NumberFormat(LOCALE[lang], { style: 'percent', maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(n)

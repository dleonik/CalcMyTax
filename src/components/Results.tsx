import { useLang, useT } from '../i18n'
import { eur, pctFmt } from '../format'
import type { Result, Scenario, Source } from '../tax/types'
import { Card } from './ui'

const ACCENT = ['text-green-700 dark:text-green-400', 'text-violet-700 dark:text-violet-300']

export function ComparisonTable({ scenarios, results }: { scenarios: Scenario[]; results: Result[] }) {
  const t = useT()
  const lang = useLang()
  const m = (n: number) => eur(lang, n)
  const rows: { key: string; get: (r: Result) => string; strong?: boolean; sub?: boolean; hint?: string }[] = [
    { key: 'cmp.revenue', get: (r) => m(r.revenue) },
    { key: 'cmp.expenses', get: (r) => m(r.expenses.deductible) },
    { key: 'cmp.employeeCosts', get: (r) => m(r.payroll.employerCost) },
    { key: 'cmp.employerSS', get: (r) => m(r.payroll.employerSS), sub: true },
    { key: 'cmp.ownerSS', get: (r) => m(r.ownerSS) },
    { key: 'cmp.pit', get: (r) => m(r.personalIncomeTax) },
    { key: 'cmp.cit', get: (r) => m(r.corporateTax) },
    { key: 'cmp.divTax', get: (r) => m(r.dividendTax) },
    { key: 'cmp.totalTaxes', get: (r) => m(r.totalTaxes), strong: true },
    { key: 'cmp.net', get: (r) => m(r.netPersonalAnnual), strong: true },
    { key: 'cmp.netMonthly', get: (r) => m(r.netPersonalAnnual / 12) },
    { key: 'cmp.retained', get: (r) => m(r.retainedProfit) },
    { key: 'cmp.effective', get: (r) => pctFmt(lang, r.effectiveRate), hint: t('cmp.effectiveHint') },
    { key: 'cmp.vat', get: (r) => m(r.vat.payable) },
  ]
  const best = results[0].netPersonalAnnual === results[1].netPersonalAnnual ? -1 : results[0].netPersonalAnnual > results[1].netPersonalAnnual ? 0 : 1
  const diff = Math.abs(results[0].netPersonalAnnual - results[1].netPersonalAnnual)

  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-2 gap-px bg-slate-100 dark:bg-slate-800">
        {results.map((r, i) => (
          <div key={i} className="bg-white p-4 dark:bg-slate-900">
            <div className={`text-xs font-semibold tracking-wide uppercase ${ACCENT[i]}`}>
              {i === 0 ? 'A' : 'B'} · {t(`st.${scenarios[i].structure}`)}
            </div>
            <div className="mt-1 text-2xl font-semibold tabular sm:text-3xl">{m(r.netPersonalAnnual / 12)}</div>
            <div className="text-xs text-slate-500">{t('cmp.netMonthly')}</div>
            {best === i && diff >= 1 && (
              <div className="mt-2 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                +{m(diff)} / {t('f.annual').toLowerCase()} · {t('cmp.better')}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-slate-100 text-left text-xs text-slate-500 dark:border-slate-800">
              <th className="px-4 py-2 font-medium">{t('cmp.metric')}</th>
              <th className={`px-4 py-2 text-right font-medium ${ACCENT[0]}`}>A</th>
              <th className={`px-4 py-2 text-right font-medium ${ACCENT[1]}`}>B</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-slate-50 last:border-0 dark:border-slate-800/60">
                <td className={`px-4 py-2 ${row.strong ? 'font-semibold' : ''} ${row.sub ? 'pl-8 text-xs text-slate-500' : 'text-slate-600 dark:text-slate-300'}`} title={row.hint}>
                  {t(row.key)}
                  {row.hint && <span className="ml-1 cursor-help text-slate-400">ⓘ</span>}
                </td>
                {results.map((r, i) => (
                  <td key={i} className={`px-4 py-2 text-right tabular ${row.strong ? 'font-semibold' : ''} ${row.sub ? 'text-xs text-slate-500' : ''}`}>{row.get(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export function Breakdown({ label, result, sources, accent }: { label: string; result: Result; sources: Record<string, Source>; accent: number }) {
  const t = useT()
  const lang = useLang()
  return (
    <Card className="p-4">
      <h3 className={`mb-3 text-sm font-semibold ${ACCENT[accent]}`}>{t('bd.title')} · {label}</h3>
      <table className="w-full text-sm">
        <tbody>
          {result.lines.map((l) => {
            const src = l.sourceId ? sources[l.sourceId] : undefined
            return (
              <tr key={l.key} className={l.kind === 'total' ? 'border-t-2 border-slate-200 dark:border-slate-700' : l.kind === 'sub' ? 'border-t border-slate-100 dark:border-slate-800' : ''}>
                <td className={`py-1.5 pr-2 ${l.kind === 'info' ? 'pl-3 text-xs text-slate-500' : 'text-slate-600 dark:text-slate-300'} ${l.kind === 'total' || l.kind === 'sub' ? 'font-semibold text-slate-800 dark:text-slate-100' : ''}`}>
                  {t(l.label)}
                  {l.note && <div className="text-xs font-normal text-slate-400">{t(l.note)}</div>}
                  {src?.url && (
                    <a href={src.url} target="_blank" rel="noreferrer" className="ml-1 text-xs font-normal text-indigo-600 hover:underline dark:text-indigo-400" title={src.title}>
                      [{t('bd.source')}]
                    </a>
                  )}
                </td>
                <td className={`py-1.5 text-right align-top tabular whitespace-nowrap ${l.kind === 'total' ? 'font-semibold' : ''} ${l.kind === 'info' ? 'text-xs text-slate-500' : ''}`}>
                  {eur(lang, l.amount === 0 ? 0 : l.amount)}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {result.warnings.length > 0 && (
        <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <div className="mb-1 font-semibold">⚠ {t('warn.title')}</div>
          <ul className="list-disc space-y-0.5 pl-4">{result.warnings.map((w) => <li key={w}>{t(w)}</li>)}</ul>
        </div>
      )}
    </Card>
  )
}

export function CostsDetail({ results }: { results: Result[] }) {
  const t = useT()
  const lang = useLang()
  const m = (n: number) => eur(lang, n)
  // Expenses and payroll inputs can differ per scenario; show each side by side.
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {results.map((r, i) => (
        <Card key={i} className="p-4">
          <h3 className={`mb-2 text-sm font-semibold ${ACCENT[i]}`}>{t('sec.expenses')} · {i === 0 ? 'A' : 'B'}</h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            {([
              ['exp.cash', r.expenses.cashTotal], ['exp.deductible', r.expenses.deductible], ['exp.nonDeductible', r.expenses.nonDeductible],
              ['exp.capitalized', r.expenses.capitalized], ['exp.depreciation', r.expenses.depreciation], ['exp.vat', r.expenses.recoverableVat],
            ] as const).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-slate-500">{t(k)}</dt>
                <dd className="text-right tabular">{m(v)}</dd>
              </div>
            ))}
          </dl>
          {r.payroll.rows.length > 0 && (
            <>
              <h3 className={`mt-4 mb-2 text-sm font-semibold ${ACCENT[i]}`}>{t('sec.employees')}</h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="py-1 text-left font-medium">{t('f.title')}</th>
                      <th className="text-right font-medium">{t('pay.gross')}</th>
                      <th className="text-right font-medium">{t('pay.employeeSS')}</th>
                      <th className="text-right font-medium">{t('pay.irpf')}</th>
                      <th className="text-right font-medium">{t('pay.net')}</th>
                      <th className="text-right font-medium">{t('pay.employerSS')}</th>
                      <th className="text-right font-medium">{t('pay.cost')}</th>
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {r.payroll.rows.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="py-1">{p.title} × {p.count}<div className="text-slate-400">{t('pay.payslip')}: {m(p.monthlyPayslipNet)}</div></td>
                        <td className="text-right">{m(p.gross)}</td>
                        <td className="text-right">{m(p.employeeSS)}</td>
                        <td className="text-right">{m(p.irpf)}</td>
                        <td className="text-right">{m(p.net)}</td>
                        <td className="text-right">{m(p.employerSS)}</td>
                        <td className="text-right font-semibold">{m(p.employerCost)}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-200 font-semibold dark:border-slate-700">
                      <td className="py-1">{t('pay.total')}</td>
                      <td className="text-right">{m(r.payroll.gross)}</td>
                      <td className="text-right">{m(r.payroll.employeeSS)}</td>
                      <td className="text-right">{m(r.payroll.irpf)}</td>
                      <td className="text-right">{m(r.payroll.net)}</td>
                      <td className="text-right">{m(r.payroll.employerSS)}</td>
                      <td className="text-right">{m(r.payroll.employerCost)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-500">{t('pay.note')}</p>
            </>
          )}
        </Card>
      ))}
    </div>
  )
}

const STATUS_CLS: Record<string, string> = {
  official: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  'cross-checked': 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  unverified: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
}

export function SourcesList({ sources }: { sources: Record<string, Source> }) {
  const t = useT()
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-sm font-semibold">{t('src.title')}</h3>
      <ul className="space-y-2 text-sm">
        {Object.values(sources).filter((s) => s.url).map((s) => (
          <li key={s.id} className="flex flex-wrap items-start gap-2">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLS[s.status]}`}>{t(`src.${s.status}`)}</span>
            <span className="min-w-0 flex-1">
              <a href={s.url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline dark:text-indigo-400">{s.title}</a>
              <span className="text-slate-400"> · {s.year}</span>
              {s.note && <div className="text-xs text-slate-500">{s.note}</div>}
            </span>
          </li>
        ))}
      </ul>
      <h4 className="mt-4 mb-1 text-sm font-semibold">{t('lim.title')}</h4>
      <p className="text-sm text-slate-600 dark:text-slate-400">{t('lim.text')}</p>
    </Card>
  )
}

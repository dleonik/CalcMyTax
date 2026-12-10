import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useLang, useT } from '../i18n'
import { eur } from '../format'
import type { Mode, Result, Scenario } from '../tax/types'
import { getPack } from '../tax/registry'
import { Card } from './ui'

// Palette validated with the dataviz validator (light + dark surfaces).
const PALETTE = {
  light: { a: '#008a17', b: '#6a4ce2', s: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac'], grid: '#e2e8f0', text: '#64748b' },
  dark: { a: '#0aac23', b: '#9887ef', s: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'], grid: '#1e293b', text: '#94a3b8' },
}

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => o.disconnect()
  }, [])
  return dark
}

const kfmt = (v: number) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)))

function ChartCard({ title, children, caption }: { title: string; children: React.ReactNode; caption?: string }) {
  return (
    <Card className="p-4">
      <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</h3>
      <div className="h-64">{children}</div>
      {caption && <p className="mt-2 text-xs text-slate-500">{caption}</p>}
    </Card>
  )
}

export function Charts({ scenarios, results, mode }: { scenarios: Scenario[]; results: Result[]; mode: Mode }) {
  const t = useT()
  const lang = useLang()
  const c = useDark() ? PALETTE.dark : PALETTE.light
  const money = (v: unknown) => eur(lang, Number(v))
  const tooltipStyle = { contentStyle: { borderRadius: 10, fontSize: 12, background: c === PALETTE.dark ? '#0f172a' : '#fff', borderColor: c.grid }, labelStyle: { color: c.text } }
  const names = [`A · ${t(`st.${scenarios[0].structure}`)}`, `B · ${t(`st.${scenarios[1].structure}`)}`]

  const sweep = useMemo(() => {
    const top = Math.max(200000, Math.ceil((Math.max(...scenarios.map((s) => s.revenueAnnual)) * 1.6) / 10000) * 10000)
    const pts = []
    for (let i = 0; i <= 20; i++) {
      const rev = (top / 20) * i
      const row: Record<string, number> = { revenue: rev }
      scenarios.forEach((s, j) => {
        row[j === 0 ? 'a' : 'b'] = getPack(s).calculate({ ...s, revenueAnnual: rev }, mode).netPersonalAnnual
      })
      pts.push(row)
    }
    return pts
  }, [scenarios, mode])

  const split = results.map((r, i) => {
    const costs = r.revenue - r.netPersonalAnnual - r.totalTaxes - r.retainedProfit
    return {
      name: i === 0 ? 'A' : 'B',
      net: Math.max(0, r.netPersonalAnnual),
      taxes: r.personalIncomeTax + r.corporateTax + r.dividendTax,
      ss: r.ownerSS,
      retained: Math.max(0, r.retainedProfit),
      costs: Math.max(0, costs),
    }
  })

  const slIndex = scenarios.findIndex((s) => s.structure === 'sl')
  const divSweep = useMemo(() => {
    if (slIndex < 0) return []
    const s = scenarios[slIndex]
    return Array.from({ length: 11 }, (_, i) => {
      const r = getPack(s).calculate({ ...s, sl: { ...s.sl, dividendPct: i * 10 } }, mode)
      return { pct: i * 10, net: r.netPersonalAnnual, retained: r.retainedProfit }
    })
  }, [scenarios, slIndex, mode])

  const legendText = (v: string) => <span style={{ color: c.text }}>{v}</span>
  const axis = { stroke: c.text, fontSize: 11, tickLine: false, axisLine: false }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title={t('chart.revenue')}>
        <ResponsiveContainer>
          <LineChart data={sweep} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={c.grid} vertical={false} />
            <XAxis dataKey="revenue" type="number" domain={[0, 'dataMax']} tickFormatter={kfmt} {...axis} />
            <YAxis tickFormatter={kfmt} {...axis} width={44} />
            <Tooltip formatter={money} labelFormatter={(v) => `${t('cmp.revenue')}: ${eur(lang, Number(v))}`} {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
            <Line type="monotone" dataKey="a" name={names[0]} stroke={c.a} strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="b" name={names[1]} stroke={c.b} strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title={t('chart.split')}>
        <ResponsiveContainer>
          <BarChart data={split} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap={18}>
            <CartesianGrid stroke={c.grid} horizontal={false} />
            <XAxis type="number" tickFormatter={kfmt} {...axis} />
            <YAxis type="category" dataKey="name" {...axis} width={24} />
            <Tooltip formatter={money} cursor={{ fill: c.grid, opacity: 0.4 }} {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
            {(['net', 'taxes', 'ss', 'retained', 'costs'] as const).map((k, i) => (
              <Bar key={k} dataKey={k} stackId="x" name={t(`chart.${k}`)} fill={c.s[i]} stroke={c === PALETTE.dark ? "#0f172a" : "#fff"} strokeWidth={2} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {slIndex >= 0 && (
        <ChartCard title={`${t('chart.dividends')} (${slIndex === 0 ? 'A' : 'B'})`}>
          <ResponsiveContainer>
            <LineChart data={divSweep} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={c.grid} vertical={false} />
              <XAxis dataKey="pct" type="number" domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={(v) => `${v}%`} {...axis} />
              <YAxis tickFormatter={kfmt} {...axis} width={44} />
              <Tooltip formatter={money} labelFormatter={(v) => `${t('f.dividendPct')}: ${v}%`} {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} formatter={legendText} />
              <Line type="monotone" dataKey="net" name={t('chart.net')} stroke={c.s[0]} strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="retained" name={t('chart.retained')} stroke={c.s[3]} strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
    </div>
  )
}

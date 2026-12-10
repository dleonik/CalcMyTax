import { useState } from 'react'
import { useT } from '../i18n'
import { newEmployee, newExpense, uid } from '../state'
import type { EmployeeGroup, Expense, ExpenseCategory, Frequency, Mode, Personal, Scenario, SlOptions } from '../tax/types'
import { Button, NumberField, Section, Segmented, SelectField, TextField, Toggle } from './ui'

const CATEGORIES: ExpenseCategory[] = [
  'rent', 'utilities', 'cloud', 'software', 'equipment', 'contractors', 'professional', 'marketing',
  'vehicles', 'travel', 'meals', 'insurance', 'banking', 'training', 'other',
]
const FREQS: Frequency[] = ['monthly', 'quarterly', 'annual', 'one-time']
const VAT = [21, 10, 4, 0]

export function ScenarioEditor({ s, mode, onChange }: { s: Scenario; mode: Mode; onChange: (patch: Partial<Scenario>) => void }) {
  const t = useT()
  const [period, setPeriod] = useState<'annual' | 'monthly'>('annual')
  const k = period === 'monthly' ? 12 : 1
  const adv = mode === 'advanced'
  const setSl = (p: Partial<SlOptions>) => onChange({ sl: { ...s.sl, ...p } })
  const setPersonal = (p: Partial<Personal>) => onChange({ personal: { ...s.personal, ...p } })

  return (
    <div>
      <Section title={t('sec.business')}>
        <SelectField
          label={t('sc.structure')}
          value={s.structure}
          options={[{ value: 'autonomo', label: t('st.autonomo') }, { value: 'sl', label: t('st.sl') }]}
          onChange={(v) => onChange({ structure: v })}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">{t('f.period')}</span>
          <Segmented value={period} onChange={setPeriod} options={[{ value: 'annual', label: t('f.annual') }, { value: 'monthly', label: t('f.monthly') }]} />
        </div>
        <NumberField
          label={t('f.revenue')}
          suffix="€"
          slider
          max={Math.round(500000 / k)}
          step={period === 'monthly' ? 100 : 1000}
          value={Math.round((s.revenueAnnual / k) * 100) / 100}
          onChange={(v) => onChange({ revenueAnnual: v * k })}
        />
        {adv && (
          <SelectField label={t('f.revenueVat')} value={s.revenueVatRate} options={VAT.map((v) => ({ value: v, label: `${v} %` }))} onChange={(v) => onChange({ revenueVatRate: v })} />
        )}
        {!adv && (
          <>
            <NumberField label={t('f.expensesTotal')} suffix="€" slider max={200000} step={500} value={s.simple.expensesAnnual}
              onChange={(v) => onChange({ simple: { ...s.simple, expensesAnnual: v } })} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label={t('f.employees')} max={500} value={s.simple.employees} onChange={(v) => onChange({ simple: { ...s.simple, employees: Math.round(v) } })} />
              <NumberField label={t('f.avgSalary')} suffix="€" step={1000} value={s.simple.avgSalary} onChange={(v) => onChange({ simple: { ...s.simple, avgSalary: v } })} />
            </div>
          </>
        )}
      </Section>

      {adv && (
        <Section title={`${t('sec.expenses')} (${s.expenses.length})`} defaultOpen={false}>
          <ExpensesEditor list={s.expenses} onChange={(expenses) => onChange({ expenses })} />
        </Section>
      )}
      {adv && (
        <Section title={`${t('sec.employees')} (${s.employees.reduce((a, e) => a + e.count, 0)})`} defaultOpen={false}>
          <EmployeesEditor list={s.employees} onChange={(employees) => onChange({ employees })} />
        </Section>
      )}

      {s.structure === 'sl' ? (
        <Section title={t('sec.owner')}>
          <NumberField label={t('f.ownerSalary')} suffix="€" slider max={200000} step={1000} value={s.sl.directorSalaryAnnual} onChange={(v) => setSl({ directorSalaryAnnual: v })} />
          <NumberField label={t('f.dividendPct')} suffix="%" slider max={100} value={s.sl.dividendPct} onChange={(v) => setSl({ dividendPct: v })} />
          {adv && (
            <>
              <Toggle label={t('f.newCompany')} checked={s.sl.newCompany} onChange={(v) => setSl({ newCompany: v })} />
              <Toggle label={t('f.directorReta')} checked={s.sl.directorInReta} onChange={(v) => setSl({ directorInReta: v })} />
              {s.sl.directorInReta && (
                <RetaBase value={s.sl.directorRetaBaseMonthly} onChange={(v) => setSl({ directorRetaBaseMonthly: v })} />
              )}
            </>
          )}
        </Section>
      ) : (
        adv && (
          <Section title={t('sec.reta')}>
            <RetaBase value={s.autonomo.retaBaseMonthly} onChange={(v) => onChange({ autonomo: { ...s.autonomo, retaBaseMonthly: v } })} />
            <Toggle label={t('f.flatRate')} checked={s.autonomo.flatRate} onChange={(v) => onChange({ autonomo: { ...s.autonomo, flatRate: v } })} />
          </Section>
        )
      )}

      {adv && s.structure === 'sl' && (
        <Section title={t('sec.company')} defaultOpen={false}>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={t('f.shareCapital')} suffix="€" value={s.sl.shareCapital} onChange={(v) => setSl({ shareCapital: v })} />
            <NumberField label={t('f.legalReserve')} suffix="€" value={s.sl.legalReserve} onChange={(v) => setSl({ legalReserve: v })} />
          </div>
          <p className="text-xs text-slate-500">{t('f.ownerFirst')}</p>
          {s.sl.shareholders.map((sh, i) => (
            <div key={sh.id} className="grid grid-cols-[1fr_90px_auto] items-end gap-2">
              <TextField label={t('f.name')} value={sh.name} onChange={(name) => setSl({ shareholders: s.sl.shareholders.map((x) => (x.id === sh.id ? { ...x, name } : x)) })} />
              <NumberField label="%" max={100} value={sh.pct} onChange={(pct) => setSl({ shareholders: s.sl.shareholders.map((x) => (x.id === sh.id ? { ...x, pct } : x)) })} />
              <Button onClick={() => i > 0 && setSl({ shareholders: s.sl.shareholders.filter((x) => x.id !== sh.id) })} className={i === 0 ? 'invisible' : ''}>×</Button>
            </div>
          ))}
          <Button onClick={() => setSl({ shareholders: [...s.sl.shareholders, { id: uid(), name: '', pct: 0 }] })}>+ {t('btn.addShareholder')}</Button>
        </Section>
      )}

      {adv && (
        <Section title={t('sec.personal')} defaultOpen={false}>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={t('f.age')} max={110} value={s.personal.age} onChange={(v) => setPersonal({ age: v })} />
            <SelectField label={t('f.disability')} value={s.personal.disability}
              options={[{ value: 0, label: t('f.dis0') }, { value: 33, label: t('f.dis33') }, { value: 65, label: t('f.dis65') }]}
              onChange={(v) => setPersonal({ disability: v as Personal['disability'] })} />
            <NumberField label={t('f.children')} max={15} value={s.personal.children} onChange={(v) => setPersonal({ children: Math.round(v) })} />
            <NumberField label={t('f.under3')} max={s.personal.children} value={s.personal.childrenUnder3} onChange={(v) => setPersonal({ childrenUnder3: Math.round(v) })} />
            <NumberField label={t('f.asc65')} max={4} value={s.personal.ascendants65} onChange={(v) => setPersonal({ ascendants65: Math.round(v) })} />
            <NumberField label={t('f.asc75')} max={s.personal.ascendants65} value={s.personal.ascendants75} onChange={(v) => setPersonal({ ascendants75: Math.round(v) })} />
          </div>
          <Toggle label={t('f.shared')} checked={s.personal.childrenShared} onChange={(v) => setPersonal({ childrenShared: v })} />
        </Section>
      )}
    </div>
  )
}

function RetaBase({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  const t = useT()
  return (
    <div className="space-y-2">
      <Toggle label={t('f.retaAuto')} checked={value === null} onChange={(auto) => onChange(auto ? null : 1500)} />
      {value !== null && <NumberField label={t('f.retaBase')} suffix="€" step={50} max={5101.2} value={value} onChange={onChange} />}
    </div>
  )
}

function ExpensesEditor({ list, onChange }: { list: Expense[]; onChange: (l: Expense[]) => void }) {
  const t = useT()
  const upd = (id: string, p: Partial<Expense>) => onChange(list.map((e) => (e.id === id ? { ...e, ...p } : e)))
  return (
    <div className="space-y-3">
      {list.map((e) => (
        <div key={e.id} className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <div className="grid grid-cols-2 gap-2">
            <SelectField label={t('f.category')} value={e.category} options={CATEGORIES.map((c) => ({ value: c, label: t(`cat.${c}`) }))}
              onChange={(category) => upd(e.id, { category, vatRecoverable: category === 'meals' ? false : e.vatRecoverable })} />
            <TextField label={t('f.name')} value={e.name} onChange={(name) => upd(e.id, { name })} />
            <NumberField label={t('f.amount')} suffix="€" step={10} value={e.amount} onChange={(amount) => upd(e.id, { amount })} />
            <SelectField label={t('f.frequency')} value={e.frequency} options={FREQS.map((f) => ({ value: f, label: t(`fr.${f}`) }))} onChange={(frequency) => upd(e.id, { frequency })} />
            <SelectField label={t('f.vat')} value={e.vatRate} options={VAT.map((v) => ({ value: v, label: `${v} %` }))} onChange={(vatRate) => upd(e.id, { vatRate })} />
            <NumberField label={t('f.use')} suffix="%" max={100} step={5} value={e.businessUsePct} onChange={(businessUsePct) => upd(e.id, { businessUsePct })} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-4">
              <Toggle label={t('f.deductible')} checked={e.deductible} onChange={(deductible) => upd(e.id, { deductible })} />
              <Toggle label={t('f.vatRecoverable')} checked={e.vatRecoverable} onChange={(vatRecoverable) => upd(e.id, { vatRecoverable })} />
            </div>
            <button type="button" className="text-xs text-rose-600 hover:underline" onClick={() => onChange(list.filter((x) => x.id !== e.id))}>{t('btn.remove')}</button>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...list, newExpense()])}>+ {t('btn.addExpense')}</Button>
    </div>
  )
}

function EmployeesEditor({ list, onChange }: { list: EmployeeGroup[]; onChange: (l: EmployeeGroup[]) => void }) {
  const t = useT()
  const upd = (id: string, p: Partial<EmployeeGroup>) => onChange(list.map((e) => (e.id === id ? { ...e, ...p } : e)))
  return (
    <div className="space-y-3">
      {list.map((e) => (
        <div key={e.id} className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <div className="grid grid-cols-2 gap-2">
            <TextField label={t('f.title')} value={e.title} onChange={(title) => upd(e.id, { title })} />
            <NumberField label={t('f.count')} max={1000} value={e.count} onChange={(count) => upd(e.id, { count: Math.round(count) })} />
            <NumberField label={t('f.gross')} suffix="€" step={1000} value={e.grossAnnual} onChange={(grossAnnual) => upd(e.id, { grossAnnual })} />
            <NumberField label={t('f.bonus')} suffix="€" step={500} value={e.bonusAnnual} onChange={(bonusAnnual) => upd(e.id, { bonusAnnual })} />
            <SelectField label={t('f.contract')} value={e.contract} options={[{ value: 'indefinite', label: t('f.indefinite') }, { value: 'temporary', label: t('f.temporary') }]} onChange={(contract) => upd(e.id, { contract })} />
            <SelectField label={t('f.payments')} value={e.payments} options={[{ value: 12, label: '12' }, { value: 14, label: '14' }]} onChange={(payments) => upd(e.id, { payments })} />
            <NumberField label={t('f.workTime')} suffix="%" min={1} max={100} step={5} value={e.workTimePct} onChange={(workTimePct) => upd(e.id, { workTimePct })} />
            <SelectField label={t('f.group')} value={e.group} options={(['1', '2', '3', '4-7'] as const).map((g) => ({ value: g, label: g }))} onChange={(group) => upd(e.id, { group })} />
            <NumberField label={t('f.atep')} suffix="%" step={0.05} max={10} value={e.atEpRate} onChange={(atEpRate) => upd(e.id, { atEpRate })} />
          </div>
          <div className="text-right">
            <button type="button" className="text-xs text-rose-600 hover:underline" onClick={() => onChange(list.filter((x) => x.id !== e.id))}>{t('btn.remove')}</button>
          </div>
        </div>
      ))}
      <Button onClick={() => onChange([...list, newEmployee()])}>+ {t('btn.addEmployee')}</Button>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Charts } from './components/Charts'
import { Breakdown, ComparisonTable, CostsDetail, SourcesList } from './components/Results'
import { ScenarioEditor } from './components/ScenarioEditor'
import { Button, Card, Segmented, SelectField, Toggle } from './components/ui'
import { LANGS, LangContext, translate, type Lang } from './i18n'
import { defaultState, listSaved, loadState, persistState, SHARED_KEYS, uid, writeSaved, type AppState, type SavedEntry } from './state'
import { COUNTRIES, getPack } from './tax/registry'
import type { Scenario } from './tax/types'

function initialLang(): Lang {
  const saved = localStorage.getItem('cmt-lang') as Lang | null
  if (saved && LANGS.some((l) => l.code === saved)) return saved
  const nav = navigator.language.slice(0, 2)
  return nav === 'es' ? 'es' : nav === 'uk' || nav === 'ru' ? 'uk' : 'en'
}

export default function App() {
  const [state, setState] = useState<AppState>(loadState)
  const [lang, setLang] = useState<Lang>(initialLang)
  const [tab, setTab] = useState<0 | 1>(0)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const [saved, setSaved] = useState<SavedEntry[]>(listSaved)
  const t = (k: string) => translate(lang, k)

  useEffect(() => persistState(state), [state])
  useEffect(() => {
    localStorage.setItem('cmt-lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('cmt-theme', dark ? 'dark' : 'light')
  }, [dark])

  const results = useMemo(() => state.scenarios.map((s) => getPack(s).calculate(s, state.mode)), [state.scenarios, state.mode])
  const sources = getPack(state.scenarios[0]).sources

  function updateScenario(i: 0 | 1, patch: Partial<Scenario>) {
    setState((st) => {
      const next = [...st.scenarios] as [Scenario, Scenario]
      next[i] = { ...next[i], ...patch }
      if (st.linked) {
        const other = i === 0 ? 1 : 0
        const shared: Partial<Scenario> = {}
        for (const k of SHARED_KEYS) if (k in patch) Object.assign(shared, { [k]: patch[k] })
        next[other] = { ...next[other], ...shared }
      }
      return { ...st, scenarios: next }
    })
  }

  function copyAtoB() {
    setState((st) => {
      const a = st.scenarios[0]
      const b = st.scenarios[1]
      const shared = Object.fromEntries(SHARED_KEYS.map((k) => [k, structuredClone(a[k])]))
      return { ...st, scenarios: [a, { ...b, ...shared }] }
    })
  }

  function save() {
    const name = window.prompt(t('saved.namePrompt'), `${t('st.' + state.scenarios[0].structure)} vs ${t('st.' + state.scenarios[1].structure)}`)
    if (!name) return
    const list = [{ id: uid(), name, savedAt: new Date().toISOString(), state }, ...saved].slice(0, 30)
    writeSaved(list)
    setSaved(list)
  }
  function removeSaved(id: string) {
    const list = saved.filter((x) => x.id !== id)
    writeSaved(list)
    setSaved(list)
  }

  const s = state.scenarios[tab]
  const country = COUNTRIES[0]

  return (
    <LangContext.Provider value={lang}>
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">%</div>
            <div>
              <div className="leading-tight font-semibold">CalcMyTax</div>
              <div className="hidden text-xs text-slate-500 sm:block">{t('app.tagline')}</div>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Segmented value={state.mode} onChange={(mode) => setState((st) => ({ ...st, mode }))}
              options={[{ value: 'simple', label: t('mode.simple') }, { value: 'advanced', label: t('mode.advanced') }]} />
            <Segmented value={lang} onChange={setLang} options={LANGS.map((l) => ({ value: l.code, label: l.label }))} />
            <button type="button" aria-label={t('theme.toggle')} onClick={() => setDark((d) => !d)}
              className="grid size-8 place-items-center rounded-lg border border-slate-200 text-sm dark:border-slate-700">
              {dark ? '☀' : '☾'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pb-4">
          <Card className="p-4">
            <div className="grid grid-cols-3 gap-2">
              <SelectField label={t('ctx.country')} value={country.code} options={[{ value: country.code, label: country.name }]} onChange={() => {}} />
              <SelectField label={t('ctx.region')} value={s.region} options={country.regions.map((r) => ({ value: r.code, label: r.name }))} onChange={() => {}} />
              <SelectField label={t('ctx.year')} value={s.year} options={country.years.map((y) => ({ value: y, label: String(y) }))} onChange={() => {}} />
            </div>
          </Card>

          <Card>
            <div className="flex border-b border-slate-100 dark:border-slate-800">
              {([0, 1] as const).map((i) => (
                <button key={i} type="button" onClick={() => setTab(i)}
                  className={`flex-1 px-4 py-3 text-sm font-semibold transition ${tab === i
                    ? i === 0 ? 'border-b-2 border-green-600 text-green-700 dark:text-green-400' : 'border-b-2 border-violet-600 text-violet-700 dark:text-violet-300'
                    : 'text-slate-500'}`}>
                  {i === 0 ? t('sc.a') : t('sc.b')}
                  <span className="block text-xs font-normal text-slate-500">{t(`st.${state.scenarios[i].structure}`)}</span>
                </button>
              ))}
            </div>
            <div className="space-y-2 px-4 pt-3">
              <Toggle label={t('sc.linked')} checked={state.linked} onChange={(linked) => setState((st) => ({ ...st, linked }))} />
              {!state.linked && <Button onClick={copyAtoB}>{t('btn.copyAtoB')}</Button>}
            </div>
            <ScenarioEditor s={s} mode={state.mode} onChange={(p) => updateScenario(tab, p)} />
          </Card>

          <Card className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('saved.title')}</h3>
              <div className="flex gap-2">
                <Button onClick={() => setState(defaultState())}>{t('btn.reset')}</Button>
                <Button variant="primary" onClick={save}>{t('btn.save')}</Button>
              </div>
            </div>
            {saved.length === 0 ? (
              <p className="text-xs text-slate-500">{t('saved.none')}</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {saved.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2">
                    <button type="button" className="truncate text-left text-indigo-600 hover:underline dark:text-indigo-400" onClick={() => setState(x.state)}>{x.name}</button>
                    <button type="button" aria-label={t('btn.remove')} className="text-xs text-slate-400 hover:text-rose-600" onClick={() => removeSaved(x.id)}>✕</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>

        <section className="min-w-0 space-y-6">
          <ComparisonTable scenarios={state.scenarios} results={results} />
          <Charts scenarios={state.scenarios} results={results} mode={state.mode} />
          <div className="grid gap-4 xl:grid-cols-2">
            {results.map((r, i) => (
              <Breakdown key={i} label={`${i === 0 ? 'A' : 'B'} · ${t(`st.${state.scenarios[i].structure}`)}`} result={r} sources={sources} accent={i} />
            ))}
          </div>
          {state.mode === 'advanced' && <CostsDetail results={results} />}
          <SourcesList sources={sources} />
          <p className="pb-6 text-center text-xs text-slate-500">{t('app.disclaimer')}</p>
        </section>
      </main>
    </LangContext.Provider>
  )
}

// Country / region / year registry. Add new rule packs here.
import type { Mode, Result, Scenario, Source } from './types'
import * as es2026 from './es/2026'

interface RulePack {
  calculate: (s: Scenario, mode: Mode) => Result
  sources: Record<string, Source>
}

export const COUNTRIES = [{ code: 'ES', name: 'España', regions: [{ code: 'VC', name: 'Comunitat Valenciana' }], years: [2026] }]

const PACKS: Record<string, RulePack> = {
  'ES-VC-2026': { calculate: es2026.calculate, sources: es2026.SOURCES },
}

export function getPack(s: Pick<Scenario, 'country' | 'region' | 'year'>): RulePack {
  const p = PACKS[`${s.country}-${s.region}-${s.year}`]
  if (!p) throw new Error(`No tax rules for ${s.country}/${s.region}/${s.year}`)
  return p
}

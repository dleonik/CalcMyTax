// Spain, tax year 2026. Every figure here must carry a source id from SOURCES.
// status 'cross-checked' = the official norm is cited, but the figures were checked against
// secondary summaries because the BOE site could not be read automatically during development.
import type { Bracket } from '../../money'
import type { ContributionGroup, ExpenseCategory, Source } from '../../types'

export const YEAR = 2026

export const SOURCES: Record<string, Source> = {
  lirpf: {
    id: 'lirpf',
    title: 'Ley 35/2006 del IRPF (consolidated): state scale art. 63, savings scale art. 66, mínimos arts. 57–61, work-income reduction art. 20',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764',
    year: 2026,
    status: 'cross-checked',
  },
  aeatWorkReduction: {
    id: 'aeatWorkReduction',
    title: 'AEAT — Reducción por obtención de rendimientos del trabajo (amounts after RDL 4/2024)',
    url: 'https://sede.agenciatributaria.gob.es/Sede/en_gb/ayuda/manuales-videos-folletos/manuales-ayuda-presentacion/irpf-2025/7-cumplimentacion-irpf/7_1-rendimientos-trabajo-personal/7_1_6-reduccion-obtencion-rendimientos-trabajo.html',
    year: 2025,
    status: 'cross-checked',
    note: 'Amounts unchanged for 2026 as far as we found; the 2026 manual was not yet available.',
  },
  gvaLey5_2026: {
    id: 'gvaLey5_2026',
    title: 'Ley 5/2026 de la Generalitat (art. 18, amends art. 2 Ley 13/1997): Valencian regional IRPF scale 2026',
    url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19331',
    year: 2026,
    status: 'cross-checked',
  },
  gvaMinimos: {
    id: 'gvaMinimos',
    title: 'Ley 13/1997 Comunitat Valenciana, art. 2 bis: regional personal and family allowances (10 % above state)',
    url: 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-19331',
    year: 2026,
    status: 'cross-checked',
  },
  ordenCotizacion: {
    id: 'ordenCotizacion',
    title: 'Orden PJC/297/2026 — Social security contribution rules for 2026 (bases, rates, RETA brackets)',
    url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7296',
    year: 2026,
    status: 'cross-checked',
  },
  lgss: {
    id: 'lgss',
    title: 'RDLeg 8/2015 LGSS, art. 308: RETA net income for contributions (7 % / 3 % generic expenses), art. 38 ter LETA flat rate',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724',
    year: 2026,
    status: 'cross-checked',
  },
  atep: {
    id: 'atep',
    title: 'Tarifa de primas AT/EP (DA 4ª Ley 42/2006), cuadro II letra a — office staff 1.00 %',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2006-22950',
    year: 2026,
    status: 'unverified',
    note: 'Default only. The real rate depends on the activity code (CNAE) or occupation.',
  },
  rdl43_2026: {
    id: 'rdl43_2026',
    title: 'AEAT — RDL 43/2026: hard-to-justify expenses 10 % (max 3,000 €) in simplified direct estimation for 2026',
    url: 'https://sede.agenciatributaria.gob.es/Sede/todas-noticias/2026/noviembre/25/medidas-tributarias-introducidas-real-decreto-432026.html',
    year: 2026,
    status: 'official',
  },
  lis: {
    id: 'lis',
    title: 'Ley 27/2014 del Impuesto sobre Sociedades: art. 29 (rates, new companies 15 %), art. 101, DT 44ª (micro rates 2026)',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2014-12328',
    year: 2026,
    status: 'cross-checked',
  },
  aeatIS: {
    id: 'aeatIS',
    title: 'AEAT — Corporate tax rates by year (2025–2028+)',
    url: 'https://sede.agenciatributaria.gob.es/Sede/impuesto-sobre-sociedades/campana-sociedades/cuestiones-tener-cuenta-liquidacion-impuesto-2025/tipos-gravamen.html',
    year: 2026,
    status: 'official',
  },
  lis12: {
    id: 'lis12',
    title: 'Ley 27/2014 art. 12.1.a — official depreciation table (IT equipment 25 %, vehicles 16 %, furniture 10 %)',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2014-12328',
    year: 2026,
    status: 'cross-checked',
  },
  lsc: {
    id: 'lsc',
    title: 'RDLeg 1/2010 Ley de Sociedades de Capital: art. 274 legal reserve, art. 4 (capital below 3,000 €)',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2010-10544',
    year: 2026,
    status: 'cross-checked',
  },
  liva: {
    id: 'liva',
    title: 'Ley 37/1992 del IVA: art. 90–91 rates (21 / 10 / 4 %), art. 92–96 input VAT deduction',
    url: 'https://www.boe.es/buscar/act.php?id=BOE-A-1992-28740',
    year: 2026,
    status: 'cross-checked',
  },
  assumption: {
    id: 'assumption',
    title: 'CalcMyTax simplification (not a legal rule)',
    url: '',
    year: 2026,
    status: 'unverified',
  },
}

// ---------- IRPF ----------

/** State general scale, art. 63.1 LIRPF. */
export const STATE_SCALE: Bracket[] = [
  { upTo: 12450, rate: 9.5 },
  { upTo: 20200, rate: 12 },
  { upTo: 35200, rate: 15 },
  { upTo: 60000, rate: 18.5 },
  { upTo: 300000, rate: 22.5 },
  { upTo: null, rate: 24.5 },
]

/** Comunitat Valenciana regional scale 2026 (Ley 5/2026). */
export const VC_SCALE: Bracket[] = [
  { upTo: 12000, rate: 8.8 },
  { upTo: 22000, rate: 11.7 },
  { upTo: 32000, rate: 14.6 },
  { upTo: 42000, rate: 17 },
  { upTo: 52000, rate: 19.4 },
  { upTo: 62000, rate: 21.9 },
  { upTo: 72000, rate: 24.4 },
  { upTo: 100000, rate: 26.1 },
  { upTo: 150000, rate: 27.35 },
  { upTo: 200000, rate: 28.35 },
  { upTo: null, rate: 29.35 },
]

/** Savings scale, each half (state = regional), arts. 66 and 76 LIRPF. Total 19/21/23/27/30 %. */
export const SAVINGS_HALF_SCALE: Bracket[] = [
  { upTo: 6000, rate: 9.5 },
  { upTo: 50000, rate: 10.5 },
  { upTo: 200000, rate: 11.5 },
  { upTo: 300000, rate: 13.5 },
  { upTo: null, rate: 15 },
]

export interface Minimos {
  personal: number
  over65: number
  over75: number
  children: [number, number, number, number]
  under3: number
  ascendant65: number
  ascendant75: number
  disability33: number
  disability65: number
  disabilityAssistance: number
}

/** State mínimos, arts. 57–60 LIRPF. */
export const STATE_MINIMOS: Minimos = {
  personal: 5550,
  over65: 1150,
  over75: 1400,
  children: [2400, 2700, 4000, 4500],
  under3: 2800,
  ascendant65: 1150,
  ascendant75: 1400,
  disability33: 3000,
  disability65: 9000,
  disabilityAssistance: 3000,
}

/** Valencian mínimos, art. 2 bis Ley 13/1997 (state × 1.10). */
export const VC_MINIMOS: Minimos = {
  personal: 6105,
  over65: 1265,
  over75: 1540,
  children: [2640, 2970, 4400, 4950],
  under3: 3080,
  ascendant65: 1265,
  ascendant75: 1540,
  disability33: 3300,
  disability65: 9900,
  disabilityAssistance: 3300,
}

/** Art. 19.2.f LIRPF: generic "other expenses" for work income. */
export const WORK_OTHER_EXPENSES = 2000

/** Art. 20 LIRPF (RDL 4/2024): work-income reduction. Other income must not exceed 6,500 €. */
export const WORK_REDUCTION = {
  max: 7302,
  t1: 14852,
  t2: 17673.52,
  t3: 19747.5,
  slope1: 1.75,
  base2: 2364.34,
  slope2: 1.14,
  otherIncomeLimit: 6500,
}

/** Simplified direct estimation, hard-to-justify expenses 2026 (RDL 43/2026). */
export const HARD_TO_JUSTIFY = { pct: 10, cap: 3000, maxRevenue: 600000 }

/** Dividend withholding at source, art. 101 LIRPF (informative). */
export const DIVIDEND_WITHHOLDING_PCT = 19

// ---------- Social security, Régimen General ----------

export const RG = {
  maxBaseMonthly: 5101.2,
  minBaseMonthly: { '1': 1989.3, '2': 1649.7, '3': 1435.2, '4-7': 1424.4 } as Record<ContributionGroup, number>,
  employer: { common: 23.6, mei: 0.75, fogasa: 0.2, training: 0.6, unemploymentIndefinite: 5.5, unemploymentTemporary: 6.7 },
  employee: { common: 4.7, mei: 0.15, training: 0.1, unemploymentIndefinite: 1.55, unemploymentTemporary: 1.6 },
  defaultAtEp: 1.0,
  /** Solidarity contribution on salary above the max base (monthly tranches). */
  solidarity: [
    { upTo: 5611.32, employer: 0.96, employee: 0.19 },
    { upTo: 7651.8, employer: 1.04, employee: 0.21 },
    { upTo: null as number | null, employer: 1.22, employee: 0.24 },
  ],
}

// ---------- Social security, RETA (autónomos) ----------

/** Total rate 31.50 % = CC 28.30 + CP 1.30 + MEI 0.90 + cese 0.90 + FP 0.10. */
export const RETA_RATE = 31.5
export const RETA_RATE_PARTS = { common: 28.3, professional: 1.3, mei: 0.9, cessation: 0.9, training: 0.1 }
export const RETA_GENERIC_EXPENSES_PCT = 7
export const RETA_GENERIC_EXPENSES_PCT_COMPANY = 3

export interface RetaBracket {
  /** Monthly net income upper limit; null = no limit. */
  upTo: number | null
  minBase: number
  maxBase: number
}

/** Orden PJC/297/2026, art. 18.1 — 15 brackets (reduced 1–3, general 1–12). */
export const RETA_BRACKETS: RetaBracket[] = [
  { upTo: 670, minBase: 653.59, maxBase: 718.94 },
  { upTo: 900, minBase: 718.95, maxBase: 900 },
  { upTo: 1166.7, minBase: 849.67, maxBase: 1166.7 },
  { upTo: 1300, minBase: 950.98, maxBase: 1300 },
  { upTo: 1500, minBase: 960.78, maxBase: 1500 },
  { upTo: 1700, minBase: 960.78, maxBase: 1700 },
  { upTo: 1850, minBase: 1143.79, maxBase: 1850 },
  { upTo: 2030, minBase: 1209.15, maxBase: 2030 },
  { upTo: 2330, minBase: 1274.51, maxBase: 2330 },
  { upTo: 2760, minBase: 1356.21, maxBase: 2760 },
  { upTo: 3190, minBase: 1437.91, maxBase: 3190 },
  { upTo: 3620, minBase: 1519.61, maxBase: 3620 },
  { upTo: 4050, minBase: 1601.31, maxBase: 4050 },
  { upTo: 6000, minBase: 1732.03, maxBase: 5101.2 },
  { upTo: null, minBase: 1928.1, maxBase: 5101.2 },
]

/** UNVERIFIED for 2026: flat rate of 80 €/month in the first 12 months (art. 38 ter LETA, amount set for 2023–2025). */
export const RETA_FLAT_RATE_MONTHLY = 80

/** UNVERIFIED: minimum base for company directors (autónomos societarios), 1,000 €/month. */
export const RETA_COMPANY_DIRECTOR_MIN_BASE = 1000

// ---------- Corporate tax ----------

export const IS = {
  general: 25,
  newCompany: 15,
  /** Turnover < 1 M€ (microempresa): first 50,000 € at 19 %, rest at 21 % (2026, DT 44ª LIS). */
  micro: { threshold: 1_000_000, firstTranche: 50000, low: 19, high: 21 },
  /** Turnover < 10 M€ (reduced size entity): 23 % in 2026. */
  small: { threshold: 10_000_000, rate: 23 },
}

// ---------- Company law ----------

export const LEGAL_RESERVE = { pctOfProfit: 10, capPctOfCapital: 20, lowCapitalThreshold: 3000, lowCapitalPct: 20 }

// ---------- VAT & depreciation ----------

export const VAT_RATES = [21, 10, 4, 0]

/** Assets bought one-time above this amount are depreciated instead of expensed (simplification). */
export const CAPITALIZE_ABOVE = 300

/** Max linear rates, art. 12.1.a LIS table. */
export const DEPRECIATION_PCT: Partial<Record<ExpenseCategory, number>> = {
  equipment: 25,
  vehicles: 16,
}

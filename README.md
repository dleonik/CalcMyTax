# CalcMyTax

A browser-only calculator that compares **Autónomo** and **SL** in Spain (Comunitat Valenciana, tax year 2026): taxes, social security, payroll, expenses, salary vs dividends and the money you actually take home.

No registration, no backend, no paid APIs. All calculations run in the browser; scenarios are saved in LocalStorage.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, Recharts, Decimal.js, Vitest. Deployed as static assets on Cloudflare Workers with Wrangler.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # tax engine tests
npm run build      # type-check + production build into dist/
```

## Deploy to Cloudflare Workers

The Worker has no server code: `wrangler.jsonc` points Workers Static Assets at `dist/` with SPA fallback.

```bash
npx wrangler login         # once
npm run deploy             # = npm run build && wrangler deploy
```

The site is published at `https://calcmytax.<your-subdomain>.workers.dev`. To use your own domain, add a Custom Domain to the `calcmytax` Worker in the Cloudflare dashboard (Workers & Pages → calcmytax → Settings → Domains & Routes).

`npx wrangler deploy --dry-run` checks the configuration without uploading.

## Project layout

```
src/
  tax/                      pure calculation code, no React
    money.ts                Decimal.js helpers, progressive scales
    types.ts                inputs (Scenario) and outputs (Result)
    registry.ts             country / region / year → rule pack
    es/2026/
      rules.ts              every rate and threshold, each with a source
      irpf.ts               state + Valencian IRPF, allowances, work-income reduction
      socialSecurity.ts     Régimen General and RETA contributions
      payroll.ts            employee groups: gross, SS, IRPF estimate, net, employer cost
      expenses.ts           annualising, business use, VAT, depreciation
      autonomo.ts           self-employed calculation
      sl.ts                 company: corporate tax, legal reserve, dividends, owner IRPF
      __tests__/            Vitest tests with hand-computed expectations
  components/               UI
  i18n.ts                   English, Spanish, Ukrainian
  state.ts                  defaults and LocalStorage
```

To add a year or region, copy `src/tax/es/2026` to a new folder, update `rules.ts` and its sources, and register it in `registry.ts`.

## How the numbers are computed

**Autónomo**
1. Revenue − deductible expenses − employee cost (gross + employer SS) = net before the RETA fee.
2. RETA fee: monthly net income for the bracket = (net before fee) × 93 % / 12. The fee is the bracket's minimum base (or a base you choose) × 31.50 %.
3. Minus the fee, minus hard-to-justify expenses (10 %, max 3,000 €, simplified direct estimation, revenue under 600,000 €) = IRPF general base.
4. IRPF = state scale + Valencian scale, each minus the scale applied to its personal and family allowance.
5. Net personal income = revenue − real cash costs (VAT you recover excluded) − staff − RETA − IRPF.

**SL**
1. Revenue − deductible expenses − staff − director salary − director RETA fee (paid by the company) = profit before tax.
2. Corporate tax 2026: new company 15 %; turnover under 1 M€ 19 % on the first 50,000 € and 21 % on the rest; under 10 M€ 23 %; otherwise 25 %. Turnover is taken as the year's revenue.
3. Profit after tax − legal reserve (10 % until it reaches 20 % of capital; 20 % while capital + reserve are under 3,000 €) = distributable profit.
4. Dividends = distributable × the share you choose; your part follows your ownership percentage.
5. Your IRPF: salary as work income (− 2,000 € other expenses − art. 20 reduction), dividends in the savings base (19–30 %). Dividend tax is the extra IRPF caused by the dividends.
6. Net personal income = salary − IRPF + your dividends. Retained profit = profit after tax − dividends.

**Employees** (both structures): contribution base = annual pay / 12, between the group's minimum base (× work time) and 5,101.20 €. Employee: 4.70 % CC + 0.15 % MEI + 0.10 % FP + 1.55 % / 1.60 % unemployment, plus solidarity contribution above the max base. Employer: 23.60 % CC + 0.75 % MEI + 0.20 % FOGASA + 0.60 % FP + 5.50 % / 6.70 % unemployment + AT/EP (default 1.00 %).

**VAT** is shown separately and never mixed into income or corporate taxes. **Effective tax rate** = (IRPF + corporate tax + dividend tax + owner SS) ÷ (revenue − deductible expenses − staff costs).

## Sources and how sure we are

Each rule in `src/tax/es/2026/rules.ts` carries a source and a status, also shown in the app:

| Status | Meaning |
|---|---|
| official | Read on the official page (AEAT) |
| cross-checked | Official norm cited (BOE / DOGV); the BOE site could not be read automatically during development, so the figures were checked against several secondary summaries of that norm. Worth a manual check against the BOE text. |
| unverified | Assumption, flagged in the UI |

Main sources: Ley 35/2006 IRPF; Ley 5/2026 de la Generalitat (Valencian scale 2026: 8.8 %–29.35 %); Ley 13/1997 art. 2 bis (Valencian allowances); Orden PJC/297/2026 (contribution bases and rates 2026, 15 RETA brackets); RDL 43/2026 (10 % / 3,000 € hard-to-justify expenses); Ley 27/2014 IS and AEAT rate table; RDLeg 1/2010 LSC (legal reserve); Ley 37/1992 IVA.

### Assumptions (unverified)

- Director (autónomo societario) RETA minimum base of 1,000 €/month; bracket chosen from salary × 97 % / 12; dividends are not added to the director's RETA income.
- The new-autónomo flat rate is modelled as 80 €/month (amount set for 2023–2025, not confirmed for 2026).
- AT/EP default 1.00 % (office staff). The real rate depends on the activity code.
- Employee IRPF withholding is estimated as the yearly IRPF of a single person without children in Valencia, not the official AEAT withholding algorithm.
- Assets above 300 € bought once in "Computers & equipment" or "Vehicles" are depreciated at the maximum table rate (25 % / 16 %); everything else is expensed.
- When the company pays the director's RETA fee, it is treated as a company expense and left out of the director's IRPF (income in kind and deductible contribution cancel out).
- Income is assumed to be fully earned and paid within the calendar year.

### Not supported yet

Deductions from the IRPF quota (housing, Valencian regional credits, the SMI-earner deduction), art. 32.2 reductions for small autónomos, carrying losses forward, other regions and countries, VAT special regimes (recargo de equivalencia, módulos), non-residents and the Beckham regime.

**This is an estimate for information only, not tax advice.**

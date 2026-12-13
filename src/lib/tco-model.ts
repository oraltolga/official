export type RegionPreset = 'DACH' | 'UK' | 'NL_NORDICS';
export type VerlunaPlanMode = 'founding' | 'standard' | 'sprint_plus_pass';

export interface TcoState {
  clayMonthlyEur: number;
  dataVendorMonthlyEur: number;
  orchestratorMonthlyEur: number;
  agencyMonthlyEur: number;
  monthlyRows: number;
  leanStackMonthlyEur: number;
  region: RegionPreset;
  agencyRetainerEur: number;
  verlunaMode: VerlunaPlanMode;
}

export interface StackAutopsyResult {
  currentMonthlyEur: number;
  currentAnnualEur: number;
  leanAnnualEur: number;
  annualSavingsEur: number;
  savingsPct: number;
  verdict: 'keep_stack' | 'move_to_n8n';
  paybackMonthsFounding: number | null;
  paybackMonthsStandard: number | null;
}

export interface MonthlyCostPoint {
  month: number;
  ftHireCumEur: number;
  agencyCumEur: number;
  verlunaCumEur: number;
}

export const DEFAULT_TCO_STATE: TcoState = {
  clayMonthlyEur: 750,
  dataVendorMonthlyEur: 500,
  orchestratorMonthlyEur: 180,
  agencyMonthlyEur: 0,
  monthlyRows: 1500,
  leanStackMonthlyEur: 350,
  region: 'DACH',
  agencyRetainerEur: 7500,
  verlunaMode: 'founding',
};

export const REGION_FTE_ANNUAL_EUR: Record<RegionPreset, number> = {
  DACH: 135000,
  UK: 120000,
  NL_NORDICS: 125000,
};

export function computeStackAutopsy(state: TcoState): StackAutopsyResult {
  const currentMonthlyEur =
    state.clayMonthlyEur +
    state.dataVendorMonthlyEur +
    state.orchestratorMonthlyEur +
    state.agencyMonthlyEur;
  const currentAnnualEur = currentMonthlyEur * 12;
  const leanAnnualEur = state.leanStackMonthlyEur * 12;
  const annualSavingsEur = Math.max(0, currentAnnualEur - leanAnnualEur);
  const savingsPct = currentAnnualEur > 0 ? Math.round((annualSavingsEur / currentAnnualEur) * 100) : 0;

  const verdict: StackAutopsyResult['verdict'] =
    currentMonthlyEur < 450 && state.monthlyRows < 600 ? 'keep_stack' : 'move_to_n8n';

  const monthlyDelta = currentMonthlyEur - state.leanStackMonthlyEur;
  const paybackMonthsFounding = monthlyDelta > 0 ? Number((3800 / monthlyDelta).toFixed(1)) : null;
  const paybackMonthsStandard = monthlyDelta > 0 ? Number((5500 / monthlyDelta).toFixed(1)) : null;

  return {
    currentMonthlyEur,
    currentAnnualEur,
    leanAnnualEur,
    annualSavingsEur,
    savingsPct,
    verdict,
    paybackMonthsFounding,
    paybackMonthsStandard,
  };
}

export function computeTwelveMonthCurve(state: TcoState): MonthlyCostPoint[] {
  const fteMonthly = REGION_FTE_ANNUAL_EUR[state.region] / 12;
  const recruitingFee = 14000;
  const baseSprint = state.verlunaMode === 'founding' ? 3800 : 5500;
  const includePass = state.verlunaMode === 'sprint_plus_pass';

  return Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    // Months 1-2 hiring + recruiter fee; payroll starts Month 3
    const ftHireCumEur =
      month <= 2
        ? Math.round((recruitingFee / 2) * month)
        : Math.round(recruitingFee + fteMonthly * (month - 2));

    // Agency 6-mo minimum commitment + ongoing retainer
    const agencyCumEur = Math.round(state.agencyRetainerEur * month);

    // Verluna fixed Sprint 1 upfront + lean stack monthly + optional 6-mo Pass (Months 2-7)
    const passMonths = includePass ? Math.max(0, Math.min(6, month - 1)) : 0;
    const verlunaCumEur = Math.round(
      baseSprint + state.leanStackMonthlyEur * month + passMonths * 1200
    );

    return {
      month,
      ftHireCumEur,
      agencyCumEur,
      verlunaCumEur,
    };
  });
}

export function encodeTcoHash(state: TcoState): string {
  const params = new URLSearchParams({
    c: String(state.clayMonthlyEur),
    d: String(state.dataVendorMonthlyEur),
    o: String(state.orchestratorMonthlyEur),
    a: String(state.agencyMonthlyEur),
    r: String(state.monthlyRows),
    l: String(state.leanStackMonthlyEur),
    reg: state.region,
    ar: String(state.agencyRetainerEur),
    vm: state.verlunaMode,
  });
  return `#${params.toString()}`;
}

export function decodeTcoHash(hash: string): Partial<TcoState> {
  const clean = hash.replace(/^#/, '');
  if (!clean) return {};
  const params = new URLSearchParams(clean);
  const num = (key: string, min: number, max: number): number | undefined => {
    const raw = params.get(key);
    if (raw === null) return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n)) return undefined;
    return Math.max(min, Math.min(max, n));
  };

  const regionRaw = params.get('reg');
  const vmRaw = params.get('vm');
  const out: Partial<TcoState> = {};
  const c = num('c', 0, 5000);
  const d = num('d', 0, 5000);
  const o = num('o', 0, 2000);
  const a = num('a', 0, 15000);
  const r = num('r', 300, 20000);
  const l = num('l', 250, 600);
  const ar = num('ar', 3000, 15000);
  if (c !== undefined) out.clayMonthlyEur = c;
  if (d !== undefined) out.dataVendorMonthlyEur = d;
  if (o !== undefined) out.orchestratorMonthlyEur = o;
  if (a !== undefined) out.agencyMonthlyEur = a;
  if (r !== undefined) out.monthlyRows = r;
  if (l !== undefined) out.leanStackMonthlyEur = l;
  if (ar !== undefined) out.agencyRetainerEur = ar;
  if (regionRaw === 'DACH' || regionRaw === 'UK' || regionRaw === 'NL_NORDICS') out.region = regionRaw;
  if (vmRaw === 'founding' || vmRaw === 'standard' || vmRaw === 'sprint_plus_pass') out.verlunaMode = vmRaw;
  return out;
}

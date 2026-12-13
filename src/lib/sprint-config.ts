import type { CrmChoice, MarketChoice, RepsChoice } from './mock-api';

export type CohortChoice = 'founding' | 'standard';

export interface SprintConfig {
  crm: Exclude<CrmChoice, 'other'>;
  reps: RepsChoice;
  markets: MarketChoice;
  cohort: CohortChoice;
  addLandingPage: boolean;
  addHoldoutTagging: boolean;
  planEvolutionPass: boolean;
}

export interface SprintQuote {
  baseFeeEur: number;
  legacySurchargeEur: number;
  landingPageEur: number;
  totalFixedFeeEur: number;
  depositEur: number;
  acceptanceEur: number;
  minDays: number;
  maxDays: number;
  underTenKPoCap: boolean;
  icpStatus: 'qualified' | 'anti_icp_pre_pmf' | 'anti_icp_tier1_only';
  ganttPhases: { label: string; window: string; pctWidth: number }[];
}

export const DEFAULT_SPRINT_CONFIG: SprintConfig = {
  crm: 'hubspot',
  reps: '2-10',
  markets: 'includes_tier2',
  cohort: 'founding',
  addLandingPage: false,
  addHoldoutTagging: true,
  planEvolutionPass: false,
};

export function calculateSprintQuote(config: SprintConfig): SprintQuote {
  const baseFeeEur = config.cohort === 'founding' ? 3800 : 5500;
  const legacySurchargeEur =
    config.crm === 'legacy' ? (config.cohort === 'founding' ? 2000 : 2500) : 0;
  const landingPageEur = config.addLandingPage ? 1200 : 0;
  const totalFixedFeeEur = baseFeeEur + legacySurchargeEur + landingPageEur;
  const depositEur = Math.round(totalFixedFeeEur * 0.5);
  const acceptanceEur = totalFixedFeeEur - depositEur;

  const extraDays = (config.crm === 'legacy' ? 7 : 0) + (config.addLandingPage ? 5 : 0);
  const minDays = 21 + extraDays;
  const maxDays = 28 + extraDays;

  let icpStatus: SprintQuote['icpStatus'] = 'qualified';
  if (config.reps === '0-1') icpStatus = 'anti_icp_pre_pmf';
  else if (config.markets === 'tier1_only') icpStatus = 'anti_icp_tier1_only';

  const ganttPhases = [
    { label: 'T-7 Pre-Start DNS & Warmup', window: 'Day -7 to -5', pctWidth: 18 },
    {
      label: config.crm === 'legacy' ? 'Core Build + Legacy CRM Adapter' : 'Core n8n EU & CRM Build',
      window: config.crm === 'legacy' ? 'Days 1-14' : 'Days 1-7',
      pctWidth: config.crm === 'legacy' ? 34 : 26,
    },
    { label: 'Fail-Closed Policy & Copy Evals', window: 'Week 2-3', pctWidth: 26 },
    {
      label: config.addLandingPage ? 'Campaign LP + Supervised Launch' : 'Supervised Launch (50-100) & Handover',
      window: `Day ${minDays}-${maxDays}`,
      pctWidth: 26,
    },
  ];

  return {
    baseFeeEur,
    legacySurchargeEur,
    landingPageEur,
    totalFixedFeeEur,
    depositEur,
    acceptanceEur,
    minDays,
    maxDays,
    underTenKPoCap: totalFixedFeeEur < 10000,
    icpStatus,
    ganttPhases,
  };
}

export function encodeSprintHash(c: SprintConfig): string {
  const p = new URLSearchParams({
    crm: c.crm,
    reps: c.reps,
    mkt: c.markets,
    coh: c.cohort,
    lp: c.addLandingPage ? '1' : '0',
    ho: c.addHoldoutTagging ? '1' : '0',
    ep: c.planEvolutionPass ? '1' : '0',
  });
  return `#${p.toString()}`;
}

export function decodeSprintHash(hash: string): Partial<SprintConfig> {
  const clean = hash.replace(/^#/, '');
  if (!clean) return {};
  const p = new URLSearchParams(clean);
  const out: Partial<SprintConfig> = {};
  const crm = p.get('crm');
  const reps = p.get('reps');
  const mkt = p.get('mkt');
  const coh = p.get('coh');
  if (crm === 'hubspot' || crm === 'attio' || crm === 'legacy') out.crm = crm;
  if (reps === '0-1' || reps === '2-10' || reps === '10+') out.reps = reps;
  if (mkt === 'includes_tier2' || mkt === 'tier1_only') out.markets = mkt;
  if (coh === 'founding' || coh === 'standard') out.cohort = coh;
  if (p.has('lp')) out.addLandingPage = p.get('lp') === '1';
  if (p.has('ho')) out.addHoldoutTagging = p.get('ho') === '1';
  if (p.has('ep')) out.planEvolutionPass = p.get('ep') === '1';
  return out;
}

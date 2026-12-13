export interface GameChoice {
  id: 'A' | 'B' | 'C';
  label: string;
  deltaBudget: number;
  deltaDomain: number;
  deltaLegal: number;
  deltaPipeline: number;
  telemetryTag: string;
  telemetrySeverity: 'pass' | 'warn' | 'critical';
  telemetryLog: string;
}

export interface GameScenario {
  id: number;
  code: string;
  title: string;
  prompt: string;
  choices: [GameChoice, GameChoice, GameChoice];
}

export interface GameLogEntry {
  scenarioCode: string;
  tag: string;
  severity: 'pass' | 'warn' | 'critical';
  message: string;
}

export interface GameState {
  phase: 'intro' | 'playing' | 'finished';
  scenarioIndex: number;
  budgetEur: number;
  domainHealth: number;
  legalShield: number;
  pipelineEur: number;
  deathReason: 'legal' | 'domain' | 'budget' | null;
  logs: GameLogEntry[];
}

export interface SurvivalRank {
  title: string;
  badgeTone: 'positive' | 'amber' | 'warn';
  verdict: string;
  shareBlurb: string;
}

export const INITIAL_GAME_STATE: GameState = {
  phase: 'intro',
  scenarioIndex: 0,
  budgetEur: 50000,
  domainHealth: 100,
  legalShield: 100,
  pipelineEur: 0,
  deathReason: null,
  logs: [],
};

export const SURVIVE_SCENARIOS: GameScenario[] = [
  {
    id: 1,
    code: 'SCENARIO 01 / 06',
    title: 'The Primary Domain Shortcut',
    prompt:
      'Your VP Sales wants 4,000 outbound emails live by Friday. IT says setting up secondary domains takes too long. What do you ship?',
    choices: [
      {
        id: 'A',
        label: 'Blast from your primary corporate domain today.',
        deltaBudget: -2000,
        deltaDomain: -55,
        deltaLegal: 0,
        deltaPipeline: 15000,
        telemetryTag: 'ALERT',
        telemetrySeverity: 'critical',
        telemetryLog: 'Corporate invoices and password resets are now routing to Gmail Spam.',
      },
      {
        id: 'B',
        label: 'Spin up 2 secondary domains, verify SPF/DKIM/DMARC, and run 21-day warmup.',
        deltaBudget: -3500,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 60000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: 'RFC 7208 SPF at 4/10 lookups. Warmup curve locked at 25 sends/inbox/day.',
      },
      {
        id: 'C',
        label: 'Buy 40 burner inboxes from a reseller and blast 8,000/day.',
        deltaBudget: -8000,
        deltaDomain: -70,
        deltaLegal: -25,
        deltaPipeline: 0,
        telemetryTag: 'CORAL',
        telemetrySeverity: 'critical',
        telemetryLog: 'Microsoft 365 tenant block triggered across all 40 inboxes within 36 hours.',
      },
    ],
  },
  {
    id: 2,
    code: 'SCENARIO 02 / 06',
    title: 'The Berlin & Zurich Cold Blast',
    prompt:
      'Your US growth playbook worked in Texas. Now you load 2,500 scraped German GmbH and Swiss AG executives into an automated email + LinkedIn DM sequence.',
    choices: [
      {
        id: 'A',
        label: 'Launch full automated email + cold LinkedIn DMs into DE, AT, and CH.',
        deltaBudget: -12000,
        deltaDomain: 0,
        deltaLegal: -65,
        deltaPipeline: 0,
        telemetryTag: 'CRITICAL',
        telemetrySeverity: 'critical',
        telemetryLog: 'German UWG §7 Abmahnung received. Swiss Art. 23 UWG criminal liability flagged.',
      },
      {
        id: 'B',
        label: 'Only run cold LinkedIn DMs in Germany because "LinkedIn is not email."',
        deltaBudget: -6500,
        deltaDomain: 0,
        deltaLegal: -45,
        deltaPipeline: 0,
        telemetryTag: 'ALERT',
        telemetrySeverity: 'critical',
        telemetryLog: 'German courts treat unsolicited LinkedIn sales DMs as unlawful electronic mail under UWG §7.',
      },
      {
        id: 'C',
        label: 'Enable fail-closed DENY gate on Tier-1 (DE/AT/CH/NL/DK/NO); route automated outbound strictly to Tier-2 (UK/SE/FI/IE/FR/US) with role-relevance + Art. 14 notice.',
        deltaBudget: -2000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 95000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: '1,140 Tier-1 leads routed cleanly to warm/inbound queue; 1,360 Tier-2 leads verified.',
      },
    ],
  },
  {
    id: 3,
    code: 'SCENARIO 03 / 06',
    title: 'The Clay Waterfall Credit Explosion',
    prompt:
      'RevOps builds a 9-column enrichment table calling 5 data APIs and an LLM on every raw row, including personal Gmail addresses and unverified interns.',
    choices: [
      {
        id: 'A',
        label: 'Install a 3-API cascading waterfall in n8n Cloud EU with pre-filter + hard credit cap.',
        deltaBudget: -4000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 75000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: 'Provider 1 hits 60%; Provider 2 runs only on residual 40%. Effective EUR 0.11/verified lead.',
      },
      {
        id: 'B',
        label: 'Leave it running on auto-top-up. "Data is the new oil."',
        deltaBudget: -18000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 20000,
        telemetryTag: 'BURN',
        telemetrySeverity: 'warn',
        telemetryLog: 'EUR 1,450/mo wasted re-enriching duplicates and non-ICP contacts.',
      },
      {
        id: 'C',
        label: 'Cancel all enrichment and force AEs to copy-paste manually from LinkedIn.',
        deltaBudget: -1000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: -30000,
        telemetryTag: 'DRAG',
        telemetrySeverity: 'warn',
        telemetryLog: 'Senior AEs burn 11 hours/week on manual prospecting. Quarterly quota slips.',
      },
    ],
  },
  {
    id: 4,
    code: 'SCENARIO 04 / 06',
    title: 'The Unguarded AI SDR Agent',
    prompt:
      'A vendor pitches a "fully autonomous AI SDR" that writes directly into HubSpot deals and auto-replies to prospects overnight.',
    choices: [
      {
        id: 'A',
        label: 'Give it admin HubSpot write access and turn on autonomous replies.',
        deltaBudget: 0,
        deltaDomain: -25,
        deltaLegal: -25,
        deltaPipeline: -80000,
        telemetryTag: 'MELTDOWN',
        telemetrySeverity: 'critical',
        telemetryLog: 'Bot overwrote a EUR 120k renewal to Closed Lost and emailed a churned customer.',
      },
      {
        id: 'B',
        label: 'Restrict AI to draft-property staging (ai_dossier_draft) with human approval for bulk writes.',
        deltaBudget: -3000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 110000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: 'Zero human deal fields overwritten. AEs review clean pre-call dossiers in 20 seconds.',
      },
      {
        id: 'C',
        label: 'Pipe every single AI draft into #sales-alerts on Slack for manual click approval.',
        deltaBudget: -5000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 10000,
        telemetryTag: 'FATIGUE',
        telemetrySeverity: 'warn',
        telemetryLog: '140 Slack pings per day. AEs mute the channel by Wednesday.',
      },
    ],
  },
  {
    id: 5,
    code: 'SCENARIO 05 / 06',
    title: 'The Post-Conference Webhook Burst',
    prompt:
      'Your booth at a SaaS summit scans 450 badge leads at once and fires a webhook burst into HubSpot via a weekend Make/Zapier script.',
    choices: [
      {
        id: 'A',
        label: 'Hope HubSpot accepts all 450 requests at once.',
        deltaBudget: -4000,
        deltaDomain: -10,
        deltaLegal: 0,
        deltaPipeline: -45000,
        telemetryTag: 'HTTP 429',
        telemetrySeverity: 'critical',
        telemetryLog: 'HubSpot rate limit triggered. 112 hot leads dropped silently; 48 duplicates created.',
      },
      {
        id: 'B',
        label: 'Export a CSV on Monday afternoon and let reps divide it in Google Sheets.',
        deltaBudget: 0,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: -25000,
        telemetryTag: 'LAG',
        telemetrySeverity: 'warn',
        telemetryLog: '68-hour speed-to-lead delay. Competitors already booked the top 12 demos.',
      },
      {
        id: 'C',
        label: 'Route through an idempotent queue with exponential backoff and multi-key dedupe.',
        deltaBudget: -2500,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 85000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: '450/450 leads synced cleanly in 14 seconds. 0 dropped, 0 duplicates.',
      },
    ],
  },
  {
    id: 6,
    code: 'SCENARIO 06 / 06',
    title: "The Board's Attribution Question",
    prompt:
      'Three weeks after launch, your CEO asks: "Prove this outbound actually caused those deals, or I am cutting budget next month."',
    choices: [
      {
        id: 'A',
        label: 'Run a 14-day A/B test on 80 accounts and declare a "+400% statistical lift."',
        deltaBudget: -3000,
        deltaDomain: 0,
        deltaLegal: -10,
        deltaPipeline: 0,
        telemetryTag: 'THEATER',
        telemetrySeverity: 'warn',
        telemetryLog: 'CFO spots the underpowered sample size (n=80) in 10 seconds. Credibility hit.',
      },
      {
        id: 'B',
        label: 'Show objective infrastructure metrics now (<2% bounce, 0% routing errors) and run a deterministic 90/10 SHA-256 holdout over 90 days / 2,000+ touches.',
        deltaBudget: 0,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 70000,
        telemetryTag: 'PASS',
        telemetrySeverity: 'pass',
        telemetryLog: 'Board approves Q2 expansion based on verified hygiene + honest 90-day holdout design.',
      },
      {
        id: 'C',
        label: 'Hire a EUR 10k/mo agency to build a 40-slide multi-touch attribution deck.',
        deltaBudget: -20000,
        deltaDomain: 0,
        deltaLegal: 0,
        deltaPipeline: 0,
        telemetryTag: 'LOCK-IN',
        telemetrySeverity: 'warn',
        telemetryLog: '6-month agency contract signed. Still zero new pipeline.',
      },
    ],
  },
];

export function applyChoice(state: GameState, choiceId: 'A' | 'B' | 'C'): GameState {
  const scenario = SURVIVE_SCENARIOS[state.scenarioIndex];
  if (!scenario || state.phase !== 'playing') return state;

  const choice = scenario.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  const nextBudget = Math.max(0, state.budgetEur + choice.deltaBudget);
  const nextDomain = Math.max(0, Math.min(100, state.domainHealth + choice.deltaDomain));
  const nextLegal = Math.max(0, Math.min(100, state.legalShield + choice.deltaLegal));
  const nextPipeline = Math.max(0, state.pipelineEur + choice.deltaPipeline);

  const nextLogs: GameLogEntry[] = [
    ...state.logs,
    {
      scenarioCode: scenario.code,
      tag: choice.telemetryTag,
      severity: choice.telemetrySeverity,
      message: choice.telemetryLog,
    },
  ];

  let deathReason: GameState['deathReason'] = null;
  if (nextLegal <= 0) deathReason = 'legal';
  else if (nextDomain <= 0) deathReason = 'domain';
  else if (nextBudget <= 0) deathReason = 'budget';

  const isLast = state.scenarioIndex >= SURVIVE_SCENARIOS.length - 1;
  const finished = deathReason !== null || isLast;

  return {
    phase: finished ? 'finished' : 'playing',
    scenarioIndex: finished ? state.scenarioIndex : state.scenarioIndex + 1,
    budgetEur: nextBudget,
    domainHealth: nextDomain,
    legalShield: nextLegal,
    pipelineEur: nextPipeline,
    deathReason,
    logs: nextLogs,
  };
}

export function evaluateSurvivalRank(state: GameState): SurvivalRank {
  const pipeLabel = `EUR ${state.pipelineEur.toLocaleString('en-US')}`;

  if (state.deathReason === 'legal' || state.legalShield <= 0) {
    return {
      title: 'ABMAHNUNG MAGNET',
      badgeTone: 'warn',
      verdict: 'A German UWG §7 cease-and-desist and Swiss Art. 23 flag froze your outbound program before Q1 ended.',
      shareBlurb: `My EU outbound died of a German UWG §7 cease-and-desist in 60 seconds. Try surviving Europe: https://verluna.de/survive-eu`,
    };
  }

  if (state.deathReason === 'domain' || state.domainHealth <= 0) {
    return {
      title: 'SPAMHAUS EXILE',
      badgeTone: 'warn',
      verdict: 'Your corporate domain reputation collapsed. Even customer invoices and password resets now land in spam.',
      shareBlurb: `Burned our primary domain in 48 hours on Verluna's EU Outbound Survival test. Beat my score: https://verluna.de/survive-eu`,
    };
  }

  if (state.deathReason === 'budget' || state.budgetEur <= 0) {
    return {
      title: 'CLAY CREDIT CASUALTY',
      badgeTone: 'warn',
      verdict: 'Unguarded enrichment loops and retainer lock-ins drained your EUR 50,000 budget. The CFO froze the GTM card.',
      shareBlurb: `Bankrupted my EUR 50k GTM budget on unguarded enrichment loops. Try surviving Europe: https://verluna.de/survive-eu`,
    };
  }

  if (state.domainHealth >= 85 && state.legalShield >= 85 && state.pipelineEur >= 350000) {
    return {
      title: 'PRINCIPAL EU GTM ARCHITECT',
      badgeTone: 'positive',
      verdict: 'You cleared all six European traps with deterministic fail-closed gates, healthy warmup, and verifiable pipeline.',
      shareBlurb: `Cleared Europe with ${state.legalShield}% Legal Shield, ${state.domainHealth}% Domain Health, and ${pipeLabel} deterministic pipeline: https://verluna.de/survive-eu`,
    };
  }

  return {
    title: 'BARELY COMPLIANT SCRAMBLER',
    badgeTone: 'amber',
    verdict: 'Your pipeline survived, though leaky routing, domain drag, or bloated tool spend left serious revenue on the table.',
    shareBlurb: `Survived Europe with ${pipeLabel} pipeline and ${state.domainHealth}% Domain Health. Barely dodged the spam folder: https://verluna.de/survive-eu`,
  };
}

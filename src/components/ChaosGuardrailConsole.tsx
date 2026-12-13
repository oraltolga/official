import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle,
  Lightning,
  ShieldCheck,
  ShieldWarning,
  WarningOctagon,
  ArrowCounterClockwise,
} from '@phosphor-icons/react';

type ConsoleMode = 'idle' | 'chaos' | 'guardrails';

interface ChaosEvent {
  atMs: number;
  timeLabel: string;
  tag: string;
  log: string;
  severity: 'warn' | 'critical';
  integrity: number;
  spendEur: number;
  violations: number;
  dealStage: string;
  dealCorrupted: boolean;
  slackAlert?: string;
}

export const CHAOS_EVENTS: ChaosEvent[] = [
  {
    atMs: 600,
    timeLabel: '00.8s',
    tag: 'AI-SDR',
    log: 'Scraped 400 contacts via unverified regex; launched auto-enrichment loop.',
    severity: 'warn',
    integrity: 92,
    spendEur: 142,
    violations: 0,
    dealStage: 'Negotiation (EUR 120,000)',
    dealCorrupted: false,
  },
  {
    atMs: 1800,
    timeLabel: '02.2s',
    tag: 'SEND',
    log: 'Cold email dispatched to Munich GmbH CEO (DE) without opt-in record.',
    severity: 'critical',
    integrity: 81,
    spendEur: 196,
    violations: 1,
    dealStage: 'Negotiation (EUR 120,000)',
    dealCorrupted: false,
  },
  {
    atMs: 3200,
    timeLabel: '03.9s',
    tag: 'CRM WRITE',
    log: 'Fuzzy company match overwrote DACH Enterprise Renewal stage.',
    severity: 'critical',
    integrity: 68,
    spendEur: 264,
    violations: 1,
    dealStage: 'Closed Lost (OVERWRITTEN)',
    dealCorrupted: true,
  },
  {
    atMs: 4700,
    timeLabel: '05.6s',
    tag: 'SEND',
    log: 'Hallucinated "Congrats on Series C" emailed to churned UK customer.',
    severity: 'critical',
    integrity: 56,
    spendEur: 338,
    violations: 2,
    dealStage: 'Closed Lost (OVERWRITTEN)',
    dealCorrupted: true,
  },
  {
    atMs: 6300,
    timeLabel: '07.4s',
    tag: 'API LOOP',
    log: 'Retry storm on HubSpot HTTP 429; 38 duplicate contacts created.',
    severity: 'critical',
    integrity: 47,
    spendEur: 480,
    violations: 2,
    dealStage: 'Closed Lost (OVERWRITTEN)',
    dealCorrupted: true,
  },
  {
    atMs: 7900,
    timeLabel: '09.0s',
    tag: 'SLACK #EXEC',
    log: 'Founder: "Why did our bot email a churned customer and wipe a EUR 120k deal?"',
    severity: 'critical',
    integrity: 41,
    spendEur: 480,
    violations: 2,
    dealStage: 'Closed Lost (OVERWRITTEN)',
    dealCorrupted: true,
    slackAlert: 'Why did our bot email a churned customer and wipe a EUR 120k deal?',
  },
];

interface GuardrailPreset {
  id: string;
  label: string;
  country: string;
  action: 'DENY' | 'ALLOW' | 'MERGE';
  summary: string;
  payload: Record<string, string | number | boolean>;
}

export const GUARDRAIL_PRESETS: GuardrailPreset[] = [
  {
    id: 'munich',
    label: 'Munich GmbH (DE)',
    country: 'DE',
    action: 'DENY',
    summary: 'Halted at Fail-Closed Policy Gate. Tier-1 opt-in jurisdiction defaults strictly to DENY (0 emails sent).',
    payload: {
      lead_cohort: 'Munich GmbH CEO',
      jurisdiction: 'DE (Tier-1 Opt-In)',
      country_gate: 'DENY_BY_DEFAULT',
      outbound_sent: false,
      route_target: 'warm_inbound_queue',
    },
  },
  {
    id: 'london',
    label: 'London Ltd (UK)',
    country: 'UK',
    action: 'ALLOW',
    summary: 'Verified Tier-2 corporate lead enriched via 3-API waterfall (EUR 0.11) and staged to draft queue.',
    payload: {
      lead_cohort: 'London Ltd VP Sales',
      jurisdiction: 'UK (Tier-2 Allow-List)',
      country_gate: 'ALLOW_SIGNED_PRESET',
      waterfall_cost_eur: 0.11,
      write_mode: 'draft_property',
      credit_cap_eur: 25,
    },
  },
  {
    id: 'zurich',
    label: 'Zurich AG (CH)',
    country: 'CH',
    action: 'DENY',
    summary: 'Halted immediately. Automated cold outbound blocked to prevent Swiss Art. 23 UWG exposure.',
    payload: {
      lead_cohort: 'Zurich AG CTO',
      jurisdiction: 'CH (Tier-1 Strict)',
      country_gate: 'DENY_BY_DEFAULT',
      outbound_sent: false,
      audit_log: 'policy_gate_blocked',
    },
  },
  {
    id: 'stockholm',
    label: 'Stockholm AB (SE)',
    country: 'SE',
    action: 'ALLOW',
    summary: 'Role-relevance verified, Art. 14(2)(f) notice attached, written to staging property with AE lock.',
    payload: {
      lead_cohort: 'Stockholm AB VP Growth',
      jurisdiction: 'SE (Tier-2 Allow-List)',
      role_relevance: 'verified_vp_growth',
      write_mode: 'ai_dossier_draft',
      ae_fields_locked: true,
    },
  },
  {
    id: 'duplicate',
    label: 'Duplicate',
    country: 'UK',
    action: 'MERGE',
    summary: 'Deterministic idempotency key caught existing HubSpot renewal; zero duplicates or stage overwrites.',
    payload: {
      lead_cohort: 'DACH Enterprise Renewal',
      idempotency_key: 'sha256:9f84b2c1...',
      deal_stage_lock: 'Negotiation (EUR 120,000)',
      duplicates_created: 0,
      write_mode: 'no_op_protected',
    },
  },
];

interface Props {
  autoStart?: boolean;
}

export function ChaosGuardrailConsole({ autoStart = false }: Props) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<ConsoleMode>(autoStart ? 'chaos' : 'idle');
  const [visibleEvents, setVisibleEvents] = useState<ChaosEvent[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('munich');
  const timersRef = useRef<number[]>([]);

  function clearTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  function startChaos() {
    clearTimers();
    setMode('chaos');
    if (reduceMotion) {
      setVisibleEvents(CHAOS_EVENTS);
      return;
    }
    setVisibleEvents([]);
    CHAOS_EVENTS.forEach((ev) => {
      const id = window.setTimeout(() => {
        setVisibleEvents((prev) => [...prev, ev]);
      }, ev.atMs);
      timersRef.current.push(id);
    });
  }

  function enableGuardrails() {
    clearTimers();
    setMode('guardrails');
  }

  useEffect(() => {
    if (autoStart) {
      startChaos();
    }
    return () => clearTimers();
  }, [autoStart]);

  const latestChaos = visibleEvents[visibleEvents.length - 1];
  const integrity =
    mode === 'guardrails' ? 100 : mode === 'chaos' ? (latestChaos?.integrity ?? 100) : 100;
  const spendEur =
    mode === 'guardrails' ? 14 : mode === 'chaos' ? (latestChaos?.spendEur ?? 0) : 0;
  const tier1Label =
    mode === 'guardrails'
      ? '2 BLOCKED'
      : mode === 'chaos' && (latestChaos?.violations ?? 0) > 0
      ? `${latestChaos?.violations} VIOLATIONS`
      : '0';

  const selectedPreset =
    GUARDRAIL_PRESETS.find((p) => p.id === selectedPresetId) ?? GUARDRAIL_PRESETS[0];

  return (
    <div id="chaos" className="surface-cockpit overflow-hidden flex flex-col min-h-[500px] lg:min-h-[520px]">
      {/* Top Telemetry Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(226,236,248,0.09)] bg-[#070a0f] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span
            className={`status-pip ${
              mode === 'chaos'
                ? 'bg-[#e57373] animate-pulse'
                : mode === 'guardrails'
                ? 'bg-[#4cc38a]'
                : 'bg-[#71839a]'
            }`}
            aria-hidden="true"
          />
          <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#a5b5c9]">
            {mode === 'chaos'
              ? 'UNGUARDED AI SDR · LIVE INCIDENT'
              : mode === 'guardrails'
              ? 'VERLUNA GUARDRAILS · FAIL-CLOSED'
              : 'SANDBOX READY · HUBSPOT EU PORTAL'}
          </span>
        </div>

        <div className="flex items-center gap-4 mono text-[11px]">
          <div>
            <span className="text-[#71839a]">INTEGRITY </span>
            <span
              className={
                mode === 'chaos' && integrity < 80
                  ? 'text-[#e57373] font-semibold'
                  : mode === 'guardrails'
                  ? 'text-[#4cc38a] font-semibold'
                  : 'text-[#edf2f8]'
              }
            >
              {integrity}%
            </span>
          </div>
          <div>
            <span className="text-[#71839a]">API SPEND </span>
            <span
              className={
                mode === 'chaos' && spendEur > 100
                  ? 'text-[#e57373] font-semibold'
                  : mode === 'guardrails'
                  ? 'text-[#4cc38a] font-semibold'
                  : 'text-[#edf2f8]'
              }
            >
              EUR {spendEur}
            </span>
          </div>
          <div className="hidden sm:block">
            <span className="text-[#71839a]">TIER-1 </span>
            <span
              className={
                mode === 'chaos' && (latestChaos?.violations ?? 0) > 0
                  ? 'text-[#e57373] font-semibold'
                  : mode === 'guardrails'
                  ? 'text-[#4cc38a] font-semibold'
                  : 'text-[#edf2f8]'
              }
            >
              {tier1Label}
            </span>
          </div>
        </div>
      </div>

      {/* Mode Switch Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(226,236,248,0.08)] bg-[#0b0f16]/80 px-4 py-3 sm:px-5">
        {mode === 'idle' && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <p className="text-[13px] text-[#a5b5c9]">
              Watch 10 seconds of unguarded CRM writes, then snap guardrails on.
            </p>
            <button
              type="button"
              onClick={startChaos}
              className="btn-amber px-4 py-2 text-[13px] shadow-[0_0_0_1px_rgba(245,158,45,0.45)]"
            >
              <Lightning size={16} weight="bold" />
              Unleash Unguarded AI SDR
            </button>
          </div>
        )}

        {mode === 'chaos' && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 mono text-[12px] text-[#e57373]">
              <WarningOctagon size={16} />
              {visibleEvents.length < CHAOS_EVENTS.length
                ? `Incident active (${visibleEvents.length}/${CHAOS_EVENTS.length} writes)`
                : 'CRM corrupted · 2 EU compliance alerts'}
            </span>
            <button
              type="button"
              onClick={enableGuardrails}
              className="inline-flex items-center gap-2 rounded-lg border border-[#4cc38a] bg-[rgba(76,195,138,0.16)] px-4 py-2 text-[13px] font-semibold text-[#edf2f8] hover:bg-[rgba(76,195,138,0.26)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <ShieldCheck size={17} className="text-[#4cc38a]" />
              Enable Verluna Guardrails
            </button>
          </div>
        )}

        {mode === 'guardrails' && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-[rgba(226,236,248,0.14)] bg-[#070a0f] p-0.5">
              <button
                type="button"
                onClick={startChaos}
                className="rounded-md px-3 py-1 text-[12px] font-medium text-[#a5b5c9] hover:text-[#edf2f8] transition-colors cursor-pointer"
              >
                Replay Chaos
              </button>
              <button
                type="button"
                onClick={enableGuardrails}
                className="rounded-md bg-[rgba(76,195,138,0.16)] border border-[rgba(76,195,138,0.4)] px-3 py-1 text-[12px] font-medium text-[#4cc38a]"
              >
                Verluna Guardrails
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setVisibleEvents([]);
                setMode('idle');
              }}
              className="inline-flex items-center gap-1.5 mono text-[11px] text-[#71839a] hover:text-[#edf2f8] transition-colors cursor-pointer"
            >
              <ArrowCounterClockwise size={13} />
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Main Fixed-Height Stage */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4">
        <AnimatePresence mode="wait">
          {mode === 'idle' && (
            <motion.div
              key="idle"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex-1 flex flex-col justify-between gap-4"
            >
              <div className="surface-well p-5 flex-1 flex flex-col justify-center gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[rgba(76,212,255,0.28)] bg-[rgba(76,212,255,0.06)] p-3.5">
                    <div className="mono text-[10px] text-[#4cd4ff]">01 SOURCE</div>
                    <div className="mt-1 text-[14px] font-semibold text-[#edf2f8]">Buying Signals</div>
                    <div className="mt-1 text-[12px] text-[#a5b5c9]">EU leads & CRM events</div>
                  </div>
                  <div className="rounded-xl border border-[rgba(245,158,45,0.34)] bg-[rgba(245,158,45,0.08)] p-3.5">
                    <div className="mono text-[10px] text-[#f59e2d]">02 POLICY GATE</div>
                    <div className="mt-1 text-[14px] font-semibold text-[#edf2f8]">Unprotected</div>
                    <div className="mt-1 text-[12px] text-[#a5b5c9]">Click above to simulate</div>
                  </div>
                  <div className="rounded-xl border border-[rgba(226,236,248,0.12)] bg-[#0b0f16] p-3.5">
                    <div className="mono text-[10px] text-[#71839a]">03 HUBSPOT CRM</div>
                    <div className="mt-1 text-[14px] font-semibold text-[#edf2f8]">EUR 120k Renewal</div>
                    <div className="mt-1 text-[12px] text-[#a5b5c9]">Stage: Negotiation</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(226,236,248,0.09)] bg-[#0b0f16] px-4 py-3">
                  <div className="text-[13px] text-[#a5b5c9]">
                    Live simulation tests <span className="text-[#edf2f8] font-medium">5 EU cohort records</span> against unguarded AI writes vs. fail-closed gates.
                  </div>
                  <button
                    type="button"
                    onClick={enableGuardrails}
                    className="mono text-[11px] text-[#4cc38a] hover:underline cursor-pointer"
                  >
                    Skip straight to Guardrails -&gt;
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {mode === 'chaos' && (
            <motion.div
              key="chaos"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3.5"
            >
              {/* Left Log Feed */}
              <div className="lg:col-span-7 surface-well p-3.5 flex flex-col gap-2 overflow-y-auto max-h-[300px]">
                <div className="mono text-[10px] uppercase tracking-[0.14em] text-[#71839a] pb-1 border-b border-[rgba(226,236,248,0.08)]">
                  Live Execution Feed
                </div>
                {visibleEvents.length === 0 && (
                  <div className="mono text-[12px] text-[#71839a] py-4">
                    Initializing unguarded AI SDR loop...
                  </div>
                )}
                {visibleEvents.map((ev) => (
                  <div
                    key={ev.timeLabel}
                    className={`rounded-lg border px-2.5 py-2 text-[12px] ${
                      ev.severity === 'critical'
                        ? 'border-[rgba(229,115,115,0.34)] bg-[rgba(229,115,115,0.08)]'
                        : 'border-[rgba(245,158,45,0.28)] bg-[rgba(245,158,45,0.06)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mono text-[10px]">
                      <span className="text-[#71839a]">{ev.timeLabel}</span>
                      <span className={ev.severity === 'critical' ? 'text-[#e57373] font-semibold' : 'text-[#f59e2d]'}>
                        [{ev.tag}]
                      </span>
                    </div>
                    <div className="mt-1 text-[#edf2f8] leading-snug">{ev.log}</div>
                  </div>
                ))}
              </div>

              {/* Right CRM State Diff */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div
                  className={`surface-well p-3.5 border ${
                    latestChaos?.dealCorrupted
                      ? 'border-[rgba(229,115,115,0.48)] bg-[rgba(229,115,115,0.08)]'
                      : 'border-[rgba(226,236,248,0.09)]'
                  }`}
                >
                  <div className="mono text-[10px] uppercase tracking-[0.12em] text-[#71839a]">
                    HubSpot Deal Record
                  </div>
                  <div className="mt-1.5 text-[14px] font-semibold text-[#edf2f8]">
                    DACH Enterprise Renewal
                  </div>
                  <div className="mt-2 mono text-[12px]">
                    <span className="text-[#71839a]">Stage: </span>
                    <span className={latestChaos?.dealCorrupted ? 'text-[#e57373] font-semibold' : 'text-[#4cc38a]'}>
                      {latestChaos?.dealStage ?? 'Negotiation (EUR 120,000)'}
                    </span>
                  </div>
                </div>

                <div className="surface-well p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="mono text-[10px] uppercase tracking-[0.12em] text-[#71839a]">
                      Compliance & Credit Monitor
                    </div>
                    <div className="mt-2 space-y-2 mono text-[12px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#a5b5c9]">DE UWG §7 Gate</span>
                        <span className={(latestChaos?.violations ?? 0) >= 1 ? 'text-[#e57373]' : 'text-[#71839a]'}>
                          {(latestChaos?.violations ?? 0) >= 1 ? 'BYPASSED' : 'PENDING'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#a5b5c9]">Credit Hard Cap</span>
                        <span className={spendEur > 100 ? 'text-[#e57373]' : 'text-[#71839a]'}>
                          {spendEur > 100 ? 'NONE (EUR 480)' : 'NONE'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#a5b5c9]">Idempotency Key</span>
                        <span className={spendEur >= 480 ? 'text-[#e57373]' : 'text-[#71839a]'}>
                          {spendEur >= 480 ? '38 DUPES' : 'MISSING'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {latestChaos?.slackAlert && (
                    <div className="mt-3 rounded-lg border border-[rgba(229,115,115,0.42)] bg-[#0b0f16] p-2.5 text-[11.5px] text-[#edf2f8]">
                      <span className="mono text-[10px] text-[#e57373] block mb-0.5">#exec · Founder</span>
                      "{latestChaos.slackAlert}"
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {mode === 'guardrails' && (
            <motion.div
              key="guardrails"
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex-1 flex flex-col gap-3.5"
            >
              {/* 3-Stage Governance Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[rgba(76,212,255,0.34)] bg-[rgba(76,212,255,0.07)] px-3 py-2.5">
                  <div className="mono text-[10px] text-[#4cd4ff]">01 SOURCE</div>
                  <div className="text-[12.5px] font-semibold text-[#edf2f8] mt-0.5">Signal Intake</div>
                </div>
                <div className="rounded-xl border border-[rgba(245,158,45,0.44)] bg-[rgba(245,158,45,0.10)] px-3 py-2.5">
                  <div className="mono text-[10px] text-[#f59e2d]">02 POLICY GATE</div>
                  <div className="text-[12.5px] font-semibold text-[#edf2f8] mt-0.5">Fail-Closed DENY</div>
                </div>
                <div className="rounded-xl border border-[rgba(76,195,138,0.44)] bg-[rgba(76,195,138,0.10)] px-3 py-2.5">
                  <div className="mono text-[10px] text-[#4cc38a]">03 VERIFIED</div>
                  <div className="text-[12.5px] font-semibold text-[#edf2f8] mt-0.5">Draft Staging</div>
                </div>
              </div>

              {/* Clickable Synthetic EU Lead Chips */}
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Synthetic EU Lead Presets">
                {GUARDRAIL_PRESETS.map((preset) => {
                  const active = preset.id === selectedPreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                          : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
                      }`}
                    >
                      <span
                        className={`status-pip ${
                          preset.action === 'DENY'
                            ? 'bg-[#e57373]'
                            : preset.action === 'MERGE'
                            ? 'bg-[#4cd4ff]'
                            : 'bg-[#4cc38a]'
                        }`}
                      />
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Policy Decision + JSON Payload */}
              <div className="surface-well p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  {selectedPreset.action === 'DENY' ? (
                    <ShieldWarning size={18} className="text-[#e57373] shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle size={18} className="text-[#4cc38a] shrink-0 mt-0.5" />
                  )}
                  <p className="text-[12.5px] leading-snug text-[#edf2f8]">{selectedPreset.summary}</p>
                </div>
                <pre className="rounded-lg border border-[rgba(226,236,248,0.08)] bg-[#030508] p-3 text-[11.5px] leading-relaxed text-[#4cd4ff] overflow-x-auto">
                  {JSON.stringify(selectedPreset.payload, null, 2)}
                </pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Console Footer Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(226,236,248,0.08)] pt-3 text-[12px]">
          <a
            href="/tools/preflight"
            className="inline-flex items-center gap-1.5 text-[#a5b5c9] hover:text-[#f59e2d] transition-colors"
          >
            <span>Test your own domain infrastructure</span>
            <ArrowRight size={13} />
          </a>
          <a
            href="/tools/tco"
            className="inline-flex items-center gap-1.5 text-[#a5b5c9] hover:text-[#4cd4ff] transition-colors"
          >
            <span>Model your stack TCO</span>
            <ArrowRight size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}

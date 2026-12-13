import { useState } from 'react';
import { CheckCircle, Clock, RocketLaunch, ShieldCheck, Wrench } from '@phosphor-icons/react';

interface Phase {
  id: string;
  window: string;
  title: string;
  deliverable: string;
  why: string;
  metrics: string[];
}

const PHASES: Phase[] = [
  {
    id: 'prestart',
    window: 'T-7 to Day -5',
    title: 'Pre-Start DNS & Warmup Gate',
    deliverable:
      'Day-0 credentials checklist, secondary domain registration (up to 2 domains), SPF/DKIM/DMARC verification, and automated warmup activation.',
    why: 'Ensures domains clear a full 21 to 28 days of warmup before the first real prospect email leaves your stack.',
    metrics: ['~1.0 hr founder-assisted', 'Up to 2 domains / 4-6 inboxes', 'RFC 7208 verified'],
  },
  {
    id: 'week1',
    window: 'Week 1',
    title: 'Core Pipeline Build',
    deliverable:
      'Warmup telemetry check, buying-signal ingestion, 3-API enrichment waterfall inside visual n8n Cloud EU, bidirectional HubSpot or Attio sync, and go-forward deduplication.',
    why: 'Your RevOps lead inspects every node visually from day one instead of inheriting opaque scripts.',
    metrics: ['Visual n8n Cloud EU', '3-API cascading waterfall', 'Go-forward idempotent dedupe'],
  },
  {
    id: 'week2',
    window: 'Week 2',
    title: 'Policy Gates & Copy Evals',
    deliverable:
      'Fail-closed geo-routing enforcement, opt-out suppression tests, 1 to 2 multi-step outbound sequences (1 revision round), golden-set copy evals, optional 10% SHA-256 holdout tagging, and EU AI Act Art. 4/50 handover note.',
    why: 'Negative tests prove blocked Tier-1 countries and duplicates cannot leak through before live traffic touches a single inbox.',
    metrics: ['All geos DENY by default', 'Golden-set copy evals', 'Optional 90/10 holdout'],
  },
  {
    id: 'week34',
    window: 'Weeks 3-4',
    title: 'Supervised Launch & Handover',
    deliverable:
      'Warmup green-light, supervised validation launch of 50 to 100 approved prospects, under 2% bounce and 0% routing-error verification, runbook, Loom walkthroughs, and 14-day complimentary Hypercare.',
    why: 'Acceptance is verified against five objective technical gates, never vague consulting sign-offs.',
    metrics: ['50-100 validation batch', '<2% hard bounce gate', '14-day Hypercare SLA'],
  },
];

export function SprintTimeline() {
  const [activeId, setActiveId] = useState<string>(PHASES[0].id);
  const active = PHASES.find((p) => p.id === activeId) ?? PHASES[0];

  const icons = [Clock, Wrench, ShieldCheck, RocketLaunch];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" role="tablist" aria-label="Sprint 1 Timeline">
        {PHASES.map((phase, idx) => {
          const Icon = icons[idx];
          const isActive = phase.id === active.id;
          return (
            <button
              key={phase.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveId(phase.id)}
              className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                isActive
                  ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'border-[rgba(226,236,248,0.10)] bg-[#070a0f] hover:border-[rgba(226,236,248,0.22)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`mono text-[11px] font-medium ${isActive ? 'text-[#f59e2d]' : 'text-[#71839a]'}`}>
                  {phase.window}
                </span>
                <Icon size={16} className={isActive ? 'text-[#f59e2d]' : 'text-[#71839a]'} />
              </div>
              <div className="mt-2 text-[15px] font-semibold text-[#edf2f8]">{phase.title}</div>
            </button>
          );
        })}
      </div>

      {/* Fixed-height Detail Panel */}
      <div className="surface-cockpit p-6 sm:p-8 min-h-[210px] flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#f59e2d]">
              {active.window} · {active.title}
            </div>
            <p className="mt-3 text-[16px] leading-relaxed text-[#edf2f8] max-w-[62ch]">
              {active.deliverable}
            </p>
          </div>
          <div className="lg:col-span-5 surface-well p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">
                Why This Gate Matters
              </div>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#a5b5c9]">{active.why}</p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[rgba(226,236,248,0.08)]">
              {active.metrics.map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0b0f16] border border-[rgba(226,236,248,0.12)] px-2.5 py-1 mono text-[11px] text-[#4cc38a]"
                >
                  <CheckCircle size={12} />
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

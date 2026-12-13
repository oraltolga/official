import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle,
  Copy,
  PaperPlaneTilt,
  Printer,
  ShieldWarning,
  WarningCircle,
} from '@phosphor-icons/react';
import {
  DEFAULT_SPRINT_CONFIG,
  calculateSprintQuote,
  decodeSprintHash,
  encodeSprintHash,
  type SprintConfig,
} from '../lib/sprint-config';
import { runMockUnlock } from '../lib/mock-api';

const ACCEPTANCE_SUMMARY = [
  '1. DNS SPF/DKIM/DMARC verified & warmup healthy',
  '2. Bidirectional HubSpot/Attio sync & go-forward dedupe pass golden tests',
  '3. Fail-closed geo-fencing & opt-out suppression pass negative tests',
  '4. Supervised 50-100 prospect launch (<2% bounce, 0% routing errors)',
  '5. Visual n8n Cloud EU docs, runbook, EU AI Act note & Loom handover',
];

export function SprintBuilderWorkbench() {
  const [config, setConfig] = useState<SprintConfig>(DEFAULT_SPRINT_CONFIG);
  const [copiedHash, setCopiedHash] = useState(false);

  // Direct commercial SOW / Waitlist form
  const [email, setEmail] = useState('');
  const [domain, setDomain] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  useEffect(() => {
    if (window.location.hash) {
      const parsed = decodeSprintHash(window.location.hash);
      if (Object.keys(parsed).length > 0) {
        setConfig((prev) => ({ ...prev, ...parsed }));
      }
    }
  }, []);

  const quote = calculateSprintQuote(config);

  function patch(partial: Partial<SprintConfig>) {
    setConfig((prev) => {
      const next = { ...prev, ...partial };
      window.history.replaceState(null, '', encodeSprintHash(next));
      return next;
    });
  }

  async function handleCopyQuoteLink() {
    const url = `${window.location.origin}${window.location.pathname}${encodeSprintHash(config)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      setCopiedHash(false);
    }
  }

  async function handleCommercialSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormErr(null);
    setSubmitting(true);
    try {
      const res = await runMockUnlock({
        toolId: 'sprint_builder',
        intent: quote.icpStatus === 'qualified' ? 'sow_request' : 'track1b_waitlist',
        email,
        crm: config.crm,
        reps: config.reps,
        markets: config.markets,
        marketingOptIn,
        meta: {
          domain,
          totalFixedFeeEur: quote.totalFixedFeeEur,
          cohort: config.cohort,
        },
      });
      setFormMsg(res.message);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Interactive Screen Layout */}
      <div className="no-print grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left 7 Columns: 5 Crisp Configuration Steps */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: CRM */}
          <div className="surface-card p-6 space-y-3.5">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
              Step 1 · CRM & Orchestration Stack
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ['hubspot', 'HubSpot', 'Included (Primary Core)'],
                  ['attio', 'Attio (Beta)', 'Included (Pre-verified)'],
                  ['legacy', 'SFDC / Pipedrive', '+EUR 2k/2.5k · +7d'],
                ] as const
              ).map(([val, title, sub]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => patch({ crm: val })}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    config.crm === val
                      ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.12)]'
                      : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] hover:border-[rgba(226,236,248,0.24)]'
                  }`}
                >
                  <div className="text-[15px] font-semibold text-[#edf2f8]">{title}</div>
                  <div className="mt-1 mono text-[11px] text-[#a5b5c9]">{sub}</div>
                </button>
              ))}
            </div>
            {config.crm === 'legacy' && (
              <p className="text-[12.5px] text-[#f59e2d]">
                Legacy Stack Surcharge covers standard CRM objects only (custom Apex or ERP integrations excluded).
              </p>
            )}
          </div>

          {/* Step 2: Active Sales Reps */}
          <div className="surface-card p-6 space-y-3.5">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
              Step 2 · Active Sales Team Closing Consistently
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ['0-1', '0 - 1 Reps', 'Pre-PMF'],
                  ['2-10', '2 - 10 Reps', 'Q1 ICP Core'],
                  ['10+', '10+ Reps', 'Scale-Up'],
                ] as const
              ).map(([val, title, sub]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => patch({ reps: val })}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    config.reps === val
                      ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.12)]'
                      : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] hover:border-[rgba(226,236,248,0.24)]'
                  }`}
                >
                  <div className="mono text-[15px] font-semibold text-[#edf2f8]">{title}</div>
                  <div className="mt-1 text-[12px] text-[#71839a]">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Target Markets */}
          <div className="surface-card p-6 space-y-3.5">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
              Step 3 · Target Outbound Markets (2-Tier EU Legal Matrix)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => patch({ markets: 'includes_tier2' })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  config.markets === 'includes_tier2'
                    ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.12)]'
                    : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f]'
                }`}
              >
                <div className="text-[15px] font-semibold text-[#edf2f8]">Includes &gt;= 1 Tier-2 Market</div>
                <div className="mt-1 mono text-[11.5px] text-[#4cc38a]">UK · SE · FI · IE · FR · US</div>
              </button>
              <button
                type="button"
                onClick={() => patch({ markets: 'tier1_only' })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  config.markets === 'tier1_only'
                    ? 'border-[#e57373] bg-[rgba(229,115,115,0.10)]'
                    : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f]'
                }`}
              >
                <div className="text-[15px] font-semibold text-[#edf2f8]">Strict Tier-1 Opt-In Only</div>
                <div className="mt-1 mono text-[11.5px] text-[#e57373]">DE · AT · CH · DK · NL · NO</div>
              </button>
            </div>
          </div>

          {/* Step 4: Pricing Cohort */}
          <div className="surface-card p-6 space-y-3.5">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
              Step 4 · Pricing Cohort
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => patch({ cohort: 'founding' })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  config.cohort === 'founding'
                    ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.12)]'
                    : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#edf2f8]">Q1 Founding Cohort</span>
                  <span className="mono text-[14px] font-bold text-[#f59e2d]">EUR 3,800</span>
                </div>
                <div className="mt-1.5 text-[12.5px] text-[#a5b5c9]">
                  2 slots total. Includes anonymized or named case-study SOW addendum.
                </div>
              </button>

              <button
                type="button"
                onClick={() => patch({ cohort: 'standard' })}
                className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                  config.cohort === 'standard'
                    ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.12)]'
                    : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-semibold text-[#edf2f8]">Standard Post-Proof</span>
                  <span className="mono text-[14px] font-bold text-[#edf2f8]">EUR 5,500</span>
                </div>
                <div className="mt-1.5 text-[12.5px] text-[#a5b5c9]">
                  Standard menu pricing. Zero case-study publication requirement.
                </div>
              </button>
            </div>
          </div>

          {/* Step 5: Bounded Add-Ons */}
          <div className="surface-card p-6 space-y-3.5">
            <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
              Step 5 · Optional Bounded Modules
            </div>
            <div className="space-y-3">
              <label className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(226,236,248,0.12)] bg-[#070a0f] p-4 cursor-pointer">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={config.addLandingPage}
                    onChange={(e) => patch({ addLandingPage: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#f59e2d]"
                  />
                  <div>
                    <div className="text-[14.5px] font-medium text-[#edf2f8]">Standalone Campaign Landing Page</div>
                    <div className="text-[12.5px] text-[#71839a]">Adds +5 calendar days for a dedicated outbound offer page.</div>
                  </div>
                </div>
                <span className="mono text-[13px] text-[#f59e2d] shrink-0">+EUR 1,200</span>
              </label>

              <label className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(226,236,248,0.12)] bg-[#070a0f] p-4 cursor-pointer">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={config.addHoldoutTagging}
                    onChange={(e) => patch({ addHoldoutTagging: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#f59e2d]"
                  />
                  <div>
                    <div className="text-[14.5px] font-medium text-[#edf2f8]">10% SHA-256 Quiet-Control Holdout Tagging</div>
                    <div className="text-[12.5px] text-[#71839a]">Deterministic 90/10 split for honest 90-day / 2,000+ touch lift attribution.</div>
                  </div>
                </div>
                <span className="mono text-[13px] text-[#4cc38a] shrink-0">EUR 0</span>
              </label>

              <label className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(226,236,248,0.12)] bg-[#070a0f] p-4 cursor-pointer">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={config.planEvolutionPass}
                    onChange={(e) => patch({ planEvolutionPass: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#f59e2d]"
                  />
                  <div>
                    <div className="text-[14.5px] font-medium text-[#edf2f8]">Note Post-Sprint Evolution Pass Interest</div>
                    <div className="text-[12.5px] text-[#71839a]">EUR 1,200/mo launch (30d rolling, 4-5h/mo). Offered at Day 14 / Day 30-45; not billed upfront.</div>
                  </div>
                </div>
                <span className="mono text-[13px] text-[#71839a] shrink-0">Post-Sprint</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Sticky Live Fixed-Scope Quote + Ungated A4 Print */}
        <div className="lg:col-span-5 lg:sticky lg:top-[88px] space-y-5">
          <div className="surface-cockpit p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(226,236,248,0.09)] pb-4">
              <div>
                <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#71839a]">
                  Live Fixed-Fee Quote (Netto)
                </div>
                <div className="mt-1 flex items-baseline gap-2 whitespace-nowrap">
                  <span className="mono text-[32px] xl:text-[36px] font-bold text-[#edf2f8]">
                    EUR {quote.totalFixedFeeEur.toLocaleString('en-US')}
                  </span>
                  <span className="mono text-[12px] text-[#71839a]">excl. VAT</span>
                </div>
              </div>
              {quote.underTenKPoCap && (
                <span className="shrink-0 whitespace-nowrap rounded-md border border-[rgba(76,195,138,0.4)] bg-[rgba(76,195,138,0.10)] px-2.5 py-1 mono text-[10.5px] text-[#4cc38a]">
                  &lt; EUR 10k PO CAP
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 mono text-[12px]">
              <div className="surface-well p-3">
                <div className="text-[10px] text-[#71839a]">50% UPFRONT / 50% ACCEPT</div>
                <div className="mt-1 text-[#edf2f8] font-semibold">
                  EUR {quote.depositEur.toLocaleString('en-US')} / {quote.acceptanceEur.toLocaleString('en-US')}
                </div>
              </div>
              <div className="surface-well p-3">
                <div className="text-[10px] text-[#71839a]">TIMELINE (FROM T-0)</div>
                <div className="mt-1 text-[#f59e2d] font-semibold">
                  {quote.minDays}-{quote.maxDays} calendar days
                </div>
              </div>
            </div>

            {/* Compact Dynamic Gantt */}
            <div className="space-y-2">
              <div className="mono text-[10.5px] uppercase tracking-[0.12em] text-[#71839a]">
                Execution Schedule
              </div>
              <div className="space-y-2">
                {quote.ganttPhases.map((phase, idx) => (
                  <div key={phase.label} className="space-y-1">
                    <div className="flex justify-between text-[12px]">
                      <span className="text-[#edf2f8]">{phase.label}</span>
                      <span className="mono text-[11px] text-[#71839a]">{phase.window}</span>
                    </div>
                    <div className="h-2 w-full rounded bg-[#070a0f] overflow-hidden">
                      <div
                        className="h-full rounded"
                        style={{
                          width: `${phase.pctWidth}%`,
                          marginLeft: `${idx * 22}%`,
                          backgroundColor: idx === 3 ? '#4cc38a' : '#f59e2d',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mono text-[11.5px] text-[#a5b5c9] border-t border-[rgba(226,236,248,0.09)] pt-3">
              Client-owned monthly stack run-cost: <span className="text-[#edf2f8]">~EUR 250-450/mo</span>
            </div>

            {/* 100% Ungated Executive Actions */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-ghost py-2.5 px-3 text-[13px] cursor-pointer"
              >
                <Printer size={15} />
                Print 1-Page A4 Brief
              </button>
              <button
                type="button"
                onClick={handleCopyQuoteLink}
                className="btn-ghost py-2.5 px-3 text-[13px] cursor-pointer"
              >
                {copiedHash ? <Check size={15} className="text-[#4cc38a]" /> : <Copy size={15} />}
                {copiedHash ? 'Quote Link Copied' : 'Copy #hash Quote'}
              </button>
            </div>
          </div>

          {/* Commercial Lock Box OR Honest Anti-ICP Deflection */}
          {quote.icpStatus === 'qualified' ? (
            <div className="surface-card border-[rgba(245,158,45,0.36)] p-6">
              <h3 className="text-[17px] font-bold text-[#edf2f8]">
                Lock This Scope & Reserve 1 of 2 Monthly Slots
              </h3>
              <p className="mt-1 text-[13px] text-[#a5b5c9]">
                Receive a pre-filled Fixed-Scope SOW + lawyer-vetted Art. 28 GDPR AVV directly.
              </p>

              {formMsg ? (
                <div className="mt-4 rounded-xl border border-[rgba(76,195,138,0.4)] bg-[rgba(76,195,138,0.08)] p-4 flex items-start gap-2.5 text-[13px] text-[#edf2f8]">
                  <CheckCircle size={18} className="text-[#4cc38a] shrink-0 mt-0.5" />
                  <span>{formMsg}</span>
                </div>
              ) : (
                <form onSubmit={handleCommercialSubmit} className="mt-4 space-y-3.5">
                  <div>
                    <label htmlFor="sb-email" className="block text-[12.5px] font-medium text-[#edf2f8] mb-1">
                      Work Email
                    </label>
                    <input
                      id="sb-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vp.sales@company.co.uk"
                      className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 text-[13.5px] text-[#edf2f8] placeholder:text-[#71839a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sb-domain" className="block text-[12.5px] font-medium text-[#edf2f8] mb-1">
                      Company Domain
                    </label>
                    <input
                      id="sb-domain"
                      type="text"
                      required
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      placeholder="company.co.uk"
                      className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 mono text-[13px] text-[#edf2f8] placeholder:text-[#71839a]"
                    />
                  </div>
                  <label className="flex items-start gap-2 text-[12px] text-[#a5b5c9] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={marketingOptIn}
                      onChange={(e) => setMarketingOptIn(e.target.checked)}
                      className="mt-0.5 accent-[#f59e2d]"
                    />
                    <span>Optional: subscribe to monthly EU GTM teardowns (separate DOI confirmation).</span>
                  </label>
                  {formErr && (
                    <div className="flex items-center gap-1.5 text-[12.5px] text-[#e57373]">
                      <WarningCircle size={15} />
                      <span>{formErr}</span>
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-amber w-full py-2.5 text-[14px] cursor-pointer"
                  >
                    <PaperPlaneTilt size={16} />
                    {submitting ? 'Simulating...' : 'Request Pre-Filled SOW + Art. 28 AVV'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="surface-card border-[rgba(229,115,115,0.38)] p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#e57373] mono text-[11px] uppercase tracking-[0.12em]">
                <ShieldWarning size={16} />
                Honest Fit Check
              </div>
              {quote.icpStatus === 'anti_icp_pre_pmf' ? (
                <>
                  <h3 className="text-[16px] font-bold text-[#edf2f8]">
                    Sprint 1 requires 2+ active reps closing consistently
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[#a5b5c9]">
                    We automate proven revenue motions rather than inventing PMF. You can still print your A4 brief above and use our free Domain Preflight and TCO Autopsy while validating your first reps.
                  </p>
                  <a href="/tools/preflight" className="btn-ghost w-full py-2 text-[13px]">
                    Use Free Domain Preflight
                  </a>
                </>
              ) : (
                <>
                  <h3 className="text-[16px] font-bold text-[#edf2f8]">
                    Tier-1 Cold Outbound Is Blocked by Policy
                  </h3>
                  <p className="text-[13.5px] leading-relaxed text-[#a5b5c9]">
                    Cold email and unsolicited cold LinkedIn DMs into DE, AT, CH, DK, NL, and NO require strict opt-in. Pure Tier-1 Inbound & Event Routing opens in Q2 Track 1B.
                  </p>
                  {formMsg ? (
                    <p className="text-[13px] text-[#4cc38a]">{formMsg}</p>
                  ) : (
                    <form onSubmit={handleCommercialSubmit} className="flex gap-2 pt-1">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Work email for Q2 Track 1B"
                        aria-label="Work email for Q2 Track 1B waitlist"
                        className="flex-1 rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 text-[13px] text-[#edf2f8]"
                      />
                      <button type="submit" className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                        Join Waitlist
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Light-Mode @media print 1-Page Executive Sprint Brief (100% Ungated) */}
      <div className="print-only print-sheet space-y-4">
        <div className="flex justify-between items-baseline border-b border-[#cbd5e1] pb-3">
          <div>
            <h1 className="text-[20px] font-bold">Verluna Sprint 1: Fixed-Scope Executive Brief</h1>
            <p className="print-muted text-[11px]">EU Signal-to-Pipeline Engine · Visual n8n Cloud EU Handover</p>
          </div>
          <div className="mono text-[10px] print-muted">verluna.de/tools/sprint-builder</div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="print-box">
            <div className="mono text-[9px] print-muted">FIXED FEE (NETTO)</div>
            <div className="mono text-[17px] font-bold print-accent mt-1">
              EUR {quote.totalFixedFeeEur.toLocaleString('en-US')}
            </div>
            <div className="text-[10px] print-muted">
              50% upfront (EUR {quote.depositEur}) / 50% Net-7 acceptance
            </div>
          </div>
          <div className="print-box">
            <div className="mono text-[9px] print-muted">DELIVERY WINDOW</div>
            <div className="mono text-[17px] font-bold mt-1">
              {quote.minDays}-{quote.maxDays} Days
            </div>
            <div className="text-[10px] print-muted">Includes T-7 DNS/warmup pre-start</div>
          </div>
          <div className="print-box">
            <div className="mono text-[9px] print-muted">CLIENT STACK RUN-COST</div>
            <div className="mono text-[17px] font-bold print-positive mt-1">~EUR 250-450/mo</div>
            <div className="text-[10px] print-muted">Client-owned accounts, zero lock-in</div>
          </div>
        </div>

        <div className="print-box space-y-1.5">
          <h2 className="font-bold text-[12px]">Selected Scope & Commercial Terms</h2>
          <p>
            CRM Target: <strong>{config.crm.toUpperCase()}</strong> · Cohort: <strong>{config.cohort.toUpperCase()}</strong> · Campaign LP: <strong>{config.addLandingPage ? 'Included (+EUR 1,200)' : 'No'}</strong> · 90/10 Holdout Tagging: <strong>{config.addHoldoutTagging ? 'Included' : 'No'}</strong>
          </p>
          <p className="print-muted">
            VAT Regimes: DE +19% USt; EU B2B 0% Reverse Charge (§3a/§14a UStG); Non-EU UK/CH/NO/US 0% Drittland (§3a UStG). Backed by EUR 1M German IT-Haftpflicht, lawyer-vetted SOW + Art. 28 AVV, 14-day Hypercare, and 12-month B2B warranty.
          </p>
        </div>

        <div className="print-box space-y-1">
          <h2 className="font-bold text-[12px]">Five Objective Technical Acceptance Criteria</h2>
          {ACCEPTANCE_SUMMARY.map((item) => (
            <div key={item}>{item}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

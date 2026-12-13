import { useEffect, useState } from 'react';
import { Check, CheckCircle, Copy, DownloadSimple, Printer } from '@phosphor-icons/react';
import {
  DEFAULT_TCO_STATE,
  REGION_FTE_ANNUAL_EUR,
  computeStackAutopsy,
  computeTwelveMonthCurve,
  decodeTcoHash,
  encodeTcoHash,
  type RegionPreset,
  type TcoState,
  type VerlunaPlanMode,
} from '../lib/tco-model';
import { exportCardToPng } from '../lib/export-png';
import { UnlockDrawer } from './UnlockDrawer';

type TcoTab = 'autopsy' | 'curve';

export function TcoWorkbench() {
  const [tab, setTab] = useState<TcoTab>('autopsy');
  const [state, setState] = useState<TcoState>(DEFAULT_TCO_STATE);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      const parsed = decodeTcoHash(window.location.hash);
      if (Object.keys(parsed).length > 0) {
        setState((prev) => ({ ...prev, ...parsed }));
      }
    }
  }, []);

  const autopsy = computeStackAutopsy(state);
  const curve = computeTwelveMonthCurve(state);
  const m12 = curve[curve.length - 1];

  function patch(partial: Partial<TcoState>) {
    setState((prev) => {
      const next = { ...prev, ...partial };
      window.history.replaceState(null, '', encodeTcoHash(next));
      return next;
    });
  }

  async function handleCopyHash() {
    const url = `${window.location.origin}${window.location.pathname}${encodeTcoHash(state)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      setCopiedHash(false);
    }
  }

  async function handleDownloadPng() {
    await exportCardToPng(
      {
        kicker: 'EU GTM STACK TCO AUTOPSY',
        title:
          autopsy.verdict === 'keep_stack'
            ? 'KEEP YOUR CURRENT STACK'
            : `SAVE EUR ${autopsy.annualSavingsEur.toLocaleString('en-US')} / YEAR`,
        subtitle: `12-Mo Comparison (${state.region}): FT Hire EUR ${Math.round(m12.ftHireCumEur / 1000)}k vs. Verluna EUR ${Math.round(m12.verlunaCumEur / 1000)}k`,
        badgeText: autopsy.verdict === 'keep_stack' ? 'ALREADY LEAN' : 'MOVE TO n8n CLOUD EU',
        badgeTone: autopsy.verdict === 'keep_stack' ? 'cyan' : 'positive',
        metrics: [
          { label: 'CURRENT STACK', value: `EUR ${autopsy.currentMonthlyEur}/mo`, tone: 'warn' },
          { label: 'VERLUNA LEAN', value: `EUR ${state.leanStackMonthlyEur}/mo`, tone: 'positive' },
          {
            label: 'SPRINT 1 PAYBACK',
            value: autopsy.paybackMonthsFounding ? `${autopsy.paybackMonthsFounding} mo` : 'N/A',
            tone: 'amber',
          },
          { label: '12-MO DELTA VS FTE', value: `EUR ${Math.round((m12.ftHireCumEur - m12.verlunaCumEur) / 1000)}k`, tone: 'neutral' },
        ],
        footerLeft: 'Anonymous client-side model · Model framework: verluna.de',
        footerRight: 'verluna.de/tools/tco',
      },
      'verluna-eu-gtm-tco-autopsy.png'
    );
  }

  const maxAnnual = Math.max(autopsy.currentAnnualEur, autopsy.leanAnnualEur, 1);
  const maxCurve = Math.max(m12.ftHireCumEur, m12.agencyCumEur, m12.verlunaCumEur, 1);

  function toPoints(getter: (pt: (typeof curve)[number]) => number): string {
    return curve
      .map((pt, idx) => {
        const x = 54 + (idx / 11) * 520;
        const y = 210 - (getter(pt) / maxCurve) * 175;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  return (
    <div className="space-y-6">
      {/* Interactive Screen UI */}
      <div className="no-print space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[rgba(226,236,248,0.10)] pb-4" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'autopsy'}
            onClick={() => setTab('autopsy')}
            className={`rounded-lg border px-4 py-2 mono text-[12.5px] font-medium transition-colors cursor-pointer ${
              tab === 'autopsy'
                ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
            }`}
          >
            01 Stack & Clay Burn Autopsy
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'curve'}
            onClick={() => setTab('curve')}
            className={`rounded-lg border px-4 py-2 mono text-[12.5px] font-medium transition-colors cursor-pointer ${
              tab === 'curve'
                ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
            }`}
          >
            02 12-Month Build vs. Hire vs. Agency Curve
          </button>
        </div>

        <div className="surface-cockpit p-6 sm:p-8 min-h-[580px]">
          {tab === 'autopsy' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Sliders */}
              <div className="lg:col-span-5 space-y-5">
                {[
                  { id: 'clay', label: 'Clay Monthly Spend', val: state.clayMonthlyEur, max: 2500, step: 50, key: 'clayMonthlyEur' as const },
                  { id: 'data', label: 'Apollo / ZoomInfo / Cognism', val: state.dataVendorMonthlyEur, max: 2500, step: 50, key: 'dataVendorMonthlyEur' as const },
                  { id: 'orch', label: 'Make / Zapier / Misc Glue', val: state.orchestratorMonthlyEur, max: 1000, step: 20, key: 'orchestratorMonthlyEur' as const },
                  { id: 'agency', label: 'External Agency Retainer (Optional)', val: state.agencyMonthlyEur, max: 12000, step: 500, key: 'agencyMonthlyEur' as const },
                  { id: 'rows', label: 'Monthly Enriched Rows', val: state.monthlyRows, max: 10000, step: 100, key: 'monthlyRows' as const, isRows: true },
                  { id: 'lean', label: 'Verluna Lean Stack Assumption', val: state.leanStackMonthlyEur, min: 250, max: 450, step: 25, key: 'leanStackMonthlyEur' as const },
                ].map((s) => (
                  <div key={s.id}>
                    <div className="flex justify-between text-[13px] mb-1.5">
                      <label htmlFor={`tco-${s.id}`} className="font-medium text-[#edf2f8]">{s.label}</label>
                      <span className="mono text-[#f59e2d] font-semibold">
                        {s.isRows ? `${s.val.toLocaleString('en-US')} rows` : `EUR ${s.val.toLocaleString('en-US')}/mo`}
                      </span>
                    </div>
                    <input
                      id={`tco-${s.id}`}
                      type="range"
                      min={s.min ?? 0}
                      max={s.max}
                      step={s.step}
                      value={s.val}
                      onChange={(e) => patch({ [s.key]: Number(e.target.value) })}
                      className="w-full accent-[#f59e2d]"
                    />
                  </div>
                ))}
              </div>

              {/* Telemetry Output + Direct-Labeled Horizontal Waterfall */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                <div
                  className={`rounded-xl border p-5 ${
                    autopsy.verdict === 'keep_stack'
                      ? 'border-[rgba(76,212,255,0.4)] bg-[rgba(76,212,255,0.08)]'
                      : 'border-[rgba(245,158,45,0.44)] bg-[rgba(245,158,45,0.09)]'
                  }`}
                >
                  <div className="mono text-[11px] uppercase tracking-[0.14em] text-[#f59e2d]">
                    HONEST ARCHITECTURE VERDICT
                  </div>
                  <h2 className="mt-1.5 text-[22px] font-bold text-[#edf2f8]">
                    {autopsy.verdict === 'keep_stack'
                      ? 'Keep Your Current Stack'
                      : 'Move to Visual n8n Cloud EU'}
                  </h2>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#a5b5c9]">
                    {autopsy.verdict === 'keep_stack'
                      ? 'Your monthly burn is already lean. Do not migrate just for tooling; only invest in Sprint 1 if you need EU fail-closed geo-guardrails, domain warmup, and CRM deduplication.'
                      : `Switching to a client-owned visual n8n Cloud EU waterfall cuts annual SaaS burn by EUR ${autopsy.annualSavingsEur.toLocaleString('en-US')} (${autopsy.savingsPct}%), paying back a Founding Sprint 1 in ${autopsy.paybackMonthsFounding} months.`}
                  </p>
                </div>

                {/* Direct-Labeled Horizontal Bar Chart */}
                <div className="surface-well p-5 space-y-4">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#edf2f8]">
                      Cascading enrichment cuts annual stack spend by {autopsy.savingsPct}%
                    </h3>
                    <div className="mono text-[11px] text-[#71839a] mt-0.5">
                      ANNUALIZED EUR · CLIENT-OWNED INFRASTRUCTURE · EDITABLE ASSUMPTIONS
                    </div>
                  </div>

                  <div className="space-y-4 pt-1">
                    {[
                      {
                        label: 'Current Annual Stack Spend',
                        val: autopsy.currentAnnualEur,
                        color: '#e57373',
                      },
                      {
                        label: 'Verluna Lean Client Stack (n8n EU)',
                        val: autopsy.leanAnnualEur,
                        color: '#4cc38a',
                      },
                      {
                        label: 'Net Annual Tool Savings',
                        val: autopsy.annualSavingsEur,
                        color: '#f59e2d',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="text-[#a5b5c9]">{row.label}</span>
                          <span className="mono font-semibold" style={{ color: row.color }}>
                            EUR {row.val.toLocaleString('en-US')} / yr
                          </span>
                        </div>
                        <div className="h-3 w-full rounded bg-[#030508] overflow-hidden">
                          <div
                            className="h-full rounded transition-all duration-200"
                            style={{
                              width: `${Math.max(4, Math.round((row.val / maxAnnual) * 100))}%`,
                              backgroundColor: row.color,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="surface-well p-4">
                    <div className="mono text-[10px] text-[#71839a]">FOUNDING S1 PAYBACK</div>
                    <div className="mt-1 mono text-[22px] font-semibold text-[#f59e2d]">
                      {autopsy.paybackMonthsFounding ? `${autopsy.paybackMonthsFounding} mo` : 'N/A'}
                    </div>
                  </div>
                  <div className="surface-well p-4">
                    <div className="mono text-[10px] text-[#71839a]">STANDARD S1 PAYBACK</div>
                    <div className="mt-1 mono text-[22px] font-semibold text-[#4cd4ff]">
                      {autopsy.paybackMonthsStandard ? `${autopsy.paybackMonthsStandard} mo` : 'N/A'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'curve' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div>
                  <span className="block text-[13px] font-medium text-[#edf2f8] mb-2">Hiring Region Benchmark</span>
                  <div className="flex gap-2">
                    {(
                      [
                        ['DACH', 'DACH (135k)'],
                        ['UK', 'UK (120k)'],
                        ['NL_NORDICS', 'NL/Nordic (125k)'],
                      ] as [RegionPreset, string][]
                    ).map(([reg, label]) => (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => patch({ region: reg })}
                        className={`flex-1 rounded-lg border py-2 px-2 mono text-[11.5px] cursor-pointer ${
                          state.region === reg
                            ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                            : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] text-[#a5b5c9]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[13px] mb-2">
                    <label htmlFor="tco-retainer" className="font-medium text-[#edf2f8]">Agency Retainer</label>
                    <span className="mono text-[#4cd4ff] font-semibold">EUR {state.agencyRetainerEur.toLocaleString('en-US')}/mo</span>
                  </div>
                  <input
                    id="tco-retainer"
                    type="range"
                    min={4500}
                    max={12000}
                    step={500}
                    value={state.agencyRetainerEur}
                    onChange={(e) => patch({ agencyRetainerEur: Number(e.target.value) })}
                    className="w-full accent-[#4cd4ff]"
                  />
                </div>

                <div>
                  <span className="block text-[13px] font-medium text-[#edf2f8] mb-2">Verluna Scope Option</span>
                  <select
                    value={state.verlunaMode}
                    onChange={(e) => patch({ verlunaMode: e.target.value as VerlunaPlanMode })}
                    className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 text-[13px] text-[#edf2f8]"
                  >
                    <option value="founding">Founding Cohort Sprint 1 (EUR 3,800)</option>
                    <option value="standard">Standard Sprint 1 (EUR 5,500)</option>
                    <option value="sprint_plus_pass">Sprint 1 + 6-Mo Evolution Pass</option>
                  </select>
                </div>
              </div>

              {/* 12-Month Cumulative Cost Line Chart */}
              <div className="surface-well p-5 sm:p-6">
                <div className="mb-4">
                  <h3 className="text-[18px] font-semibold text-[#edf2f8]">
                    Verluna ships live in Week 4 at {Math.round((1 - m12.verlunaCumEur / m12.ftHireCumEur) * 100)}% lower 12-month cost than a full-time hire
                  </h3>
                  <div className="mono text-[11px] text-[#71839a] mt-1">
                    CUMULATIVE 12-MONTH EUR · {state.region} FULLY LOADED FTE (EUR {(REGION_FTE_ANNUAL_EUR[state.region] / 1000).toFixed(0)}k/YR)
                  </div>
                </div>

                <svg viewBox="0 0 700 250" className="w-full h-auto" role="img" aria-label="12-month cumulative cost curve comparing full-time hire, agency retainer, and Verluna Sprint 1">
                  {/* Dead-zone highlight Months 1-4 */}
                  <rect x="54" y="32" width="142" height="178" fill="rgba(226,236,248,0.035)" />
                  <text x="125" y="48" textAnchor="middle" fill="#71839a" fontFamily="Geist Mono Variable, monospace" fontSize="9.5">
                    75d+ FTE HIRE DEAD-ZONE
                  </text>

                  {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
                    const y = 210 - pct * 175;
                    const valK = Math.round((maxCurve * pct) / 1000);
                    return (
                      <g key={pct}>
                        <line x1="54" y1={y} x2="574" y2={y} stroke="rgba(226,236,248,0.08)" strokeWidth="1" />
                        <text x="46" y={y + 4} textAnchor="end" fill="#71839a" fontFamily="Geist Mono Variable, monospace" fontSize="10">
                          {valK}k
                        </text>
                      </g>
                    );
                  })}

                  {/* FT Hire (Coral Dashed) */}
                  <polyline
                    fill="none"
                    stroke="#e57373"
                    strokeWidth="2.2"
                    strokeDasharray="6 4"
                    points={toPoints((p) => p.ftHireCumEur)}
                  />
                  {/* Agency (Cyan Dotted) */}
                  <polyline
                    fill="none"
                    stroke="#4cd4ff"
                    strokeWidth="2.2"
                    strokeDasharray="2 4"
                    points={toPoints((p) => p.agencyCumEur)}
                  />
                  {/* Verluna (Amber Solid) */}
                  <polyline
                    fill="none"
                    stroke="#f59e2d"
                    strokeWidth="2.8"
                    points={toPoints((p) => p.verlunaCumEur)}
                  />

                  {/* Week 4 LIVE node on Verluna line */}
                  <circle
                    cx="54"
                    cy={(210 - (curve[0].verlunaCumEur / maxCurve) * 175).toFixed(1)}
                    r="5"
                    fill="#4cc38a"
                    stroke="#070a0f"
                    strokeWidth="1.5"
                  />
                  <text
                    x="64"
                    y={(210 - (curve[0].verlunaCumEur / maxCurve) * 175 - 10).toFixed(1)}
                    fill="#4cc38a"
                    fontFamily="Geist Mono Variable, monospace"
                    fontSize="10"
                    fontWeight="600"
                  >
                    WK 4 LIVE
                  </text>

                  {/* Direct Endpoint Labels */}
                  <text x="582" y={(210 - (m12.ftHireCumEur / maxCurve) * 175 + 4).toFixed(1)} fill="#e57373" fontFamily="Geist Mono Variable, monospace" fontSize="11" fontWeight="600">
                    FTE: EUR {Math.round(m12.ftHireCumEur / 1000)}k
                  </text>
                  <text x="582" y={(210 - (m12.agencyCumEur / maxCurve) * 175 + 4).toFixed(1)} fill="#4cd4ff" fontFamily="Geist Mono Variable, monospace" fontSize="11" fontWeight="600">
                    Agency: EUR {Math.round(m12.agencyCumEur / 1000)}k
                  </text>
                  <text x="582" y={(210 - (m12.verlunaCumEur / maxCurve) * 175 + 4).toFixed(1)} fill="#f59e2d" fontFamily="Geist Mono Variable, monospace" fontSize="11" fontWeight="600">
                    Verluna: EUR {Math.round(m12.verlunaCumEur / 1000)}k
                  </text>

                  {[1, 3, 6, 9, 12].map((m) => {
                    const x = 54 + ((m - 1) / 11) * 520;
                    return (
                      <text key={m} x={x} y="232" textAnchor="middle" fill="#71839a" fontFamily="Geist Mono Variable, monospace" fontSize="10">
                        M{m}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Ungated Export Strip */}
          <div className="mt-6 pt-5 border-t border-[rgba(226,236,248,0.09)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-[#a5b5c9]">
              Ungated CFO & Slack sharing (state encoded strictly in URL <code className="text-[#edf2f8]">#hash</code>):
            </span>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={handleDownloadPng} className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                <DownloadSimple size={15} />
                Download PNG Card
              </button>
              <button type="button" onClick={handleCopyHash} className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                {copiedHash ? <Check size={15} className="text-[#4cc38a]" /> : <Copy size={15} />}
                {copiedHash ? 'Copied #hash Link' : 'Copy Anonymous #hash Link'}
              </button>
              <button type="button" onClick={() => window.print()} className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                <Printer size={15} />
                Preview A4 Print Memo
              </button>
            </div>
          </div>
        </div>

        <UnlockDrawer
          toolId="tco"
          title="Email 1-Page CFO Business Case Pack + Editable CSV Model"
          description="Sends your pre-hydrated executive A4 business case link and assumption-footnoted spreadsheet via Brevo EU (mail.verluna.de)."
          submitLabel="Email CFO Business Case Pack"
          meta={{
            annualSavingsEur: autopsy.annualSavingsEur,
            region: state.region,
            verlunaMode: state.verlunaMode,
          }}
        />
      </div>

      {/* Light-Mode @media print Executive CFO Sheet */}
      <div className="print-only print-sheet space-y-4">
        <div className="flex justify-between items-baseline border-b border-[#cbd5e1] pb-3">
          <div>
            <h1 className="text-[20px] font-bold">EU GTM Infrastructure Business Case</h1>
            <p className="print-muted text-[11px]">12-Month Build vs. Hire vs. Agency TCO Autopsy ({state.region})</p>
          </div>
          <div className="mono text-[10px] print-muted">Model framework: verluna.de</div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="print-box">
            <div className="mono text-[9px] print-muted">CURRENT ANNUAL STACK</div>
            <div className="mono text-[16px] font-bold mt-1">EUR {autopsy.currentAnnualEur.toLocaleString('en-US')}</div>
          </div>
          <div className="print-box">
            <div className="mono text-[9px] print-muted">LEAN n8n EU STACK</div>
            <div className="mono text-[16px] font-bold print-positive mt-1">EUR {autopsy.leanAnnualEur.toLocaleString('en-US')}</div>
          </div>
          <div className="print-box">
            <div className="mono text-[9px] print-muted">ANNUAL SAVINGS</div>
            <div className="mono text-[16px] font-bold print-accent mt-1">EUR {autopsy.annualSavingsEur.toLocaleString('en-US')} ({autopsy.savingsPct}%)</div>
          </div>
        </div>

        <div className="print-box">
          <h2 className="font-bold text-[13px] mb-2">12-Month Cumulative Cost Comparison ({state.region})</h2>
          <p>
            Full-Time Senior GTM Hire (incl. recruiter fee + 75d+ dead-zone): <strong>EUR {m12.ftHireCumEur.toLocaleString('en-US')}</strong><br />
            Retainer Agency (EUR {state.agencyRetainerEur.toLocaleString('en-US')}/mo): <strong>EUR {m12.agencyCumEur.toLocaleString('en-US')}</strong><br />
            Verluna Fixed Sprint 1 + Client-Owned Stack (live Week 4): <strong>EUR {m12.verlunaCumEur.toLocaleString('en-US')}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

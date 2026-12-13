import { useState } from 'react';
import {
  Check,
  CheckCircle,
  Copy,
  DownloadSimple,
  Globe,
  LockSimple,
  MagnifyingGlass,
  ShieldCheck,
  WarningCircle,
} from '@phosphor-icons/react';
import { runMockPreflight, type MockPreflightResult } from '../lib/mock-api';
import { decodeRawHeaders, SYNTHETIC_SAMPLE_HEADER } from '../lib/header-decoder';
import { calculateWarmupPlan } from '../lib/warmup-model';
import { exportCardToPng } from '../lib/export-png';
import { UnlockDrawer } from './UnlockDrawer';

type TabId = 'dns' | 'headers' | 'warmup';

interface Props {
  initialDomain?: string;
}

export function PreflightWorkbench({ initialDomain = '' }: Props) {
  const [tab, setTab] = useState<TabId>('dns');

  // Tab 1: DNS Preflight
  const [domainInput, setDomainInput] = useState(initialDomain || 'healthy-saas.co.uk');
  const [customSelector, setCustomSelector] = useState('');
  const [loading, setLoading] = useState(false);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [dnsResult, setDnsResult] = useState<MockPreflightResult | null>(null);
  const [copiedSlack, setCopiedSlack] = useState(false);
  const [registrar, setRegistrar] = useState('Cloudflare');
  const [mailHost, setMailHost] = useState('Google Workspace');

  // Tab 2: Raw Header Decoder
  const [rawHeader, setRawHeader] = useState('');
  const decoded = rawHeader.trim() ? decodeRawHeaders(rawHeader) : null;

  // Tab 3: Warmup Planner
  const defaultLaunch = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 28);
    return d.toISOString().slice(0, 10);
  })();
  const [monthlyProspects, setMonthlyProspects] = useState(1000);
  const [sequenceSteps, setSequenceSteps] = useState<2 | 3 | 4>(3);
  const [targetLaunchIso, setTargetLaunchIso] = useState(defaultLaunch);
  const warmup = calculateWarmupPlan({ monthlyProspects, sequenceSteps, targetLaunchIso });

  async function executePreflight(targetDomain: string, selectorOverride?: string) {
    setDnsError(null);
    setLoading(true);
    try {
      const res = await runMockPreflight(targetDomain, selectorOverride || undefined);
      setDnsResult(res);
    } catch (err) {
      setDnsError(err instanceof Error ? err.message : 'Unable to evaluate domain.');
      setDnsResult(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleExportPng() {
    if (!dnsResult) return;
    await exportCardToPng(
      {
        kicker: 'DOMAIN DELIVERABILITY PREFLIGHT',
        title: dnsResult.domain,
        subtitle: `MX: ${dnsResult.mx.provider} · RFC 7208 SPF & DMARC Diagnostics`,
        badgeText: dnsResult.spf.status === 'fail' ? 'SPF PERMERROR RISK' : 'PREFLIGHT SNAPSHOT',
        badgeTone: dnsResult.spf.status === 'fail' ? 'warn' : 'positive',
        metrics: [
          {
            label: 'SPF LOOKUPS',
            value: `${dnsResult.spf.lookupCount} / 10`,
            tone: dnsResult.spf.status === 'fail' ? 'warn' : 'positive',
          },
          {
            label: 'DMARC POLICY',
            value: dnsResult.dmarc.policy.toUpperCase(),
            tone: dnsResult.dmarc.policy === 'none' ? 'amber' : 'positive',
          },
          {
            label: 'DKIM STATUS',
            value: dnsResult.dkim.status === 'pass' ? 'VERIFIED' : 'CUSTOM',
            tone: dnsResult.dkim.status === 'pass' ? 'positive' : 'cyan',
          },
          {
            label: 'VOID LOOKUPS',
            value: `${dnsResult.spf.voidLookupCount} / 2`,
            tone: dnsResult.spf.voidLookupCount > 1 ? 'amber' : 'neutral',
          },
        ],
        footerLeft: 'Ungated #it-ops diagnostic card',
        footerRight: 'verluna.de/tools/preflight',
      },
      `verluna-preflight-${dnsResult.domain}.png`
    );
  }

  async function handleCopySlack() {
    if (!dnsResult) return;
    const md = [
      `*Domain Deliverability Preflight: ${dnsResult.domain}*`,
      `- SPF (RFC 7208): ${dnsResult.spf.lookupCount}/10 lookups (${dnsResult.spf.status.toUpperCase()}) · ${dnsResult.spf.note}`,
      `- MX Provider: ${dnsResult.mx.provider}`,
      `- DMARC: p=${dnsResult.dmarc.policy} (rua=${dnsResult.dmarc.rua ?? 'missing'})`,
      `- DKIM: ${dnsResult.dkim.selectorFound ?? 'Custom selector not publicly enumerable'}`,
      `Run live check: https://verluna.de/tools/preflight`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSlack(true);
      setTimeout(() => setCopiedSlack(false), 1800);
    } catch {
      setCopiedSlack(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Operational Tab Rail */}
      <div className="flex flex-wrap gap-2 border-b border-[rgba(226,236,248,0.10)] pb-4" role="tablist">
        {(
          [
            ['dns', '01 Live DNS Preflight'],
            ['headers', '02 Raw Header Decoder (0-Byte Local)'],
            ['warmup', '03 Warmup Planner (T-28 Curve)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`rounded-lg border px-4 py-2 mono text-[12.5px] font-medium transition-colors cursor-pointer ${
              tab === id
                ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                : 'border-[rgba(226,236,248,0.12)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Fixed-Height Operational Stage */}
      <div className="surface-cockpit p-6 sm:p-8 min-h-[540px]">
        {tab === 'dns' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executePreflight(domainInput);
              }}
              className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto] md:items-end"
            >
              <div>
                <label htmlFor="preflight-domain" className="block text-[13px] font-medium text-[#edf2f8] mb-1.5">
                  Corporate or Secondary Sending Domain
                </label>
                <div className="relative">
                  <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#71839a]" />
                  <input
                    id="preflight-domain"
                    type="text"
                    value={domainInput}
                    onChange={(e) => setDomainInput(e.target.value)}
                    placeholder="company.co.uk"
                    className="w-full rounded-lg border border-[rgba(226,236,248,0.18)] bg-[#070a0f] pl-10 pr-4 py-2.5 mono text-[14px] text-[#edf2f8] placeholder:text-[#71839a] focus:border-[#f59e2d] focus:outline-none"
                  />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-amber px-5 py-2.5 text-[14px] cursor-pointer">
                <MagnifyingGlass size={16} weight="bold" />
                {loading ? 'Querying DoH...' : 'Run Live Preflight'}
              </button>
            </form>

            {/* Quick Test Presets for UI Review */}
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="mono text-[11px] text-[#71839a]">Prototype presets:</span>
              {(['healthy-saas.co.uk', 'spf-overflow.de', 'custom-dkim.se'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setDomainInput(preset);
                    setCustomSelector('');
                    executePreflight(preset);
                  }}
                  className="rounded-md border border-[rgba(226,236,248,0.12)] bg-[#070a0f] px-2.5 py-1 mono text-[11.5px] text-[#4cd4ff] hover:border-[#4cd4ff] transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            {dnsError && (
              <div className="rounded-xl border border-[rgba(229,115,115,0.4)] bg-[rgba(229,115,115,0.08)] p-4 flex items-center gap-2.5 text-[13.5px] text-[#e57373]" role="alert">
                <WarningCircle size={18} />
                <span>{dnsError}</span>
              </div>
            )}

            {loading && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {['SPF · RFC 7208', 'MX · Mail Provider', 'DMARC · Policy', 'DKIM · Selector'].map((title) => (
                  <div key={title} className="surface-well p-5 animate-pulse space-y-3">
                    <div className="mono text-[11px] text-[#71839a]">{title}</div>
                    <div className="h-6 w-32 rounded bg-[rgba(226,236,248,0.08)]" />
                    <div className="h-4 w-full rounded bg-[rgba(226,236,248,0.05)]" />
                  </div>
                ))}
              </div>
            )}

            {!loading && !dnsResult && !dnsError && (
              <div className="surface-well p-8 text-center space-y-2">
                <p className="text-[15px] font-medium text-[#edf2f8]">
                  Enter a domain or click one of the three presets above to inspect RFC 7208 telemetry.
                </p>
                <p className="text-[13px] text-[#71839a]">
                  Checks multi-chunk TXT joins, 10-DNS-lookup recursion depth, DMARC enforcement, and CNAME-aware DKIM.
                </p>
              </div>
            )}

            {!loading && dnsResult && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* SPF Tile */}
                  <div className="surface-well p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">SPF · RFC 7208</span>
                      <span
                        className={`mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                          dnsResult.spf.status === 'fail'
                            ? 'bg-[rgba(229,115,115,0.14)] text-[#e57373]'
                            : 'bg-[rgba(76,195,138,0.14)] text-[#4cc38a]'
                        }`}
                      >
                        {dnsResult.spf.lookupCount} / 10 LOOKUPS
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#edf2f8] leading-snug">{dnsResult.spf.note}</p>
                    <code className="block rounded-lg bg-[#030508] border border-[rgba(226,236,248,0.08)] p-2.5 text-[11px] text-[#a5b5c9] break-all">
                      {dnsResult.spf.record}
                    </code>
                    <div className="mono text-[11px] text-[#71839a]">
                      Max recursion depth: {dnsResult.spf.maxDepthReached}/5 · Void lookups: {dnsResult.spf.voidLookupCount}/2
                    </div>
                  </div>

                  {/* MX Tile */}
                  <div className="surface-well p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">MX · Provider</span>
                      <span className="mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[rgba(76,212,255,0.14)] text-[#4cd4ff]">
                        {dnsResult.mx.provider}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#edf2f8]">
                      Guides automatic DKIM selector discovery and registrar remediation templates.
                    </p>
                    <div className="rounded-lg bg-[#030508] border border-[rgba(226,236,248,0.08)] p-2.5 mono text-[11px] text-[#a5b5c9] space-y-1">
                      {dnsResult.mx.hosts.map((h) => (
                        <div key={h}>{h}</div>
                      ))}
                    </div>
                  </div>

                  {/* DMARC Tile */}
                  <div className="surface-well p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">DMARC · Policy</span>
                      <span
                        className={`mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                          dnsResult.dmarc.policy === 'none'
                            ? 'bg-[rgba(245,158,45,0.16)] text-[#f59e2d]'
                            : 'bg-[rgba(76,195,138,0.14)] text-[#4cc38a]'
                        }`}
                      >
                        p={dnsResult.dmarc.policy}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#edf2f8]">
                      {dnsResult.dmarc.rua
                        ? `Aggregate reporting active (${dnsResult.dmarc.rua}).`
                        : 'Missing rua= aggregate report address. Failures go unseen.'}
                    </p>
                    <code className="block rounded-lg bg-[#030508] border border-[rgba(226,236,248,0.08)] p-2.5 text-[11px] text-[#a5b5c9] break-all">
                      {dnsResult.dmarc.record}
                    </code>
                  </div>

                  {/* DKIM Tile */}
                  <div className="surface-well p-5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="mono text-[11px] uppercase tracking-[0.12em] text-[#71839a]">DKIM · Selector</span>
                      <span
                        className={`mono text-[11px] font-semibold px-2 py-0.5 rounded ${
                          dnsResult.dkim.status === 'pass'
                            ? 'bg-[rgba(76,195,138,0.14)] text-[#4cc38a]'
                            : 'bg-[rgba(76,212,255,0.14)] text-[#4cd4ff]'
                        }`}
                      >
                        {dnsResult.dkim.status === 'pass' ? 'VERIFIED' : 'CUSTOM SELECTOR'}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#edf2f8] leading-snug">{dnsResult.dkim.note}</p>
                    {dnsResult.dkim.selectorFound && (
                      <code className="block rounded-lg bg-[#030508] border border-[rgba(226,236,248,0.08)] p-2.5 text-[11px] text-[#4cc38a]">
                        {dnsResult.dkim.selectorFound}
                      </code>
                    )}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={customSelector}
                        onChange={(e) => setCustomSelector(e.target.value)}
                        placeholder="Custom selector (e.g. s2026)"
                        aria-label="Custom DKIM selector"
                        className="flex-1 rounded-lg border border-[rgba(226,236,248,0.14)] bg-[#0b0f16] px-2.5 py-1.5 mono text-[12px] text-[#edf2f8] placeholder:text-[#71839a]"
                      />
                      <button
                        type="button"
                        onClick={() => executePreflight(dnsResult.domain, customSelector)}
                        className="btn-ghost px-3 py-1.5 text-[12px] cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                </div>

                {/* Instant Ungated Export Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(226,236,248,0.10)] bg-[#070a0f] px-4 py-3">
                  <span className="text-[13px] text-[#a5b5c9]">
                    Ungated exports ready for <code className="text-[#edf2f8]">#it-ops</code> or Jira:
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    <button type="button" onClick={handleExportPng} className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                      <DownloadSimple size={15} />
                      Download #it-ops PNG
                    </button>
                    <button type="button" onClick={handleCopySlack} className="btn-ghost px-3.5 py-2 text-[13px] cursor-pointer">
                      {copiedSlack ? <Check size={15} className="text-[#4cc38a]" /> : <Copy size={15} />}
                      {copiedSlack ? 'Copied Markdown' : 'Copy Slack / Jira Markdown'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'headers' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-md border border-[rgba(76,195,138,0.4)] bg-[rgba(76,195,138,0.10)] px-3 py-1 mono text-[11px] text-[#4cc38a]">
                <LockSimple size={13} />
                100% IN-BROWSER · VERIFY 0 NETWORK REQUESTS IN DEVTOOLS
              </div>
              <button
                type="button"
                onClick={() => setRawHeader(SYNTHETIC_SAMPLE_HEADER)}
                className="btn-ghost px-3.5 py-1.5 text-[12.5px] cursor-pointer"
              >
                Load Synthetic Sample Header
              </button>
            </div>

            <div>
              <label htmlFor="raw-email-header" className="block text-[13px] font-medium text-[#edf2f8] mb-1.5">
                Paste "Show Original" Email Headers (Gmail or Outlook)
              </label>
              <textarea
                id="raw-email-header"
                rows={6}
                value={rawHeader}
                onChange={(e) => setRawHeader(e.target.value)}
                placeholder="Authentication-Results: mx.google.com; dkim=pass..."
                className="w-full rounded-xl border border-[rgba(226,236,248,0.16)] bg-[#070a0f] p-3.5 mono text-[12px] text-[#edf2f8] placeholder:text-[#71839a] focus:border-[#f59e2d] focus:outline-none"
              />
            </div>

            {decoded && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="surface-well p-4 space-y-1.5">
                  <div className="mono text-[10.5px] uppercase text-[#71839a]">DKIM Algorithm & Selector</div>
                  <div className="mono text-[16px] font-semibold text-[#4cd4ff]">{decoded.dkimAlgorithm}</div>
                  <p className="text-[12.5px] text-[#a5b5c9]">{decoded.dkimAlgorithmNote}</p>
                  {decoded.dkimSelector && (
                    <div className="mono text-[11px] text-[#edf2f8]">
                      s={decoded.dkimSelector} · d={decoded.dkimDomain}
                    </div>
                  )}
                </div>

                <div className="surface-well p-4 space-y-2">
                  <div className="mono text-[10.5px] uppercase text-[#71839a]">Auth-Results & ARC Chain</div>
                  <div className="space-y-1.5 mono text-[12.5px]">
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">SPF</span>
                      <span className={decoded.spfStatus === 'pass' ? 'text-[#4cc38a]' : 'text-[#f59e2d]'}>{decoded.spfStatus.toUpperCase()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">DMARC</span>
                      <span className={decoded.dmarcStatus === 'pass' ? 'text-[#4cc38a]' : 'text-[#f59e2d]'}>{decoded.dmarcStatus.toUpperCase()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">ARC Chain</span>
                      <span className="text-[#edf2f8]">{decoded.arcStatus.toUpperCase()} ({decoded.arcHops} hops)</span>
                    </div>
                  </div>
                </div>

                <div className="surface-well p-4 space-y-2">
                  <div className="mono text-[10.5px] uppercase text-[#71839a]">RFC 8058 & M365 Flags</div>
                  <div className="space-y-1.5 mono text-[12.5px]">
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">1-Click Unsub</span>
                      <span className={decoded.rfc8058OneClick ? 'text-[#4cc38a]' : 'text-[#e57373]'}>
                        {decoded.rfc8058OneClick ? 'PRESENT' : 'MISSING'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">M365 SCL</span>
                      <span className="text-[#edf2f8]">{decoded.m365Scl ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#a5b5c9]">M365 BCL</span>
                      <span className="text-[#edf2f8]">{decoded.m365Bcl ?? 'N/A'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'warmup' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div>
                <div className="flex justify-between text-[13px] mb-2">
                  <label htmlFor="warmup-prospects" className="font-medium text-[#edf2f8]">
                    Net-New Tier-2 Prospects / Mo
                  </label>
                  <span className="mono text-[#f59e2d] font-semibold">{warmup.clampedProspects.toLocaleString('en-US')}</span>
                </div>
                <input
                  id="warmup-prospects"
                  type="range"
                  min={300}
                  max={2000}
                  step={50}
                  value={monthlyProspects}
                  onChange={(e) => setMonthlyProspects(Number(e.target.value))}
                  className="w-full accent-[#f59e2d]"
                />
                <p className="mt-1.5 text-[11.5px] text-[#71839a]">
                  Capped at 2,000/mo to enforce EU role-relevance and domain longevity.
                </p>
              </div>

              <div>
                <span className="block text-[13px] font-medium text-[#edf2f8] mb-2">Sequence Steps</span>
                <div className="flex gap-2">
                  {([2, 3, 4] as const).map((steps) => (
                    <button
                      key={steps}
                      type="button"
                      onClick={() => setSequenceSteps(steps)}
                      className={`flex-1 rounded-lg border py-2 mono text-[13px] cursor-pointer ${
                        sequenceSteps === steps
                          ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                          : 'border-[rgba(226,236,248,0.14)] bg-[#070a0f] text-[#a5b5c9]'
                      }`}
                    >
                      {steps} steps
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="warmup-launch" className="block text-[13px] font-medium text-[#edf2f8] mb-2">
                  Target First-Send Launch Date
                </label>
                <input
                  id="warmup-launch"
                  type="date"
                  value={targetLaunchIso}
                  onChange={(e) => setTargetLaunchIso(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 mono text-[13px] text-[#edf2f8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="surface-well p-4">
                <div className="mono text-[10px] text-[#71839a]">BUY DOMAINS (T-28)</div>
                <div className="mt-1 mono text-[18px] font-semibold text-[#f59e2d]">{warmup.purchaseDomainsDate}</div>
              </div>
              <div className="surface-well p-4">
                <div className="mono text-[10px] text-[#71839a]">START WARMUP (T-21)</div>
                <div className="mt-1 mono text-[18px] font-semibold text-[#4cd4ff]">{warmup.startWarmupDate}</div>
              </div>
              <div className="surface-well p-4">
                <div className="mono text-[10px] text-[#71839a]">INFRA SIZING</div>
                <div className="mt-1 mono text-[18px] font-semibold text-[#edf2f8]">
                  {warmup.secondaryDomainsNeeded}d / {warmup.mailboxesNeeded} inboxes
                </div>
              </div>
              <div className="surface-well p-4">
                <div className="mono text-[10px] text-[#71839a]">CEILING / INBOX</div>
                <div className="mt-1 mono text-[18px] font-semibold text-[#4cc38a]">
                  {warmup.sendsPerInboxPerDay} / day
                </div>
              </div>
            </div>

            {/* Inline SVG 21-Day Warmup Ramp Chart */}
            <div className="surface-well p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-[16px] font-semibold text-[#edf2f8]">
                  21-Day Warmup Ramp reaches {warmup.dailyTouchesTarget} daily touches cleanly
                </h3>
                <span className="mono text-[11px] text-[#71839a]">
                  SENDS / INBOX / DAY · CEILING &lt;= 28
                </span>
              </div>
              <svg viewBox="0 0 680 170" className="w-full h-auto" role="img" aria-label="21-day warmup ramp curve per inbox">
                {[0, 10, 20, 30].map((v) => {
                  const y = 140 - (v / 30) * 115;
                  return (
                    <g key={v}>
                      <line x1="36" y1={y} x2="660" y2={y} stroke="rgba(226,236,248,0.08)" strokeWidth="1" />
                      <text x="28" y={y + 4} textAnchor="end" fill="#71839a" fontFamily="Geist Mono Variable, monospace" fontSize="10">
                        {v}
                      </text>
                    </g>
                  );
                })}
                {warmup.rampCurve.map((pt, idx) => {
                  const barW = 20;
                  const gap = 9;
                  const x = 44 + idx * (barW + gap);
                  const h = (pt.perInbox / 30) * 115;
                  const y = 140 - h;
                  return (
                    <g key={pt.day}>
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        rx="4"
                        fill={pt.day === 21 ? '#4cc38a' : '#f59e2d'}
                        opacity={pt.day === 21 ? 1 : 0.78}
                      />
                      {(pt.day === 1 || pt.day === 7 || pt.day === 14 || pt.day === 21) && (
                        <>
                          <text x={x + barW / 2} y={y - 6} textAnchor="middle" fill="#edf2f8" fontFamily="Geist Mono Variable, monospace" fontSize="10">
                            {pt.perInbox}
                          </text>
                          <text x={x + barW / 2} y="158" textAnchor="middle" fill="#71839a" fontFamily="Geist Mono Variable, monospace" fontSize="10">
                            D{pt.day}
                          </text>
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Shared Transactional Email Gate */}
      <UnlockDrawer
        toolId="preflight"
        title="Send Registrar DNS Fix Ticket + 21-Day .ics Warmup Calendar"
        description="Generates copy-paste SPF/DKIM/DMARC records tailored to your DNS registrar and mail host, plus an .ics milestone calendar aligned to your launch date."
        submitLabel="Email DNS Fix Ticket & .ics"
        meta={{
          domain: dnsResult?.domain ?? domainInput,
          registrar,
          mailHost,
          mailboxesNeeded: warmup.mailboxesNeeded,
        }}
        extraControls={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preflight-registrar" className="block text-[13px] font-medium text-[#edf2f8] mb-1.5">
                DNS Registrar
              </label>
              <select
                id="preflight-registrar"
                value={registrar}
                onChange={(e) => setRegistrar(e.target.value)}
                className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 text-[13.5px] text-[#edf2f8]"
              >
                <option>Cloudflare</option>
                <option>AWS Route53</option>
                <option>Namecheap</option>
                <option>GoDaddy</option>
              </select>
            </div>
            <div>
              <label htmlFor="preflight-mailhost" className="block text-[13px] font-medium text-[#edf2f8] mb-1.5">
                Sending Mail Host
              </label>
              <select
                id="preflight-mailhost"
                value={mailHost}
                onChange={(e) => setMailHost(e.target.value)}
                className="w-full rounded-lg border border-[rgba(226,236,248,0.16)] bg-[#070a0f] px-3 py-2 text-[13.5px] text-[#edf2f8]"
              >
                <option>Google Workspace</option>
                <option>Microsoft 365</option>
              </select>
            </div>
          </div>
        }
      />
    </div>
  );
}

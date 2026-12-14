import { useEffect, useState } from 'react';
import { CheckCircle, EnvelopeSimple, LockSimple, WarningCircle } from '@phosphor-icons/react';
import {
  runMockUnlock,
  type CrmChoice,
  type MarketChoice,
  type MockUnlockResponse,
  type RepsChoice,
} from '../lib/mock-api';
import { trackEvent } from '../lib/telemetry';

interface UnlockDrawerProps {
  toolId: 'preflight' | 'tco';
  title: string;
  description: string;
  submitLabel: string;
  extraControls?: React.ReactNode;
  meta?: Record<string, string | number | boolean>;
}

export function UnlockDrawer({
  toolId,
  title,
  description,
  submitLabel,
  extraControls,
  meta,
}: UnlockDrawerProps) {
  const [crm, setCrm] = useState<CrmChoice>('hubspot');
  const [reps, setReps] = useState<RepsChoice>('2-10');
  const [markets, setMarkets] = useState<MarketChoice>('includes_tier2');
  const [email, setEmail] = useState('');
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MockUnlockResponse | null>(null);

  useEffect(() => {
    trackEvent('unlock_drawer_open', { tool_id: toolId, intent: 'kit_delivery' });
  }, [toolId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await runMockUnlock({
        toolId,
        intent: 'kit_delivery',
        email,
        crm,
        reps,
        markets,
        marketingOptIn,
        meta,
      });
      setResult(res);
      trackEvent('unlock_submit', {
        tool_id: toolId,
        intent: 'kit_delivery',
        crm,
        reps,
        markets,
        icp_tier: res.icpTier,
        marketing_opt_in: marketingOptIn,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="no-print surface-card p-6 sm:p-8 mt-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[rgba(226,236,248,0.09)] pb-5">
        <div>
          <h3 className="text-[20px] font-bold text-[#edf2f8]">{title}</h3>
          <p className="mt-1.5 text-[14px] text-[#a5b5c9] max-w-[60ch]">{description}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(226,236,248,0.14)] bg-[#070a0f] px-2.5 py-1 mono text-[11px] text-[#71839a]">
          <LockSimple size={13} className="text-[#4cc38a]" />
          UI Prototype · Mock Gateway
        </span>
      </div>

      {result ? (
        <div className="mt-6 rounded-xl border border-[rgba(76,195,138,0.35)] bg-[rgba(76,195,138,0.08)] p-5">
          <div className="flex items-start gap-3">
            <CheckCircle size={22} className="text-[#4cc38a] shrink-0 mt-0.5" />
            <div className="space-y-3">
              <div className="text-[15px] font-semibold text-[#edf2f8]">
                Transactional Delivery Simulated ({result.icpTier.replaceAll('_', ' ').toUpperCase()})
              </div>
              <p className="text-[14px] leading-relaxed text-[#a5b5c9]">{result.message}</p>
              <div className="mono text-[11px] text-[#71839a]">
                Firewall state: <span className="text-[#4cd4ff]">{result.notionFirewallState}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {result.nextCta && (
                  <a href={result.nextCta.href} className="btn-amber px-4 py-2 text-[13px]">
                    {result.nextCta.label}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="btn-ghost px-3.5 py-2 text-[13px]"
                >
                  Test another ICP combination
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {extraControls}

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div>
              <span className="block mono text-[11px] uppercase tracking-[0.12em] text-[#71839a] mb-2">
                1. CRM Stack
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['hubspot', 'HubSpot'],
                    ['attio', 'Attio'],
                    ['legacy', 'SFDC / Pipedrive'],
                    ['other', 'Other'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCrm(val)}
                    className={`rounded-lg px-3 py-1.5 text-[13px] border transition-colors ${
                      crm === val
                        ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                        : 'border-[rgba(226,236,248,0.14)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block mono text-[11px] uppercase tracking-[0.12em] text-[#71839a] mb-2">
                2. Active Sales Reps
              </span>
              <div className="flex flex-wrap gap-2">
                {(['0-1', '2-10', '10+'] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setReps(val)}
                    className={`rounded-lg px-3 py-1.5 mono text-[13px] border transition-colors ${
                      reps === val
                        ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                        : 'border-[rgba(226,236,248,0.14)] bg-[#070a0f] text-[#a5b5c9] hover:text-[#edf2f8]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block mono text-[11px] uppercase tracking-[0.12em] text-[#71839a] mb-2">
                3. Target Markets
              </span>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setMarkets('includes_tier2')}
                  className={`text-left rounded-lg px-3 py-1.5 text-[12.5px] border transition-colors ${
                    markets === 'includes_tier2'
                      ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                      : 'border-[rgba(226,236,248,0.14)] bg-[#070a0f] text-[#a5b5c9]'
                  }`}
                >
                  Includes UK / SE / FI / IE / FR / US
                </button>
                <button
                  type="button"
                  onClick={() => setMarkets('tier1_only')}
                  className={`text-left rounded-lg px-3 py-1.5 text-[12.5px] border transition-colors ${
                    markets === 'tier1_only'
                      ? 'border-[#f59e2d] bg-[rgba(245,158,45,0.14)] text-[#edf2f8]'
                      : 'border-[rgba(226,236,248,0.14)] bg-[#070a0f] text-[#a5b5c9]'
                  }`}
                >
                  DACH / NL / DK / NO Only
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <label htmlFor={`unlock-email-${toolId}`} className="block text-[13px] font-medium text-[#edf2f8] mb-1.5">
                Work Email Address
              </label>
              <input
                id={`unlock-email-${toolId}`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="revops@company.co.uk"
                className="w-full rounded-lg border border-[rgba(226,236,248,0.18)] bg-[#070a0f] px-3.5 py-2.5 text-[14px] text-[#edf2f8] placeholder:text-[#71839a] focus:border-[#f59e2d] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-amber px-5 py-2.5 text-[14px] disabled:opacity-60"
            >
              <EnvelopeSimple size={17} />
              {submitting ? 'Simulating...' : submitLabel}
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-[13px] text-[#e57373]" role="alert">
              <WarningCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer text-[13px] text-[#a5b5c9]">
              <input
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[rgba(226,236,248,0.28)] bg-[#070a0f] accent-[#f59e2d]"
              />
              <span>
                Also send me Verluna's monthly EU GTM engineering teardowns (optional; requires separate double opt-in confirmation).
              </span>
            </label>
            <p className="text-[12px] leading-relaxed text-[#71839a] max-w-[78ch]">
              We use your email solely to deliver this requested kit via Brevo EU (mail.verluna.de). Transactional-only records are purged from Cloudflare D1 EU after 30 days and never enter our CRM.{' '}
              <a href="/datenschutz" className="text-[#a5b5c9] underline hover:text-[#edf2f8]">
                Datenschutz
              </a>
            </p>
          </div>
        </form>
      )}
    </section>
  );
}

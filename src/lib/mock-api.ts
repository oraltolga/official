export type CrmChoice = 'hubspot' | 'attio' | 'legacy' | 'other';
export type RepsChoice = '0-1' | '2-10' | '10+';
export type MarketChoice = 'includes_tier2' | 'tier1_only';

export interface MockPreflightResult {
  domain: string;
  checkedAtIso: string;
  spf: {
    status: 'pass' | 'warn' | 'fail';
    lookupCount: number;
    maxDepthReached: number;
    voidLookupCount: number;
    duplicateSpf: boolean;
    record: string;
    note: string;
  };
  mx: {
    status: 'pass' | 'warn' | 'fail';
    provider: 'Google Workspace' | 'Microsoft 365' | 'Proton / Fastmail' | 'Custom SMTP';
    hosts: string[];
  };
  dmarc: {
    status: 'pass' | 'warn' | 'fail';
    policy: 'none' | 'quarantine' | 'reject' | 'missing';
    rua: string | null;
    record: string;
  };
  dkim: {
    status: 'pass' | 'custom_unverified';
    selectorFound: string | null;
    isCnameDelegated: boolean;
    note: string;
  };
}

export interface MockUnlockRequest {
  toolId: 'preflight' | 'tco' | 'sprint_builder';
  intent: 'kit_delivery' | 'sow_request' | 'track1b_waitlist';
  email: string;
  crm: CrmChoice;
  reps: RepsChoice;
  markets: MarketChoice;
  marketingOptIn: boolean;
  meta?: Record<string, string | number | boolean>;
}

export interface MockUnlockResponse {
  ok: true;
  icpTier: 'icp_primary' | 'icp_legacy_crm' | 'anti_icp';
  notionFirewallState: 'enqueued_sow' | 'awaiting_post_doi' | 'd1_transactional_30d_purge';
  message: string;
  nextCta?: { label: string; href: string };
}

const BLOCKED_HOSTS = ['localhost', 'verluna.de'];

export function normalizeDomainClient(raw: string): { ok: true; domain: string } | { ok: false; error: string } {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]
    .replace(/\.$/, '');

  if (!cleaned || !cleaned.includes('.')) {
    return { ok: false, error: 'Enter a valid corporate domain (for example, company.co.uk).' };
  }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(cleaned) || cleaned.startsWith('[')) {
    return { ok: false, error: 'IP literals are blocked. Enter a public domain name.' };
  }
  if (
    BLOCKED_HOSTS.includes(cleaned) ||
    cleaned.endsWith('.workers.dev') ||
    cleaned.endsWith('.pages.dev')
  ) {
    return { ok: false, error: 'This hostname is reserved and cannot be scanned.' };
  }
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(cleaned)) {
    return { ok: false, error: 'Domain contains unsupported characters.' };
  }
  return { ok: true, domain: cleaned };
}

export async function runMockPreflight(
  rawDomain: string,
  customSelector?: string
): Promise<MockPreflightResult> {
  const normalized = normalizeDomainClient(rawDomain);
  if (!normalized.ok) {
    throw new Error(normalized.error);
  }
  await new Promise((r) => setTimeout(r, 520));
  const domain = normalized.domain;

  if (domain.includes('overflow') || domain.endsWith('.de')) {
    return {
      domain,
      checkedAtIso: new Date().toISOString(),
      spf: {
        status: 'fail',
        lookupCount: 12,
        maxDepthReached: 4,
        voidLookupCount: 2,
        duplicateSpf: false,
        record: 'v=spf1 include:_spf.google.com include:spf.protection.outlook.com include:mail.zendesk.com include:servers.mcsv.net include:spf.hubspotemail.net ~all',
        note: 'Exceeds RFC 7208 10-DNS-lookup ceiling (12/10). Receivers evaluate PermError.',
      },
      mx: {
        status: 'pass',
        provider: 'Microsoft 365',
        hosts: [`${domain.replace(/\./g, '-')}.mail.protection.outlook.com`],
      },
      dmarc: {
        status: 'warn',
        policy: 'none',
        rua: null,
        record: 'v=DMARC1; p=none;',
      },
      dkim: customSelector
        ? {
            status: 'pass',
            selectorFound: `${customSelector}._domainkey.${domain}`,
            isCnameDelegated: true,
            note: `Custom selector "${customSelector}" resolved cleanly via CNAME delegation.`,
          }
        : {
            status: 'pass',
            selectorFound: `selector1._domainkey.${domain}`,
            isCnameDelegated: true,
            note: 'Microsoft 365 CNAME-delegated DKIM selector verified.',
          },
    };
  }

  if (domain.includes('custom') || domain.endsWith('.se')) {
    return {
      domain,
      checkedAtIso: new Date().toISOString(),
      spf: {
        status: 'pass',
        lookupCount: 6,
        maxDepthReached: 2,
        voidLookupCount: 0,
        duplicateSpf: false,
        record: 'v=spf1 include:_spf.google.com include:spf.brevo.com ~all',
        note: 'Within RFC 7208 ceiling (6/10 lookups, 0 void lookups).',
      },
      mx: {
        status: 'pass',
        provider: 'Google Workspace',
        hosts: ['aspmx.l.google.com', 'alt1.aspmx.l.google.com'],
      },
      dmarc: {
        status: 'pass',
        policy: 'quarantine',
        rua: `mailto:dmarc@${domain}`,
        record: `v=DMARC1; p=quarantine; pct=100; rua=mailto:dmarc@${domain}`,
      },
      dkim: customSelector
        ? {
            status: 'pass',
            selectorFound: `${customSelector}._domainkey.${domain}`,
            isCnameDelegated: false,
            note: `Custom selector "${customSelector}" verified (2048-bit RSA TXT key).`,
          }
        : {
            status: 'custom_unverified',
            selectorFound: null,
            isCnameDelegated: false,
            note: 'No common selector found. Never graded F: enter your custom DKIM selector below or check Tab 2.',
          },
    };
  }

  return {
    domain,
    checkedAtIso: new Date().toISOString(),
    spf: {
      status: 'pass',
      lookupCount: 5,
      maxDepthReached: 2,
      voidLookupCount: 0,
      duplicateSpf: false,
      record: 'v=spf1 include:_spf.google.com include:spf.hubspotemail.net -all',
      note: 'Healthy RFC 7208 record (5/10 lookups, strict -all policy).',
    },
    mx: {
      status: 'pass',
      provider: 'Google Workspace',
      hosts: ['smtp.google.com'],
    },
    dmarc: {
      status: 'pass',
      policy: 'reject',
      rua: `mailto:dmarc@${domain}`,
      record: `v=DMARC1; p=reject; rua=mailto:dmarc@${domain}`,
    },
    dkim: {
      status: 'pass',
      selectorFound: `${customSelector ?? 'google'}._domainkey.${domain}`,
      isCnameDelegated: false,
      note: 'Active DKIM public key verified cleanly.',
    },
  };
}

export async function runMockUnlock(req: MockUnlockRequest): Promise<MockUnlockResponse> {
  await new Promise((r) => setTimeout(r, 420));

  const isDisposable = /mailinator|guerrillamail|tempmail|10minutemail|yopmail/i.test(req.email);
  if (isDisposable || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.email)) {
    throw new Error('Enter a valid work email address (disposable domains are blocked).');
  }

  const hasReps = req.reps !== '0-1';
  const hasTier2 = req.markets === 'includes_tier2';

  let icpTier: MockUnlockResponse['icpTier'] = 'anti_icp';
  if (hasReps && hasTier2) {
    icpTier = req.crm === 'legacy' ? 'icp_legacy_crm' : 'icp_primary';
  }

  if (req.intent === 'sow_request' && icpTier !== 'anti_icp') {
    return {
      ok: true,
      icpTier,
      notionFirewallState: 'enqueued_sow',
      message:
        'Prototype preview: In production, this enqueues your pre-filled SOW + Art. 28 AVV request into Cloudflare Queues -> Notion CRM and emails confirmation from mail.verluna.de.',
    };
  }

  const firewallState = req.marketingOptIn ? 'awaiting_post_doi' : 'd1_transactional_30d_purge';

  if (icpTier === 'icp_primary') {
    return {
      ok: true,
      icpTier,
      notionFirewallState: firewallState,
      message: req.marketingOptIn
        ? 'Kit queued via Brevo EU (mail.verluna.de). A separate neutral DOI link was sent (requires explicit POST confirmation before Notion CRM sync).'
        : 'Transactional kit queued via Brevo EU (mail.verluna.de). Stored strictly in D1 EU as transactional_only (30-day auto-purge, zero Notion CRM sync).',
      nextCta: {
        label: 'Configure Sprint 1 Scope (2 Q1 Founding Slots)',
        href: '/tools/sprint-builder',
      },
    };
  }

  if (icpTier === 'icp_legacy_crm') {
    return {
      ok: true,
      icpTier,
      notionFirewallState: firewallState,
      message:
        'Kit queued via Brevo EU. Because you selected Salesforce / Pipedrive / Make, Sprint 1 includes the bounded Legacy Stack Surcharge (+EUR 2,000 launch / +EUR 2,500 post-proof, +7d, standard objects only).',
      nextCta: {
        label: 'Preview Legacy-Stack Quote in Sprint Builder',
        href: '/tools/sprint-builder',
      },
    };
  }

  return {
    ok: true,
    icpTier: 'anti_icp',
    notionFirewallState: firewallState,
    message:
      req.markets === 'tier1_only'
        ? 'Kit queued via Brevo EU. Your team sells strictly into Tier-1 opt-in markets (DE/AT/CH/DK/NL/NO), so Sprint 1 outbound is deflected cleanly. Pure Tier-1 Inbound Routing opens in Q2 Track 1B.'
        : 'Kit queued via Brevo EU. Sprint 1 requires 2+ active sales reps closing consistently. Enjoy the free diagnostics while validating PMF.',
  };
}

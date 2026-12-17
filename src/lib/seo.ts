export type SeoPageKind = 'home' | 'pricing' | 'playbooks' | 'results' | 'tool' | 'legal';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface SeoPageOptions {
  title: string;
  description: string;
  pathname: string;
  site?: string;
  ogImage?: string;
  faqs?: SeoFaqItem[];
  extra?: Record<string, unknown>[];
}

export const SITE_URL = 'https://verluna.de';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og/verluna-og-v3-dark.png`;

const ORGANIZATION_REF = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'Verluna',
  url: SITE_URL,
};

const WEBSITE_REF = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
};

const HOME_FAQS: SeoFaqItem[] = [
  {
    question: 'How much does Verluna EU Signal Engine cost?',
    answer:
      'EU Signal Engine is a fixed-fee 28-day build priced at EUR 3,800 Netto for the Q1 Founding Cohort (or EUR 5,500 Netto Standard NDA), paid 50% upfront and 50% Net-7 on handover. Ongoing client-owned infrastructure costs approximately EUR 250 to 450 per month.',
  },
  {
    question: 'Does Verluna run cold email blasts in Germany, Austria, or Switzerland?',
    answer:
      'No. Verluna enforces a fail-closed 2-Tier European Legal Matrix. Strict Tier-1 opt-in countries (DE, AT, CH, NL, DK, NO) are routed to warm, inbound, and opt-in workflows under German UWG section 7, while Tier-2 markets (UK, SE, FI, IE, FR, US) support verified direct B2B outreach.',
  },
];

const PRICING_FAQS: SeoFaqItem[] = [
  {
    question: "How does Verluna's 50/50 milestone payment work?",
    answer:
      'Clients pay 50% at kickoff (T-7) and the remaining 50% Net-7 only after all 5 objective acceptance criteria pass, including 0 duplicates on a 500-row burst test, fail-closed EU Tier-1 compliance gating, verified SPF/DKIM/DMARC, and full account ownership handover.',
  },
  {
    question: 'What ongoing monthly fees do clients pay after handover?',
    answer:
      'Zero mandatory retainer to Verluna. Clients pay direct infrastructure bills straight to their own n8n Cloud EU, data APIs, and mailbox hosts (typically EUR 250 to 450/month for EU Signal Engine). Optional Reliability Pass care (EUR 1,200/month) is pitched only at Day 30.',
  },
];

const PLAYBOOK_FAQS: SeoFaqItem[] = [
  {
    question: 'Is cold B2B email legal in Germany, Austria, and Switzerland?',
    answer:
      'In Germany (UWG section 7), Austria (TKG 2021), and Switzerland (UWG), unsolicited B2B cold email generally requires prior express consent (opt-in). Verluna classifies DE, AT, CH, NL, DK, and NO as Tier-1 Strict Opt-In markets and routes them fail-closed to warm, inbound, event, and double opt-in workflows.',
  },
  {
    question: 'Which European countries allow verified B2B cold outreach?',
    answer:
      'Tier-2 markets including the United Kingdom (PECR), Sweden, Finland, Ireland, and France (CNIL B2B guidance) generally permit relevant, role-matched B2B outreach when accompanied by clear opt-out mechanisms and accurate sender identification.',
  },
];

/**
 * Normalizes any pathname or URL onto the canonical apex host https://verluna.de,
 * stripping query strings, hashes, and trailing slashes (except root '/').
 */
export function buildCanonicalUrl(pathname: string, _site?: string): string {
  const raw = (pathname || '/').trim();
  const normalizedInput =
    raw.startsWith('http://') || raw.startsWith('https://')
      ? raw
      : raw.startsWith('/')
        ? raw
        : `/${raw}`;

  const parsed = new URL(normalizedInput, SITE_URL);
  const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
  return `${SITE_URL}${cleanPath}`;
}

function buildFaqPageNode(faqs: SeoFaqItem[]): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

function buildTechArticleNode(
  opts: SeoPageOptions,
  canonicalUrl: string,
): Record<string, unknown> {
  return {
    '@type': 'TechArticle',
    headline: opts.title,
    description: opts.description,
    author: { '@type': 'Person', name: 'Tolga Oral' },
    publisher: ORGANIZATION_REF,
    mainEntityOfPage: canonicalUrl,
  };
}

/**
 * Builds page-specific Schema.org JSON-LD graph nodes for Verluna marketing,
 * tool, playbook, pricing, results, and legal pages.
 */
export function buildPageJsonLd(
  kind: SeoPageKind,
  opts: SeoPageOptions,
): Record<string, unknown>[] {
  const canonicalUrl = buildCanonicalUrl(opts.pathname, opts.site);
  const nodes: Record<string, unknown>[] = [];

  switch (kind) {
    case 'home': {
      nodes.push(
        {
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: 'Verluna',
          url: SITE_URL,
          logo: `${SITE_URL}/favicon.svg`,
          description:
            'Fixed-fee European B2B GTM infrastructure built directly inside your HubSpot, Attio, or Salesforce in 28 days. Engineered in Berlin, Germany around German UWG section 7 and EU GDPR.',
          founder: { '@type': 'Person', name: 'Tolga Oral' },
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Voltairestrasse 11',
            postalCode: '10179',
            addressLocality: 'Berlin',
            addressCountry: 'DE',
          },
          contactPoint: {
            '@type': 'ContactPoint',
            email: 'legal@verluna.de',
            contactType: 'sales',
          },
        },
        {
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          name: 'Verluna',
          url: SITE_URL,
          inLanguage: 'en',
          publisher: ORGANIZATION_REF,
        },
        buildFaqPageNode(opts.faqs ?? HOME_FAQS),
      );
      break;
    }

    case 'tool': {
      nodes.push({
        '@type': 'SoftwareApplication',
        name: opts.title,
        description: opts.description,
        url: canonicalUrl,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
        },
        provider: ORGANIZATION_REF,
      });
      break;
    }

    case 'pricing': {
      nodes.push(
        {
          '@type': 'Service',
          name: 'EU Signal Engine',
          serviceType: 'Fixed-Fee B2B GTM Engineering',
          description:
            'Fixed-fee 28-day entry build with automated signal intake, fail-closed 2-Tier EU legal gating, isolated sending domain warmup, and zero-duplicate CRM sync.',
          url: `${SITE_URL}/tools/scope-builder#tier=signal_engine`,
          provider: ORGANIZATION_REF,
          offers: [
            {
              '@type': 'Offer',
              name: 'Q1 Founding Cohort',
              price: '3800',
              priceCurrency: 'EUR',
              url: `${SITE_URL}/tools/scope-builder#tier=signal_engine`,
            },
            {
              '@type': 'Offer',
              name: 'Standard NDA',
              price: '5500',
              priceCurrency: 'EUR',
              url: `${SITE_URL}/tools/scope-builder#tier=signal_engine`,
            },
          ],
        },
        {
          '@type': 'Service',
          name: 'Full GTM System',
          serviceType: 'Fixed-Fee Multi-Signal RevOps Engineering',
          description:
            'Fixed-fee 42-day expansion featuring multi-signal orchestration, RevOps lifecycle routing, Slack SLA alerts, and multi-channel CRM attribution.',
          url: `${SITE_URL}/tools/scope-builder#tier=full_gtm`,
          provider: ORGANIZATION_REF,
          offers: {
            '@type': 'Offer',
            name: 'Fixed-Fee Build',
            price: '11500',
            priceCurrency: 'EUR',
            url: `${SITE_URL}/tools/scope-builder#tier=full_gtm`,
          },
        },
        {
          '@type': 'Service',
          name: 'Bespoke GTM Cockpit',
          serviceType: 'Custom GTM Operator UI Engineering',
          description:
            'Fixed-fee 56-day custom operator UI delivered in a clean-room private repository transferred 100% to the client.',
          url: `${SITE_URL}/tools/scope-builder#tier=bespoke_cockpit`,
          provider: ORGANIZATION_REF,
          offers: {
            '@type': 'Offer',
            name: 'Fixed-Fee Build (Starting)',
            price: '14500',
            priceCurrency: 'EUR',
            url: `${SITE_URL}/tools/scope-builder#tier=bespoke_cockpit`,
          },
        },
        buildFaqPageNode(opts.faqs ?? PRICING_FAQS),
      );
      break;
    }

    case 'playbooks': {
      nodes.push(
        buildTechArticleNode(opts, canonicalUrl),
        buildFaqPageNode(opts.faqs ?? PLAYBOOK_FAQS),
      );
      break;
    }

    case 'results': {
      nodes.push(buildTechArticleNode(opts, canonicalUrl));
      break;
    }

    case 'legal': {
      nodes.push({
        '@type': 'WebPage',
        name: opts.title,
        description: opts.description,
        url: canonicalUrl,
        isPartOf: WEBSITE_REF,
        about: ORGANIZATION_REF,
      });
      break;
    }
  }

  if (opts.extra && opts.extra.length > 0) {
    nodes.push(...opts.extra);
  }

  return nodes;
}

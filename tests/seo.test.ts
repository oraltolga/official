import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCanonicalUrl, buildPageJsonLd, DEFAULT_OG_IMAGE, type SeoPageKind } from '../src/lib/seo';

const root = resolve(import.meta.dirname, '..');

describe('SEO/GEO Metadata Helpers & MarketingHead', () => {
  it('normalizes canonical URLs to https://verluna.de and strips trailing slashes except root', () => {
    expect(buildCanonicalUrl('/tools/preflight/')).toBe('https://verluna.de/tools/preflight');
    expect(buildCanonicalUrl('/')).toBe('https://verluna.de/');
    expect(buildCanonicalUrl('')).toBe('https://verluna.de/');
    expect(buildCanonicalUrl('pricing/', 'https://www.verluna.de')).toBe('https://verluna.de/pricing');
    expect(buildCanonicalUrl('https://www.verluna.de/playbooks/')).toBe('https://verluna.de/playbooks');
  });

  it('builds Organization and WebSite JSON-LD for home', () => {
    const graph = buildPageJsonLd('home', {
      title: 'Verluna | Safe European Outbound, Owned by You in 28 Days',
      description: 'Fixed-fee European B2B GTM infrastructure built in Berlin.',
      pathname: '/',
    });

    const org = graph.find((node) => node['@type'] === 'Organization') as
      | Record<string, unknown>
      | undefined;
    const website = graph.find((node) => node['@type'] === 'WebSite') as
      | Record<string, unknown>
      | undefined;

    expect(org).toBeDefined();
    expect(org?.url).toBe('https://verluna.de');
    expect((org?.address as Record<string, unknown>)?.addressLocality).toBe('Berlin');
    expect(website).toBeDefined();
    expect(website?.url).toBe('https://verluna.de');
  });

  it('builds SoftwareApplication JSON-LD for tool pages with zero-cost BusinessApplication offer', () => {
    const graph = buildPageJsonLd('tool', {
      title: 'Company Inbox Health Check',
      description: 'Live DNS-over-HTTPS SPF, DMARC, DKIM, and MX audit.',
      pathname: '/tools/preflight',
    });

    const app = graph.find((node) => node['@type'] === 'SoftwareApplication') as
      | Record<string, unknown>
      | undefined;

    expect(app).toBeDefined();
    expect(app?.name).toBe('Company Inbox Health Check');
    expect(app?.applicationCategory).toBe('BusinessApplication');
    expect((app?.offers as Record<string, unknown>)?.price).toBe('0');
    expect((app?.offers as Record<string, unknown>)?.priceCurrency).toBe('EUR');
  });

  it('builds Service JSON-LD entries for EU Signal Engine and Full GTM System on pricing', () => {
    const graph = buildPageJsonLd('pricing', {
      title: 'Pricing & Commercial Terms | Verluna',
      description: 'Transparent fixed-fee European B2B GTM builds.',
      pathname: '/pricing',
    });

    const services = graph.filter((node) => node['@type'] === 'Service');
    const signalEngine = services.find((s) => s.name === 'EU Signal Engine');
    const fullGtm = services.find((s) => s.name === 'Full GTM System');

    expect(signalEngine).toBeDefined();
    expect(JSON.stringify(signalEngine)).toContain('3800');
    expect(JSON.stringify(signalEngine)).toContain('5500');

    expect(fullGtm).toBeDefined();
    expect(JSON.stringify(fullGtm)).toContain('11500');
  });

  it('never includes em-dash (U+2014) in any generated JSON-LD across all page kinds', () => {
    const kinds: SeoPageKind[] = ['home', 'pricing', 'playbooks', 'results', 'tool', 'legal'];
    for (const kind of kinds) {
      const graph = buildPageJsonLd(kind, {
        title: `Verluna ${kind}`,
        description: `Description for ${kind}`,
        pathname: `/${kind}`,
      });
      const serialized = JSON.stringify(graph);
      expect(serialized).not.toContain('\u2014');
    }
  });

  it('ships MarketingHead.astro with self-hosted fonts, canonical, OG/Twitter, llms.txt, and JSON-LD', () => {
    const headPath = resolve(root, 'src/components/MarketingHead.astro');
    expect(existsSync(headPath)).toBe(true);

    const source = readFileSync(headPath, 'utf-8');
    expect(DEFAULT_OG_IMAGE).toBe('https://verluna.de/og/verluna-og-v3-dark.png');
    expect(source).toContain("import '../styles/fonts.css'");
    expect(source).toContain('rel="canonical"');
    expect(source).toContain('og:image');
    expect(source).toContain('DEFAULT_OG_IMAGE');
    expect(source).toContain('twitter:card');
    expect(source).toContain('href="/llms.txt"');
    expect(source).toContain('PUBLIC_GSC_VERIFICATION');
    expect(source).toContain('PUBLIC_BING_VERIFICATION');
    expect(source).toContain('application/ld+json');
    expect(source).not.toContain('\u2014');
  });

  it('ships public/og/verluna-og-v3-dark.png as a valid 1200x630 PNG', () => {
    const ogPath = resolve(root, 'public/og/verluna-og-v3-dark.png');
    expect(existsSync(ogPath)).toBe(true);

    const buf = readFileSync(ogPath);
    expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    expect(width).toBe(1200);
    expect(height).toBe(630);
  });
});

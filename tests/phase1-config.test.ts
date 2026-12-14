import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');

describe('Phase 1: Canonical Config, Redirects, Sitemap & Self-Hosted Fonts', () => {
  it('configures public/robots.txt for https://verluna.de with search and AI search crawlers', () => {
    const robots = readFileSync(resolve(root, 'public/robots.txt'), 'utf-8');

    expect(robots).toContain('Sitemap: https://verluna.de/sitemap-index.xml');
    expect(robots).not.toContain('verluna.com');

    for (const bot of ['OAI-SearchBot', 'ClaudeBot', 'PerplexityBot', 'Googlebot', 'Bingbot']) {
      expect(robots).toMatch(new RegExp(`User-agent:\\s*${bot}\\s*\\nAllow:\\s*/`, 'm'));
    }

    expect(robots).toMatch(/Disallow:\s*\/api\//);
    expect(robots).toMatch(/Disallow:\s*\/confirm/);
  });

  it('configures permanent 308 redirects in vercel.json for /proof and /scorecard', () => {
    const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf-8')) as {
      redirects?: Array<{ source: string; destination: string; permanent: boolean }>;
    };

    expect(Array.isArray(vercel.redirects)).toBe(true);
    expect(vercel.redirects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: '/proof',
          destination: '/results',
          permanent: true,
        }),
        expect.objectContaining({
          source: '/scorecard',
          destination: '/tools/scope-builder',
          permanent: true,
        }),
      ]),
    );
  });

  it('removes static public/sitemap.xml and legacy redirect Astro pages', () => {
    expect(existsSync(resolve(root, 'public/sitemap.xml'))).toBe(false);
    expect(existsSync(resolve(root, 'src/pages/proof.astro'))).toBe(false);
    expect(existsSync(resolve(root, 'src/pages/scorecard.astro'))).toBe(false);
  });

  it('configures @astrojs/sitemap in astro.config.mjs excluding /confirm and /chaos', () => {
    const config = readFileSync(resolve(root, 'astro.config.mjs'), 'utf-8');

    expect(config).toContain("site: 'https://verluna.de'");
    expect(config).toContain('@astrojs/sitemap');
    expect(config).toContain('/confirm');
    expect(config).toContain('/chaos');
  });

  it('defines self-hosted IBM Plex Sans and IBM Plex Mono weights in src/styles/fonts.css', () => {
    const fontsPath = resolve(root, 'src/styles/fonts.css');
    expect(existsSync(fontsPath)).toBe(true);

    const fonts = readFileSync(fontsPath, 'utf-8');
    for (const weight of [400, 500, 600, 700]) {
      expect(fonts).toContain(`@fontsource/ibm-plex-sans/${weight}.css`);
    }
    for (const weight of [400, 500, 600]) {
      expect(fonts).toContain(`@fontsource/ibm-plex-mono/${weight}.css`);
    }
  });
});

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const pagesDir = resolve(root, 'src/pages');

function collectAstroFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = resolve(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectAstroFiles(fullPath));
    } else if (entry.endsWith('.astro')) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

const ACTIVE_V3_PAGES = [
  'index.astro',
  'pricing.astro',
  'playbooks.astro',
  'results.astro',
  'survive-eu.astro',
  'tools/preflight.astro',
  'tools/tco.astro',
  'tools/scope-builder.astro',
  'impressum.astro',
  'datenschutz.astro',
  'confirm.astro',
];

describe('Pages Hygiene: MarketingHead, Self-Hosted Fonts, Noindex & Datenschutz', () => {
  const allAstroFiles = collectAstroFiles(pagesDir);

  it('finds all 12 expected Astro pages under src/pages/', () => {
    const relPaths = allAstroFiles.map((filePath) => relative(pagesDir, filePath).replace(/\\/g, '/'));
    for (const page of [...ACTIVE_V3_PAGES, 'chaos.astro']) {
      expect(relPaths).toContain(page);
    }
  });

  it('has zero occurrences of fonts.googleapis.com or fonts.gstatic.com anywhere in src/pages/', () => {
    for (const filePath of allAstroFiles) {
      const content = readFileSync(filePath, 'utf-8');
      const rel = relative(pagesDir, filePath);
      expect(content, `${rel} still references fonts.googleapis.com`).not.toContain('fonts.googleapis.com');
      expect(content, `${rel} still references fonts.gstatic.com`).not.toContain('fonts.gstatic.com');
    }
  });

  it('has zero occurrences of em-dash (U+2014) anywhere in src/pages/', () => {
    for (const filePath of allAstroFiles) {
      const content = readFileSync(filePath, 'utf-8');
      const rel = relative(pagesDir, filePath);
      expect(content, `${rel} contains U+2014 em-dash`).not.toContain('\u2014');
    }
  });

  it('imports and renders <MarketingHead across all 11 active v3 pages without duplicate head tags', () => {
    for (const relPath of ACTIVE_V3_PAGES) {
      const content = readFileSync(resolve(pagesDir, relPath), 'utf-8');
      expect(content, `${relPath} missing MarketingHead import`).toMatch(
        /import\s+MarketingHead\s+from\s+['"](?:\.\.\/)+components\/MarketingHead\.astro['"]/,
      );
      expect(content, `${relPath} missing <MarketingHead`).toContain('<MarketingHead');
      expect(content, `${relPath} still has inline <title>`).not.toMatch(/<title>/i);
      expect(content, `${relPath} still has inline meta description`).not.toMatch(/<meta\s+name=["']description["']/i);
      expect(content, `${relPath} still has inline favicon link`).not.toMatch(/<link\s+rel=["']icon["']/i);
      expect(content, `${relPath} still has duplicate inline JSON-LD`).not.toContain('application/ld+json');
    }
  });

  it('marks confirm.astro and chaos.astro with noindex={true}', () => {
    const confirm = readFileSync(resolve(pagesDir, 'confirm.astro'), 'utf-8');
    const chaos = readFileSync(resolve(pagesDir, 'chaos.astro'), 'utf-8');

    expect(confirm).toMatch(/noindex=\{true\}/);
    expect(confirm).not.toMatch(/<meta\s+name=["']robots["']/i);
    expect(chaos).toMatch(/noindex=\{true\}/);
  });

  it('documents Vercel (EU fra1) and cookieless first-party telemetry on api.verluna.de in datenschutz.astro', () => {
    const datenschutz = readFileSync(resolve(pagesDir, 'datenschutz.astro'), 'utf-8');

    expect(datenschutz).toContain('Vercel');
    expect(datenschutz).toContain('fra1');
    expect(datenschutz).toContain('api.verluna.de');
    expect(datenschutz).toContain('Cloudflare Workers');
    expect(datenschutz).toContain('D1');
    expect(datenschutz).toContain('localStorage');
    expect(datenschutz).toContain('sessionStorage');
    expect(datenschutz).toMatch(/Cookies/i);
    expect(datenschutz).toMatch(/Salt/i);
    expect(datenschutz).toMatch(/IP-Adressen/i);
    expect(datenschutz).toContain('Art. 6 Abs. 1 lit. f DSGVO');
  });
});

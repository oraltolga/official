# Verluna.de Performance Marketing, Telemetry, SEO/GEO & Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 100% cookieless, German/EU-compliant first-party performance marketing stack for `verluna.de` covering legal/SEO/GEO hygiene, custom event & non-JS AI/search crawler telemetry into Cloudflare D1 EU, and a Marketing & Growth dashboard in `studio.verluna.de` with Google Search Console, Bing Webmaster, and weekly Telegram reporting.

**Architecture:** `verluna.de` (Astro 5 static site on Vercel `fra1`) ships a drop-in `<MarketingHead.astro />` partial (self-hosted fonts, canonical/OG/JSON-LD, <=2 KB zero-storage `verlunaTrack()` client) plus Vercel Edge Middleware (`middleware.ts`) that beacons non-JS search/AI crawler hits to `api.verluna.de`. `verluna-relay` (Cloudflare Workers + EU D1) ingests events and crawls using a daily random D1 salt (`mkt_daily_salt`, deleted at midnight UTC), syncs GSC/Bing daily via cron, and exposes `GET /api/marketing/summary` to a new Marketing tab inside `studio.verluna.de`.

**Tech Stack:** Astro 5.7, React 19, TypeScript 5.8, Vitest, `@astrojs/sitemap`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`, Vercel Routing Middleware, Cloudflare Workers, Cloudflare D1 (SQLite EU), Vite (`mini-app`).

**Spec:** `/Users/llrd/Verluna/docs/superpowers/specs/2026-12-14-performance-marketing-telemetry-design.md`

---

## Global Constraints

- **Zero browser storage in Phases 1-3:** No cookies, no `localStorage`, and no `sessionStorage` for analytics or UTMs (German TDDDG § 25 / DSK compliance).
- **Zero PII in analytics tables:** Never store raw IPs, emails, names, or scanned target domains in `mkt_events` or `mkt_crawlers`; strip accidental email/PII patterns from `props_json` server-side.
- **Canonical host:** `https://verluna.de` (apex). All canonicals, sitemaps, `robots.txt`, JSON-LD, `llms.txt`, and CORS origins use `https://verluna.de`.
- **Self-hosted fonts only:** Zero external `fonts.googleapis.com` or `fonts.gstatic.com` links on any page.
- **Bundle & latency budgets:** Client telemetry script <= 2 KB gzipped; Vercel Edge Middleware uses `waitUntil()` and adds zero blocking latency.
- **Copy hygiene:** Zero em-dashes (U+2014) in any generated copy, comments, UI labels, or docs.
- **Repos:** Frontend tasks run in `/Users/llrd/Verluna` (`npm test`, `npm run check`, `npm run build`); backend/dashboard tasks run in `/Users/llrd/verluna-relay` (`npm test`, `npm run build`).

## Review Focus

1. **Accidental PII leakage in custom event props:** A caller passes `{ email: "cfo@acme.de", domain: "acme.de" }` into `verlunaTrack()`. Server-side sanitizer must strip email-like values and drop disallowed keys before writing to `mkt_events` (pinned in Task 5).
2. **Midnight UTC salt rollover race condition:** A telemetry request arrives at `00:00:01 UTC` before the midnight cron runs, or two edge isolates initialize today's salt simultaneously. `getOrCreateDailySalt()` must use `INSERT OR IGNORE` + re-read so both isolates converge on the same salt (pinned in Task 5).
3. **Oversized or abusive telemetry payloads:** A scraper POSTs 100 KB JSON or an unknown `event_name` to `/api/public/telemetry`. Endpoint must reject payloads > 4 KB, enforce the event allowlist, and rate-limit per `session_hash` with HTTP 429 (pinned in Task 5).
4. **Crawler middleware on static assets and missing secret:** Requests to `/images/*`, `/_astro/*`, or `/logos/*` must bypass middleware completely, and if `VERLUNA_CRAWL_SECRET` is unset in dev/preview, middleware must fail open without throwing (pinned in Task 7).
5. **Unconfigured GSC / Bing credentials in Phase 3:** When `GSC_SERVICE_ACCOUNT_JSON` or `BING_API_KEY` are absent in Worker secrets, the daily cron must no-op cleanly (never throw/crash other crons) and `GET /api/marketing/summary` must return `searchStatus: { gscConnected: false, bingConnected: false }` so the Studio UI renders a clean setup state (pinned in Task 8 & Task 9).

---

## File Structure Map

### Phase 1: Legal, SEO & GEO Hygiene (`/Users/llrd/Verluna`)
- Modify: `package.json`, `astro.config.mjs`, `vercel.json`
- Create: `src/styles/fonts.css` (imports `@fontsource/ibm-plex-sans` & `@fontsource/ibm-plex-mono`)
- Create: `src/lib/seo.ts` (typed per-page metadata + JSON-LD builders for `Organization`, `WebSite`, `Service`, `SoftwareApplication`, `FAQPage`)
- Create: `src/components/MarketingHead.astro` (drop-in `<head>` partial: fonts, canonical, OG/Twitter, `llms.txt` link, optional GSC/Bing meta verification, JSON-LD, telemetry hook slot)
- Create: `public/og/verluna-og.png` (1200x630 default social share card)
- Modify: `public/robots.txt`, remove static `public/sitemap.xml` (replaced by `@astrojs/sitemap`)
- Modify: 11 active v3 pages in `src/pages/` (swap Google Fonts + `<head>` meta for `<MarketingHead />`), remove/retire meta-refresh stubs (`src/pages/proof.astro`, `src/pages/scorecard.astro` -> HTTP 308 in `vercel.json`), mark `src/pages/chaos.astro` `noindex`
- Modify: `src/pages/datenschutz.astro` (disclose Vercel EU `fra1` DPA + cookieless first-party telemetry on `api.verluna.de` D1 EU)
- Test: `tests/seo.test.ts`

### Phase 2: Cookieless Telemetry, Custom Events & Edge Crawler Logging (`/Users/llrd/verluna-relay` + `/Users/llrd/Verluna`)
- Create (`verluna-relay`): `migrations/0013_marketing_telemetry.sql`
- Create (`verluna-relay`): `src/marketing.ts` (salt lifecycle, PII sanitizer, event allowlist, rate limiter, `ingestTelemetryEvent`, `ingestCrawlerHit`, `runDailyMarketingMaintenance`)
- Modify (`verluna-relay`): `src/index.ts`, `wrangler.jsonc` (add `POST /api/public/telemetry`, `POST /api/public/crawl`, `0 0 * * *` cron trigger)
- Test (`verluna-relay`): `tests/marketing.test.ts`
- Create (`Verluna`): `src/lib/telemetry.ts` (<=2 KB cookieless client + `window.verlunaTrack` + pluggable adapter list + auto `page_view` / `cta_click` / `outbound_click` / `scroll_50` / `scroll_90`)
- Create (`Verluna`): `src/lib/crawler-classify.ts` (bot regex classifier + static route manifest matcher)
- Create (`Verluna`): `middleware.ts` (Vercel Routing Middleware calling `POST /api/public/crawl` via `waitUntil`)
- Modify (`Verluna`): `src/components/MarketingHead.astro` (load telemetry script), plus custom `verlunaTrack()` calls in `src/pages/survive-eu.astro`, `src/pages/tools/preflight.astro`, `src/pages/tools/tco.astro`, `src/pages/tools/scope-builder.astro`, `src/components/UnlockDrawer.tsx`, `src/pages/confirm.astro`, `src/pages/index.astro`, `src/pages/pricing.astro`
- Test (`Verluna`): `tests/telemetry.test.ts`, `tests/crawler-classify.test.ts`

### Phase 3: Studio Marketing Dashboard, GSC/Bing Sync & Weekly Digest (`/Users/llrd/verluna-relay`)
- Create (`verluna-relay`): `src/searchConsole.ts` (GSC JWT OAuth + Bing Webmaster API client + D1 upsert + graceful no-op when unconfigured)
- Modify (`verluna-relay`): `src/marketing.ts` (`getMarketingSummary(db, rangeDays)` with server-side first-touch `session_hash` UTM attribution, lab funnels, crawler matrix, search queries; `buildWeeklyMarketingDigest(db)`)
- Modify (`verluna-relay`): `src/index.ts` (add authenticated `GET /api/marketing/summary`, wire GSC/Bing sync into `0 8 * * *` cron and Telegram digest into `30 7 * * MON` cron)
- Create (`verluna-relay`): `mini-app/src/MarketingView.tsx` (4-panel Marketing & Growth dashboard)
- Modify (`verluna-relay`): `mini-app/src/api.ts`, `mini-app/src/App.tsx` (add `"marketing"` tab + `fetchMarketingSummary`)
- Test (`verluna-relay`): `tests/searchConsole.test.ts`, extend `tests/marketing.test.ts`

---

## Phase 1: Legal, SEO & GEO Foundation (`/Users/llrd/Verluna`)

### Task 1: Canonical Config, Redirects, Sitemap & Self-Hosted Fonts

**Files:**
- Modify: `/Users/llrd/Verluna/package.json`
- Modify: `/Users/llrd/Verluna/astro.config.mjs`
- Modify: `/Users/llrd/Verluna/vercel.json`
- Create: `/Users/llrd/Verluna/src/styles/fonts.css`
- Modify: `/Users/llrd/Verluna/public/robots.txt`
- Delete: `/Users/llrd/Verluna/public/sitemap.xml`, `/Users/llrd/Verluna/src/pages/proof.astro`, `/Users/llrd/Verluna/src/pages/scorecard.astro`
- Test: `/Users/llrd/Verluna/tests/phase1-config.test.ts`

**Interfaces:**
- Produces: `@astrojs/sitemap` generating `/sitemap-index.xml`, self-hosted `IBM Plex Sans` (400/500/600/700) and `IBM Plex Mono` (400/500/600) via `src/styles/fonts.css`, permanent `308` redirects in `vercel.json` for `/proof -> /results` and `/scorecard -> /tools/scope-builder`.

- [ ] **Step 1: Install packages**
  Run in `/Users/llrd/Verluna`:
  `npm install @astrojs/sitemap @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono`

- [ ] **Step 2: Write the failing test `tests/phase1-config.test.ts`**
  Assert:
  - `public/robots.txt` contains `https://verluna.de/sitemap-index.xml`, does NOT contain `verluna.com`, allows `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Googlebot`, `Bingbot`, and disallows `/api/` and `/confirm`.
  - `vercel.json` has `redirects` with `permanent: true` for `/proof` -> `/results` and `/scorecard` -> `/tools/scope-builder`.
  - `public/sitemap.xml` does not exist (replaced by `@astrojs/sitemap`).

- [ ] **Step 3: Run test to verify it fails**
  Run: `npx vitest run tests/phase1-config.test.ts`
  Expected: FAIL (`robots.txt` still contains `verluna.com`, `vercel.json` lacks redirects).

- [ ] **Step 4: Implement config, fonts, robots.txt, and redirects**
  - Update `astro.config.mjs`: add `sitemap({ filter: (page) => !page.endsWith('/confirm/') && !page.endsWith('/chaos/') && !page.endsWith('/confirm') && !page.endsWith('/chaos') })` to `integrations`, keeping `site: 'https://verluna.de'`.
  - Update `vercel.json`: add `redirects` array for `/proof` -> `/results` (`permanent: true`) and `/scorecard` -> `/tools/scope-builder` (`permanent: true`).
  - Create `src/styles/fonts.css` importing `@fontsource/ibm-plex-sans/{400,500,600,700}.css` and `@fontsource/ibm-plex-mono/{400,500,600}.css`.
  - Rewrite `public/robots.txt` for `https://verluna.de` with explicit allow rules for search + AI search crawlers and `Sitemap: https://verluna.de/sitemap-index.xml`.
  - Delete `public/sitemap.xml`, `src/pages/proof.astro`, and `src/pages/scorecard.astro`.

- [ ] **Step 5: Run test and build**
  Run: `npx vitest run tests/phase1-config.test.ts && npm run build`
  Expected: PASS; `dist/sitemap-index.xml` and `dist/sitemap-0.xml` generated with `https://verluna.de/...` URLs and excluding `/confirm` and `/chaos`.

- [ ] **Step 6: Commit**
  `git add -A && git commit -m "feat(seo): self-host IBM Plex fonts, dynamic sitemap, robots.txt, and 308 redirects"`

---

### Task 2: SEO/GEO Metadata Helpers & Drop-In `<MarketingHead.astro />`

**Files:**
- Create: `/Users/llrd/Verluna/src/lib/seo.ts`
- Create: `/Users/llrd/Verluna/src/components/MarketingHead.astro`
- Create: `/Users/llrd/Verluna/public/og/verluna-og.png` (1200x630 clean Swiss-Light Verluna OG card)
- Test: `/Users/llrd/Verluna/tests/seo.test.ts`

**Interfaces:**
- Produces:
  - `buildCanonicalUrl(pathname: string, site?: string): string` (always normalizes to `https://verluna.de`, strips trailing slash except `/`)
  - `buildPageJsonLd(kind: 'home' | 'pricing' | 'playbooks' | 'results' | 'tool' | 'legal', opts: SeoPageOptions): Record<string, unknown>[]`
  - `<MarketingHead title description pathname kind? noindex? jsonLdExtra? />` Astro component

- [ ] **Step 1: Write the failing test `tests/seo.test.ts`**
  Assert:
  - `buildCanonicalUrl('/tools/preflight/')` returns `'https://verluna.de/tools/preflight'`.
  - `buildCanonicalUrl('/')` returns `'https://verluna.de/'`.
  - `buildPageJsonLd('home', ...)` includes `@type: 'Organization'` (`url: 'https://verluna.de'`, `addressLocality: 'Berlin'`) and `@type: 'WebSite'`.
  - `buildPageJsonLd('tool', { title: 'Company Inbox Health Check', pathname: '/tools/preflight', ... })` includes `@type: 'SoftwareApplication'` with `applicationCategory: 'BusinessApplication'` and `offers.price: '0'`.
  - `buildPageJsonLd('pricing', ...)` includes `@type: 'Service'` entries for `EU Signal Engine` (EUR 3,800 / 5,500) and `Full GTM System` (EUR 11,500).
  - No JSON-LD string contains em-dash (`\u2014`).

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/seo.test.ts`
  Expected: FAIL (`Cannot find module '../src/lib/seo'`).

- [ ] **Step 3: Implement `src/lib/seo.ts`, `src/components/MarketingHead.astro`, and default OG image**
  - Implement `buildCanonicalUrl` and `buildPageJsonLd` in `src/lib/seo.ts`.
  - Implement `src/components/MarketingHead.astro` importing `../styles/fonts.css`, emitting `<link rel="canonical">`, `meta description`, `robots` (if `noindex`), optional `google-site-verification` / `msvalidate.01` from `import.meta.env.PUBLIC_GSC_VERIFICATION` / `PUBLIC_BING_VERIFICATION`, full `og:*` + `twitter:*` tags pointing to `https://verluna.de/og/verluna-og.png`, `<link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt" />`, and serialized JSON-LD `<script type="application/ld+json">`.
  - Generate `public/og/verluna-og.png` (1200x630 clean PNG, Swiss-Light `#F5F6F7` canvas, Verluna wordmark, concise tagline).

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/seo.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/lib/seo.ts src/components/MarketingHead.astro public/og/verluna-og.png tests/seo.test.ts && git commit -m "feat(seo): add MarketingHead component, JSON-LD builders, and OG image"`

---

### Task 3: Wire `<MarketingHead />` Across All v3 Pages & Update `datenschutz.astro`

**Files:**
- Modify: `/Users/llrd/Verluna/src/pages/index.astro`
- Modify: `/Users/llrd/Verluna/src/pages/pricing.astro`
- Modify: `/Users/llrd/Verluna/src/pages/playbooks.astro`
- Modify: `/Users/llrd/Verluna/src/pages/results.astro`
- Modify: `/Users/llrd/Verluna/src/pages/survive-eu.astro`
- Modify: `/Users/llrd/Verluna/src/pages/tools/preflight.astro`
- Modify: `/Users/llrd/Verluna/src/pages/tools/tco.astro`
- Modify: `/Users/llrd/Verluna/src/pages/tools/scope-builder.astro`
- Modify: `/Users/llrd/Verluna/src/pages/impressum.astro`
- Modify: `/Users/llrd/Verluna/src/pages/datenschutz.astro`
- Modify: `/Users/llrd/Verluna/src/pages/confirm.astro`
- Modify: `/Users/llrd/Verluna/src/pages/chaos.astro` (add `noindex={true}`)
- Test: `/Users/llrd/Verluna/tests/pages-hygiene.test.ts`

**Interfaces:**
- Consumes: `<MarketingHead />` from Task 2.

- [ ] **Step 1: Write the failing test `tests/pages-hygiene.test.ts`**
  Scan all `.astro` files under `src/pages/` and assert:
  - Zero occurrences of `fonts.googleapis.com` or `fonts.gstatic.com` anywhere in `src/pages/`.
  - All 11 active v3 pages import and render `<MarketingHead`.
  - `src/pages/confirm.astro` passes `noindex={true}` and `src/pages/chaos.astro` passes `noindex={true}`.
  - `src/pages/datenschutz.astro` mentions `Vercel` (EU `fra1`), `api.verluna.de`, and cookieless first-party telemetry (zero cookies, zero `localStorage`/`sessionStorage`, daily rotating salt).

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/pages-hygiene.test.ts`
  Expected: FAIL (11 pages still contain `fonts.googleapis.com`).

- [ ] **Step 3: Wire `<MarketingHead />` into all 11 v3 pages and update `datenschutz.astro`**
  - In each of the 11 v3 pages, remove the 3 `fonts.googleapis.com` / `fonts.gstatic.com` lines and duplicate `<title>`/`<meta name="description">` (and duplicate inline JSON-LD in `index.astro` if superseded), replacing them with `<MarketingHead ... />`. Keep every page's `<style is:inline>` untouched.
  - Mark `chaos.astro` with `noindex={true}`.
  - Update `datenschutz.astro` Section 4 (Auftragsverarbeiter) to list Vercel Inc. (`fra1` Frankfurt EU region, Art. 28 DPA + DPF/SCCs) and document first-party cookieless aggregated web telemetry on `api.verluna.de` (Cloudflare Workers + D1 EU, zero cookies/localStorage/sessionStorage, daily purged random salt, zero raw IP storage, Art. 6 Abs. 1 lit. f DSGVO + opt-out note).

- [ ] **Step 4: Verify tests, typecheck, and Astro build**
  Run: `npx vitest run && npm run check && npm run build`
  Expected: All tests PASS, `astro check` 0 errors, `astro build` green.

- [ ] **Step 5: Commit**
  `git add src/pages tests/pages-hygiene.test.ts && git commit -m "feat(seo): wire MarketingHead across all v3 pages, remove Google Fonts, update Datenschutz"`

> **Manual Ops Check after Phase 1 Deploy:** In Vercel Dashboard -> `verluna.de` Domains, switch the primary domain to `verluna.de` (apex) and set `www.verluna.de` to `308 Permanent Redirect -> https://verluna.de`.

---

## Phase 2: Cookieless Telemetry, Custom Events & Edge Crawler Logging (`/Users/llrd/verluna-relay` + `/Users/llrd/Verluna`)

### Task 4: EU D1 Migration for Marketing Telemetry & Crawlers (`/Users/llrd/verluna-relay`)

**Files:**
- Create: `/Users/llrd/verluna-relay/migrations/0013_marketing_telemetry.sql`
- Test: `/Users/llrd/verluna-relay/tests/marketing-migration.test.ts`

**Interfaces:**
- Produces D1 tables: `mkt_daily_salt`, `mkt_events`, `mkt_crawlers`, `mkt_daily_rollups`, `mkt_search_console` with indexes on `(ts)`, `(session_hash, ts)`, `(event_name, ts)`, `(bot_name, ts)`, and unique key `(date, source, query, page)` on `mkt_search_console`.

- [ ] **Step 1: Write the failing test `tests/marketing-migration.test.ts`**
  Assert `migrations/0013_marketing_telemetry.sql` exists and defines all 5 tables (`mkt_daily_salt`, `mkt_events`, `mkt_crawlers`, `mkt_daily_rollups`, `mkt_search_console`) and required indexes without syntax errors.

- [ ] **Step 2: Run test to verify it fails**
  Run in `/Users/llrd/verluna-relay`: `npx vitest run tests/marketing-migration.test.ts`
  Expected: FAIL (file not found).

- [ ] **Step 3: Write `migrations/0013_marketing_telemetry.sql`**
  Define:
  - `mkt_daily_salt (day_utc TEXT PRIMARY KEY, salt TEXT NOT NULL, created_at TEXT NOT NULL)`
  - `mkt_events (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, day_utc TEXT NOT NULL, session_hash TEXT NOT NULL, event_name TEXT NOT NULL, path TEXT NOT NULL, referrer_host TEXT, utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT, country TEXT, device_type TEXT, props_json TEXT)`
  - `mkt_crawlers (id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT NOT NULL, day_utc TEXT NOT NULL, bot_name TEXT NOT NULL, bot_category TEXT NOT NULL, path TEXT NOT NULL, route_known INTEGER NOT NULL DEFAULT 1, country TEXT, user_agent_short TEXT)`
  - `mkt_daily_rollups (day_utc TEXT NOT NULL, path TEXT NOT NULL, event_name TEXT NOT NULL, utm_source TEXT NOT NULL DEFAULT '', event_count INTEGER NOT NULL, unique_sessions INTEGER NOT NULL, PRIMARY KEY (day_utc, path, event_name, utm_source))`
  - `mkt_search_console (day_utc TEXT NOT NULL, source TEXT NOT NULL, query TEXT NOT NULL, page TEXT NOT NULL, clicks INTEGER NOT NULL, impressions INTEGER NOT NULL, ctr REAL NOT NULL, position REAL NOT NULL, PRIMARY KEY (day_utc, source, query, page))`

- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/marketing-migration.test.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add migrations/0013_marketing_telemetry.sql tests/marketing-migration.test.ts && git commit -m "feat(db): add D1 migration 0013 for marketing telemetry, crawlers, and search console"`

---

### Task 5: Telemetry & Crawler Ingestion Module + Worker Routes (`/Users/llrd/verluna-relay`)

**Files:**
- Create: `/Users/llrd/verluna-relay/src/marketing.ts`
- Modify: `/Users/llrd/verluna-relay/src/index.ts`
- Modify: `/Users/llrd/verluna-relay/wrangler.jsonc` (add `"0 0 * * *"` cron for midnight UTC salt rotation + daily rollup/90-day prune)
- Test: `/Users/llrd/verluna-relay/tests/marketing.test.ts`

**Interfaces:**
- Consumes: D1 tables from Task 4.
- Produces:
  - `ALLOWED_TELEMETRY_EVENTS: ReadonlySet<string>` (exact allowlist from spec Section 5 Phase 2.4)
  - `sanitizeEventProps(raw: unknown): Record<string, string | number | boolean>` (strips keys `email`, `ip`, `name`, `phone`, `domain`, strips any string matching email regex, caps serialized JSON <= 1024 bytes)
  - `getOrCreateDailySalt(db: D1Database, dayUtc: string): Promise<string>` (`INSERT OR IGNORE` + `SELECT` so concurrent isolates converge)
  - `computeSessionHash(salt: string, ip: string, ua: string): Promise<string>` (SHA-256 hex, first 32 chars)
  - `ingestTelemetryEvent(db: D1Database, input: TelemetryIngestInput): Promise<{ ok: true } | { ok: false; status: number; error: string }>`
  - `ingestCrawlerHit(db: D1Database, input: CrawlerIngestInput): Promise<{ ok: true }>`
  - `runDailyMarketingMaintenance(db: D1Database, nowUtc: Date): Promise<{ deletedSalts: number; rolledUpRows: number; prunedEvents: number }>`
  - HTTP endpoints: `POST /api/public/telemetry` (CORS locked to `https://verluna.de` + localhost), `POST /api/public/crawl` (requires `X-Verluna-Crawl-Secret`).

- [ ] **Step 1: Write the failing tests `tests/marketing.test.ts`**
  Cover all Review Focus cases:
  - `sanitizeEventProps` strips `{ email: "cfo@acme.de", note: "reach ceo@corp.eu", domain: "acme.de", tool_id: "preflight", step: 2 }` -> keeps only `{ tool_id: "preflight", step: 2 }`.
  - `getOrCreateDailySalt` called twice for the same `dayUtc` returns the exact same 64-char hex salt (race-safe `INSERT OR IGNORE`).
  - `ingestTelemetryEvent` rejects unknown `event_name` with `{ ok: false, status: 400 }`, rejects payload > 4 KB with `{ ok: false, status: 413 }`, and returns `{ ok: false, status: 429 }` when per-session rate limit (>120 events/min) is exceeded.
  - `ingestCrawlerHit` persists `bot_name`, `bot_category`, `path`, `route_known`.
  - `runDailyMarketingMaintenance` deletes salts older than today, populates `mkt_daily_rollups` for yesterday, and prunes `mkt_events` / `mkt_crawlers` older than 90 days.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/marketing.test.ts`
  Expected: FAIL (`Cannot find module '../src/marketing'`).

- [ ] **Step 3: Implement `src/marketing.ts`, wire endpoints & midnight cron in `src/index.ts` and `wrangler.jsonc`**
  - Implement all exported functions in `src/marketing.ts` with 5-minute isolate-local salt cache keyed by `dayUtc`.
  - Wire `OPTIONS`/`POST /api/public/telemetry` and `POST /api/public/crawl` in `src/index.ts` (validating `X-Verluna-Crawl-Secret` via constant-time compare against `env.VERLUNA_CRAWL_SECRET`).
  - Add `"0 0 * * *"` to `wrangler.jsonc` `triggers.crons` and dispatch `runDailyMarketingMaintenance` in `scheduled()`.

- [ ] **Step 4: Run tests and build**
  Run: `npx vitest run && npm run build`
  Expected: PASS, typecheck clean.

- [ ] **Step 5: Commit**
  `git add src/marketing.ts src/index.ts wrangler.jsonc tests/marketing.test.ts && git commit -m "feat(telemetry): add cookieless telemetry and crawler ingestion endpoints + daily salt rotation"`

---

### Task 6: <=2 KB Cookieless Client Tracker & Custom Lab Events (`/Users/llrd/Verluna`)

**Files:**
- Create: `/Users/llrd/Verluna/src/lib/telemetry.ts`
- Modify: `/Users/llrd/Verluna/src/components/MarketingHead.astro` (load `telemetry.ts` client script)
- Modify: `/Users/llrd/Verluna/src/pages/index.astro`, `pricing.astro`, `playbooks.astro`, `survive-eu.astro`, `tools/preflight.astro`, `tools/tco.astro`, `tools/scope-builder.astro`, `confirm.astro`, `src/components/UnlockDrawer.tsx`
- Test: `/Users/llrd/Verluna/tests/telemetry.test.ts`

**Interfaces:**
- Consumes: `POST https://api.verluna.de/api/public/telemetry` from Task 5.
- Produces:
  - `trackEvent(eventName: TelemetryEventName, props?: Record<string, string | number | boolean>): void`
  - `registerTelemetryAdapter(adapter: TelemetryAdapter): void` (Phase 4 extension point for consented ad pixels)
  - `window.verlunaTrack` global bridge for inline `<script>` blocks in standalone Astro pages.

- [ ] **Step 1: Write the failing test `tests/telemetry.test.ts`**
  Assert:
  - `parseUtmParams('?utm_source=linkedin&utm_medium=organic&utm_campaign=q1_launch')` extracts UTMs cleanly and ignores non-UTM params.
  - `trackEvent` never accesses `document.cookie`, `localStorage`, or `sessionStorage`.
  - `trackEvent` no-ops when `window.__verlunaOptOut === true`.
  - `trackEvent` dispatches to `firstPartyAdapter` (via `sendBeacon` / `fetch keepalive`) AND any registered adapter via `registerTelemetryAdapter`.
  - Built client bundle size of `telemetry.ts` is <= 2048 bytes gzipped.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/telemetry.test.ts`
  Expected: FAIL (`Cannot find module '../src/lib/telemetry'`).

- [ ] **Step 3: Implement `src/lib/telemetry.ts` and instrument pages & labs**
  - Implement `src/lib/telemetry.ts` with auto `page_view` (including landing `utm_*` and `document.referrer` hostname), delegated `cta_click` (`[data-track]`), `outbound_click`, and `scroll_50` / `scroll_90` observers.
  - Load `src/lib/telemetry.ts` inside `<MarketingHead.astro />` (skipped on `noindex` pages if desired, or enabled on `/confirm` for `doi_confirm_complete`).
  - Wire exact custom events from spec Section 5 Phase 2.4 into `survive-eu.astro`, `tools/preflight.astro`, `tools/tco.astro`, `tools/scope-builder.astro`, `UnlockDrawer.tsx`, `confirm.astro`, `index.astro`, `pricing.astro`, and `playbooks.astro` (strictly zero email/domain PII in props).

- [ ] **Step 4: Run tests, typecheck, and build**
  Run: `npx vitest run && npm run check && npm run build`
  Expected: PASS, 0 errors, bundle <= 2 KB gzipped.

- [ ] **Step 5: Commit**
  `git add src/lib/telemetry.ts src/components/MarketingHead.astro src/components/UnlockDrawer.tsx src/pages tests/telemetry.test.ts && git commit -m "feat(telemetry): add cookieless verlunaTrack event bus and instrument Verluna Labs"`

---

### Task 7: Vercel Edge Middleware for Non-JS Search & AI Crawler Logging (`/Users/llrd/Verluna`)

**Files:**
- Create: `/Users/llrd/Verluna/src/lib/crawler-classify.ts`
- Create: `/Users/llrd/Verluna/middleware.ts`
- Test: `/Users/llrd/Verluna/tests/crawler-classify.test.ts`

**Interfaces:**
- Consumes: `POST https://api.verluna.de/api/public/crawl` (`X-Verluna-Crawl-Secret`) from Task 5.
- Produces:
  - `classifyCrawler(userAgent: string): { botName: string; botCategory: 'search' | 'ai_search' | 'ai_training' | 'social_preview' | 'other' } | null`
  - `isKnownRoute(pathname: string): boolean` (checked against the curated list of valid static routes + `/llms.txt`, `/robots.txt`, `/sitemap-index.xml`, `/sitemap-0.xml`)
  - `shouldInspectPath(pathname: string): boolean` (false for `/_astro/`, `/images/`, `/logos/`, `/media/`, `/avatars/`, `/og/`, `/favicon.svg`)

- [ ] **Step 1: Write the failing test `tests/crawler-classify.test.ts`**
  Assert:
  - `classifyCrawler` classifies `Googlebot/2.1` -> `search`, `Bingbot/2.0` -> `search`, `OAI-SearchBot/1.0` -> `ai_search`, `PerplexityBot/1.0` -> `ai_search`, `ClaudeBot/1.0` -> `ai_training`, `GPTBot/1.2` -> `ai_training`, `LinkedInBot/1.0` -> `social_preview`, and normal Chrome UA -> `null`.
  - `shouldInspectPath('/images/team/tolga-oral.png')` -> `false`; `shouldInspectPath('/llms.txt')` -> `true`; `shouldInspectPath('/tools/preflight')` -> `true`.
  - `isKnownRoute('/tools/preflight')` -> `true`; `isKnownRoute('/wp-login.php')` -> `false`.
  - Middleware handler returns `undefined` (passthrough) without throwing when `process.env.VERLUNA_CRAWL_SECRET` is unset (Review Focus #4).

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/crawler-classify.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/lib/crawler-classify.ts` and `middleware.ts`**
  - Implement classifier and static route matcher in `src/lib/crawler-classify.ts`.
  - Implement Vercel Routing Middleware in `middleware.ts` using `@vercel/functions` `waitUntil` (or native `context.waitUntil`) to POST matched bot hits asynchronously to `https://api.verluna.de/api/public/crawl` with `X-Verluna-Crawl-Secret` and immediately return `next()` / passthrough.

- [ ] **Step 4: Run tests and build**
  Run: `npx vitest run && npm run check && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/lib/crawler-classify.ts middleware.ts tests/crawler-classify.test.ts && git commit -m "feat(geo): add Vercel Edge Middleware to log non-JS search and AI crawlers"`

---

## Phase 3: Studio Marketing Dashboard, GSC/Bing Sync & Weekly Digest (`/Users/llrd/verluna-relay`)

### Task 8: Google Search Console & Bing Webmaster Daily Cron Sync

**Files:**
- Create: `/Users/llrd/verluna-relay/src/searchConsole.ts`
- Modify: `/Users/llrd/verluna-relay/src/index.ts` (call `syncSearchEngines(env)` inside `0 8 * * *` cron)
- Test: `/Users/llrd/verluna-relay/tests/searchConsole.test.ts`

**Interfaces:**
- Consumes: `mkt_search_console` table (Task 4), optional secrets `GSC_SERVICE_ACCOUNT_JSON`, `GSC_SITE_URL`, `BING_API_KEY`.
- Produces:
  - `syncSearchEngines(env: Env, fetchFn?: typeof fetch): Promise<{ gscRows: number; bingRows: number; gscConnected: boolean; bingConnected: boolean }>`

- [ ] **Step 1: Write the failing test `tests/searchConsole.test.ts`**
  Assert:
  - When secrets are unset, `syncSearchEngines` returns `{ gscRows: 0, bingRows: 0, gscConnected: false, bingConnected: false }` without throwing or calling `fetch` (Review Focus #5).
  - With mocked GSC API response + service account, upserts rows into `mkt_search_console` with `source = 'gsc'`.
  - With mocked Bing Webmaster API response + `BING_API_KEY`, upserts rows into `mkt_search_console` with `source = 'bing'`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/searchConsole.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `src/searchConsole.ts` and hook into `src/index.ts` `scheduled()`**
  - Implement WebCrypto RS256 JWT signing for Google OAuth2 token exchange (`https://oauth2.googleapis.com/token` with scope `https://www.googleapis.com/auth/webmasters.readonly`), query GSC `searchAnalytics/query` for yesterday (`dimensions: ["query", "page"]`, `rowLimit: 250`).
  - Query Bing Webmaster `GetQueryStats` + `GetPageStats` for `https://verluna.de`.
  - Upsert into `mkt_search_console` (`INSERT OR REPLACE`).

- [ ] **Step 4: Run tests and build**
  Run: `npx vitest run && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/searchConsole.ts src/index.ts tests/searchConsole.test.ts && git commit -m "feat(seo): add daily Google Search Console and Bing Webmaster sync to D1"`

---

### Task 9: Marketing Summary API & Weekly Telegram Digest

**Files:**
- Modify: `/Users/llrd/verluna-relay/src/marketing.ts`
- Modify: `/Users/llrd/verluna-relay/src/index.ts` (add authenticated `GET /api/marketing/summary`, wire weekly digest into `30 7 * * MON` cron)
- Test: `/Users/llrd/verluna-relay/tests/marketing-summary.test.ts`

**Interfaces:**
- Consumes: `mkt_events`, `mkt_crawlers`, `mkt_daily_rollups`, `mkt_search_console` (Tasks 4, 5, 8).
- Produces:
  - `getMarketingSummary(db: D1Database, rangeDays: 7 | 30 | 90, env: Env): Promise<MarketingSummaryResponse>`
  - `buildWeeklyMarketingDigest(db: D1Database, env: Env): Promise<string>`
  - `GET /api/marketing/summary?range=7d|30d|90d` (protected by existing `studio.verluna.de` auth).

- [ ] **Step 1: Write the failing test `tests/marketing-summary.test.ts`**
  Assert:
  - Server-side first-touch `session_hash` join attributes a `unlock_submit` event on `/tools/preflight` back to the landing `page_view`'s `utm_source: 'linkedin'` (verifying zero-`sessionStorage` attribution works end-to-end).
  - Funnel counts return `visit -> start -> complete -> export/unlock` for all 4 tools (`survive-eu`, `preflight`, `tco`, `scope-builder`).
  - Crawler matrix aggregates hits by `bot_name`, `bot_category`, `/llms.txt` count, and unknown-route (`route_known = 0`) 404 probes.
  - `searchStatus` reports `{ gscConnected: false, bingConnected: false }` when secrets are absent.
  - `buildWeeklyMarketingDigest` formats a concise Telegram message with zero em-dashes.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/marketing-summary.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `getMarketingSummary`, `buildWeeklyMarketingDigest`, and wire into `src/index.ts`**
  - Add SQL queries in `src/marketing.ts` and expose `GET /api/marketing/summary` behind existing Studio auth in `src/index.ts`.
  - Send `buildWeeklyMarketingDigest` in the existing Monday `30 7 * * MON` cron handler.

- [ ] **Step 4: Run tests and build**
  Run: `npx vitest run && npm run build`
  Expected: PASS.

- [ ] **Step 5: Commit**
  `git add src/marketing.ts src/index.ts tests/marketing-summary.test.ts && git commit -m "feat(marketing): add /api/marketing/summary with first-touch attribution and weekly digest"`

---

### Task 10: Marketing & Growth Dashboard Tab in `studio.verluna.de`

**Files:**
- Create: `/Users/llrd/verluna-relay/mini-app/src/MarketingView.tsx`
- Modify: `/Users/llrd/verluna-relay/mini-app/src/api.ts` (add `"marketing"` to `TabName`, add `MarketingSummaryResponse` type and `fetchMarketingSummary(range)`)
- Modify: `/Users/llrd/verluna-relay/mini-app/src/App.tsx` (add Marketing tab button and render `<MarketingView />`)

**Interfaces:**
- Consumes: `GET /api/marketing/summary?range=7d|30d|90d` from Task 9.

- [ ] **Step 1: Add API types & `fetchMarketingSummary` to `mini-app/src/api.ts`**
  Extend `TabName` with `"marketing"` and add `fetchMarketingSummary(range: '7d' | '30d' | '90d'): Promise<MarketingSummaryResponse>` using existing Telegram/Studio auth headers, plus realistic mock data in `createPreviewState` for local preview.

- [ ] **Step 2: Build `mini-app/src/MarketingView.tsx`**
  Implement 5 dedicated monitoring sections matching Studio's existing design system with a `7d / 30d / 90d` range switcher and section tabs/anchors:
  1. **Data Health:** Telemetry ingestion status (last event timestamp, 24h volume), daily salt rotation health (`mkt_daily_salt` active day), PII-sanitizer & rate-limit counters, 404 bot probe count, and GSC/Bing sync connection status.
  2. **SEO Dashboard:** Top Search Queries, top landing pages, clicks, impressions, CTR, avg position (or clean "Connect GSC / Bing in Worker secrets" setup state when `searchStatus` is false), plus Search Bot (`Googlebot`, `Bingbot`) crawl trend.
  3. **GEO & AI Crawlers Dashboard:** AI bot crawl matrix (`OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Applebot`), `/llms.txt` fetch trends, and most/least AI-crawled pages.
  4. **Acquisition & UTMs:** Unique Sessions, Top Referrers, UTM Campaigns, Countries, Device split.
  5. **Lab Funnels & Conversions:** Conversion progress bars for `survive-eu`, `preflight`, `tco`, and `scope-builder` (`visit -> start -> complete -> export/unlock`) plus Qualified Unlock ICP tier breakdown (`icp_primary`, `icp_legacy_crm`, `anti_icp`).

- [ ] **Step 3: Wire Marketing tab into `mini-app/src/App.tsx`**
  Add a `Marketing` tab entry in the primary navigation bar and render `<MarketingView />` when active.

- [ ] **Step 4: Build embedded mini-app and run full verification**
  Run in `/Users/llrd/verluna-relay`: `npm run build && npm test`
  Expected: `mini-app` bundles into `src/miniAppHtml.ts`, `tsc --noEmit` passes for both Worker and Mini App, all Vitest suites PASS.

- [ ] **Step 5: Commit**
  `git add mini-app/src src/miniAppHtml.ts && git commit -m "feat(studio): add Marketing and Growth dashboard tab to studio.verluna.de"`

---

## Phase 4 (Dormant / Post-Revenue): Paid Social Ads Activation Checklist

Not executed now; retained as the zero-rewrite activation path once revenue justifies ad spend:
1. Build lightweight German TDDDG § 25 opt-in banner (`Necessary` vs `Marketing / Ads`, equal-weight Accept/Decline, footer "Cookie Settings" trigger).
2. Register a `consentedAdsAdapter` via `registerTelemetryAdapter()` in `src/lib/telemetry.ts` that only fires when `consent.marketing === true`, mapping existing `verlunaTrack()` events (`unlock_submit`, `scope_print_sow`, `doi_confirm_complete`) to LinkedIn Insight Tag + CAPI (`li_fat_id`), Google Ads (`gclid`), and Meta Pixel + CAPI (`fbclid`).
3. Update `datenschutz.astro` with active ad platform Art. 28 AVV / DPF disclosures before flipping the feature flag.

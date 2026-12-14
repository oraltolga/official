# Verluna.de Performance Marketing, Telemetry, SEO/GEO & Dashboard Design

**Date:** 2026-12-14
**Status:** Approved (2026-12-14)
**Repos Touched:** `/Users/llrd/Verluna` (`verluna.de`, Astro 5 on Vercel `fra1`), `/Users/llrd/verluna-relay` (`api.verluna.de` + `studio.verluna.de`, Cloudflare Workers + EU D1)

---

## 1. Intent & the Why

`verluna.de` has completed its v3 Swiss-Light redesign and Verluna Labs interactive suite (`survive-eu`, `tools/preflight`, `tools/tco`, `tools/scope-builder`), aligned to the post-BMC strategy. Today, however, the site runs blind: no live analytics script is installed, `robots.txt` and `sitemap.xml` still point to dead `verluna.com` 2024 routes, AI/search crawl activity is invisible, and there is no way to see which channels, pages, or interactive tools generate qualified pipeline.

The goal is to build a **strictly German/EU-compliant, first-party performance marketing foundation** underneath `verluna.de` so that:
1. Every organic visit, referral, UTM campaign, interactive lab funnel step, and lead conversion is measured accurately without cookies or consent-banner friction while Verluna is pre-revenue.
2. Search engines (Google, Bing) and AI answer engines (ChatGPT/OAI-SearchBot, ClaudeBot, PerplexityBot, Applebot) crawl, index, and cite `verluna.de` cleanly, and their crawl behavior is logged and visible.
3. All telemetry, search performance, crawler visibility, and funnel metrics roll up into one **Marketing & Growth** dashboard inside the existing `studio.verluna.de` app (plus a weekly Telegram digest).
4. Paid Social Ads readiness (LinkedIn, Meta, Google Ads) is architected into the event bus and attribution capture now, but kept dormant until revenue justifies ad spend and a TDDDG § 25 opt-in banner.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **100% cookieless, banner-free Phase 1-3 tracking:** Zero cookies, zero `localStorage` cross-session identifiers, zero stored raw IPs, zero third-party tracking scripts. Compliant with German DSGVO, TDDDG § 25, and UWG § 7 out of the box.
- **Complete funnel visibility across Verluna Labs:** Track tool starts, key interactions, completions, PNG/PDF exports, and kit/SOW unlock submissions across `/survive-eu`, `/tools/preflight`, `/tools/tco`, and `/tools/scope-builder`.
- **Technical SEO & GEO readiness:** Valid `verluna.de` `robots.txt`, dynamic or complete `sitemap.xml`, canonical URL alignment, self-hosted fonts, OpenGraph/Twitter cards, per-page JSON-LD structured data, and verified `llms.txt`.
- **Non-JS Search & AI Crawler telemetry:** Capture search engine and AI bot requests (which do not execute client-side JS) at the Vercel edge and persist them to EU D1.
- **Unified Marketing Dashboard:** A dedicated Marketing & Growth tab inside `studio.verluna.de` backed by `api.verluna.de` D1 EU, plus automated Google Search Console (GSC) and Bing Webmaster Tools sync.
- **Zero-rewrite future Ads activation:** Route all events through a single `verlunaTrack()` bus with a dormant consent gate, so adding ad pixels and consented click-ID (`li_fat_id`, `gclid`, `fbclid`) persistence in Phase 4 requires zero page rewrites.

### Non-Goals (Now)
- Launching paid ad campaigns or installing third-party ad pixels (LinkedIn Insight Tag, Meta Pixel, Google Ads) in Phases 1-3.
- Building a cookie consent banner before ad pixels are activated.
- Session replay / mouse-movement heatmaps or cross-site behavioral profiling.
- Refactoring all 13 standalone v3 Astro pages onto a single global CSS layout (we use a drop-in `<MarketingHead />` component instead to preserve existing visual design).

### Anti-Goals (Failure Conditions)
- **Legal hypocrisy:** Loading external Google Fonts (`fonts.googleapis.com`), setting unconsented cookies, or contradicting `datenschutz.astro` would undermine Verluna's core EU compliance positioning.
- **Performance regression:** Adding heavy client bundles (>5 KB gzipped) or blocking page render/LCP on analytics or middleware calls.
- **Data silos:** Splitting web events, crawler logs, and lead/kit conversions across incompatible third-party SaaS dashboards.

---

## 3. Legal, Hosting & Technical Constraints

1. **German / EU Legal Posture (Berlin controller):**
   - **TDDDG § 25:** Reading/writing non-essential data on a user's terminal device (cookies, `localStorage`, AND `sessionStorage` for marketing attribution under German DSK guidance) requires prior opt-in consent. Therefore, Phases 1-3 use strictly zero cookies, zero `localStorage`, and zero `sessionStorage`.
   - **DSGVO Art. 6(1)(f) / Art. 13:** Cookieless first-party aggregated telemetry using a truly random daily rotating salt stored in EU D1 (old salt permanently deleted at midnight UTC; raw IP never written to D1 or logs) requires no consent banner, and must be disclosed transparently in `datenschutz.astro`.
   - **Google Fonts GDPR risk (LG München):** External `fonts.googleapis.com` links on v3 pages transmit visitor IPs to Google without consent and must be replaced with self-hosted `@fontsource` fonts (IBM Plex Sans + IBM Plex Mono).
   - **UWG § 7 & Two-Tier Privacy Promise:** Transactional kit/SOW unlock telemetry must never merge PII (email) into anonymous behavioral analytics tables. Keep anonymous telemetry (`mkt_events`) strictly decoupled from CRM/lead tables (`leads`).
2. **Hosting & Infrastructure Reality:**
   - `verluna.de` is an Astro 5.7 static site (`output: 'static'`) hosted on **Vercel (`fra1`, Frankfurt EU)**, NOT proxied through Cloudflare.
   - Currently `https://verluna.de` returns a `307` redirect to `https://www.verluna.de/`, while `astro.config.mjs` and `llms.txt` reference `https://verluna.de`. Canonical host must be unified with a permanent `308`/`301` redirect.
   - `verluna-relay` is already live on **Cloudflare Workers** at `api.verluna.de` and `studio.verluna.de`, backed by **Cloudflare D1 (EU)** (`verluna-relay`), with existing cron triggers (`30 7 * * MON`, `0 8 * * *`, `0 21 * * *`) and Telegram notifications.
   - 13 of 14 pages in `/Users/llrd/Verluna/src/pages/` are standalone `<!doctype html>` files; only `chaos.astro` uses `BaseLayout.astro`.

---

## 4. Approaches Considered & Selected Approach

- **Approach A (Selected): First-Party EU Stack on `verluna-relay` + `studio.verluna.de`**
  - ~2 KB cookieless client tracker + Vercel Edge Middleware crawler beacon -> `api.verluna.de` -> Cloudflare D1 EU -> Marketing & Growth tab in `studio.verluna.de` + weekly Telegram digest.
  - **Why selected:** 0 EUR/mo extra SaaS cost while pre-revenue, zero new Art. 28 subprocessors (Cloudflare EU is already disclosed in `datenschutz.astro`), 100% SQL data ownership, unified web + AI crawler + GSC/Bing + funnel reporting in one existing workspace.
- **Approach B (Rejected): Hybrid Plausible/Umami EU + `verluna-relay` Crawler Bridge**
  - Rejected because it splits data across two tools, adds a new subprocessor to `datenschutz.astro`, and incurs monthly SaaS fees before revenue while still requiring `verluna-relay` for AI crawlers and GSC.
- **Approach C (Rejected): PostHog EU (Cookieless Mode) + Separate SEO/Crawler Pipeline**
  - Rejected because ~50+ KB client overhead and an additional Art. 28 subprocessor are disproportionate for a 14-page B2B site and still do not cover non-JS AI crawlers or GSC natively.

---

## 5. Phased Architecture & Delivery Plan

Because this spans two repositories (`Verluna` and `verluna-relay`) plus external search console setup, the work is split into **4 independently shippable phases**. Each phase delivers standalone value and can be verified and merged before starting the next.

### Phase 1: Legal, SEO & GEO Foundation (`Verluna` repo)
Fixes active production bugs and makes every page crawl-ready, citation-ready, and GDPR-clean.
1. **Canonical Host Alignment (Call Made):** Standardize on `https://verluna.de` (apex, matching `astro.config.mjs`, `llms.txt`, and all tool footers). Switch the Vercel domain redirect from `307 -> www.verluna.de` to a permanent `308` redirect from `www.verluna.de` -> `https://verluna.de` before Phase 1 ships.
2. **Self-Host Fonts (GDPR Fix):** Install `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono` and remove all `fonts.googleapis.com` / `fonts.gstatic.com` `<link>` tags across all v3 Astro pages.
3. **Route Cleanup, `public/robots.txt` & `public/sitemap.xml` (Call Made):**
   - Replace stale `verluna.com` references in `robots.txt` with `https://verluna.de`.
   - Explicitly allow major search engines and AI search/citation crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `ClaudeBot`, `PerplexityBot`, `Applebot`) while keeping `/api/` and `/confirm` excluded.
   - Replace HTML meta-refresh stubs (`/proof` -> `/results`, `/scorecard` -> `/tools/scope-builder`) with HTTP `308` permanent redirects in `vercel.json` and exclude them from the sitemap. Keep `/chaos` marked `noindex` and excluded from `sitemap.xml` (legacy dark layout).
   - Replace static 2024 `sitemap.xml` with `@astrojs/sitemap` (auto-generating all indexable v3 routes and excluding `/confirm`, `/chaos`, `/proof`, `/scorecard`).
4. **Drop-In `<MarketingHead.astro />` Partial:**
   - Created in `src/components/MarketingHead.astro` and included inside `<head>` of every active v3 page without altering page CSS.
   - Emits: canonical `<link>`, `meta description`, `robots` directive, optional GSC/Bing verification meta tags (via build env vars if DNS TXT is not used), OpenGraph (`og:title`, `og:description`, `og:url`, `og:type`, `og:image`, `og:locale`), Twitter Card (`summary_large_image`), `llms.txt` `<link rel="alternate" type="text/plain" href="/llms.txt">`, and page-specific JSON-LD (`Organization`, `WebSite`, `Service`, `SoftwareApplication` for each tool, `FAQPage` for playbooks/pricing).
   - Add a clean static default OG image (`/public/og/verluna-og.png`, 1200x630).
5. **Update `datenschutz.astro`:**
   - Document Vercel EU (`fra1`) hosting (Art. 28 DPA) and first-party cookieless aggregated telemetry via `api.verluna.de` (Cloudflare Workers/D1 EU, daily rotating & purged random salt, zero cookies, zero `localStorage`/`sessionStorage`, zero stored IP/PII).

### Phase 2: Cookieless First-Party Telemetry, Custom Event Bus & Edge Crawler Logging (`Verluna` + `verluna-relay`)
Installs the data collection layer for both human visitors and non-JS search/AI crawlers.
1. **D1 EU Schema Migration (`verluna-relay/migrations/0013_marketing_telemetry.sql`):**
   - `mkt_daily_salt` (Call Made): single-row table (`day_utc TEXT PRIMARY KEY`, `salt TEXT NOT NULL`) holding a cryptographically random 32-byte hex salt for the current UTC day. Created lazily via `INSERT OR IGNORE` on first request of the day (cached in isolate memory for 5 min) and previous days' rows permanently deleted at `0 0 * * *` UTC so historical `session_hash` values are irreversibly anonymized across all Worker isolates.
   - `mkt_events`: `id`, `ts`, `session_hash` (`SHA-256(day_salt + IP + UA)`), `event_name`, `path`, `referrer_host`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `country` (`request.cf.country`), `device_type` (`desktop|mobile|tablet`), `props_json` (small bounded JSON <= 1 KB, zero PII).
   - `mkt_crawlers`: `id`, `ts`, `bot_name`, `bot_category` (`search|ai_search|ai_training|social_preview|other`), `path`, `route_known` (`1|0`, matched against a build-time static route list to flag 404 bot probes without proxying), `country`, `user_agent_short`.
   - `mkt_daily_rollups`: pre-aggregated daily metrics (`date`, `path`, `event_name`, `utm_source`, `count`, `unique_sessions`) computed by cron so dashboard queries stay fast and raw `mkt_events` rows can be pruned after 90 days (data minimization).
   - `mkt_search_console`: `date`, `source` (`gsc|bing`), `query`, `page`, `clicks`, `impressions`, `ctr`, `position` (populated in Phase 3).
2. **Ingestion Endpoints (`verluna-relay/src/index.ts`):**
   - `POST /api/public/telemetry` (CORS locked to `https://verluna.de` + localhost in dev): accepts single event or small batch via `navigator.sendBeacon` / `fetch(..., { keepalive: true })`. Validates event name allowlist, strips any accidental email/PII patterns from `props_json`, derives `session_hash` using `mkt_daily_salt` (never logs raw IP), writes to `mkt_events`. Rate-limited per `session_hash`.
   - `POST /api/public/crawl` (authenticated via shared header secret `X-Verluna-Crawl-Secret` between Vercel Edge Middleware and `verluna-relay`): writes non-JS bot hits to `mkt_crawlers`.
3. **Client Tracker & Unified Event Bus (`Verluna/src/lib/telemetry.ts`):**
   - Loaded via `<MarketingHead.astro />`, target size <= 2 KB gzipped.
   - Strictly zero browser storage (no cookies, no `localStorage`, no `sessionStorage`).
   - Auto-tracks: `page_view` (including `utm_*` parsed directly from `window.location.search` on landing), `outbound_click`, `cta_click` (via `data-track="cta_name"` attributes), and scroll depth milestones (`scroll_50`, `scroll_90`). Multi-page session attribution (linking later lab conversions back to the landing page's `utm_*` and `referrer_host`) is computed server-side in D1 by joining on `session_hash` (first-touch per session).
   - Exposes `window.verlunaTrack(eventName, props)` (and typed TS helper `trackEvent`) with a pluggable adapter list (`[firstPartyAdapter]` now; `[firstPartyAdapter, consentedAdsAdapter]` in Phase 4).
   - Respects an explicit opt-out flag (`window.__verlunaOptOut`) documented in `datenschutz.astro`.
4. **Standardized Custom Event Taxonomy (Verluna Labs + Core Funnel):**
   - Navigation / Core: `page_view`, `cta_click` (`label`, `location`, `target`), `pricing_tier_select` (`tier`), `playbook_view` (`slug`), `llms_link_click`.
   - `survive-eu`: `game_start`, `game_decision` (`step`, `choice`), `game_complete` (`outcome`, `legal_shield`, `domain_health`), `game_share_click`, `game_export_png`.
   - `tools/preflight`: `preflight_scan_start`, `preflight_scan_complete` (`spf_status`, `dmarc_status`, `mx_provider`, NO domain PII stored unless opted in), `header_analyzer_run`, `warmup_plan_generate`, `preflight_export_png`.
   - `tools/tco`: `tco_stack_configure` (`tool_count`, `team_size`), `tco_export_png`, `tco_print_a4`.
   - `tools/scope-builder`: `scope_tier_select` (`tier`, `addon`), `scope_print_sow`.
   - Conversions (`UnlockDrawer` / forms): `unlock_drawer_open` (`tool_id`, `intent`), `unlock_submit` (`tool_id`, `intent`, `crm`, `reps`, `markets`, `icp_tier`, `marketing_opt_in`, zero email/PII), `doi_confirm_complete`.
5. **Vercel Edge Middleware Crawler Beacon (`Verluna/middleware.ts`, Call Made):**
   - Runs as Vercel Routing Middleware on public routes + `/llms.txt` + `/robots.txt` + `/sitemap.xml` (excludes static assets `/images/`, `/logos/`, `/media/`, `/_astro/`).
   - Checks `User-Agent` against a curated bot regex (`Googlebot`, `Bingbot`, `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `PerplexityBot`, `Applebot`, `DuckDuckBot`, `LinkedInBot`, `Slackbot`, `Twitterbot`). Because only matched automated bot headers are inspected and forwarded (no human visitor data or PII), global Vercel Edge execution complies with EU GDPR residency.
   - Checks `pathname` against a small build-time list of valid static routes to set `route_known: 1|0` (enabling 404 bot-probe detection without proxying static files).
   - On match, fires non-blocking `waitUntil(fetch('https://api.verluna.de/api/public/crawl', ...))` with `X-Verluna-Crawl-Secret`. Zero latency added to page response.

### Phase 3: Marketing & Growth Dashboard in `studio.verluna.de` + Search Console Sync (`verluna-relay`)
Turns raw telemetry into an executive marketing cockpit.
1. **Dashboard API (`verluna-relay/src/index.ts`):**
   - `GET /api/marketing/summary?range=7d|30d|90d` (protected by existing `studio.verluna.de` auth): returns
     - **Traffic & Channels:** unique sessions, pageviews, top landing pages, top referrers, UTM campaign breakdown, country breakdown.
     - **Lab & Conversion Funnels:** step-by-step funnel conversion rates for each of the 4 Verluna Labs tools (`visit -> start -> complete -> export/unlock`) and ICP tier breakdown (`icp_primary` vs `icp_legacy_crm` vs `anti_icp`).
     - **SEO Performance:** top queries, pages, clicks, impressions, CTR, avg position from `mkt_search_console`.
     - **GEO & Crawler Health:** crawl volume by bot (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `ClaudeBot`, `PerplexityBot`, etc.), `/llms.txt` fetch trends, and most/least crawled pages.
2. **Search Console & Bing Cron Sync (`verluna-relay`, Call Made):**
   - Daily cron (existing `0 8 * * *` slot) fetches yesterday's search analytics from **Google Search Console API** (service account JWT, configurable `GSC_SITE_URL` supporting `sc-domain:verluna.de` or `https://verluna.de/`) and **Bing Webmaster API** (API key), upserts into `mkt_search_console`.
   - If GSC or Bing Worker secrets are not yet provisioned, the cron safely no-ops and the Studio SEO panel renders a clear "Not connected yet" setup prompt so Phase 3 deploys cleanly without blocking on external credentials.
   - Daily midnight UTC (`0 0 * * *`) salt rotation/purge (`mkt_daily_salt`) and daily `mkt_daily_rollups` + 90-day raw event pruning job.
3. **Marketing & Growth Tab in `studio.verluna.de` (`verluna-relay/mini-app/src/`):**
   - Adds a dedicated **Marketing** view inside the existing Studio UI with 4 clean panels:
     1. Overview KPIs + 30-day trend sparkline (Sessions, Tool Completions, Qualified Unlocks, AI/Search Crawls).
     2. Acquisition & UTMs (Referrers, UTM Campaigns, Countries).
     3. Lab Funnels (visual conversion bars for `survive-eu`, `preflight`, `tco`, `scope-builder` + Unlock/SOW intent).
     4. SEO & GEO Crawlers (Top Search Queries + Bot Crawl Matrix including `/llms.txt` hits).
4. **Weekly Marketing Digest (Telegram):**
   - Hooks into the existing Monday `30 7 * * MON` cron in `verluna-relay` to send a crisp weekly summary (sessions WoW, top channel, top lab conversion, new AI crawler hits, top GSC query) to your HQ Telegram chat.

### Phase 4 (Dormant / Post-Revenue): Paid Social Ads & Consent Activation
Not built into production runtime until you land revenue and decide to run ads; designed now so activation is clean and zero-rewrite.
1. **TDDDG § 25 Opt-In Consent Banner:** Lightweight first-party CMP (`Necessary` vs `Marketing / Ads`) with equal-weight "Accept" / "Decline" buttons, persisted consent log, and footer "Cookie Settings" reopen link.
2. **Ad Pixel, Click-ID & CAPI Adapters:** Plug into `verlunaTrack()` only when `consent.marketing === true` (and enable consented `sessionStorage`/cookie click-ID persistence only after opt-in):
   - LinkedIn Insight Tag + Conversions API (CAPI) using `li_fat_id`.
   - Google Ads / Enhanced Conversions using `gclid`.
   - Meta Pixel + CAPI using `fbclid`.
3. **Legal Update:** Add active ad platforms and Art. 28 AVV / DPF disclosures to `datenschutz.astro` before enabling the feature flag.

---

## 6. What Is Left to the Builder

- Exact TypeScript types, SQL index tuning, and CORS origin helpers inside `verluna-relay`.
- Exact visual layout/charting components inside `studio.verluna.de` (matching its existing Vite/React design tokens).
- Exact JSON-LD copy details for each of the 14 pages (derived directly from existing page copy and `llms.txt`).
- Exact Vercel Middleware file placement for static Astro (`middleware.ts` at project root using Vercel's standard Edge Middleware runtime).
- Unit tests (`vitest`) for event payload sanitization (PII stripping), bot User-Agent classification, daily hash rotation, and funnel aggregation queries.

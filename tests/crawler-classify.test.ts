import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  classifyCrawler,
  isKnownRoute,
  shouldInspectPath,
} from '../src/lib/crawler-classify';
import middleware from '../middleware';

describe('Crawler Classifier & Path Helpers (src/lib/crawler-classify.ts)', () => {
  it('classifies search, ai_search, ai_training, social_preview, and other crawlers, returning null for browsers', () => {
    expect(classifyCrawler('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toEqual({
      botName: 'Googlebot',
      botCategory: 'search',
    });
    expect(classifyCrawler('Mozilla/5.0 (compatible; Bingbot/2.0; +http://www.bing.com/bingbot.htm)')).toEqual({
      botName: 'Bingbot',
      botCategory: 'search',
    });
    expect(classifyCrawler('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot')).toEqual({
      botName: 'OAI-SearchBot',
      botCategory: 'ai_search',
    });
    expect(classifyCrawler('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot')).toEqual({
      botName: 'PerplexityBot',
      botCategory: 'ai_search',
    });
    expect(classifyCrawler('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)')).toEqual({
      botName: 'ClaudeBot',
      botCategory: 'ai_training',
    });
    expect(classifyCrawler('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot')).toEqual({
      botName: 'GPTBot',
      botCategory: 'ai_training',
    });
    expect(classifyCrawler('LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)')).toEqual({
      botName: 'LinkedInBot',
      botCategory: 'social_preview',
    });
    expect(classifyCrawler('Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)')).toEqual({
      botName: 'AhrefsBot',
      botCategory: 'other',
    });

    const chromeUa =
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    expect(classifyCrawler(chromeUa)).toBeNull();
    expect(classifyCrawler('')).toBeNull();
  });

  it('filters out static asset prefixes and favicon while inspecting pages and crawl files', () => {
    expect(shouldInspectPath('/images/team/tolga-oral.png')).toBe(false);
    expect(shouldInspectPath('/_astro/main.abc123.js')).toBe(false);
    expect(shouldInspectPath('/logos/hubspot.svg')).toBe(false);
    expect(shouldInspectPath('/media/s3_w1.mp4')).toBe(false);
    expect(shouldInspectPath('/avatars/ceo.jpg')).toBe(false);
    expect(shouldInspectPath('/og/verluna-og.png')).toBe(false);
    expect(shouldInspectPath('/favicon.svg')).toBe(false);

    expect(shouldInspectPath('/llms.txt')).toBe(true);
    expect(shouldInspectPath('/robots.txt')).toBe(true);
    expect(shouldInspectPath('/sitemap-index.xml')).toBe(true);
    expect(shouldInspectPath('/tools/preflight')).toBe(true);
    expect(shouldInspectPath('/')).toBe(true);
  });

  it('validates known static routes and crawler metadata endpoints', () => {
    expect(isKnownRoute('/')).toBe(true);
    expect(isKnownRoute('/tools/preflight')).toBe(true);
    expect(isKnownRoute('/tools/preflight/')).toBe(true);
    expect(isKnownRoute('/tools/tco')).toBe(true);
    expect(isKnownRoute('/tools/scope-builder')).toBe(true);
    expect(isKnownRoute('/pricing')).toBe(true);
    expect(isKnownRoute('/playbooks')).toBe(true);
    expect(isKnownRoute('/results')).toBe(true);
    expect(isKnownRoute('/survive-eu')).toBe(true);
    expect(isKnownRoute('/chaos')).toBe(true);
    expect(isKnownRoute('/confirm')).toBe(true);
    expect(isKnownRoute('/datenschutz')).toBe(true);
    expect(isKnownRoute('/impressum')).toBe(true);
    expect(isKnownRoute('/llms.txt')).toBe(true);
    expect(isKnownRoute('/robots.txt')).toBe(true);
    expect(isKnownRoute('/sitemap-index.xml')).toBe(true);
    expect(isKnownRoute('/sitemap-0.xml')).toBe(true);

    expect(isKnownRoute('/wp-login.php')).toBe(false);
    expect(isKnownRoute('/.env')).toBe(false);
  });
});

describe('Vercel Edge Middleware (middleware.ts)', () => {
  const originalFetch = globalThis.fetch;
  const originalSecret = process.env.VERLUNA_CRAWL_SECRET;

  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    Object.defineProperty(globalThis, 'fetch', {
      value: fetchMock,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'fetch', {
      value: originalFetch,
      configurable: true,
      writable: true,
    });
    if (originalSecret === undefined) {
      delete process.env.VERLUNA_CRAWL_SECRET;
    } else {
      process.env.VERLUNA_CRAWL_SECRET = originalSecret;
    }
    vi.restoreAllMocks();
  });

  it('fails open and returns passthrough next() without calling fetch when VERLUNA_CRAWL_SECRET is unset', () => {
    delete process.env.VERLUNA_CRAWL_SECRET;

    const req = new Request('https://verluna.de/tools/preflight', {
      headers: { 'user-agent': 'Googlebot/2.1' },
    });
    const waitUntil = vi.fn();

    const result = middleware(req, { waitUntil });
    expect(result).toBeInstanceOf(Response);
    expect(result.headers.get('x-middleware-next')).toBe('1');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it('skips static assets and normal browsers even when VERLUNA_CRAWL_SECRET is set', () => {
    process.env.VERLUNA_CRAWL_SECRET = 'test-crawl-secret';
    const waitUntil = vi.fn();

    const assetReq = new Request('https://verluna.de/images/team/tolga-oral.png', {
      headers: { 'user-agent': 'Googlebot/2.1' },
    });
    expect(middleware(assetReq, { waitUntil }).headers.get('x-middleware-next')).toBe('1');

    const browserReq = new Request('https://verluna.de/pricing', {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
    });
    expect(middleware(browserReq, { waitUntil }).headers.get('x-middleware-next')).toBe('1');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(waitUntil).not.toHaveBeenCalled();
  });

  it('logs matched bot hits asynchronously via waitUntil and returns next()', async () => {
    process.env.VERLUNA_CRAWL_SECRET = 'test-crawl-secret';
    const pending: Promise<unknown>[] = [];
    const waitUntil = vi.fn((promise: Promise<unknown>) => {
      pending.push(promise);
    });

    const req = new Request('https://verluna.de/llms.txt', {
      headers: {
        'user-agent': 'OAI-SearchBot/1.0 (+https://openai.com/searchbot)',
        'x-vercel-ip-country': 'DE',
      },
    });

    const result = middleware(req, { waitUntil });
    expect(result.headers.get('x-middleware-next')).toBe('1');
    expect(waitUntil).toHaveBeenCalledTimes(1);

    await Promise.all(pending);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.verluna.de/api/public/crawl');
    expect(init.method).toBe('POST');
    expect(init.headers['X-Verluna-Crawl-Secret']).toBe('test-crawl-secret');
    expect(init.headers['Content-Type']).toBe('application/json');

    const payload = JSON.parse(init.body);
    expect(payload).toEqual({
      bot_name: 'OAI-SearchBot',
      bot_category: 'ai_search',
      path: '/llms.txt',
      route_known: true,
      country: 'DE',
      user_agent_short: 'OAI-SearchBot/1.0 (+https://openai.com/searchbot)',
    });
  });

  it('marks unknown probe paths as route_known: false and swallows fetch rejections', async () => {
    process.env.VERLUNA_CRAWL_SECRET = 'test-crawl-secret';
    fetchMock.mockRejectedValueOnce(new Error('network timeout'));
    const pending: Promise<unknown>[] = [];
    const waitUntil = vi.fn((promise: Promise<unknown>) => {
      pending.push(promise);
    });

    const req = new Request('https://verluna.de/wp-login.php', {
      headers: { 'user-agent': 'GPTBot/1.2' },
    });

    const result = middleware(req, { waitUntil });
    expect(result.headers.get('x-middleware-next')).toBe('1');
    expect(waitUntil).toHaveBeenCalledTimes(1);

    await expect(Promise.all(pending)).resolves.toBeDefined();

    const [, init] = fetchMock.mock.calls[0];
    const payload = JSON.parse(init.body);
    expect(payload.bot_name).toBe('GPTBot');
    expect(payload.bot_category).toBe('ai_training');
    expect(payload.path).toBe('/wp-login.php');
    expect(payload.route_known).toBe(false);
  });
});

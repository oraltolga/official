import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TELEMETRY_ENDPOINT,
  parseUtmParams,
  registerTelemetryAdapter,
  trackEvent,
  type TelemetryPayload,
} from '../src/lib/telemetry';

const root = resolve(import.meta.dirname, '..');
const telemetryPath = resolve(root, 'src/lib/telemetry.ts');

describe('Cookieless Client Telemetry (src/lib/telemetry.ts)', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalNavigator = globalThis.navigator;
  const originalFetch = globalThis.fetch;

  let sendBeaconMock: ReturnType<typeof vi.fn>;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendBeaconMock = vi.fn().mockReturnValue(true);
    fetchMock = vi.fn().mockResolvedValue({ ok: true });

    const fakeWindow: Record<string, unknown> = {
      location: {
        pathname: '/tools/preflight',
        search: '?utm_source=linkedin&utm_medium=organic&utm_campaign=q1_launch&foo=bar',
        hostname: 'verluna.de',
        origin: 'https://verluna.de',
      },
      innerWidth: 1280,
      __verlunaOptOut: false,
      addEventListener: vi.fn(),
    };

    const cookieTrap = vi.fn(() => {
      throw new Error('document.cookie must never be accessed');
    });

    const fakeDocument: Record<string, unknown> = {
      referrer: 'https://www.google.com/search?q=verluna',
      addEventListener: vi.fn(),
    };
    Object.defineProperty(fakeDocument, 'cookie', {
      get: cookieTrap,
      set: cookieTrap,
    });

    const fakeNavigator: Record<string, unknown> = {
      doNotTrack: '0',
      sendBeacon: sendBeaconMock,
    };

    Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: fakeNavigator, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'fetch', { value: fetchMock, configurable: true, writable: true });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: originalDocument, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'fetch', { value: originalFetch, configurable: true, writable: true });
    vi.restoreAllMocks();
  });

  it('extracts UTM params cleanly and ignores non-UTM params', () => {
    const utms = parseUtmParams(
      '?utm_source=linkedin&utm_medium=organic&utm_campaign=q1_launch&utm_content=hero&utm_term=eu_gtm&ref=abc&fbclid=123',
    );
    expect(utms).toEqual({
      utm_source: 'linkedin',
      utm_medium: 'organic',
      utm_campaign: 'q1_launch',
      utm_content: 'hero',
      utm_term: 'eu_gtm',
    });

    expect(parseUtmParams('')).toEqual({});
    expect(parseUtmParams('?foo=bar&utm_source=')).toEqual({});
  });

  it('never references document.cookie, localStorage, or sessionStorage in source or runtime', () => {
    const source = readFileSync(telemetryPath, 'utf-8');
    expect(source).not.toContain('document.cookie');
    expect(source).not.toContain('localStorage');
    expect(source).not.toContain('sessionStorage');

    expect(() => trackEvent('page_view')).not.toThrow();
  });

  it('no-ops when window.__verlunaOptOut === true', () => {
    (globalThis.window as unknown as { __verlunaOptOut: boolean }).__verlunaOptOut = true;
    const customAdapter = vi.fn();
    registerTelemetryAdapter(customAdapter);

    trackEvent('cta_click', { label: 'hero_cta', location: 'hero' });

    expect(sendBeaconMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(customAdapter).not.toHaveBeenCalled();
  });

  it('no-ops when navigator.doNotTrack === "1"', () => {
    (globalThis.navigator as unknown as { doNotTrack: string }).doNotTrack = '1';
    const customAdapter = vi.fn();
    registerTelemetryAdapter(customAdapter);

    trackEvent('cta_click', { label: 'hero_cta', location: 'hero' });

    expect(sendBeaconMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(customAdapter).not.toHaveBeenCalled();
  });

  it('dispatches to firstPartyAdapter via sendBeacon and registered adapters', () => {
    const received: TelemetryPayload[] = [];
    registerTelemetryAdapter((payload) => {
      received.push(payload);
    });

    trackEvent('preflight_scan_complete', {
      spf_status: 'pass',
      dmarc_status: 'reject',
      mx_provider: 'google',
    });

    expect(sendBeaconMock).toHaveBeenCalledTimes(1);
    const [url, body] = sendBeaconMock.mock.calls[0];
    expect(url).toBe(TELEMETRY_ENDPOINT);
    expect(body).toBeInstanceOf(Blob);

    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({
      event_name: 'preflight_scan_complete',
      path: '/tools/preflight',
      referrer_host: 'www.google.com',
      utm_source: 'linkedin',
      utm_medium: 'organic',
      utm_campaign: 'q1_launch',
      device_type: 'desktop',
      props: {
        spf_status: 'pass',
        dmarc_status: 'reject',
        mx_provider: 'google',
      },
    });
  });

  it('falls back to fetch with keepalive when sendBeacon is unavailable or returns false', () => {
    sendBeaconMock.mockReturnValue(false);

    trackEvent('pricing_tier_select', { tier: 'sprint' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(TELEMETRY_ENDPOINT);
    expect(init.method).toBe('POST');
    expect(init.keepalive).toBe(true);
    expect(init.headers['Content-Type']).toBe('text/plain');
    const parsed = JSON.parse(init.body);
    expect(parsed.event_name).toBe('pricing_tier_select');
    expect(parsed.props).toEqual({ tier: 'sprint' });
  });

  it('produces a minified client bundle <= 2048 bytes gzipped', async () => {
    const result = await build({
      entryPoints: [telemetryPath],
      bundle: true,
      minify: true,
      format: 'esm',
      target: 'es2020',
      write: false,
    });

    expect(result.outputFiles).toHaveLength(1);
    const gzippedBytes = gzipSync(result.outputFiles[0].contents).length;
    expect(gzippedBytes).toBeLessThanOrEqual(2048);
  });
});

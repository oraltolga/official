export const TELEMETRY_ENDPOINT = 'https://api.verluna.de/api/public/telemetry';

export type TelemetryEventName =
  | 'page_view'
  | 'outbound_click'
  | 'cta_click'
  | 'scroll_50'
  | 'scroll_90'
  | 'pricing_tier_select'
  | 'playbook_view'
  | 'llms_link_click'
  | 'game_start'
  | 'game_decision'
  | 'game_complete'
  | 'game_share_click'
  | 'game_export_png'
  | 'preflight_scan_start'
  | 'preflight_scan_complete'
  | 'header_analyzer_run'
  | 'warmup_plan_generate'
  | 'preflight_export_png'
  | 'tco_stack_configure'
  | 'tco_export_png'
  | 'tco_print_a4'
  | 'scope_tier_select'
  | 'scope_print_sow'
  | 'unlock_drawer_open'
  | 'unlock_submit'
  | 'doi_confirm_complete';

export type TelemetryProps = Record<string, string | number | boolean>;

export interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
}

export interface TelemetryPayload extends UtmParams {
  event_name: TelemetryEventName;
  path: string;
  referrer_host?: string;
  device_type?: 'desktop' | 'mobile' | 'tablet';
  props?: TelemetryProps;
}

export type TelemetryAdapter = (payload: TelemetryPayload) => void;

declare global {
  interface Window {
    verlunaTrack?: (eventName: TelemetryEventName, props?: TelemetryProps) => void;
    __verlunaOptOut?: boolean;
  }
}

const UTM_KEYS: (keyof UtmParams)[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
];

export function parseUtmParams(search: string): UtmParams {
  const out: UtmParams = {};
  if (!search) return out;
  const params = new URLSearchParams(search);
  for (const key of UTM_KEYS) {
    const val = params.get(key)?.trim();
    if (val) out[key] = val;
  }
  return out;
}

function isOptedOut(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.__verlunaOptOut === true) return true;
  if (typeof navigator !== 'undefined' && navigator.doNotTrack === '1') return true;
  return false;
}

function getDeviceType(): 'desktop' | 'mobile' | 'tablet' {
  const w = window.innerWidth || 1280;
  return w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
}

function getReferrerHost(): string | undefined {
  if (typeof document === 'undefined' || !document.referrer) return undefined;
  try {
    const host = new URL(document.referrer).hostname;
    if (host && host !== window.location.hostname) return host;
  } catch {
    // ignore malformed referrer
  }
  return undefined;
}

function firstPartyAdapter(payload: TelemetryPayload): void {
  const body = JSON.stringify(payload);
  if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const sent = navigator.sendBeacon(
      TELEMETRY_ENDPOINT,
      new Blob([body], { type: 'text/plain' }),
    );
    if (sent) return;
  }
  if (typeof fetch === 'function') {
    fetch(TELEMETRY_ENDPOINT, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'text/plain' },
      keepalive: true,
    }).catch(() => {});
  }
}

const adapters: TelemetryAdapter[] = [firstPartyAdapter];

export function registerTelemetryAdapter(adapter: TelemetryAdapter): void {
  adapters.push(adapter);
}

export function trackEvent(eventName: TelemetryEventName, props?: TelemetryProps): void {
  if (isOptedOut()) return;

  const payload: TelemetryPayload = {
    event_name: eventName,
    path: window.location?.pathname || '/',
    device_type: getDeviceType(),
    ...parseUtmParams(window.location?.search || ''),
  };

  const refHost = getReferrerHost();
  if (refHost) payload.referrer_host = refHost;
  if (props && Object.keys(props).length > 0) payload.props = props;

  for (const adapter of adapters) {
    try {
      adapter(payload);
    } catch {
      // isolate adapter errors
    }
  }
}

let initialized = false;

export function initTelemetry(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;
  window.verlunaTrack = trackEvent;

  trackEvent('page_view');

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const tracked = target.closest('[data-track]');
    if (tracked) {
      const label = tracked.getAttribute('data-track') || '';
      const location = tracked.getAttribute('data-track-location') || '';
      const href = tracked.getAttribute('href') || '';
      const props: TelemetryProps = { label };
      if (location) props.location = location;
      if (href) props.target = href;
      trackEvent('cta_click', props);
    }

    const anchor = target.closest('a[href]');
    if (anchor) {
      const href = anchor.getAttribute('href') || '';
      if (href === '/llms.txt' || href.endsWith('/llms.txt')) {
        trackEvent('llms_link_click', { target: href });
        return;
      }
      if (href.startsWith('http://') || href.startsWith('https://')) {
        try {
          const url = new URL(href);
          if (url.origin !== window.location.origin) {
            trackEvent('outbound_click', { host: url.hostname, target: url.pathname });
          }
        } catch {
          // ignore malformed href
        }
      }
    }
  });

  let sent50 = false;
  let sent90 = false;
  const onScroll = () => {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    const pct = window.scrollY / max;
    if (!sent50 && pct >= 0.5) {
      sent50 = true;
      trackEvent('scroll_50');
    }
    if (!sent90 && pct >= 0.9) {
      sent90 = true;
      trackEvent('scroll_90');
      window.removeEventListener('scroll', onScroll);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  initTelemetry();
}

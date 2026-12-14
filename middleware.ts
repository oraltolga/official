import { next, waitUntil as vercelWaitUntil } from '@vercel/functions';
import {
  classifyCrawler,
  isKnownRoute,
  shouldInspectPath,
} from './src/lib/crawler-classify.js';

export const CRAWL_ENDPOINT = 'https://api.verluna.de/api/public/crawl';

export const config = {
  runtime: 'nodejs',
  matcher: [
    '/((?!_astro/|images/|logos/|media/|avatars/|og/|favicon\\.svg$).*)',
  ],
};

export interface EdgeMiddlewareContext {
  waitUntil?: (promise: Promise<unknown>) => void;
}

/**
 * Vercel Routing Middleware that logs non-JS search and AI crawler hits
 * asynchronously to the Verluna EU Worker while passing all requests through.
 * Fails open when VERLUNA_CRAWL_SECRET is unset or when fetch fails.
 */
export default function middleware(
  request: Request,
  context?: EdgeMiddlewareContext,
): Response {
  const secret =
    typeof process !== 'undefined' ? process.env?.VERLUNA_CRAWL_SECRET?.trim() : undefined;
  if (!secret || typeof fetch !== 'function') {
    return next();
  }

  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return next();
  }

  if (!shouldInspectPath(pathname)) {
    return next();
  }

  const userAgent = request.headers.get('user-agent') ?? '';
  const match = classifyCrawler(userAgent);
  if (!match) {
    return next();
  }

  const country = request.headers.get('x-vercel-ip-country')?.trim() || undefined;
  const userAgentShort = userAgent.trim().slice(0, 160) || undefined;

  const payload = {
    bot_name: match.botName,
    bot_category: match.botCategory,
    path: pathname.slice(0, 300),
    route_known: isKnownRoute(pathname),
    ...(country ? { country } : {}),
    ...(userAgentShort ? { user_agent_short: userAgentShort } : {}),
  };

  const delivery = fetch(CRAWL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Verluna-Crawl-Secret': secret,
    },
    body: JSON.stringify(payload),
  }).catch(() => undefined);

  if (typeof context?.waitUntil === 'function') {
    context.waitUntil(delivery);
  } else {
    vercelWaitUntil(delivery);
  }

  return next();
}

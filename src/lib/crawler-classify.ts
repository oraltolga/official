export type BotCategory =
  | 'search'
  | 'ai_search'
  | 'ai_training'
  | 'social_preview'
  | 'other';

export interface CrawlerMatch {
  botName: string;
  botCategory: BotCategory;
}

interface CrawlerRule {
  pattern: RegExp;
  botName: string;
  botCategory: BotCategory;
}

const CRAWLER_RULES: readonly CrawlerRule[] = [
  // AI Search crawlers (match before generic bots)
  { pattern: /\bOAI-SearchBot\b/i, botName: 'OAI-SearchBot', botCategory: 'ai_search' },
  { pattern: /\bChatGPT-User\b/i, botName: 'ChatGPT-User', botCategory: 'ai_search' },
  { pattern: /\bPerplexityBot\b/i, botName: 'PerplexityBot', botCategory: 'ai_search' },
  { pattern: /\bPerplexity-User\b/i, botName: 'Perplexity-User', botCategory: 'ai_search' },
  { pattern: /\bClaude-SearchBot\b/i, botName: 'Claude-SearchBot', botCategory: 'ai_search' },
  { pattern: /\bClaude-User\b/i, botName: 'Claude-User', botCategory: 'ai_search' },
  { pattern: /\bYouBot\b/i, botName: 'YouBot', botCategory: 'ai_search' },
  { pattern: /\bMistralAI-User\b/i, botName: 'MistralAI-User', botCategory: 'ai_search' },
  { pattern: /\bDuckAssistBot\b/i, botName: 'DuckAssistBot', botCategory: 'ai_search' },

  // AI Training crawlers (match Applebot-Extended and Google-Extended before search rules)
  { pattern: /\bGPTBot\b/i, botName: 'GPTBot', botCategory: 'ai_training' },
  { pattern: /\bClaudeBot\b/i, botName: 'ClaudeBot', botCategory: 'ai_training' },
  { pattern: /\banthropic-ai\b/i, botName: 'anthropic-ai', botCategory: 'ai_training' },
  { pattern: /\bGoogle-Extended\b/i, botName: 'Google-Extended', botCategory: 'ai_training' },
  { pattern: /\bGoogleOther\b/i, botName: 'GoogleOther', botCategory: 'ai_training' },
  { pattern: /\bApplebot-Extended\b/i, botName: 'Applebot-Extended', botCategory: 'ai_training' },
  { pattern: /\bCCBot\b/i, botName: 'CCBot', botCategory: 'ai_training' },
  { pattern: /\bBytespider\b/i, botName: 'Bytespider', botCategory: 'ai_training' },
  { pattern: /\bmeta-externalagent\b/i, botName: 'meta-externalagent', botCategory: 'ai_training' },
  { pattern: /\bFacebookBot\b/i, botName: 'FacebookBot', botCategory: 'ai_training' },
  { pattern: /\bAmazonbot\b/i, botName: 'Amazonbot', botCategory: 'ai_training' },
  { pattern: /\bcohere-ai\b/i, botName: 'cohere-ai', botCategory: 'ai_training' },
  { pattern: /\bDiffbot\b/i, botName: 'Diffbot', botCategory: 'ai_training' },
  { pattern: /\bOmgilibot\b/i, botName: 'Omgilibot', botCategory: 'ai_training' },

  // Search engine crawlers
  { pattern: /\bGooglebot\b/i, botName: 'Googlebot', botCategory: 'search' },
  { pattern: /\bBingbot\b/i, botName: 'Bingbot', botCategory: 'search' },
  { pattern: /\bDuckDuckBot\b/i, botName: 'DuckDuckBot', botCategory: 'search' },
  { pattern: /\bApplebot\b/i, botName: 'Applebot', botCategory: 'search' },
  { pattern: /\bYandexBot\b/i, botName: 'YandexBot', botCategory: 'search' },
  { pattern: /\bBaiduspider\b/i, botName: 'Baiduspider', botCategory: 'search' },
  { pattern: /\bQwantbot\b/i, botName: 'Qwantbot', botCategory: 'search' },
  { pattern: /\bSeznamBot\b/i, botName: 'SeznamBot', botCategory: 'search' },
  { pattern: /\bMojeekBot\b/i, botName: 'MojeekBot', botCategory: 'search' },

  // Social preview fetchers
  { pattern: /\bLinkedInBot\b/i, botName: 'LinkedInBot', botCategory: 'social_preview' },
  { pattern: /\bTwitterbot\b/i, botName: 'Twitterbot', botCategory: 'social_preview' },
  { pattern: /\bSlackbot\b/i, botName: 'Slackbot', botCategory: 'social_preview' },
  { pattern: /\bDiscordbot\b/i, botName: 'Discordbot', botCategory: 'social_preview' },
  { pattern: /\bWhatsApp\b/i, botName: 'WhatsApp', botCategory: 'social_preview' },
  { pattern: /\bTelegramBot\b/i, botName: 'TelegramBot', botCategory: 'social_preview' },
  { pattern: /\bfacebookexternalhit\b/i, botName: 'facebookexternalhit', botCategory: 'social_preview' },
  { pattern: /\bPinterestbot\b/i, botName: 'Pinterestbot', botCategory: 'social_preview' },

  // Other SEO, monitoring, and archival bots
  { pattern: /\bAhrefsBot\b/i, botName: 'AhrefsBot', botCategory: 'other' },
  { pattern: /\bSemrushBot\b/i, botName: 'SemrushBot', botCategory: 'other' },
  { pattern: /\bMJ12bot\b/i, botName: 'MJ12bot', botCategory: 'other' },
  { pattern: /\bDotBot\b/i, botName: 'DotBot', botCategory: 'other' },
  { pattern: /\bPetalBot\b/i, botName: 'PetalBot', botCategory: 'other' },
  { pattern: /\bDataForSeoBot\b/i, botName: 'DataForSeoBot', botCategory: 'other' },
  { pattern: /\bUptimeRobot\b/i, botName: 'UptimeRobot', botCategory: 'other' },
  { pattern: /\bia_archiver\b/i, botName: 'ia_archiver', botCategory: 'other' },
  { pattern: /\bScreaming Frog\b/i, botName: 'Screaming Frog', botCategory: 'other' },
];

const GENERIC_BOT_TOKEN =
  /(?:^|[\s(/;])([A-Za-z0-9_-]+(?:bot|crawler|spider))(?:\/|\s*\+|;|\)|$)/i;

const SKIP_PATH_PREFIXES = [
  '/_astro/',
  '/images/',
  '/logos/',
  '/media/',
  '/avatars/',
  '/og/',
] as const;

const SKIP_EXACT_PATHS = new Set<string>(['/favicon.svg']);

const KNOWN_ROUTES = new Set<string>([
  '/',
  '/pricing',
  '/playbooks',
  '/results',
  '/survive-eu',
  '/chaos',
  '/confirm',
  '/datenschutz',
  '/impressum',
  '/tools/preflight',
  '/tools/scope-builder',
  '/tools/tco',
  '/llms.txt',
  '/robots.txt',
  '/sitemap-index.xml',
  '/sitemap-0.xml',
]);

/**
 * Classifies a User-Agent header into a known search, AI, or social crawler,
 * or returns null for standard human browser traffic.
 */
export function classifyCrawler(userAgent: string): CrawlerMatch | null {
  if (!userAgent || typeof userAgent !== 'string') return null;

  for (const rule of CRAWLER_RULES) {
    if (rule.pattern.test(userAgent)) {
      return { botName: rule.botName, botCategory: rule.botCategory };
    }
  }

  const genericMatch = GENERIC_BOT_TOKEN.exec(userAgent);
  if (genericMatch?.[1] && genericMatch[1].toLowerCase() !== 'cubot') {
    return { botName: genericMatch[1], botCategory: 'other' };
  }

  return null;
}

/**
 * Returns false for static asset paths that should bypass crawler telemetry,
 * while keeping pages and crawler files (/llms.txt, /robots.txt, sitemaps) active.
 */
export function shouldInspectPath(pathname: string): boolean {
  if (!pathname) return false;
  if (SKIP_EXACT_PATHS.has(pathname)) return false;
  return !SKIP_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Checks whether a request pathname matches a curated valid static route or
 * crawler metadata file on verluna.de.
 */
export function isKnownRoute(pathname: string): boolean {
  if (!pathname) return false;
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return KNOWN_ROUTES.has(normalized);
}

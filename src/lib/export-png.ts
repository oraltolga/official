export interface PngMetric {
  label: string;
  value: string;
  tone?: 'amber' | 'cyan' | 'positive' | 'warn' | 'neutral';
}

export interface PngCardSpec {
  kicker: string;
  title: string;
  subtitle?: string;
  badgeText: string;
  badgeTone: 'amber' | 'cyan' | 'positive' | 'warn';
  metrics: PngMetric[];
  footerLeft: string;
  footerRight: string;
}

const TONE_HEX: Record<NonNullable<PngMetric['tone']>, string> = {
  amber: '#f59e2d',
  cyan: '#4cd4ff',
  positive: '#4cc38a',
  warn: '#e57373',
  neutral: '#edf2f8',
};

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Safari-safe pure-SVG card builder (zero <foreignObject>, zero remote fonts).
 * Renders cleanly at 1200x630 for LinkedIn and Slack sharing.
 */
export function buildObsidianCardSvg(spec: PngCardSpec): string {
  const badgeColor = TONE_HEX[spec.badgeTone];
  const metricCount = Math.min(spec.metrics.length, 4);
  const gap = 20;
  const totalWidth = 1080;
  const cardWidth = Math.floor((totalWidth - gap * (metricCount - 1)) / Math.max(metricCount, 1));

  const metricTiles = spec.metrics.slice(0, 4).map((m, idx) => {
    const x = 60 + idx * (cardWidth + gap);
    const valColor = TONE_HEX[m.tone ?? 'neutral'];
    return `
      <rect x="${x}" y="318" width="${cardWidth}" height="170" rx="14" fill="#070a0f" stroke="rgba(226,236,248,0.14)" stroke-width="1.2" />
      <text x="${x + 24}" y="362" fill="#71839a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" letter-spacing="1.4">${esc(m.label.toUpperCase())}</text>
      <text x="${x + 24}" y="438" fill="${valColor}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="40" font-weight="600">${esc(m.value)}</text>
    `;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0e1420"/>
      <stop offset="100%" stop-color="#070a0f"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#0b0f16"/>
  <rect x="24" y="24" width="1152" height="582" rx="20" fill="url(#bg)" stroke="rgba(226,236,248,0.16)" stroke-width="1.5"/>
  <line x1="60" y1="108" x2="1140" y2="108" stroke="rgba(226,236,248,0.09)" stroke-width="1"/>
  <circle cx="72" cy="68" r="6" fill="#f59e2d"/>
  <text x="92" y="75" fill="#edf2f8" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700">Verluna</text>
  <text x="200" y="74" fill="#71839a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" letter-spacing="1.6">${esc(spec.kicker.toUpperCase())}</text>
  <rect x="820" y="46" width="320" height="40" rx="8" fill="rgba(7,10,15,0.9)" stroke="${badgeColor}" stroke-width="1.5"/>
  <text x="980" y="72" text-anchor="middle" fill="${badgeColor}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" font-weight="600">${esc(spec.badgeText)}</text>
  <text x="60" y="196" fill="#edf2f8" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="700">${esc(spec.title)}</text>
  ${spec.subtitle ? `<text x="60" y="246" fill="#a5b5c9" font-family="system-ui, -apple-system, sans-serif" font-size="24">${esc(spec.subtitle)}</text>` : ''}
  ${metricTiles}
  <line x1="60" y1="536" x2="1140" y2="536" stroke="rgba(226,236,248,0.09)" stroke-width="1"/>
  <text x="60" y="576" fill="#71839a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16">${esc(spec.footerLeft)}</text>
  <text x="1140" y="576" text-anchor="end" fill="#f59e2d" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="600">${esc(spec.footerRight)}</text>
</svg>`;
}

export async function exportCardToPng(
  spec: PngCardSpec,
  filename: string
): Promise<{ method: 'download' }> {
  const svgString = buildObsidianCardSvg(spec);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, 1200, 630);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG export failed'));
      }, 'image/png');
    });

    const dlUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = dlUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
    return { method: 'download' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

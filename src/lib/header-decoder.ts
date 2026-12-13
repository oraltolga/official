export interface HeaderDiagnostics {
  dkimAlgorithm: string;
  dkimAlgorithmNote: string;
  dkimSelector: string | null;
  dkimDomain: string | null;
  spfStatus: 'pass' | 'fail' | 'softfail' | 'neutral' | 'not_found';
  dmarcStatus: 'pass' | 'fail' | 'not_found';
  arcStatus: 'pass' | 'fail' | 'none';
  arcHops: number;
  rfc8058OneClick: boolean;
  m365Scl: string | null;
  m365Bcl: string | null;
}

export const SYNTHETIC_SAMPLE_HEADER = `Authentication-Results: mx.google.com;
       dkim=pass header.i=@outreach-eu.example.co.uk header.s=ed25519-2026 header.b=k9xQp2;
       spf=pass (google.com: domain of bounces@outreach-eu.example.co.uk designates 185.20.14.9 as permitted sender);
       dmarc=pass (p=QUARANTINE sp=QUARANTINE dis=NONE) header.from=outreach-eu.example.co.uk;
       arc=pass (i=1)
DKIM-Signature: v=1; a=ed25519-sha256; c=relaxed/relaxed; d=outreach-eu.example.co.uk; s=ed25519-2026; h=from:to:subject:date; bh=abc123; b=xyz789
ARC-Seal: i=1; a=rsa-sha256; cv=none; d=google.com; s=arc-20240605
List-Unsubscribe: <https://outreach-eu.example.co.uk/optout/123>, <mailto:optout@outreach-eu.example.co.uk>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
X-Forefront-Antispam-Report: CIP:185.20.14.9;CTRY:DE;LANG:en;SCL:1;SRV:;IPV:NLI;SFV:NSPM;BCL:0;`;

export function decodeRawHeaders(raw: string): HeaderDiagnostics {
  const unfolded = raw.replace(/\r?\n[ \t]+/g, ' ');

  const dkimLine = unfolded.match(/^DKIM-Signature:\s*(.+)$/im)?.[1] ?? '';
  const algo = dkimLine.match(/\ba=([a-z0-9-]+)/i)?.[1]?.toLowerCase() ?? 'not_found';
  const selector =
    dkimLine.match(/\bs=([^;\s]+)/i)?.[1] ??
    unfolded.match(/header\.s=([^;\s]+)/i)?.[1] ??
    null;
  const domain =
    dkimLine.match(/\bd=([^;\s]+)/i)?.[1] ??
    unfolded.match(/header\.i=@?([^;\s]+)/i)?.[1] ??
    null;

  let dkimAlgorithmNote = 'No DKIM-Signature header found in pasted snippet.';
  if (algo === 'ed25519-sha256') {
    dkimAlgorithmNote = 'Modern Ed25519 signature detected (compact 256-bit curve; do not test as RSA key length).';
  } else if (algo === 'rsa-sha256') {
    dkimAlgorithmNote = 'Standard RSA-SHA256 signature detected. Verify public DNS TXT key is >= 2048-bit.';
  } else if (algo === 'rsa-sha1') {
    dkimAlgorithmNote = 'Deprecated RSA-SHA1 algorithm detected. Rotate DKIM key to RSA-2048 SHA256 or Ed25519.';
  } else if (algo !== 'not_found') {
    dkimAlgorithmNote = `Detected algorithm tag a=${algo}.`;
  }

  const spfMatch = unfolded.match(/\bspf=(pass|fail|softfail|neutral)\b/i)?.[1]?.toLowerCase();
  const dmarcMatch = unfolded.match(/\bdmarc=(pass|fail)\b/i)?.[1]?.toLowerCase();
  const arcMatch = unfolded.match(/\barc=(pass|fail|none)\b/i)?.[1]?.toLowerCase();
  const arcHops = (unfolded.match(/^ARC-Seal:/gim) ?? []).length;

  const rfc8058OneClick =
    /List-Unsubscribe-Post:\s*List-Unsubscribe=One-Click/i.test(unfolded) &&
    /List-Unsubscribe:/i.test(unfolded);

  const scl = unfolded.match(/\bSCL:(-?\d+)/i)?.[1] ?? null;
  const bcl = unfolded.match(/\bBCL:(\d+)/i)?.[1] ?? null;

  return {
    dkimAlgorithm: algo,
    dkimAlgorithmNote,
    dkimSelector: selector,
    dkimDomain: domain,
    spfStatus: (spfMatch as HeaderDiagnostics['spfStatus']) ?? 'not_found',
    dmarcStatus: (dmarcMatch as HeaderDiagnostics['dmarcStatus']) ?? 'not_found',
    arcStatus: (arcMatch as HeaderDiagnostics['arcStatus']) ?? (arcHops > 0 ? 'pass' : 'none'),
    arcHops,
    rfc8058OneClick,
    m365Scl: scl,
    m365Bcl: bcl,
  };
}

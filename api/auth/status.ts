import crypto from 'node:crypto';

interface VercelLikeRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

function getHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const raw = headers[name.toLowerCase()] ?? headers[name];
  if (Array.isArray(raw)) return raw[0] || '';
  return raw || '';
}

function cleanSecretValue(raw: string | undefined): string {
  if (!raw) return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getSigningSecret(): string {
  const explicit = cleanSecretValue(process.env.SESSION_SECRET);
  if (explicit) return explicit;
  const fallback = cleanSecretValue(process.env.ADMIN_PASSWORD);
  if (fallback) {
    return crypto
      .createHash('sha256')
      .update(`kkr-session:${fallback}`)
      .digest('hex');
  }
  return '';
}

function verifyBearerToken(
  authHeader: string,
  signingSecret: string
): { username: string } | null {
  if (!signingSecret || !authHeader || !/^bearer\s+/i.test(authHeader)) return null;
  const token = authHeader.replace(/^bearer\s+/i, '').trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', signingSecret)
    .update(payloadB64)
    .digest('base64url');
  if (!timingSafeEqualStrings(sigB64, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { sid?: string; sub?: string; exp?: number };

    if (
      typeof parsed.sid !== 'string' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    if (parsed.exp <= Date.now()) return null;
    return { username: parsed.sub };
  } catch {
    return null;
  }
}

export default function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): void {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
    return;
  }

  const envPassword = cleanSecretValue(process.env.ADMIN_PASSWORD);
  const authHeader = getHeader(req.headers, 'authorization');
  const verified = verifyBearerToken(authHeader, getSigningSecret());

  res.status(200).json({
    needsSetup: !envPassword,
    authenticated: Boolean(verified),
    username: verified?.username || null,
  });
}

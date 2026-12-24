import crypto from 'node:crypto';

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const AUTH_RATE_WINDOW_MS = 5 * 60 * 1000;
const AUTH_RATE_MAX_ATTEMPTS = 25;
const authRateBuckets = new Map<string, number[]>();

interface VercelLikeRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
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

function isAuthRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const windowStart = now - AUTH_RATE_WINDOW_MS;
  const recent = (authRateBuckets.get(clientKey) || []).filter((ts) => ts > windowStart);
  if (recent.length >= AUTH_RATE_MAX_ATTEMPTS) {
    authRateBuckets.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  authRateBuckets.set(clientKey, recent);
  return false;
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

function createSessionToken(username: string, signingSecret: string): string {
  const sid = crypto.randomBytes(24).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const payloadB64 = Buffer.from(JSON.stringify({ sid, sub: username, exp })).toString(
    'base64url'
  );
  const sigB64 = crypto
    .createHmac('sha256', signingSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export default function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): void {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
    return;
  }

  const forwarded = getHeader(req.headers, 'x-forwarded-for');
  const clientIp = forwarded.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
  if (isAuthRateLimited(clientIp)) {
    res.status(429).json({
      code: 'RATE_LIMITED',
      error: 'Too many login attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  const envPassword = cleanSecretValue(process.env.ADMIN_PASSWORD);
  if (!envPassword) {
    res.status(409).json({
      code: 'SETUP_REQUIRED',
      error: 'ADMIN_PASSWORD is not configured in Vercel Environment Variables.',
    });
    return;
  }
  const envUsername = cleanSecretValue(process.env.ADMIN_USERNAME) || 'admin';

  let parsedBody: { username?: unknown; password?: unknown } = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as { username?: unknown; password?: unknown };
    } catch {
      res.status(400).json({ code: 'INVALID_JSON', error: 'Invalid request body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as { username?: unknown; password?: unknown };
  }

  const username = typeof parsedBody.username === 'string' ? parsedBody.username.trim() : '';
  const password = typeof parsedBody.password === 'string' ? parsedBody.password : '';

  if (!username || !password) {
    res.status(400).json({
      code: 'INVALID_CREDENTIALS',
      error: 'Please enter both username and password.',
    });
    return;
  }

  const userOk = timingSafeEqualStrings(
    username.toLowerCase(),
    envUsername.toLowerCase()
  );
  const passOk = timingSafeEqualStrings(password, envPassword);

  if (!userOk || !passOk) {
    res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      error: 'Incorrect username or password.',
    });
    return;
  }

  const signingSecret = getSigningSecret();
  const token = createSessionToken(envUsername, signingSecret);

  res.status(200).json({
    success: true,
    token,
    username: envUsername,
  });
}

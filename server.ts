import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GRAPH_API_VERSION = 'v21.0';
const MAX_PDF_BYTES = 8 * 1024 * 1024; // 8 MB

// Ephemeral or env-backed HMAC signing key for server-verified Bearer sessions
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface ClaimedAdminRecord {
  username: string;
  salt: string;
  hashHex: string;
}

let claimedAdmin: ClaimedAdminRecord | null = null;
const activeSessions = new Map<string, { username: string; exp: number }>();

// In-memory sliding-window rate limiters per IP
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;

const authRateBuckets = new Map<string, number[]>();
const AUTH_RATE_WINDOW_MS = 5 * 60_000;
const AUTH_RATE_LIMIT_MAX = 15;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

function normalizePhoneDigits(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

function sanitizePdfFilename(raw: string): string {
  const base = raw.trim().replace(/[^A-Za-z0-9._-]/g, '_');
  const ensured = base.toLowerCase().endsWith('.pdf') ? base : `${base || 'Bill'}.pdf`;
  return ensured.slice(0, 80);
}

function sanitizeCaption(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function isValidPdfBuffer(buf: Buffer): boolean {
  if (buf.length < 16 || buf.length > MAX_PDF_BYTES) return false;
  // Must start with PDF magic header "%PDF-"
  return (
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  );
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

function isAuthRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (authRateBuckets.get(ip) || []).filter(
    (ts) => now - ts < AUTH_RATE_WINDOW_MS
  );
  if (timestamps.length >= AUTH_RATE_LIMIT_MAX) {
    authRateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  authRateBuckets.set(ip, timestamps);
  return false;
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string): { salt: string; hashHex: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hashHex };
}

function verifyPasswordScrypt(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envPassword = cleanSecretValue(process.env.ADMIN_PASSWORD);
  if (!envPassword) return null;
  const envUsername = cleanSecretValue(process.env.ADMIN_USERNAME) || 'admin';
  return { username: envUsername, password: envPassword };
}

function isAuthSetupRequired(): boolean {
  if (getEnvAdminCredentials()) return false;
  return claimedAdmin === null;
}

function createSessionToken(username: string): string {
  const now = Date.now();
  for (const [sid, session] of activeSessions.entries()) {
    if (session.exp <= now) activeSessions.delete(sid);
  }

  const sid = crypto.randomBytes(24).toString('hex');
  const exp = now + SESSION_TTL_MS;
  activeSessions.set(sid, { username, exp });

  const payloadB64 = Buffer.from(JSON.stringify({ sid, sub: username, exp })).toString(
    'base64url'
  );
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

function verifySessionToken(
  token: string
): { sid: string; username: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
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

    if (parsed.exp <= Date.now()) {
      activeSessions.delete(parsed.sid);
      return null;
    }

    const active = activeSessions.get(parsed.sid);
    if (!active || active.username !== parsed.sub || active.exp <= Date.now()) {
      return null;
    }

    return { sid: parsed.sid, username: parsed.sub };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !/^bearer\s+/i.test(header)) return null;
  const token = header.replace(/^bearer\s+/i, '').trim();
  return token || null;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      error: 'Please sign in to perform this action.',
    });
    return;
  }
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      error: 'Your session expired. Please sign in again.',
    });
    return;
  }
  next();
}

function getWhatsAppConfig(): {
  accessToken: string;
  phoneNumberId: string;
} {
  let accessToken = cleanSecretValue(process.env.WHATSAPP_ACCESS_TOKEN);
  if (/^bearer\s+/i.test(accessToken)) {
    accessToken = accessToken.replace(/^bearer\s+/i, '').trim();
  }
  const phoneNumberId = cleanSecretValue(process.env.WHATSAPP_PHONE_NUMBER_ID).replace(
    /[\s+-]/g,
    ''
  );
  return { accessToken, phoneNumberId };
}

interface MetaGraphError {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
  error_data?: { details?: string };
}

function formatMetaApiError(
  metaError: MetaGraphError | undefined,
  fallbackMessage: string
): { code: string; error: string; hint?: string } {
  const code = metaError?.code;
  const rawMessage = metaError?.message || '';
  const details = metaError?.error_data?.details || '';

  if (
    code === 190 ||
    /invalid oauth access token|cannot parse access token|error validating access token|session has expired/i.test(
      rawMessage
    )
  ) {
    return {
      code: 'INVALID_TOKEN',
      error: 'WhatsApp Access Token is invalid or expired.',
      hint: 'Open Meta for Developers → WhatsApp → API Setup, copy a fresh Access Token (starts with EAA...), and update WHATSAPP_ACCESS_TOKEN in Settings → Secrets.',
    };
  }

  if (
    code === 100 ||
    code === 803 ||
    /unsupported post request|object with id .* does not exist/i.test(rawMessage)
  ) {
    return {
      code: 'INVALID_PHONE_ID',
      error: 'WhatsApp Phone Number ID is invalid or lacks permission.',
      hint: 'Check WHATSAPP_PHONE_NUMBER_ID in Settings → Secrets — use Meta’s 15-digit Phone Number ID from WhatsApp → API Setup (not your 10-digit mobile number).',
    };
  }

  if (code === 131030) {
    return {
      code: 'RECIPIENT_NOT_ALLOWED',
      error: 'Recipient number is not in your Meta WhatsApp test list.',
      hint: 'In Meta for Developers → WhatsApp → API Setup, add this customer number under "To" phone numbers (or switch your Meta app to Live mode).',
    };
  }

  if (code === 131047) {
    return {
      code: 'WINDOW_CLOSED',
      error: 'Customer has not messaged your WhatsApp Business number in the last 24 hours.',
      hint: 'Ask the customer to send a quick "Hi" to your WhatsApp Business number first so WhatsApp allows direct PDF delivery.',
    };
  }

  if (code === 131026) {
    return {
      code: 'UNDELIVERABLE',
      error: 'This number is not reachable on WhatsApp.',
      hint: 'Verify the 10-digit WhatsApp mobile number and try again.',
    };
  }

  const combined = details && !rawMessage.includes(details)
    ? `${rawMessage} (${details})`
    : rawMessage || fallbackMessage;

  return {
    code: code ? `META_${code}` : 'WHATSAPP_API_ERROR',
    error: combined,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));

  // Ensure JSON parse / payload-too-large errors always return JSON instead of HTML
  app.use(
    (
      err: Error & { status?: number; type?: string },
      req: Request,
      res: Response,
      next: express.NextFunction
    ) => {
      if (req.path.startsWith('/api/')) {
        if (err.type === 'entity.too.large') {
          res.status(413).json({
            code: 'PAYLOAD_TOO_LARGE',
            error: 'Bill PDF is too large to send. Please reduce the number of items and try again.',
          });
          return;
        }
        res.status(err.status && err.status >= 400 && err.status < 500 ? err.status : 400).json({
          code: 'BAD_REQUEST',
          error: 'Invalid request data sent to server.',
        });
        return;
      }
      next(err);
    }
  );

  app.get('/api/auth/status', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const verified = token ? verifySessionToken(token) : null;
    res.json({
      needsSetup: isAuthSetupRequired(),
      authenticated: Boolean(verified),
      username: verified?.username || null,
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isAuthRateLimited(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    if (!isAuthSetupRequired()) {
      res.status(403).json({
        code: 'ALREADY_CONFIGURED',
        error: 'Counter login is already configured. Please sign in.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (username.length < 2 || username.length > 40) {
      res.status(400).json({
        code: 'INVALID_USERNAME',
        error: 'Username must be between 2 and 40 characters.',
      });
      return;
    }

    if (password.length < 3 || password.length > 128) {
      res.status(400).json({
        code: 'INVALID_PASSWORD',
        error: 'Password must be between 3 and 128 characters.',
      });
      return;
    }

    const { salt, hashHex } = hashPasswordScrypt(password);
    claimedAdmin = { username, salt, hashHex };
    const token = createSessionToken(username);

    res.json({
      success: true,
      token,
      username,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isAuthRateLimited(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many login attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    if (isAuthSetupRequired()) {
      res.status(409).json({
        code: 'SETUP_REQUIRED',
        error: 'No counter login is set up yet. Please create your login first.',
      });
      return;
    }

    const body = req.body as { username?: unknown; password?: unknown };
    const username = typeof body?.username === 'string' ? body.username.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({
        code: 'INVALID_CREDENTIALS',
        error: 'Please enter both username and password.',
      });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    let isValid = false;
    let resolvedUsername = username;

    if (envCreds) {
      const userOk = timingSafeEqualStrings(
        username.toLowerCase(),
        envCreds.username.toLowerCase()
      );
      const passOk = timingSafeEqualStrings(password, envCreds.password);
      isValid = userOk && passOk;
      resolvedUsername = envCreds.username;
    } else if (claimedAdmin) {
      const userOk = timingSafeEqualStrings(
        username.toLowerCase(),
        claimedAdmin.username.toLowerCase()
      );
      const passOk = verifyPasswordScrypt(
        password,
        claimedAdmin.salt,
        claimedAdmin.hashHex
      );
      isValid = userOk && passOk;
      resolvedUsername = claimedAdmin.username;
    }

    if (!isValid) {
      res.status(401).json({
        code: 'INVALID_CREDENTIALS',
        error: 'Incorrect username or password.',
      });
      return;
    }

    const token = createSessionToken(resolvedUsername);
    res.json({
      success: true,
      token,
      username: resolvedUsername,
    });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const verified = verifySessionToken(token);
      if (verified) {
        activeSessions.delete(verified.sid);
      }
    }
    res.json({ success: true });
  });

  app.get('/api/whatsapp-status', (_req: Request, res: Response) => {
    const { accessToken, phoneNumberId } = getWhatsAppConfig();
    const configured = Boolean(accessToken && /^\d{5,30}$/.test(phoneNumberId));
    res.json({ configured });
  });

  app.post('/api/send-whatsapp-pdf', requireAuth, async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'Too many send requests. Please wait a minute and try again.',
      });
      return;
    }

    const { accessToken, phoneNumberId } = getWhatsAppConfig();

    if (!accessToken || !phoneNumberId) {
      res.status(422).json({
        code: 'NOT_CONFIGURED',
        error:
          'Direct WhatsApp PDF delivery requires WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings → Secrets.',
      });
      return;
    }

    if (!/^\d{5,30}$/.test(phoneNumberId)) {
      res.status(422).json({
        code: 'INVALID_PHONE_ID',
        error: 'WHATSAPP_PHONE_NUMBER_ID must be a valid numeric Meta Phone Number ID.',
        hint: 'Copy the numeric Phone Number ID from Meta for Developers → WhatsApp → API Setup.',
      });
      return;
    }

    if (phoneNumberId.length <= 12) {
      res.status(422).json({
        code: 'INVALID_PHONE_ID',
        error:
          'WHATSAPP_PHONE_NUMBER_ID looks like a phone number instead of Meta’s Phone Number ID.',
        hint: 'In Meta for Developers → WhatsApp → API Setup, copy the 15-digit "Phone number ID" (not your 10-digit mobile number) and save it in Settings → Secrets.',
      });
      return;
    }

    const body = req.body as {
      phone?: unknown;
      filename?: unknown;
      pdfBase64?: unknown;
      caption?: unknown;
    };

    if (
      typeof body?.phone !== 'string' ||
      typeof body?.filename !== 'string' ||
      typeof body?.pdfBase64 !== 'string'
    ) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', error: 'Invalid request payload.' });
      return;
    }

    const recipientDigits = normalizePhoneDigits(body.phone);
    if (!recipientDigits) {
      res.status(400).json({
        code: 'INVALID_RECIPIENT',
        error: 'Please enter a valid 10-digit WhatsApp number.',
      });
      return;
    }

    const safeFilename = sanitizePdfFilename(body.filename);
    const safeCaption = sanitizeCaption(body.caption);
    const pdfBuffer = Buffer.from(body.pdfBase64, 'base64');
    if (!isValidPdfBuffer(pdfBuffer)) {
      res.status(400).json({
        code: 'INVALID_PDF',
        error: 'Invalid or oversized PDF document.',
      });
      return;
    }

    try {
      // Step 1: Upload PDF binary to Meta WhatsApp Media endpoint
      const formData = new FormData();
      formData.append('messaging_product', 'whatsapp');
      formData.append('type', 'application/pdf');
      formData.append(
        'file',
        new Blob([new Uint8Array(pdfBuffer)], { type: 'application/pdf' }),
        safeFilename
      );

      const uploadResponse = await fetch(
        `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/media`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: formData,
          signal: AbortSignal.timeout(25_000),
        }
      );

      const uploadJson = (await uploadResponse.json().catch(() => ({}))) as {
        id?: string;
        error?: MetaGraphError;
      };

      if (!uploadResponse.ok || !uploadJson.id) {
        const formatted = formatMetaApiError(
          uploadJson.error,
          'Failed to upload bill PDF to WhatsApp Cloud API.'
        );
        res.status(422).json(formatted);
        return;
      }

      // Step 2: Send the PDF document attachment directly to the recipient number
      const documentPayload: Record<string, string> = {
        id: uploadJson.id,
        filename: safeFilename,
      };
      if (safeCaption) {
        documentPayload.caption = safeCaption;
      }

      const sendResponse = await fetch(
        `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipientDigits,
            type: 'document',
            document: documentPayload,
          }),
          signal: AbortSignal.timeout(25_000),
        }
      );

      const sendJson = (await sendResponse.json().catch(() => ({}))) as {
        messages?: Array<{ id?: string }>;
        error?: MetaGraphError;
      };

      if (!sendResponse.ok) {
        const formatted = formatMetaApiError(
          sendJson.error,
          'WhatsApp rejected the document delivery request.'
        );
        res.status(422).json(formatted);
        return;
      }

      res.json({
        success: true,
        messageId: sendJson.messages?.[0]?.id || null,
        to: recipientDigits,
        filename: safeFilename,
      });
    } catch (err) {
      const isTimeout = err instanceof Error && err.name === 'TimeoutError';
      res.status(422).json({
        code: isTimeout ? 'TIMEOUT' : 'NETWORK_ERROR',
        error: isTimeout
          ? 'WhatsApp Cloud API timed out while uploading the PDF. Please try again.'
          : 'Unable to reach WhatsApp Cloud API right now. Please try again.',
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

import crypto from 'node:crypto';

const GRAPH_API_VERSION = 'v21.0';
const MAX_PDF_BYTES = 8 * 1024 * 1024; // 8 MB
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
const rateBuckets = new Map<string, number[]>();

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

interface MetaGraphError {
  message?: string;
  type?: string;
  code?: number;
  error_subcode?: number;
  error_data?: { details?: string };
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

function verifyBearerToken(
  authHeader: string,
  signingSecret: string
): { username: string } | null {
  if (!authHeader || !/^bearer\s+/i.test(authHeader)) return null;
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
  return (
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  );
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
      hint: 'Generate a fresh token in Meta for Developers → WhatsApp → API Setup and update WHATSAPP_ACCESS_TOKEN.',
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
      hint: 'Use Meta’s 15-digit Phone Number ID from WhatsApp → API Setup (not your 10-digit mobile number).',
    };
  }

  if (code === 131030) {
    return {
      code: 'RECIPIENT_NOT_ALLOWED',
      error: 'Recipient number is not in your Meta WhatsApp test list.',
      hint: 'Add this customer number under "To" phone numbers in Meta API Setup, or switch your Meta app to Live mode.',
    };
  }

  if (code === 131047) {
    return {
      code: 'WINDOW_CLOSED',
      error: 'Customer has not messaged your WhatsApp Business number in the last 24 hours.',
      hint: 'Ask the customer to send "Hi" to your WhatsApp Business number first so WhatsApp allows direct PDF delivery.',
    };
  }

  if (code === 131026) {
    return {
      code: 'UNDELIVERABLE',
      error: 'This number is not reachable on WhatsApp.',
      hint: 'Verify the 10-digit WhatsApp mobile number and try again.',
    };
  }

  const combined =
    details && !rawMessage.includes(details)
      ? `${rawMessage} (${details})`
      : rawMessage || fallbackMessage;

  return {
    code: code ? `META_${code}` : 'WHATSAPP_API_ERROR',
    error: combined,
  };
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
    return;
  }

  const signingSecret = cleanSecretValue(process.env.SESSION_SECRET);
  if (!signingSecret) {
    res.status(503).json({
      code: 'AUTH_NOT_CONFIGURED',
      error: 'Server authentication secret (SESSION_SECRET) is not configured.',
    });
    return;
  }

  const authHeader = getHeader(req.headers, 'authorization');
  if (!verifyBearerToken(authHeader, signingSecret)) {
    res.status(401).json({
      code: 'UNAUTHORIZED',
      error: 'Please sign in again to send bills via WhatsApp.',
    });
    return;
  }

  const forwarded = getHeader(req.headers, 'x-forwarded-for');
  const clientIp = forwarded.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';
  if (isRateLimited(clientIp)) {
    res.status(429).json({
      code: 'RATE_LIMITED',
      error: 'Too many send requests. Please wait a minute and try again.',
    });
    return;
  }

  let accessToken = cleanSecretValue(process.env.WHATSAPP_ACCESS_TOKEN);
  if (/^bearer\s+/i.test(accessToken)) {
    accessToken = accessToken.replace(/^bearer\s+/i, '').trim();
  }
  const phoneNumberId = cleanSecretValue(process.env.WHATSAPP_PHONE_NUMBER_ID).replace(
    /[\s+-]/g,
    ''
  );

  if (!accessToken || !phoneNumberId) {
    res.status(422).json({
      code: 'NOT_CONFIGURED',
      error:
        'Direct WhatsApp PDF delivery requires WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID environment variables.',
    });
    return;
  }

  if (!/^\d{5,30}$/.test(phoneNumberId) || phoneNumberId.length <= 12) {
    res.status(422).json({
      code: 'INVALID_PHONE_ID',
      error: 'WHATSAPP_PHONE_NUMBER_ID must be Meta’s 15-digit numeric Phone Number ID.',
      hint: 'Copy the numeric Phone Number ID from Meta for Developers → WhatsApp → API Setup.',
    });
    return;
  }

  let rawBody: Record<string, unknown>;
  if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body || '{}') as unknown;
      rawBody = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      res.status(400).json({ code: 'INVALID_PAYLOAD', error: 'Malformed JSON payload.' });
      return;
    }
  } else {
    rawBody =
      req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
  }

  const phone = rawBody.phone;
  const filename = rawBody.filename;
  const pdfBase64 = rawBody.pdfBase64;
  const safeCaption = sanitizeCaption(rawBody.caption);

  if (
    typeof phone !== 'string' ||
    typeof filename !== 'string' ||
    typeof pdfBase64 !== 'string'
  ) {
    res.status(400).json({ code: 'INVALID_PAYLOAD', error: 'Invalid request payload.' });
    return;
  }

  const recipientDigits = normalizePhoneDigits(phone);
  if (!recipientDigits) {
    res.status(400).json({
      code: 'INVALID_RECIPIENT',
      error: 'Please enter a valid 10-digit WhatsApp number.',
    });
    return;
  }

  const safeFilename = sanitizePdfFilename(filename);
  const pdfBuffer = Buffer.from(pdfBase64, 'base64');
  if (!isValidPdfBuffer(pdfBuffer)) {
    res.status(400).json({
      code: 'INVALID_PDF',
      error: 'Invalid or oversized PDF document.',
    });
    return;
  }

  try {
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
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
        signal: AbortSignal.timeout(25_000),
      }
    );

    const uploadJson = (await uploadResponse.json().catch(() => ({}))) as {
      id?: string;
      error?: MetaGraphError;
    };

    if (!uploadResponse.ok || !uploadJson.id) {
      res.status(422).json(
        formatMetaApiError(
          uploadJson.error,
          'Failed to upload bill PDF to WhatsApp Cloud API.'
        )
      );
      return;
    }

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
      res.status(422).json(
        formatMetaApiError(
          sendJson.error,
          'WhatsApp rejected the document delivery request.'
        )
      );
      return;
    }

    res.status(200).json({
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
}

interface VercelLikeRequest {
  method?: string;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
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

export default function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): void {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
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
  const configured = Boolean(accessToken && /^\d{5,30}$/.test(phoneNumberId));
  res.status(200).json({ configured });
}

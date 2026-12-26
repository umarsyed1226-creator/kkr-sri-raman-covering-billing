interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
}

function cleanUrl(raw: string | undefined): string {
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

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  const webhookUrl = cleanUrl(process.env.GOOGLE_SHEET_WEBHOOK_URL);

  if (!webhookUrl) {
    res.status(200).json({
      configured: false,
      jewellery: null,
      rawMaterials: null,
    });
    return;
  }

  if (req.method === 'GET') {
    try {
      const response = await fetch(webhookUrl, {
        method: 'GET',
        redirect: 'follow',
      });
      if (!response.ok) {
        res.status(502).json({
          configured: true,
          error: `Google Sheets returned HTTP ${response.status}`,
        });
        return;
      }
      const data = (await response.json()) as {
        jewellery?: unknown;
        rawMaterials?: unknown;
      };
      res.status(200).json({
        configured: true,
        jewellery: Array.isArray(data.jewellery) ? data.jewellery : [],
        rawMaterials: Array.isArray(data.rawMaterials) ? data.rawMaterials : [],
      });
    } catch {
      res.status(502).json({
        configured: true,
        error: 'Could not reach Google Sheets.',
      });
    }
    return;
  }

  if (req.method === 'POST') {
    let payload: Record<string, unknown> = {};
    if (typeof req.body === 'string') {
      try {
        payload = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: 'Invalid JSON body.' });
        return;
      }
    } else if (req.body && typeof req.body === 'object') {
      payload = req.body as Record<string, unknown>;
    }

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'follow',
      });
      if (!response.ok) {
        res.status(502).json({
          ok: false,
          configured: true,
          error: `Google Sheets returned HTTP ${response.status}`,
        });
        return;
      }
      const data = (await response.json().catch(() => ({}))) as Record<
        string,
        unknown
      >;
      res.status(200).json({
        ok: true,
        configured: true,
        ...data,
      });
    } catch {
      res.status(502).json({
        ok: false,
        configured: true,
        error: 'Could not save to Google Sheets.',
      });
    }
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  res.status(405).json({ error: 'Method not allowed.' });
}

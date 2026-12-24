interface VercelLikeRequest {
  method?: string;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: Record<string, unknown>) => void;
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
  res.status(200).json({ success: true });
}

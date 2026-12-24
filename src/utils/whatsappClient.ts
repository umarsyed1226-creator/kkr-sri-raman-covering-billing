import { CompletedBill } from '../types/pos';
import { BILL_COPY, STORE_DEFAULT_NAME } from './pos';

export type WhatsAppSendResult =
  | {
      ok: true;
      to: string;
      filename: string;
      messageId: string | null;
    }
  | {
      ok: false;
      code: string;
      error: string;
      hint?: string;
    };

export function normalizeIndianPhoneDigits(raw: string): string | null {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export function isValidIndianMobile(raw: string): boolean {
  return normalizeIndianPhoneDigits(raw) !== null;
}

export function formatDisplayIndianPhone(raw: string): string {
  const normalized = normalizeIndianPhoneDigits(raw);
  if (!normalized) return raw.trim();
  if (normalized.length === 12 && normalized.startsWith('91')) {
    const local = normalized.slice(2);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return `+${normalized}`;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function buildBillDocumentCaption(bill: CompletedBill): string {
  const storeName =
    bill.language === 'ta'
      ? bill.businessName || STORE_DEFAULT_NAME
      : BILL_COPY.en.defaultStoreName;
  return `${storeName} - Bill ${bill.billNumber}`.slice(0, 120);
}

interface SendBillPdfParams {
  bill: CompletedBill;
  pdfFile: File | Blob;
  filename: string;
  authToken: string | null;
  phoneOverride?: string;
}

export async function sendBillPdfViaWhatsAppApi({
  bill,
  pdfFile,
  filename,
  authToken,
  phoneOverride,
}: SendBillPdfParams): Promise<WhatsAppSendResult> {
  const targetRaw = (phoneOverride ?? bill.customerPhone ?? '').trim();
  const normalized = normalizeIndianPhoneDigits(targetRaw);
  if (!normalized) {
    return {
      ok: false,
      code: 'INVALID_RECIPIENT',
      error:
        bill.language === 'ta'
          ? 'சரியான 10 இலக்க WhatsApp மொபைல் எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid 10-digit Indian WhatsApp mobile number.',
    };
  }

  if (!authToken) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Please sign in again before sending bills via WhatsApp.',
    };
  }

  try {
    const pdfBase64 = await blobToBase64(pdfFile);
    const response = await fetch('/api/send-whatsapp-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        phone: normalized,
        filename,
        pdfBase64,
        caption: buildBillDocumentCaption(bill),
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      success?: boolean;
      messageId?: string | null;
      to?: string;
      filename?: string;
      code?: string;
      error?: string;
      hint?: string;
    };

    if (!response.ok || !data.success) {
      return {
        ok: false,
        code: data.code || 'SEND_FAILED',
        error:
          data.error ||
          'Failed to send the PDF on WhatsApp. Please verify your WhatsApp Business API settings.',
        hint: data.hint,
      };
    }

    return {
      ok: true,
      to: data.to || normalized,
      filename: data.filename || filename,
      messageId: data.messageId ?? null,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      error: 'Unable to reach the server to send the WhatsApp PDF. Please try again.',
    };
  }
}

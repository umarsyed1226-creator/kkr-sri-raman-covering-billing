import { BillLanguage, BillPaperSize, CartItem, CompletedBill, DraftRow } from '../types/pos';
import { toTamilText, transliterateToTamil } from './tamil';

export const SENDER_PHONE_NUMBER = '97885 95960';
export const DEMO_WHATSAPP_NUMBER = '8072243142';
export const STORE_SHORT_NAME = 'K.K.R.';
export const STORE_TAMIL_NAME = 'ஸ்ரீ ராமன் கவரிங்';
export const STORE_ENGLISH_NAME = 'SRI RAMAN COVERING';
export const STORE_DEFAULT_NAME = 'K.K.R. ஸ்ரீ ராமன் கவரிங்';
export const STORE_DEFAULT_ADDRESS =
  '3A, இளமையாக்கினார் கோயில் தெரு, சிதம்பரம் - 608001';
export const STORE_BILL_ADDRESS_LINE =
  '3A, இளமையாக்கினார் கோயில் தெரு, சிதம்பரம் - 9788595960';
export const STORE_BILL_ADDRESS_LINE_EN =
  '3A, ELLAMAIYAKKINAR KOIL ST, CHIDAMBARAM - 9788595960';
export const STORE_PHONES_LIST = '97885 95960 | 94434 97797 | 87787 46964';
export const DEFAULT_GST_RATE = 0;

export const JEWELLERY_ITEM_PRESETS: string[] = [
  '"24"( RP)CHAIN',
  '"30"(RP)CHAIN',
  '"18"(RP) Baby CHAIN',
  '"24"(RP)MOP CHAIN',
  '"24"(RP) FANCY CHAIN',
  '"24"FORMING CHAIN',
  '"30"FORMING CHAIN',
  '"18"FORMING Baby CHAIN',
  '"24"FORMING MOP CHAIN',
  'Combo set',
  'Necklace',
  'Aaram',
  'Forming Necklace',
  'Forming combo set',
  'Forming Aaram',
  'Forming tops',
  'Forming jimikki',
  '"24"CHAIN IMPON',
  '"18"CHAIN IMPON',
  '"30"CHAIN IMPON',
  'COVERING BANGLES',
  'FARMING BANGLES',
  'ANTIQUE BANGLES',
];

export const RAW_MATERIAL_PRESETS: string[] = [];

const CUSTOM_JEWELLERY_KEY = 'kkr_jewellery_catalog_v2';
const CUSTOM_RAW_MATERIALS_KEY = 'kkr_raw_materials_catalog_v1';

export function loadJewelleryCatalog(): string[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_JEWELLERY_KEY);
    if (!raw) return [...JEWELLERY_ITEM_PRESETS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [...JEWELLERY_ITEM_PRESETS];
}

export function saveJewelleryCatalog(items: string[]): void {
  try {
    window.localStorage.setItem(CUSTOM_JEWELLERY_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function loadRawMaterialCatalog(): string[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_RAW_MATERIALS_KEY);
    if (!raw) return [...RAW_MATERIAL_PRESETS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [...RAW_MATERIAL_PRESETS];
}

export function saveRawMaterialCatalog(items: string[]): void {
  try {
    window.localStorage.setItem(CUSTOM_RAW_MATERIALS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export interface BillPaperSizeConfig {
  value: BillPaperSize;
  label: string;
  shortLabel: string;
  widthMm: number;
  minHeightMm: number | null;
  printPageSize: string;
  printWidthCss: string;
  printPaddingCss: string;
}

export const BILL_PAPER_SIZES: BillPaperSizeConfig[] = [
  {
    value: '80mm',
    label: '80mm Thermal (Default)',
    shortLabel: '80mm',
    widthMm: 80,
    minHeightMm: null,
    printPageSize: '80mm auto',
    printWidthCss: '80mm',
    printPaddingCss: '4mm',
  },
  {
    value: '58mm',
    label: '58mm Thermal (Compact)',
    shortLabel: '58mm',
    widthMm: 58,
    minHeightMm: null,
    printPageSize: '58mm auto',
    printWidthCss: '58mm',
    printPaddingCss: '2.5mm',
  },
  {
    value: 'a5',
    label: 'A5 (148 × 210 mm)',
    shortLabel: 'A5',
    widthMm: 148,
    minHeightMm: 210,
    printPageSize: 'A5 portrait',
    printWidthCss: '148mm',
    printPaddingCss: '8mm',
  },
  {
    value: 'a4',
    label: 'A4 (210 × 297 mm)',
    shortLabel: 'A4',
    widthMm: 210,
    minHeightMm: 297,
    printPageSize: 'A4 portrait',
    printWidthCss: '210mm',
    printPaddingCss: '12mm',
  },
];

export function getPaperSizeConfig(size: BillPaperSize): BillPaperSizeConfig {
  return BILL_PAPER_SIZES.find((s) => s.value === size) ?? BILL_PAPER_SIZES[0];
}

export const POS_STORAGE_KEYS = {
  BUSINESS_NAME: 'pos_business_name_v1',
  STORE_TAGLINE: 'pos_store_tagline_v1',
  SAVED_BILLS: 'pos_ephemeral_bills_24h_v1',
  BILL_SEQUENCE: 'pos_bill_sequence_v1',
  BILL_PAPER_SIZE: 'pos_bill_paper_size_v1',
};

export interface BillCopy {
  billTitle: string;
  billNo: string;
  date: string;
  customerName: string;
  sno: string;
  item: string;
  qty: string;
  price: string;
  total: string;
  totalItems: string;
  totalQty: string;
  subtotal: string;
  discount: string;
  gst: string;
  grandTotal: string;
  senderLabel: string;
  thankYou: string;
  reprint: string;
  defaultStoreName: string;
  billPrefix: string;
}

export const BILL_COPY: Record<BillLanguage, BillCopy> = {
  en: {
    billTitle: 'CASH BILL',
    billNo: 'BILL NO:',
    date: 'DATE:',
    customerName: 'NAME:',
    sno: 'S.NO',
    item: 'ITEM',
    qty: 'QTY',
    price: 'PRICE',
    total: 'TOTAL',
    totalItems: 'ITEMS',
    totalQty: 'TOTAL QTY',
    subtotal: 'SUBTOTAL',
    discount: 'DISCOUNT',
    gst: 'GST',
    grandTotal: 'GRAND TOTAL',
    senderLabel: 'PH',
    thankYou: 'THANK YOU! VISIT AGAIN',
    reprint: '*** REPRINT ***',
    defaultStoreName: 'K.K.R. SRI RAMAN COVERING',
    billPrefix: 'BILL',
  },
  ta: {
    billTitle: 'பில் ரசீது',
    billNo: 'பில் எண்:',
    date: 'தேதி:',
    customerName: 'பெயர்:',
    sno: 'வ.எண்',
    item: 'பொருள்',
    qty: 'அளவு',
    price: 'விலை',
    total: 'தொகை',
    totalItems: 'பொருட்கள்',
    totalQty: 'மொத்த அளவு',
    subtotal: 'உப மொத்தம்',
    discount: 'தள்ளுபடி',
    gst: 'GST',
    grandTotal: 'மொத்த தொகை',
    senderLabel: 'தொடர்புக்கு',
    thankYou: 'நன்றி! மீண்டும் வருக!',
    reprint: '*** மறுபிரதி ***',
    defaultStoreName: 'K.K.R. ஸ்ரீ ராமன் கவரிங்',
    billPrefix: 'பில்',
  },
};

export function localizeText(text: string, language: BillLanguage): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (language === 'ta') {
    return toTamilText(trimmed);
  }
  return trimmed;
}

export function localizeItemName(name: string, language: BillLanguage): string {
  const trimmed = name.trim();
  if (!trimmed) return '';
  if (language === 'ta') {
    return transliterateToTamil(trimmed);
  }
  return trimmed;
}

export function localizeBillNumber(billNumber: string, language: BillLanguage): string {
  if (language !== 'ta') return billNumber;
  return billNumber.replace(/^POS-/i, 'பில்-').replace(/^BILL-/i, 'பில்-');
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `pos_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyRow(): DraftRow {
  return {
    id: createId(),
    name: '',
    price: '',
    qty: '1',
  };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parsePositiveNumber(value: string): number {
  const num = Number(value);
  if (!value.trim() || !Number.isFinite(num) || num < 0) return 0;
  return num;
}

export function calculateRowTotal(row: DraftRow): number {
  const price = parsePositiveNumber(row.price);
  const qty = parsePositiveNumber(row.qty);
  return roundMoney(price * qty);
}

export interface BillSummaryTotals {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  gstRate: number;
  gstAmount: number;
  grandTotal: number;
}

export function calculateBillSummary(
  subtotalInput: number,
  discountInput = 0,
  gstRateInput = DEFAULT_GST_RATE
): BillSummaryTotals {
  const subtotal = Math.max(0, roundMoney(subtotalInput));
  const discount = Math.min(subtotal, Math.max(0, roundMoney(discountInput)));
  const taxableAmount = Math.max(0, roundMoney(subtotal - discount));
  const gstRate = Math.max(0, roundMoney(gstRateInput));
  const gstAmount = roundMoney((taxableAmount * gstRate) / 100);
  const grandTotal = roundMoney(taxableAmount + gstAmount);
  return {
    subtotal,
    discount,
    taxableAmount,
    gstRate,
    gstAmount,
    grandTotal,
  };
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
  return `₹${formatted}`;
}

export function formatNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatQty(qty: number): string {
  if (!Number.isFinite(qty)) return '0';
  return Number.isInteger(qty) ? String(qty) : Number(qty.toFixed(3)).toString();
}

export function formatCompactRate(amount: number): string {
  const safe = Number.isFinite(amount) ? roundMoney(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function splitRupeesPaise(amount: number): { rupees: string; paise: string } {
  const safe = Number.isFinite(amount) ? Math.max(0, roundMoney(amount)) : 0;
  const totalPaise = Math.round(safe * 100);
  const rupeePart = Math.floor(totalPaise / 100);
  const paisePart = totalPaise % 100;
  return {
    rupees: new Intl.NumberFormat('en-IN').format(rupeePart),
    paise: paisePart > 0 ? String(paisePart).padStart(2, '0') : '',
  };
}

export function formatBillDateTime(
  timestamp: number,
  language: BillLanguage = 'en'
): { dateStr: string; timeStr: string } {
  const d = new Date(timestamp);
  if (language === 'ta') {
    const tamilMonths = [
      'ஜன',
      'பிப்',
      'மார்',
      'ஏப்',
      'மே',
      'ஜூன்',
      'ஜூலை',
      'ஆக',
      'செப்',
      'அக்',
      'நவ',
      'டிச',
    ];
    const day = String(d.getDate()).padStart(2, '0');
    const month = tamilMonths[d.getMonth()];
    const year = d.getFullYear();
    const hours24 = d.getHours();
    const period = hours24 < 12 ? 'காலை' : 'மாலை';
    const hours12 = hours24 % 12 || 12;
    const mins = String(d.getMinutes()).padStart(2, '0');
    return {
      dateStr: `${day} ${month} ${year}`,
      timeStr: `${period} ${String(hours12).padStart(2, '0')}:${mins}`,
    };
  }

  const dateStr = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { dateStr, timeStr };
}

export function calculateCartTotal(items: CartItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.lineTotal, 0));
}

export function calculateTotalUnits(items: CartItem[]): number {
  return Math.round(items.reduce((sum, item) => sum + item.qty, 0) * 1000) / 1000;
}

export function formatBillNumber(seq: number): string {
  return `POS-${String(seq).padStart(4, '0')}`;
}

export function normalizeWhatsAppDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppBillMessage(bill: CompletedBill): string {
  const lang: BillLanguage = bill.language || 'en';
  const copy = BILL_COPY[lang];
  const { dateStr, timeStr } = formatBillDateTime(bill.createdAt, lang);
  const billNoLabel = localizeBillNumber(bill.billNumber, lang);

  const storeSubtitle = lang === 'ta' ? STORE_TAMIL_NAME : STORE_ENGLISH_NAME;
  const billAddressLine =
    lang === 'ta' ? STORE_BILL_ADDRESS_LINE : STORE_BILL_ADDRESS_LINE_EN;

  const lines: string[] = [];
  lines.push(`*${STORE_SHORT_NAME}*`);
  lines.push(`*${storeSubtitle}*`);
  lines.push(billAddressLine);
  lines.push('------------------------');
  lines.push(`${copy.billNo} *${billNoLabel.toUpperCase()}*`);
  lines.push(`${copy.date} ${`${dateStr}, ${timeStr}`.toUpperCase()}`);
  lines.push(
    `${copy.customerName} ${(bill.customerName?.trim() || '________________').toUpperCase()}`
  );
  const cleanCustPhone = bill.customerPhone?.trim();
  if (cleanCustPhone) {
    const digits = normalizeWhatsAppDigits(cleanCustPhone);
    const displayCustPhone =
      digits.length === 12 && digits.startsWith('91')
        ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`
        : cleanCustPhone;
    lines.push(`${copy.senderLabel}: ${displayCustPhone}`);
  }
  lines.push('------------------------');

  bill.items.forEach((item, idx) => {
    const label = localizeItemName(item.name, lang).toUpperCase();
    lines.push(
      `${idx + 1}. ${label} — ${formatQty(item.qty)} × ₹${formatNumber(item.price)} = *₹${formatNumber(item.lineTotal)}*`
    );
  });

  const totalQty = bill.items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
  lines.push('------------------------');
  lines.push(`*${copy.totalQty}: ${formatQty(totalQty)}*`);
  lines.push(`*${copy.grandTotal}: ${formatINR(bill.grandTotal)}*`);
  lines.push('------------------------');
  lines.push(copy.thankYou);

  return lines.join('\n');
}

export function buildWhatsAppUrl(recipientPhone: string, message?: string): string {
  const digits = normalizeWhatsAppDigits(recipientPhone).replace(/\D/g, '');
  if (!digits) return '';
  const base = `https://wa.me/${digits}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function loadBusinessName(): string {
  try {
    const saved = window.localStorage.getItem(POS_STORAGE_KEYS.BUSINESS_NAME);
    if (
      saved &&
      saved.trim() &&
      saved !== 'METRO FRESH MART' &&
      saved !== 'C.K.K.R. ஸ்ரீ ராமன் கவரிங்'
    ) {
      return saved;
    }
    return STORE_DEFAULT_NAME;
  } catch {
    return STORE_DEFAULT_NAME;
  }
}

export function saveBusinessName(name: string): void {
  try {
    window.localStorage.setItem(POS_STORAGE_KEYS.BUSINESS_NAME, name);
  } catch {
    // Ignore storage errors
  }
}

export function loadStoreTagline(): string {
  try {
    const saved = window.localStorage.getItem(POS_STORAGE_KEYS.STORE_TAGLINE);
    if (saved && saved.trim()) return saved;
    return STORE_DEFAULT_ADDRESS;
  } catch {
    return STORE_DEFAULT_ADDRESS;
  }
}

export function saveStoreTagline(tagline: string): void {
  try {
    window.localStorage.setItem(POS_STORAGE_KEYS.STORE_TAGLINE, tagline);
  } catch {
    // Ignore storage errors
  }
}

export function loadBillSequence(): number {
  try {
    const raw = window.localStorage.getItem(POS_STORAGE_KEYS.BILL_SEQUENCE);
    const parsed = raw ? Number(raw) : 1;
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
  } catch {
    return 1;
  }
}

export function saveBillSequence(seq: number): void {
  try {
    window.localStorage.setItem(POS_STORAGE_KEYS.BILL_SEQUENCE, String(seq));
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedBills(): CompletedBill[] {
  try {
    const raw = window.localStorage.getItem(POS_STORAGE_KEYS.SAVED_BILLS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as Partial<CompletedBill>[])
      .map((entry) => ({
        id: entry.id || createId(),
        billNumber: entry.billNumber || 'POS-0001',
        businessName: entry.businessName || STORE_DEFAULT_NAME,
        storeTagline: entry.storeTagline || STORE_DEFAULT_ADDRESS,
        senderPhone: entry.senderPhone || SENDER_PHONE_NUMBER,
        customerName: typeof entry.customerName === 'string' ? entry.customerName : '',
        customerPhone: typeof entry.customerPhone === 'string' ? entry.customerPhone : '',
        language: entry.language === 'ta' ? ('ta' as const) : ('en' as const),
        items: Array.isArray(entry.items) ? entry.items : [],
        subtotal: typeof entry.subtotal === 'number' ? entry.subtotal : undefined,
        discount: typeof entry.discount === 'number' ? entry.discount : undefined,
        gstRate: typeof entry.gstRate === 'number' ? entry.gstRate : undefined,
        gstAmount: typeof entry.gstAmount === 'number' ? entry.gstAmount : undefined,
        grandTotal: typeof entry.grandTotal === 'number' ? entry.grandTotal : 0,
        createdAt: typeof entry.createdAt === 'number' ? entry.createdAt : Date.now(),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export function saveBills(bills: CompletedBill[]): void {
  try {
    window.localStorage.setItem(POS_STORAGE_KEYS.SAVED_BILLS, JSON.stringify(bills));
  } catch {
    // Ignore storage errors
  }
}

export function loadBillPaperSize(): BillPaperSize {
  try {
    const saved = window.localStorage.getItem(POS_STORAGE_KEYS.BILL_PAPER_SIZE);
    if (saved === '80mm' || saved === '58mm' || saved === 'a5' || saved === 'a4') {
      return saved;
    }
    return '80mm';
  } catch {
    return '80mm';
  }
}

export function saveBillPaperSize(size: BillPaperSize): void {
  try {
    window.localStorage.setItem(POS_STORAGE_KEYS.BILL_PAPER_SIZE, size);
  } catch {
    // Ignore storage errors
  }
}

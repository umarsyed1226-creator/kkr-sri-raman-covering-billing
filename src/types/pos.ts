export type BillLanguage = 'en' | 'ta';
export type BillPaperSize = '80mm' | '58mm' | 'a5' | 'a4';

export interface DraftRow {
  id: string;
  name: string;
  price: string;
  qty: string;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  lineTotal: number;
}

export interface CompletedBill {
  id: string;
  billNumber: string;
  businessName: string;
  storeTagline: string;
  senderPhone: string;
  customerName?: string;
  customerPhone?: string;
  language: BillLanguage;
  items: CartItem[];
  subtotal?: number;
  discount?: number;
  gstRate?: number;
  gstAmount?: number;
  grandTotal: number;
  createdAt: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

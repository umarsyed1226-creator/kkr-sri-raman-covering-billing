import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { BillLanguage, BillPaperSize, CompletedBill } from '../types/pos';
import {
  BILL_COPY,
  SENDER_PHONE_NUMBER,
  STORE_DEFAULT_NAME,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  formatINR,
  localizeBillNumber,
} from '../utils/pos';
import {
  downloadReceiptPdf,
  generateReceiptPdfFile,
  triggerBlobDownload,
} from '../utils/receiptPdf';
import {
  formatDisplayIndianPhone,
  isValidIndianMobile,
  normalizeIndianPhoneDigits,
} from '../utils/whatsappClient';
import { WhatsAppIcon } from './WhatsAppIcon';

interface SendToModalProps {
  bill: CompletedBill | null;
  open: boolean;
  paperSize?: BillPaperSize;
  onChangeLanguage?: (lang: BillLanguage) => void;
  onPhoneUpdate?: (billId: string, phone: string) => void;
  onClose: () => void;
  onSent: (recipientPhone: string) => void;
  onPdfShared?: (message: string) => void;
}

export const SendToModal: React.FC<SendToModalProps> = ({
  bill,
  open,
  paperSize = '80mm',
  onChangeLanguage,
  onPhoneUpdate,
  onClose,
  onSent,
  onPdfShared,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !bill) return;
    setError(null);
    setStatusMsg(null);
    setIsSharing(false);
    setIsDownloading(false);
    setPhoneInput(bill.customerPhone || '');

    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(id);
  }, [open, bill?.id, bill?.customerPhone]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isDownloading && !isSharing) {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [open, isDownloading, isSharing, onClose]);

  const billWithCurrentPhone = useMemo<CompletedBill | null>(() => {
    if (!bill) return null;
    const trimmed = phoneInput.trim();
    return {
      ...bill,
      customerPhone: trimmed || bill.customerPhone || '',
    };
  }, [bill, phoneInput]);

  const textMessage = useMemo(
    () => (billWithCurrentPhone ? buildWhatsAppBillMessage(billWithCurrentPhone) : ''),
    [billWithCurrentPhone]
  );

  if (!open || !bill) return null;

  const isTamil = bill.language === 'ta';
  const senderNumber = bill.senderPhone || SENDER_PHONE_NUMBER;
  const cleanedDigits = normalizeIndianPhoneDigits(phoneInput);
  const isPhoneValid = isValidIndianMobile(phoneInput);
  const displayBillNo = localizeBillNumber(bill.billNumber, bill.language);
  const pdfFileName = `${bill.billNumber}_${bill.language.toUpperCase()}_${paperSize.toUpperCase()}.pdf`;
  const waHref = isPhoneValid ? buildWhatsAppUrl(cleanedDigits || phoneInput, textMessage) : '';

  const handleSendTextClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isPhoneValid || !waHref || !cleanedDigits) {
      e.preventDefault();
      setError(
        isTamil
          ? 'சரியான 10 இலக்க WhatsApp எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid 10-digit Indian WhatsApp mobile number.'
      );
      inputRef.current?.focus();
      return;
    }

    onPhoneUpdate?.(bill.id, phoneInput.trim());
    onSent(formatDisplayIndianPhone(cleanedDigits));
    window.setTimeout(() => onClose(), 120);
  };

  const handleSharePdf = async () => {
    if (isSharing || isDownloading) return;
    setIsSharing(true);
    setError(null);
    setStatusMsg(null);
    try {
      const { file, filename } = await generateReceiptPdfFile(bill, paperSize);
      const storeName =
        bill.language === 'ta'
          ? bill.businessName || STORE_DEFAULT_NAME
          : BILL_COPY.en.defaultStoreName;

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: filename,
          text: `${storeName} - ${bill.billNumber}`,
        });
        const msg = isTamil ? `PDF (${filename}) பகிரப்பட்டது.` : `Shared ${filename}.`;
        setStatusMsg(msg);
        onPdfShared?.(msg);
      } else {
        triggerBlobDownload(file, filename);
        const msg = isTamil
          ? 'இந்த உலாவியில் நேரடி Share இல்லை — PDF பதிவிறக்கப்பட்டது. WhatsApp-ல் இணைத்து பகிரவும்.'
          : 'PDF downloaded — attach it in WhatsApp or any app to share.';
        setStatusMsg(msg);
        onPdfShared?.(msg);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User cancelled the native share sheet
        return;
      }
      setError(
        isTamil
          ? 'PDF பகிர முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Could not share the PDF right now. Please try Download PDF instead.'
      );
    } finally {
      setIsSharing(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (isDownloading || isSharing) return;
    setIsDownloading(true);
    setError(null);
    setStatusMsg(null);
    try {
      await downloadReceiptPdf(bill, paperSize);
    } catch {
      setError(
        isTamil
          ? 'PDF பதிவிறக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Could not download the PDF right now. Please try again.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#2a0306]/65 p-3 sm:p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-to-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDownloading && !isSharing) onClose();
      }}
    >
      <div className="my-auto flex max-h-[calc(100vh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#e0aa3a] bg-[#fffaf0] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#e0aa3a]/40 bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <WhatsAppIcon className="h-5 w-5 text-[#4ade80] shrink-0" />
            <div>
              <h2
                id="send-to-modal-title"
                style={isTamil ? { fontFamily: '"Noto Sans Tamil", sans-serif' } : undefined}
                className="font-luxury text-base font-bold"
              >
                {isTamil ? 'WhatsApp-ல் பில் அனுப்பு' : 'Send Text Bill on WhatsApp'}
              </h2>
              <p className="font-mono text-[11px] text-[#f9e5b4]">
                {isTamil ? 'தொடர்புக்கு' : 'Store'}: {senderNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isDownloading || isSharing}
            aria-label="Close send dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#f9e5b4] transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {/* Bill Summary + Quick Tamil/English Toggle */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#dfb466] bg-[#fff4dd] px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <FileText className="h-5 w-5 text-[#740812] shrink-0" />
              <div className="min-w-0">
                <p
                  style={isTamil ? { fontFamily: '"Noto Sans Tamil", sans-serif' } : undefined}
                  className="truncate font-mono text-xs font-bold text-[#4a0b11]"
                >
                  {displayBillNo}
                </p>
                <p className="text-[11px] text-[#6e463a]">
                  {isTamil ? 'உரை பில் (Text Bill)' : 'Text Bill Message'}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="font-mono text-sm font-bold text-[#5e070f] tabular-nums">
                {formatINR(bill.grandTotal)}
              </span>
              {onChangeLanguage && (
                <div className="inline-flex overflow-hidden rounded-md border border-[#d6b377] bg-white text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => onChangeLanguage('ta')}
                    className={`px-2 py-0.5 transition-colors ${
                      isTamil ? 'bg-[#ef4444] text-black' : 'text-black hover:bg-red-50'
                    }`}
                  >
                    தமிழ்
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLanguage('en')}
                    className={`px-2 py-0.5 transition-colors ${
                      !isTamil ? 'bg-[#ef4444] text-black' : 'text-black hover:bg-red-50'
                    }`}
                  >
                    EN
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Recipient WhatsApp Number (Auto pre-filled from Customer Mobile Number) */}
          <div>
            <label
              htmlFor="whatsapp-recipient-number"
              style={isTamil ? { fontFamily: '"Noto Sans Tamil", sans-serif' } : undefined}
              className="mb-1.5 block text-xs font-semibold text-[#4a1a1d]"
            >
              {isTamil ? 'வாடிக்கையாளர் WhatsApp எண்' : 'Customer WhatsApp Number'}
            </label>
            <div className="flex h-12 items-center overflow-hidden rounded-xl border border-[#cfa882] bg-white focus-within:border-[#740812] focus-within:ring-2 focus-within:ring-[#740812]/20">
              <span className="flex h-full items-center border-r border-[#e4d2bc] bg-[#fff4dd] px-3 font-mono text-xs font-bold text-[#5e070f]">
                +91
              </span>
              <input
                ref={inputRef}
                id="whatsapp-recipient-number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={phoneInput}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9+\s-]/g, '');
                  setPhoneInput(cleaned);
                  onPhoneUpdate?.(bill.id, cleaned);
                  if (error) setError(null);
                  if (statusMsg) setStatusMsg(null);
                }}
                placeholder={isTamil ? '10 இலக்க எண் உள்ளிடவும்' : 'Enter 10-digit mobile number'}
                className="h-full w-full px-3 font-mono text-sm font-bold text-[#2f0d10] placeholder:font-sans placeholder:font-normal placeholder:text-[#9c8274] focus:outline-none"
              />
            </div>

            <p className="mt-1.5 text-[11px] text-[#70493e]">
              {cleanedDigits
                ? `WhatsApp To: ${formatDisplayIndianPhone(cleanedDigits)}`
                : isTamil
                  ? 'வாடிக்கையாளரின் 10 இலக்க WhatsApp எண்ணை உள்ளிடவும் (+91 தானாக இணைக்கப்படும்).'
                  : 'Enter the customer’s 10-digit mobile number (+91 is added automatically).'}
            </p>
          </div>

          {/* Text Bill Message Preview */}
          <div className="rounded-xl border border-[#dfcba8] bg-white p-3">
            <p className="mb-1.5 text-[11px] font-bold tracking-wide text-[#6e463a] uppercase">
              {isTamil ? 'உரை பில் முன்னோட்டம்' : 'Text Bill Preview'}
            </p>
            <pre
              style={isTamil ? { fontFamily: '"Noto Sans Tamil", sans-serif' } : undefined}
              className="max-h-36 overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[#2f0d10]"
            >
              {textMessage}
            </pre>
          </div>

          {statusMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900"
            >
              {error}
            </div>
          )}

          {/* Actions: Send Text Bill (WhatsApp) + Share PDF + Download PDF */}
          <div className="space-y-2.5 pt-1">
            <a
              href={isPhoneValid ? waHref : '#'}
              target={isPhoneValid ? '_blank' : undefined}
              rel={isPhoneValid ? 'noopener noreferrer' : undefined}
              onClick={handleSendTextClick}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-400 px-5 text-sm font-bold text-black shadow-sm transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
            >
              <WhatsAppIcon className="h-5 w-5" />
              <span>{isTamil ? 'WhatsApp-ல் பில் அனுப்பு' : 'Send Text Bill on WhatsApp'}</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleSharePdf()}
                disabled={isSharing || isDownloading}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-sky-700 bg-sky-400 px-3 text-xs font-bold text-black transition-colors hover:bg-sky-500 disabled:cursor-wait disabled:opacity-70 whitespace-nowrap"
              >
                {isSharing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-black" />
                    <span>{isTamil ? 'தயாராகிறது...' : 'Sharing...'}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-black" />
                    <span>{isTamil ? 'PDF பகிர்' : 'Share PDF'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={isDownloading || isSharing}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-400 bg-[#fff4dd] px-3 text-xs font-bold text-black transition-colors hover:bg-red-50 disabled:cursor-wait disabled:opacity-70 whitespace-nowrap"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-black" />
                    <span>{isTamil ? 'பதிவிறக்கம்...' : 'Preparing...'}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 text-black" />
                    <span>{isTamil ? 'PDF பதிவிறக்கு' : 'Download PDF'}</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isDownloading || isSharing}
              className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-black transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              {isTamil ? 'மூடு' : 'Close'}
            </button>
            <p className="sr-only">{pdfFileName}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

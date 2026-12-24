import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Download,
  FilePlus2,
  History,
  Loader2,
  LogOut,
  Printer,
  Share2,
  User,
  X,
} from 'lucide-react';
import jewelleryHero from './assets/images/kkr_jewellery_hero_1797992982631.jpg';
import { BillHistoryDrawer } from './components/BillHistoryDrawer';
import { FastEntryPanel } from './components/FastEntryPanel';
import { KkrHeaderLogo } from './components/KkrBrandMarks';
import { LanguageChoiceModal } from './components/LanguageChoiceModal';
import { LoginPage } from './components/LoginPage';
import { SendToModal } from './components/SendToModal';
import { ThermalReceipt } from './components/ThermalReceipt';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import {
  BillLanguage,
  BillPaperSize,
  CartItem,
  CompletedBill,
  DraftRow,
  ToastMessage,
} from './types/pos';
import {
  BILL_COPY,
  SENDER_PHONE_NUMBER,
  STORE_DEFAULT_ADDRESS,
  STORE_DEFAULT_NAME,
  buildWhatsAppBillMessage,
  buildWhatsAppUrl,
  calculateBillSummary,
  calculateCartTotal,
  createEmptyRow,
  createId,
  formatBillNumber,
  getPaperSizeConfig,
  loadBillPaperSize,
  loadBillSequence,
  loadBusinessName,
  loadSavedBills,
  loadStoreTagline,
  parsePositiveNumber,
  roundMoney,
  saveBillPaperSize,
  saveBillSequence,
  saveBills,
  saveBusinessName,
  saveStoreTagline,
} from './utils/pos';
import {
  downloadReceiptPdf,
  generateReceiptPdfFile,
  triggerBlobDownload,
} from './utils/receiptPdf';
import {
  formatDisplayIndianPhone,
  isValidIndianMobile,
  normalizeIndianPhoneDigits,
} from './utils/whatsappClient';

interface ValidatedDraft {
  items: CartItem[];
  subtotal: number;
  discount: number;
  grandTotal: number;
}

function formatHeaderDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function App() {
  // Server-verified authentication state (Bearer token kept strictly in React memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<string | null>(null);
  const [authNeedsSetup, setAuthNeedsSetup] = useState<boolean>(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);

  // Persisted store identity
  const [businessName] = useState<string>(() => loadBusinessName());
  const [storeTagline] = useState<string>(() => loadStoreTagline());

  // Bill sequence & multi-row entry state
  const [billSequence, setBillSequence] = useState<number>(() => loadBillSequence());
  const [rows, setRows] = useState<DraftRow[]>(() => [createEmptyRow()]);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [focusRowId, setFocusRowId] = useState<string | null>(() => null);
  const [entryError, setEntryError] = useState<string | null>(null);

  // Pending validated draft waiting for Tamil/English choice after clicking Generate Bill
  const [pendingDraft, setPendingDraft] = useState<ValidatedDraft | null>(null);

  // Active generated bill view (shown after selecting Tamil or English)
  const [generatedBill, setGeneratedBill] = useState<CompletedBill | null>(null);
  const [generatedPdf, setGeneratedPdf] = useState<{
    billId: string;
    language: BillLanguage;
    paperSize: BillPaperSize;
    file: File;
    filename: string;
  } | null>(null);
  const [isSharingPdf, setIsSharingPdf] = useState(false);

  // Preferred language for direct WhatsApp sharing / printing
  const [lastLanguage, setLastLanguage] = useState<BillLanguage>('ta');

  // Selected billing paper/receipt size (defaults to current 80mm thermal size)
  const [paperSize, setPaperSize] = useState<BillPaperSize>(() => loadBillPaperSize());
  const paperSizeConfig = useMemo(() => getPaperSizeConfig(paperSize), [paperSize]);

  // Send To WhatsApp modal target
  const [sendToBill, setSendToBill] = useState<CompletedBill | null>(null);

  // Saved bills history drawer & print/download states
  const [bills, setBills] = useState<CompletedBill[]>(() => loadSavedBills());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [printJob, setPrintJob] = useState<{
    bill: CompletedBill;
    isReprint: boolean;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isPrintingRef = useRef(false);
  const adminMenuRef = useRef<HTMLDivElement>(null);
  const currentBillNumber = useMemo(() => formatBillNumber(billSequence), [billSequence]);
  const headerDateStr = useMemo(() => formatHeaderDate(new Date()), []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = createId();
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  // Close Admin dropdown on click outside
  useEffect(() => {
    if (!adminMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) {
        setAdminMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [adminMenuOpen]);

  // Check server login status on initial load
  const refreshAuthStatus = useCallback(async () => {
    setIsCheckingAuth(true);
    try {
      const res = await fetch('/api/auth/status');
      const data = (await res.json().catch(() => ({}))) as {
        needsSetup?: boolean;
      };
      setAuthNeedsSetup(Boolean(data.needsSetup));
    } catch {
      setAuthNeedsSetup(false);
    } finally {
      setIsCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const handleAuthenticated = useCallback((token: string, username: string) => {
    setAuthToken(token);
    setAuthUser(username);
    setAuthNeedsSetup(false);
  }, []);

  const handleLogout = useCallback(async () => {
    const tokenToRevoke = authToken;
    setAdminMenuOpen(false);
    setAuthToken(null);
    setAuthUser(null);
    setHistoryOpen(false);
    setSendToBill(null);
    setPendingDraft(null);
    if (tokenToRevoke) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Ignore network error during logout; local session is already cleared
      }
    }
    void refreshAuthStatus();
  }, [authToken, refreshAuthStatus]);

  // Auto-focus first row when entering the billing workspace after sign-in
  useEffect(() => {
    if (authToken && rows.length > 0 && !generatedBill) {
      setFocusRowId(rows[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken]);

  useEffect(() => {
    saveBusinessName(businessName);
  }, [businessName]);

  useEffect(() => {
    saveStoreTagline(storeTagline);
  }, [storeTagline]);

  useEffect(() => {
    saveBillPaperSize(paperSize);
  }, [paperSize]);

  const handleUpdateRow = (id: string, field: 'name' | 'price' | 'qty', value: string) => {
    const sanitized =
      field === 'name' ? value : value.includes('-') ? value.replace(/-/g, '') : value;
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: sanitized } : row))
    );
    if (entryError) setEntryError(null);
  };

  const handleStepRowQty = (id: string, delta: number) => {
    setRows((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const current = parsePositiveNumber(row.qty) || 1;
        const next = Math.max(1, Math.round((current + delta) * 1000) / 1000);
        return { ...row, qty: String(next) };
      })
    );
    if (entryError) setEntryError(null);
  };

  const handleAddRow = () => {
    const nextRow = createEmptyRow();
    setRows((prev) => [...prev, nextRow]);
    setFocusRowId(nextRow.id);
    if (entryError) setEntryError(null);
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => {
      if (prev.length <= 1) {
        const fresh = createEmptyRow();
        setFocusRowId(fresh.id);
        return [fresh];
      }
      return prev.filter((row) => row.id !== id);
    });
    if (entryError) setEntryError(null);
  };

  const handleClearAllRows = () => {
    const fresh = createEmptyRow();
    setRows([fresh]);
    setCustomerName('');
    setCustomerPhone('');
    setFocusRowId(fresh.id);
    setEntryError(null);
  };

  const validateDraftRows = useCallback((): ValidatedDraft | null => {
    const filledRows = rows.filter(
      (r) => r.name.trim() !== '' || r.price.trim() !== ''
    );

    if (filledRows.length === 0) {
      setEntryError('Enter at least one item name and price to continue.');
      if (rows[0]) setFocusRowId(rows[0].id);
      return null;
    }

    const items: CartItem[] = [];
    for (let i = 0; i < filledRows.length; i++) {
      const r = filledRows[i];
      const name = r.name.trim();
      const price = parsePositiveNumber(r.price);
      const qty = r.qty.trim() === '' ? 1 : parsePositiveNumber(r.qty);

      if (!name) {
        setEntryError(`Please enter an item name for row ${i + 1}.`);
        setFocusRowId(r.id);
        return null;
      }
      if (price <= 0) {
        setEntryError(`Please enter a valid price greater than ₹0 for "${name}".`);
        return null;
      }
      if (qty <= 0) {
        setEntryError(`Please enter a valid quantity greater than 0 for "${name}".`);
        return null;
      }

      const cleanPrice = roundMoney(price);
      const cleanQty = Math.round(qty * 1000) / 1000;
      items.push({
        id: r.id,
        name,
        price: cleanPrice,
        qty: cleanQty,
        lineTotal: roundMoney(cleanPrice * cleanQty),
      });
    }

    const rawSubtotal = calculateCartTotal(items);
    const summary = calculateBillSummary(rawSubtotal, 0, 0);

    setEntryError(null);
    return {
      items,
      subtotal: summary.subtotal,
      discount: 0,
      grandTotal: summary.grandTotal,
    };
  }, [rows]);

  const buildBillFromDraft = useCallback(
    (draft: ValidatedDraft, language: BillLanguage): CompletedBill => ({
      id: createId(),
      billNumber: currentBillNumber,
      businessName: businessName.trim() || STORE_DEFAULT_NAME,
      storeTagline: storeTagline.trim() || STORE_DEFAULT_ADDRESS,
      senderPhone: SENDER_PHONE_NUMBER,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      language,
      items: draft.items,
      subtotal: draft.subtotal,
      discount: draft.discount,
      gstRate: 0,
      gstAmount: 0,
      grandTotal: draft.grandTotal,
      createdAt: Date.now(),
    }),
    [currentBillNumber, businessName, storeTagline, customerName, customerPhone]
  );

  // Step 1 on clicking Complete Sale: validate items and ask Tamil or English
  const handleClickOk = useCallback(() => {
    if (isPrintingRef.current) return;
    const draft = validateDraftRows();
    if (!draft) return;
    setPendingDraft(draft);
  }, [validateDraftRows]);

  // Step 2: User selects Tamil or English → saves bill & opens Generated Bill View
  const handleSelectLanguage = useCallback(
    (language: BillLanguage) => {
      if (!pendingDraft || pendingDraft.items.length === 0) return;

      const bill = buildBillFromDraft(pendingDraft, language);
      setLastLanguage(language);

      setBills((prev) => {
        const updated = [bill, ...prev];
        saveBills(updated);
        return updated;
      });

      const nextSeq = billSequence + 1;
      setBillSequence(nextSeq);
      saveBillSequence(nextSeq);

      setPendingDraft(null);
      setHistoryOpen(false);
      setGeneratedBill(bill);
    },
    [pendingDraft, buildBillFromDraft, billSequence]
  );

  // Switch language live inside Generated Bill View
  const handleSwitchGeneratedLanguage = useCallback((language: BillLanguage) => {
    setLastLanguage(language);
    setGeneratedBill((prev) => {
      if (!prev || prev.language === language) return prev;
      const updatedBill: CompletedBill = { ...prev, language };
      setBills((list) => {
        const nextList = list.map((b) => (b.id === updatedBill.id ? updatedBill : b));
        saveBills(nextList);
        return nextList;
      });
      return updatedBill;
    });
  }, []);

  // Switch language live inside SendToModal
  const handleSendToLanguageChange = useCallback((language: BillLanguage) => {
    setLastLanguage(language);
    setSendToBill((prev) => {
      if (!prev || prev.language === language) return prev;
      const updated: CompletedBill = { ...prev, language };
      setGeneratedBill((curr) => (curr && curr.id === updated.id ? updated : curr));
      setBills((list) => {
        const hasMatch = list.some((b) => b.id === updated.id);
        if (!hasMatch) return list;
        const nextList = list.map((b) => (b.id === updated.id ? updated : b));
        saveBills(nextList);
        return nextList;
      });
      return updated;
    });
  }, []);

  const handleStartNewBill = useCallback(() => {
    const fresh = createEmptyRow();
    setGeneratedBill(null);
    setGeneratedPdf(null);
    setPendingDraft(null);
    setSendToBill(null);
    setRows([fresh]);
    setCustomerName('');
    setCustomerPhone('');
    setFocusRowId(fresh.id);
    setEntryError(null);
  }, []);

  const handleEditGeneratedBill = useCallback(() => {
    if (!generatedBill) return;
    const restoredRows: DraftRow[] = generatedBill.items.map((item) => ({
      id: createId(),
      name: item.name,
      price: String(item.price),
      qty: String(item.qty),
    }));
    setGeneratedBill(null);
    setGeneratedPdf(null);
    setRows(restoredRows.length > 0 ? restoredRows : [createEmptyRow()]);
    setCustomerName(generatedBill.customerName || '');
    setCustomerPhone(generatedBill.customerPhone || '');
    if (restoredRows[0]) setFocusRowId(restoredRows[0].id);
  }, [generatedBill]);

  const handleUpdateBillPhone = useCallback((billId: string, phone: string) => {
    setCustomerPhone(phone);
    setGeneratedBill((prev) =>
      prev && prev.id === billId ? { ...prev, customerPhone: phone } : prev
    );
    setSendToBill((prev) =>
      prev && prev.id === billId ? { ...prev, customerPhone: phone } : prev
    );
    setBills((list) => {
      const hasMatch = list.some((b) => b.id === billId);
      if (!hasMatch) return list;
      const nextList = list.map((b) =>
        b.id === billId ? { ...b, customerPhone: phone } : b
      );
      saveBills(nextList);
      return nextList;
    });
  }, []);

  // Automatically generate the actual billing PDF right after bill generation
  useEffect(() => {
    if (!generatedBill) {
      setGeneratedPdf(null);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const { file, filename } = await generateReceiptPdfFile(generatedBill, paperSize);
        if (!cancelled) {
          setGeneratedPdf({
            billId: generatedBill.id,
            language: generatedBill.language,
            paperSize,
            file,
            filename,
          });
        }
      } catch {
        if (!cancelled) {
          setGeneratedPdf(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [generatedBill?.id, generatedBill?.language, generatedBill?.customerPhone, paperSize]);

  // Share the actual generated PDF file via Web Share API (with download fallback)
  const handleShareGeneratedPdf = useCallback(async () => {
    if (!generatedBill || isSharingPdf) return;
    setIsSharingPdf(true);
    try {
      let pdfFile: File;
      let filename: string;

      if (
        generatedPdf &&
        generatedPdf.billId === generatedBill.id &&
        generatedPdf.language === generatedBill.language &&
        generatedPdf.paperSize === paperSize
      ) {
        pdfFile = generatedPdf.file;
        filename = generatedPdf.filename;
      } else {
        const generated = await generateReceiptPdfFile(generatedBill, paperSize);
        pdfFile = generated.file;
        filename = generated.filename;
        setGeneratedPdf({
          billId: generatedBill.id,
          language: generatedBill.language,
          paperSize,
          file: pdfFile,
          filename,
        });
      }

      const storeName =
        generatedBill.language === 'ta'
          ? generatedBill.businessName || STORE_DEFAULT_NAME
          : BILL_COPY.en.defaultStoreName;

      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        await navigator.share({
          files: [pdfFile],
          title: filename,
          text: `${storeName} - ${generatedBill.billNumber}`,
        });
        pushToast(`Shared ${filename}.`, 'success');
      } else {
        triggerBlobDownload(pdfFile, filename);
        pushToast(
          'PDF downloaded — attach it in WhatsApp or any app to share.',
          'info'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      pushToast('Could not share PDF right now. Please try Download PDF.', 'warning');
    } finally {
      setIsSharingPdf(false);
    }
  }, [generatedBill, generatedPdf, paperSize, isSharingPdf, pushToast]);

  const executePrintJob = useCallback(
    (bill: CompletedBill, isReprint: boolean, onAfterComplete?: () => void) => {
      if (isPrintingRef.current) return;
      isPrintingRef.current = true;
      setIsPrinting(true);
      setPrintJob({ bill, isReprint });

      let cleanedUp = false;
      const finish = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        window.removeEventListener('afterprint', finish);
        isPrintingRef.current = false;
        setIsPrinting(false);
        setPrintJob(null);
        onAfterComplete?.();
      };

      window.addEventListener('afterprint', finish, { once: true });

      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          window.print();
          window.setTimeout(finish, 400);
        }, 40);
      });
    },
    []
  );

  // Direct WhatsApp button inside New Bill workspace
  const handleShareWhatsAppDirect = useCallback(() => {
    const draft = validateDraftRows();
    if (!draft) return;
    const tempBill = buildBillFromDraft(draft, lastLanguage);
    setSendToBill(tempBill);
  }, [validateDraftRows, buildBillFromDraft, lastLanguage]);

  const handlePrintGeneratedBill = useCallback(() => {
    if (!generatedBill || isPrintingRef.current) return;
    executePrintJob(generatedBill, false, () => {
      pushToast(`Sent ${generatedBill.billNumber} to printer.`, 'success');
    });
  }, [generatedBill, executePrintJob, pushToast]);

  const handleDownloadBillPdf = useCallback(
    async (bill: CompletedBill) => {
      if (isDownloading) return;
      setIsDownloading(true);
      try {
        await downloadReceiptPdf(bill, paperSize);
        pushToast(
          `Downloaded ${bill.billNumber}_${paperSize.toUpperCase()}.pdf`,
          'success'
        );
      } catch {
        pushToast('Unable to download PDF. Please try Print instead.', 'warning');
      } finally {
        setIsDownloading(false);
      }
    },
    [isDownloading, paperSize, pushToast]
  );

  const handleReprintBill = useCallback(
    (bill: CompletedBill) => {
      setHistoryOpen(false);
      executePrintJob(bill, true, () => {
        pushToast(`Reprint sent for ${bill.billNumber}.`, 'info');
      });
    },
    [executePrintJob, pushToast]
  );

  const handleClearAllBills = useCallback(() => {
    setBills([]);
    saveBills([]);
    pushToast('All saved bills cleared.', 'info');
  }, [pushToast]);

  // Global keyboard shortcuts (respecting active modals and auth state)
  useEffect(() => {
    if (!authToken) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (sendToBill || pendingDraft) return;

      if (e.key === 'Escape' && adminMenuOpen) {
        e.preventDefault();
        setAdminMenuOpen(false);
        return;
      }

      if (e.key === 'Escape' && historyOpen) {
        e.preventDefault();
        setHistoryOpen(false);
        return;
      }

      if (generatedBill && !historyOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleStartNewBill();
        }
        return;
      }

      if (!generatedBill && !historyOpen) {
        if (e.key === 'F2' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
          e.preventDefault();
          handleClickOk();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    authToken,
    sendToBill,
    pendingDraft,
    generatedBill,
    historyOpen,
    adminMenuOpen,
    handleStartNewBill,
    handleClickOk,
  ]);

  const activePrintBill: CompletedBill | null = printJob?.bill ?? generatedBill;

  if (!authToken) {
    return (
      <LoginPage
        businessName={businessName}
        needsSetup={authNeedsSetup}
        isCheckingStatus={isCheckingAuth}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <>
      {/* Dynamic Print Page Size matching selected bill format */}
      <style>{`@media print { @page { size: ${paperSizeConfig.printPageSize}; margin: 0; } .pos-print-only { width: ${paperSizeConfig.printWidthCss} !important; padding: ${paperSizeConfig.printPaddingCss} !important; } }`}</style>

      {/* Main Interactive Workspace (Hidden in @media print) */}
      <div className="no-print flex min-h-screen flex-col bg-[#fffaf0] text-[#2f0d10]">
        {/* Ornate K.K.R. Top Hero Header Banner */}
        <header
          className="relative z-30 w-full"
          style={{
            background:
              'linear-gradient(102deg, #fff9ec 0%, #fae9c3 36%, #f0cd84 68%, #db9e3e 100%)',
          }}
        >
          {/* Thin Antique Gold Top Accent Bar */}
          <div
            aria-hidden="true"
            className="relative z-20 h-[3px] w-full bg-gradient-to-r from-[#8f5807] via-[#fbe18a] to-[#8f5807]"
          />

          {/* Clipped Banner Backdrop: Soft Bokeh + Seamless Jewellery Showcase */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          >
            {/* Delicate Showroom Bokeh Orbs */}
            <div className="absolute -top-8 left-[28%] h-32 w-32 rounded-full bg-white/45 blur-2xl" />
            <div className="absolute top-3 left-[44%] h-24 w-24 rounded-full bg-[#fff6cf]/55 blur-xl" />
            <div className="absolute bottom-2 left-[37%] h-28 w-44 rounded-full bg-[#f5c762]/35 blur-2xl" />
            <div className="absolute top-2 left-[60%] h-16 w-16 rounded-full bg-white/35 blur-lg" />
            <div className="absolute bottom-6 left-[58%] h-20 w-20 rounded-full bg-[#ffdf85]/35 blur-xl" />

            {/* Subtle Ornamental Corner Leaf Flourish (Far Left Top) */}
            <svg
              viewBox="0 0 180 90"
              className="absolute left-0 top-0 h-16 w-32 opacity-20 sm:h-20 sm:w-40"
            >
              <path
                d="M0,0 L160,0 C110,22 54,48 0,76 Z"
                fill="#740812"
              />
              <path
                d="M0,76 C54,48 110,22 160,0"
                fill="none"
                stroke="#c98e1a"
                strokeWidth="3"
              />
            </svg>

            {/* Right-side Temple Jewellery Bust — Seamless Alpha Mask Fade */}
            <div
              className="absolute inset-y-0 right-0 hidden w-[260px] md:block lg:w-[295px] xl:w-[330px]"
              style={{
                maskImage:
                  'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.35) 22%, rgba(0,0,0,0.92) 48%, black 100%)',
                WebkitMaskImage:
                  'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.35) 22%, rgba(0,0,0,0.92) 48%, black 100%)',
              }}
            >
              <img
                src={jewelleryHero}
                alt=""
                className="h-full w-full object-cover object-[center_72%] brightness-[1.03] saturate-[1.08]"
              />
              {/* Warm golden edge vignette for lush showroom integration */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,244,210,0.18) 0%, rgba(0,0,0,0) 40%, rgba(88,6,12,0.22) 100%)',
                }}
              />
            </div>
          </div>

          {/* Header Content */}
          <div className="relative z-30 flex w-full flex-wrap items-center justify-between gap-4 px-4 pb-8 pt-3 sm:px-6 lg:px-8 md:pb-10">
            {/* Left Brand Lockup + Tagline */}
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={handleStartNewBill}
                className="text-left transition-transform hover:scale-[1.01] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#740812]"
                aria-label="Go to New Bill"
              >
                <KkrHeaderLogo className="w-[185px] sm:w-[220px] lg:w-[232px]" />
              </button>

              <div
                aria-hidden="true"
                className="hidden h-14 w-[1.5px] bg-gradient-to-b from-transparent via-[#9c5a18]/80 to-transparent xl:block"
              />

              <div className="hidden flex-col items-center xl:flex">
                <p className="font-luxury text-[18px] italic font-semibold tracking-wide text-[#6b0812] 2xl:text-[21px] whitespace-nowrap">
                  Tradition <span className="mx-1 text-[#b57a17]">•</span> Trust{' '}
                  <span className="mx-1 text-[#b57a17]">•</span> Timeless Beauty
                </p>
                <svg
                  viewBox="0 0 260 16"
                  aria-hidden="true"
                  className="-mt-0.5 h-3.5 w-48 2xl:w-60"
                >
                  <path
                    d="M8,13 Q130,0 252,13 Q130,5 8,13 Z"
                    fill="#740812"
                    opacity="0.88"
                  />
                </svg>
              </div>
            </div>

            {/* Right Floating Maroon Pill Bar — Cleared Safely Left of the Jewellery Bust */}
            <div className="relative flex items-center gap-0.5 rounded-full border border-[#e5b54b]/80 bg-gradient-to-b from-[#7f0b16] to-[#4d0309] px-2.5 py-1.5 text-white shadow-[0_8px_20px_rgba(68,5,10,0.28)] md:mr-[200px] lg:mr-[235px] xl:mr-[255px] 2xl:mr-[285px]">
              {/* Current Date */}
              <div className="hidden items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-[#fff7e6] sm:inline-flex whitespace-nowrap shrink-0">
                <Calendar className="h-3.5 w-3.5 text-[#f6cc5f]" />
                <span className="tabular-nums">{headerDateStr}</span>
              </div>

              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-[#f4c95e]/35 sm:block"
              />

              {/* Saved Bills Trigger */}
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-[#fff7e6] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f4c95e] whitespace-nowrap shrink-0"
              >
                <History className="h-3.5 w-3.5 text-[#f6cc5f]" />
                <span>Saved Bills</span>
                <span className="font-mono text-[#ffd147] tabular-nums">
                  ({bills.length})
                </span>
              </button>

              <span aria-hidden="true" className="h-4 w-px bg-[#f4c95e]/35" />

              {/* Admin Dropdown */}
              <div ref={adminMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAdminMenuOpen((v) => !v)}
                  aria-expanded={adminMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-left text-[#fff7e6] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#f4c95e] whitespace-nowrap shrink-0"
                >
                  <User className="h-3.5 w-3.5 shrink-0 text-[#f6cc5f]" />
                  <span className="flex flex-col leading-tight">
                    <span className="text-[8px] font-semibold tracking-wider text-[#f6cc5f]/90 uppercase">
                      Signed in as
                    </span>
                    <span className="text-xs font-bold text-[#fff7e6]">
                      {authUser || 'Admin'}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#f6cc5f] transition-transform ${
                      adminMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {adminMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2.5 w-52 overflow-hidden rounded-xl border border-[#dfb466] bg-[#fffaf0] py-1.5 text-[#3b1215] shadow-[0_14px_32px_rgba(68,5,10,0.28)]"
                  >
                    <div className="border-b border-[#efe0c4] px-3.5 py-2">
                      <p className="text-[10px] font-bold tracking-wider text-[#8c604e] uppercase">
                        Signed in as
                      </p>
                      <p className="truncate text-sm font-bold text-[#5e070f]">
                        {authUser || 'Admin'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAdminMenuOpen(false);
                        setHistoryOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-[#4a181c] transition-colors hover:bg-[#fbf0d7]"
                    >
                      <History className="h-3.5 w-3.5 text-[#740812]" />
                      Saved Bills ({bills.length})
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Unbroken Full-Width Sweeping Gold & Deep Maroon Wave Bottom Border */}
          <svg
            viewBox="0 0 1440 60"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none relative z-20 -mt-5 block h-9 w-full sm:-mt-7 sm:h-12"
          >
            <defs>
              <linearGradient id="hdrWaveGold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#c98916" />
                <stop offset="25%" stopColor="#fce287" />
                <stop offset="52%" stopColor="#d1931c" />
                <stop offset="78%" stopColor="#fff1aa" />
                <stop offset="100%" stopColor="#a86907" />
              </linearGradient>
              <linearGradient id="hdrWaveMaroon" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#5d040b" />
                <stop offset="48%" stopColor="#880d18" />
                <stop offset="100%" stopColor="#4f0309" />
              </linearGradient>
            </defs>
            {/* Upper metallic gold ribbon */}
            <path
              d="M0,6 C300,50 610,46 920,22 C1170,4 1340,14 1440,24 L1440,60 L0,60 Z"
              fill="url(#hdrWaveGold)"
            />
            {/* Royal maroon band */}
            <path
              d="M0,18 C300,54 610,50 930,28 C1175,11 1345,20 1440,30 L1440,60 L0,60 Z"
              fill="url(#hdrWaveMaroon)"
            />
            {/* Fine lower gold trim */}
            <path
              d="M0,40 C310,56 630,52 960,38 C1195,28 1355,34 1440,44 L1440,60 L0,60 Z"
              fill="url(#hdrWaveGold)"
              opacity="0.7"
            />
            {/* Seamless ivory page canvas cut-in */}
            <path
              d="M0,44 C310,58 630,54 960,41 C1195,32 1355,38 1440,47 L1440,60 L0,60 Z"
              fill="#fffaf0"
            />
          </svg>
        </header>

        {/* Full-Screen Main Content: Entry Form OR Generated Bill View */}
        <main className="flex w-full flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          {!generatedBill ? (
            <FastEntryPanel
              rows={rows}
              billNumber={currentBillNumber}
              paperSize={paperSize}
              customerName={customerName}
              customerPhone={customerPhone}
              entryError={entryError}
              focusRowId={focusRowId}
              onFocusHandled={() => setFocusRowId(null)}
              onPaperSizeChange={setPaperSize}
              onCustomerNameChange={setCustomerName}
              onCustomerPhoneChange={setCustomerPhone}
              onUpdateRow={handleUpdateRow}
              onStepRowQty={handleStepRowQty}
              onAddRow={handleAddRow}
              onRemoveRow={handleRemoveRow}
              onClearAll={handleClearAllRows}
              onShareWhatsAppDirect={handleShareWhatsAppDirect}
              onGenerateBillOk={handleClickOk}
            />
          ) : (
            <section
              aria-label="Generated bill view"
              className={`mx-auto w-full space-y-5 py-2 ${
                paperSize === 'a4'
                  ? 'max-w-3xl'
                  : paperSize === 'a5'
                    ? 'max-w-xl'
                    : 'max-w-lg'
              }`}
            >
              {/* Top Controls above Bill View: Edit, Language Switch, New Bill */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleEditGeneratedBill}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9b26f] bg-[#fff5e1] px-3.5 py-2 text-xs font-bold text-[#5e070f] transition-colors hover:bg-[#fae8c6] whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit Items
                </button>

                {/* Quick Tamil / English Switcher */}
                <div
                  role="group"
                  aria-label="Bill language"
                  className="inline-flex items-center rounded-xl border border-[#d9b26f] bg-white p-0.5 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchGeneratedLanguage('ta')}
                    style={{ fontFamily: '"Noto Sans Tamil", sans-serif' }}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      generatedBill.language === 'ta'
                        ? 'bg-[#6b0711] text-white'
                        : 'text-[#5e070f] hover:bg-[#fff4dd]'
                    }`}
                  >
                    தமிழ்
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchGeneratedLanguage('en')}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                      generatedBill.language === 'en'
                        ? 'bg-[#6b0711] text-white'
                        : 'text-[#5e070f] hover:bg-[#fff4dd]'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartNewBill}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d9b26f] bg-[#fff5e1] px-3.5 py-2 text-xs font-bold text-[#5e070f] transition-colors hover:bg-[#fae8c6] whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  New Bill
                </button>
              </div>

              {/* Generated Bill Document (Tamil or English) */}
              <ThermalReceipt
                businessName={generatedBill.businessName}
                storeTagline={generatedBill.storeTagline}
                senderPhone={generatedBill.senderPhone}
                customerName={generatedBill.customerName}
                customerPhone={generatedBill.customerPhone}
                language={generatedBill.language}
                billNumber={generatedBill.billNumber}
                timestamp={generatedBill.createdAt}
                items={generatedBill.items}
                subtotal={generatedBill.subtotal}
                discount={generatedBill.discount}
                grandTotal={generatedBill.grandTotal}
                paperSize={paperSize}
                mode="preview"
              />

              {/* Action Buttons: Send To (Text Bill), Share (PDF), Print, Download PDF */}
              {(() => {
                const rawPhone = (generatedBill.customerPhone || '').trim();
                const hasValidPhone = isValidIndianMobile(rawPhone);
                const phoneDigits = hasValidPhone ? normalizeIndianPhoneDigits(rawPhone) : null;
                const textBillUrl =
                  hasValidPhone && phoneDigits
                    ? buildWhatsAppUrl(phoneDigits, buildWhatsAppBillMessage(generatedBill))
                    : '';

                return (
                  <div className="mx-auto w-full max-w-[400px] space-y-2.5">
                    <div className="grid grid-cols-2 gap-3">
                      {hasValidPhone && textBillUrl ? (
                        <a
                          href={textBillUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            pushToast(
                              `Opening WhatsApp text bill for ${formatDisplayIndianPhone(rawPhone)}.`,
                              'success'
                            );
                          }}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-[0_6px_14px_rgba(5,150,105,0.25)] transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
                        >
                          <WhatsAppIcon className="h-4 w-4" />
                          <span>Send To</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSendToBill(generatedBill)}
                          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-[0_6px_14px_rgba(5,150,105,0.25)] transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap"
                        >
                          <WhatsAppIcon className="h-4 w-4" />
                          <span>Send To</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleShareGeneratedPdf()}
                        disabled={isSharingPdf}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 text-sm font-bold text-white shadow-[0_6px_14px_rgba(3,105,161,0.22)] transition-colors hover:bg-sky-800 disabled:cursor-wait disabled:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 whitespace-nowrap"
                      >
                        {isSharingPdf ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Sharing...</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="h-4 w-4" />
                            <span>Share</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Customer number display for Send To (Text Bill) */}
                    {hasValidPhone ? (
                      <div className="flex items-center justify-between px-1 text-[11px] text-[#6e463a]">
                        <span>
                          Text bill to:{' '}
                          <strong className="font-mono text-[#3b1215]">
                            {formatDisplayIndianPhone(rawPhone)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSendToBill(generatedBill)}
                          className="font-semibold text-[#740812] underline underline-offset-2 hover:text-[#4e040b]"
                        >
                          Change number
                        </button>
                      </div>
                    ) : (
                      <p className="px-1 text-center text-[11px] text-[#6e463a]">
                        Send To sends the text bill · Share sends the PDF file.
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={handlePrintGeneratedBill}
                        disabled={isPrinting}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e3b046]/55 bg-gradient-to-b from-[#7f0a15] to-[#58040b] px-4 text-sm font-bold text-white shadow-sm transition-colors hover:from-[#8f0c19] hover:to-[#69050e] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#740812] whitespace-nowrap"
                      >
                        <Printer className="h-4 w-4" />
                        {isPrinting ? 'Printing...' : 'Print'}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDownloadBillPdf(generatedBill)}
                        disabled={isDownloading}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#d9b26f] bg-[#fff5e1] px-4 text-xs font-bold text-[#5e070f] transition-colors hover:bg-[#fae8c6] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-[#740812] whitespace-nowrap"
                      >
                        <Download className="h-4 w-4" />
                        {isDownloading ? 'Downloading...' : 'Download PDF'}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}
        </main>

        {/* Language Selection Modal (Tamil / English) triggered on Complete Sale */}
        <LanguageChoiceModal
          open={pendingDraft !== null}
          itemCount={pendingDraft?.items.length ?? 0}
          grandTotal={pendingDraft?.grandTotal ?? 0}
          onSelect={handleSelectLanguage}
          onCancel={() => setPendingDraft(null)}
        />

        {/* Send To WhatsApp Number Modal (Text Bill + Share PDF) */}
        <SendToModal
          bill={sendToBill}
          open={sendToBill !== null}
          paperSize={paperSize}
          onChangeLanguage={handleSendToLanguageChange}
          onPhoneUpdate={handleUpdateBillPhone}
          onClose={() => setSendToBill(null)}
          onSent={(recipient) => {
            pushToast(`Opening WhatsApp text bill for ${recipient}.`, 'success');
          }}
          onPdfShared={(msg) => {
            pushToast(msg, 'info');
          }}
        />

        {/* Saved Bills Drawer */}
        <BillHistoryDrawer
          open={historyOpen}
          bills={bills}
          onSendTo={(bill) => {
            setHistoryOpen(false);
            setSendToBill(bill);
          }}
          onReprint={handleReprintBill}
          onDownload={(bill) => {
            void handleDownloadBillPdf(bill);
          }}
          onClearAll={handleClearAllBills}
          onClose={() => setHistoryOpen(false)}
        />

        {/* Non-blocking Toast Notifications */}
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none fixed bottom-16 left-4 z-50 flex flex-col gap-2"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${
                  toast.tone === 'success'
                    ? 'border-[#e0aa3a] bg-[#52040a] text-[#fff8e7]'
                    : toast.tone === 'warning'
                      ? 'border-amber-400 bg-[#52040a] text-amber-100'
                      : 'border-[#c69345] bg-[#52040a] text-[#fff8e7]'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  aria-label="Dismiss notification"
                  className="text-[#f6cc5f] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dedicated Print Surface sized to selected paper format (Visible ONLY during @media print) */}
      {activePrintBill && (
        <div className="pos-print-only" aria-hidden="true">
          <ThermalReceipt
            businessName={activePrintBill.businessName}
            storeTagline={activePrintBill.storeTagline}
            senderPhone={activePrintBill.senderPhone}
            customerName={activePrintBill.customerName}
            customerPhone={activePrintBill.customerPhone}
            language={activePrintBill.language}
            billNumber={activePrintBill.billNumber}
            timestamp={activePrintBill.createdAt}
            items={activePrintBill.items}
            subtotal={activePrintBill.subtotal}
            discount={activePrintBill.discount}
            grandTotal={activePrintBill.grandTotal}
            isReprint={printJob?.isReprint ?? false}
            paperSize={paperSize}
            mode="print"
          />
        </div>
      )}
    </>
  );
}

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Printer,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { CompletedBill } from '../types/pos';
import {
  formatBillDateTime,
  formatINR,
  formatNumber,
  formatQty,
  localizeItemName,
  roundMoney,
} from '../utils/pos';

interface BillHistoryDrawerProps {
  open: boolean;
  bills: CompletedBill[];
  onSendTo: (bill: CompletedBill) => void;
  onReprint: (bill: CompletedBill) => void;
  onDownload: (bill: CompletedBill) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const BillHistoryDrawer: React.FC<BillHistoryDrawerProps> = ({
  open,
  bills,
  onSendTo,
  onReprint,
  onDownload,
  onClearAll,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const totalSales = useMemo(
    () => roundMoney(bills.reduce((sum, bill) => sum + bill.grandTotal, 0)),
    [bills]
  );

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter((bill) => {
      if (bill.billNumber.toLowerCase().includes(q)) return true;
      return bill.items.some((item) => item.name.toLowerCase().includes(q));
    });
  }, [bills, search]);

  if (!open) return null;

  const handleClose = () => {
    setConfirmingClear(false);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex h-full w-full flex-col bg-[#fffaf0] text-[#2f0d10]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      {/* Full-Width Top Header */}
      <header className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-[#e0aa3a] bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-4 text-white sm:px-8">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-black/30 bg-[#fff5e1] px-3.5 text-sm font-bold text-black transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4 text-black" />
            <span>Back</span>
          </button>
          <div>
            <h2
              id="history-drawer-title"
              className="font-luxury text-lg font-bold tracking-tight sm:text-xl"
            >
              Saved Bills
            </h2>
            <p className="hidden text-xs text-[#f9e5b4] sm:block">
              Send via WhatsApp, print, or download any saved bill.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close saved bills"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#f9e5b4] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Full-Screen Body */}
      <div className="flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-8 sm:py-6">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#dfb466] bg-white shadow-xs">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 gap-4 border-b border-[#e8d5b2] bg-[#fff4dd] px-5 py-5 sm:px-7">
            <div>
              <span className="block text-xs font-semibold tracking-wide text-[#70493e] uppercase">
                Total Bills
              </span>
              <span className="mt-1 block font-mono text-2xl font-bold text-[#5e070f] tabular-nums sm:text-3xl">
                {bills.length}
              </span>
            </div>
            <div className="text-right">
              <span className="block text-xs font-semibold tracking-wide text-[#70493e] uppercase">
                Total Amount
              </span>
              <span className="mt-1 block font-mono text-2xl font-bold text-[#5e070f] tabular-nums sm:text-3xl">
                {formatINR(totalSales)}
              </span>
            </div>
          </div>

          {/* Search & Clear All */}
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-5 py-4 sm:px-7">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Bill # or item name..."
                className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>

            {bills.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                {confirmingClear ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmingClear(false);
                      }}
                      className="h-12 rounded-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-4 text-sm font-bold text-black transition-all hover:from-[#ff6b6b] hover:to-[#ef4444] whitespace-nowrap shrink-0"
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingClear(false)}
                      className="h-12 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(true)}
                    className="inline-flex h-12 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                    Clear All
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable Full-Width Bill List */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
            {bills.length === 0 ? (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                <FileText className="h-12 w-12 text-slate-300" />
                <p className="mt-4 text-base font-bold text-slate-700">No saved bills yet</p>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Enter your items, click OK, and pick Tamil or English to generate a bill.
                </p>
              </div>
            ) : filteredBills.length === 0 ? (
              <p className="py-16 text-center text-sm text-slate-500">
                No bills match &ldquo;{search}&rdquo;.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {filteredBills.map((bill) => {
                  const isExpanded = expandedId === bill.id;
                  const { dateStr, timeStr } = formatBillDateTime(bill.createdAt, bill.language);

                  return (
                    <div key={bill.id} className="bg-white">
                      <div className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : bill.id)}
                          className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-slate-900"
                        >
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <span className="font-mono text-base font-bold text-slate-900">
                              {bill.billNumber}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-sm font-medium text-slate-600">
                              {bill.language === 'ta' ? 'தமிழ்' : 'English'}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-sm text-slate-500">
                              {bill.items.length} {bill.items.length === 1 ? 'item' : 'items'}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                              {formatINR(bill.grandTotal)}
                            </span>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-xs text-slate-500 sm:text-sm">
                              {dateStr}, {timeStr}
                            </span>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSendTo(bill)}
                            title={`Send ${bill.billNumber} via WhatsApp`}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                          >
                            <Send className="h-4 w-4" />
                            Send
                          </button>
                          <button
                            type="button"
                            onClick={() => onReprint(bill)}
                            title={`Print ${bill.billNumber}`}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            <Printer className="h-4 w-4" />
                            Print
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownload(bill)}
                            title={`Download ${bill.billNumber} PDF`}
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            <Download className="h-4 w-4" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : bill.id)}
                            aria-label={isExpanded ? 'Collapse items' : 'Expand items'}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-5 w-5" />
                            ) : (
                              <ChevronDown className="h-5 w-5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
                          <table className="w-full border-collapse text-sm">
                            <thead>
                              <tr className="text-xs text-slate-500">
                                <th className="pb-2 text-left font-semibold">Item</th>
                                <th className="pb-2 text-right font-semibold">Qty</th>
                                <th className="pb-2 text-right font-semibold">Price</th>
                                <th className="pb-2 text-right font-semibold">Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70">
                              {bill.items.map((item) => (
                                <tr key={item.id}>
                                  <td className="py-2 pr-3 font-medium text-slate-800">
                                    {localizeItemName(item.name, bill.language)}
                                  </td>
                                  <td className="py-2 pl-3 text-right font-mono text-slate-600 tabular-nums">
                                    {formatQty(item.qty)}
                                  </td>
                                  <td className="py-2 pl-3 text-right font-mono text-slate-600 tabular-nums">
                                    {formatNumber(item.price)}
                                  </td>
                                  <td className="py-2 pl-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                                    {formatNumber(item.lineTotal)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

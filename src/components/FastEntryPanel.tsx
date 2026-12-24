import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Minus,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  User,
} from 'lucide-react';
import { BillPaperSize, DraftRow } from '../types/pos';
import {
  BILL_PAPER_SIZES,
  JEWELLERY_ITEM_PRESETS,
  calculateBillSummary,
  calculateRowTotal,
  formatINR,
  formatNumber,
  parsePositiveNumber,
  roundMoney,
} from '../utils/pos';
import { GoldDiamondIcon } from './KkrBrandMarks';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FastEntryPanelProps {
  rows: DraftRow[];
  billNumber: string;
  paperSize: BillPaperSize;
  customerName: string;
  customerPhone: string;
  entryError: string | null;
  focusRowId: string | null;
  onFocusHandled: () => void;
  onPaperSizeChange: (size: BillPaperSize) => void;
  onCustomerNameChange: (val: string) => void;
  onCustomerPhoneChange: (val: string) => void;
  onUpdateRow: (id: string, field: 'name' | 'price' | 'qty', value: string) => void;
  onStepRowQty: (id: string, delta: number) => void;
  onAddRow: () => void;
  onRemoveRow: (id: string) => void;
  onClearAll: () => void;
  onShareWhatsAppDirect: () => void;
  onGenerateBillOk: () => void;
}

export const FastEntryPanel: React.FC<FastEntryPanelProps> = ({
  rows,
  billNumber,
  paperSize,
  customerName,
  customerPhone,
  entryError,
  focusRowId,
  onFocusHandled,
  onPaperSizeChange,
  onCustomerNameChange,
  onCustomerPhoneChange,
  onUpdateRow,
  onStepRowQty,
  onAddRow,
  onRemoveRow,
  onClearAll,
  onShareWhatsAppDirect,
  onGenerateBillOk,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [openDropdownRowId, setOpenDropdownRowId] = useState<string | null>(null);

  const nameRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const priceRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const qtyRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (!focusRowId) return;
    const input = nameRefs.current[focusRowId];
    if (input) {
      input.focus();
      onFocusHandled();
    }
  }, [focusRowId, rows.length, onFocusHandled]);

  useEffect(() => {
    if (!openDropdownRowId) return;
    const close = () => setOpenDropdownRowId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openDropdownRowId]);

  const subtotal = useMemo(
    () => roundMoney(rows.reduce((sum, r) => sum + calculateRowTotal(r), 0)),
    [rows]
  );
  const summary = useMemo(
    () => calculateBillSummary(subtotal, 0, 0),
    [subtotal]
  );

  const itemCount = rows.filter(
    (r) => r.name.trim() !== '' && parsePositiveNumber(r.price) > 0 && parsePositiveNumber(r.qty) > 0
  ).length;

  const visibleRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, searchTerm]);

  const blockInvalidNumberKeys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (['-', '+', 'e', 'E'].includes(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <section
      aria-label="New bill workspace"
      className="flex w-full flex-1 flex-col gap-4"
    >
      {/* Top Toolbar: New Bill Ribbon Tab + Bill Size Selector + Search Item */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-3 rounded-r-full rounded-l-xl border border-[#e3b046]/60 bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-2.5 text-white shadow-[0_6px_14px_rgba(153,27,27,0.28)] sm:px-7">
            <ShoppingCart className="h-5 w-5 text-[#fff6e0]" />
            <h1 className="font-display text-lg font-bold tracking-tight sm:text-xl whitespace-nowrap">
              New Bill
            </h1>
            <span aria-hidden="true" className="text-[#f4c95e]/60">
              ·
            </span>
            <span className="font-mono text-xs font-semibold text-[#f9dc84] tabular-nums">
              {billNumber}
            </span>
          </div>

          {/* Bill / Paper Size Selector */}
          <div className="relative inline-flex items-center">
            <Printer className="pointer-events-none absolute left-3 h-4 w-4 text-[#b91c1c]" />
            <label htmlFor="bill-paper-size" className="sr-only">
              Bill paper size
            </label>
            <select
              id="bill-paper-size"
              value={paperSize}
              onChange={(e) => onPaperSizeChange(e.target.value as BillPaperSize)}
              className="h-10 cursor-pointer appearance-none rounded-xl border border-red-400 bg-[#fff5e1] pl-9 pr-8 text-xs font-bold text-black shadow-xs transition-colors hover:bg-[#fae8c6] focus:border-[#dc2626] focus:outline-none focus:ring-2 focus:ring-[#dc2626]/20 sm:text-sm"
            >
              {BILL_PAPER_SIZES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#b91c1c]" />
          </div>
        </div>

        {/* Search Item Input */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b91c1c]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search Item..."
            aria-label="Search item in current bill"
            className="h-10 w-full rounded-lg border border-red-300 bg-white pl-10 pr-3 text-sm text-black placeholder:text-red-900/50 shadow-xs focus:border-[#dc2626] focus:outline-none focus:ring-2 focus:ring-[#dc2626]/20"
          />
        </div>
      </div>

      {/* Main 2-Column Workspace: Left Table + Right Bill Summary */}
      <div className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_310px]">
        {/* Left Maroon-Header Item Table Card */}
        <div className="flex min-h-[290px] flex-col overflow-visible rounded-xl border border-[#dfcba8] bg-white shadow-xs">
          {/* Table Header (Desktop/Tablet) */}
          <div className="hidden grid-cols-[54px_minmax(0,1fr)_128px_138px_124px_64px] items-center overflow-hidden rounded-t-[11px] bg-gradient-to-b from-[#dc2626] to-[#991b1b] text-sm font-bold text-white sm:grid">
            <div className="border-r border-red-400/50 px-2 py-3 text-center">S.No</div>
            <div className="border-r border-red-400/50 px-4 py-3 text-center">Item Name</div>
            <div className="border-r border-red-400/50 px-3 py-3 text-center">Price (₹)</div>
            <div className="border-r border-red-400/50 px-2 py-3 text-center">Qty</div>
            <div className="border-r border-red-400/50 px-3 py-3 text-center">Total (₹)</div>
            <div className="px-2 py-3 text-center">Action</div>
          </div>

          {/* Dynamic Item Rows */}
          <div className="flex-1 divide-y divide-[#efe2cd]">
            {visibleRows.length === 0 ? (
              <div className="flex min-h-[140px] items-center justify-center px-6 py-10 text-center text-sm text-[#7b584b]">
                No items match &ldquo;{searchTerm}&rdquo;.
              </div>
            ) : (
              visibleRows.map((row) => {
                const realIdx = rows.findIndex((r) => r.id === row.id);
                const rowTotal = calculateRowTotal(row);
                const isLastRow = realIdx === rows.length - 1;
                const isDropdownOpen = openDropdownRowId === row.id;

                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-[54px_minmax(0,1fr)_128px_138px_124px_64px] sm:items-center sm:gap-0 sm:p-0"
                  >
                    {/* # Index */}
                    <div className="flex items-center justify-between sm:h-full sm:justify-center sm:border-r sm:border-[#efe2cd] sm:px-2 sm:py-3">
                      <span className="font-mono text-sm font-bold text-[#3d1215] tabular-nums">
                        {realIdx + 1}
                      </span>
                      <span className="font-mono text-sm font-bold text-[#5e070f] tabular-nums sm:hidden">
                        {formatINR(rowTotal)}
                      </span>
                    </div>

                    {/* Item Name Input with Optional Jewellery Preset Dropdown */}
                    <div className="relative sm:border-r sm:border-[#efe2cd] sm:px-3 sm:py-2.5">
                      <label
                        htmlFor={`row-name-${row.id}`}
                        className="mb-1 block text-xs font-semibold text-[#6e463a] sm:sr-only"
                      >
                        Item Name
                      </label>
                      <div className="relative flex items-center">
                        <input
                          ref={(el) => {
                            nameRefs.current[row.id] = el;
                          }}
                          id={`row-name-${row.id}`}
                          type="text"
                          autoComplete="off"
                          value={row.name}
                          onChange={(e) => onUpdateRow(row.id, 'name', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!row.name.trim() && itemCount > 0) {
                                onGenerateBillOk();
                                return;
                              }
                              priceRefs.current[row.id]?.focus();
                              priceRefs.current[row.id]?.select();
                            }
                          }}
                          placeholder="Select Item or Type..."
                          className="h-10 w-full rounded-lg border border-[#d6c2a8] bg-[#fffdfa] pl-3 pr-9 text-sm font-medium text-[#2f0d10] placeholder:text-[#866e60] focus:border-[#740812] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#740812]/15"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdownRowId(isDropdownOpen ? null : row.id);
                          }}
                          aria-label="Choose jewellery item preset"
                          className="absolute right-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#6e0a15] transition-colors hover:bg-[#f7ead2]"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${
                              isDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {isDropdownOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-0 right-0 top-full z-40 mt-1 max-h-56 overflow-y-auto rounded-lg border border-[#d8ab4a] bg-white py-1 shadow-xl sm:left-3 sm:right-3"
                        >
                          {JEWELLERY_ITEM_PRESETS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => {
                                onUpdateRow(row.id, 'name', preset);
                                setOpenDropdownRowId(null);
                                priceRefs.current[row.id]?.focus();
                                priceRefs.current[row.id]?.select();
                              }}
                              className="block w-full px-3.5 py-2 text-left text-xs font-medium text-[#3b1215] transition-colors hover:bg-[#fbf1db] hover:text-[#6e0813]"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Price + Qty */}
                    <div className="grid grid-cols-2 gap-3 sm:contents">
                      {/* Price (₹) */}
                      <div className="sm:border-r sm:border-[#efe2cd] sm:px-2.5 sm:py-2.5">
                        <label
                          htmlFor={`row-price-${row.id}`}
                          className="mb-1 block text-xs font-semibold text-[#6e463a] sm:sr-only"
                        >
                          Price (₹)
                        </label>
                        <input
                          ref={(el) => {
                            priceRefs.current[row.id] = el;
                          }}
                          id={`row-price-${row.id}`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={row.price}
                          onChange={(e) => onUpdateRow(row.id, 'price', e.target.value)}
                          onKeyDown={(e) => {
                            blockInvalidNumberKeys(e);
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              qtyRefs.current[row.id]?.focus();
                              qtyRefs.current[row.id]?.select();
                            }
                          }}
                          placeholder="0.00"
                          className="h-10 w-full rounded-lg border border-transparent bg-transparent px-2 text-right font-mono text-sm font-semibold text-[#2d0c0f] tabular-nums placeholder:text-[#9c8274] focus:border-[#740812] focus:bg-[#fffdfa] focus:outline-none sm:text-[15px]"
                        />
                      </div>

                      {/* Circular Maroon - Qty + Stepper */}
                      <div className="sm:border-r sm:border-[#efe2cd] sm:px-2 sm:py-2.5">
                        <label
                          htmlFor={`row-qty-${row.id}`}
                          className="mb-1 block text-xs font-semibold text-[#6e463a] sm:sr-only"
                        >
                          Qty
                        </label>
                        <div className="flex h-10 items-center justify-center gap-1.5">
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => onStepRowQty(row.id, -1)}
                            aria-label={`Decrease quantity for item ${realIdx + 1}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-red-400 bg-white text-black transition-colors hover:border-[#dc2626] hover:bg-[#ef4444] hover:text-black"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            ref={(el) => {
                              qtyRefs.current[row.id] = el;
                            }}
                            id={`row-qty-${row.id}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={row.qty}
                            onChange={(e) => onUpdateRow(row.id, 'qty', e.target.value)}
                            onKeyDown={(e) => {
                              blockInvalidNumberKeys(e);
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (isLastRow) {
                                  onAddRow();
                                } else {
                                  const nextRow = rows[realIdx + 1];
                                  if (nextRow) nameRefs.current[nextRow.id]?.focus();
                                }
                              }
                            }}
                            className="h-9 w-10 rounded-md border border-[#eadcc6] bg-[#fffdfa] text-center font-mono text-sm font-bold text-[#2d0c0f] tabular-nums focus:border-[#740812] focus:outline-none"
                          />
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => onStepRowQty(row.id, 1)}
                            aria-label={`Increase quantity for item ${realIdx + 1}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-red-400 bg-white text-black transition-colors hover:border-[#dc2626] hover:bg-[#ef4444] hover:text-black"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Live Total */}
                    <div className="hidden text-right font-mono text-[15px] font-bold text-[#2d0c0f] tabular-nums sm:flex sm:h-full sm:items-center sm:justify-end sm:border-r sm:border-[#efe2cd] sm:px-3 sm:py-3">
                      {formatNumber(rowTotal)}
                    </div>

                    {/* Delete Row Action */}
                    <div className="flex justify-end sm:justify-center sm:px-2 sm:py-2.5">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => onRemoveRow(row.id)}
                        aria-label={`Remove item ${realIdx + 1}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#7c0e18] transition-colors hover:bg-rose-50 hover:text-[#4e040b]"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Inline Error Banner */}
          {entryError && (
            <div
              role="alert"
              className="border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900"
            >
              {entryError}
            </div>
          )}
        </div>

        {/* Right Bill Summary Card */}
        <aside
          aria-label="Bill summary"
          className="overflow-hidden rounded-xl border border-[#dfb466] bg-[#fff5e1] shadow-sm"
        >
          {/* Red Summary Header with Gold Diamond */}
          <div className="flex items-center justify-center gap-2.5 bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-3 text-white">
            <GoldDiamondIcon className="h-5 w-5 shrink-0" />
            <h2 className="font-display text-lg font-bold tracking-tight">Bill Summary</h2>
          </div>

          {/* Summary Rows */}
          <div className="space-y-3 px-5 py-4 text-sm text-[#2c0d10]">
            {/* Customer Name & Mobile Number — for WhatsApp PDF delivery */}
            <div className="space-y-2.5 border-b border-[#e5c991] pb-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="summary-customer-name"
                  className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#5e070f]"
                >
                  <User className="h-3.5 w-3.5 text-[#740812]" />
                  Customer Name
                </label>
                <input
                  id="summary-customer-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => onCustomerNameChange(e.target.value)}
                  placeholder="Enter customer name"
                  className="h-10 w-full rounded-lg border border-[#d6b377] bg-white px-3 text-sm font-medium text-[#2f0d10] placeholder:text-xs placeholder:font-normal placeholder:text-[#9c8274] focus:border-[#740812] focus:outline-none focus:ring-2 focus:ring-[#740812]/15"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="summary-customer-phone"
                  className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#5e070f]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#740812]" />
                  Customer Mobile Number
                </label>
                <div className="flex h-10 items-center overflow-hidden rounded-lg border border-[#d6b377] bg-white focus-within:border-[#740812] focus-within:ring-2 focus-within:ring-[#740812]/15">
                  <span className="flex h-full items-center border-r border-[#e5c991] bg-[#fff4dd] px-2.5 font-mono text-xs font-bold text-[#5e070f] select-none">
                    +91
                  </span>
                  <input
                    id="summary-customer-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    value={customerPhone}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^0-9+\s-]/g, '');
                      onCustomerPhoneChange(cleaned);
                    }}
                    placeholder="10-digit WhatsApp number"
                    className="h-full w-full px-3 font-mono text-sm font-semibold text-[#2f0d10] placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-[#9c8274] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">Items</span>
              <span className="font-mono font-bold tabular-nums">: {itemCount}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">Subtotal</span>
              <span className="font-mono font-bold tabular-nums">
                : {formatINR(summary.subtotal)}
              </span>
            </div>

            <div className="border-t border-[#d8ab4a]/70 pt-1" />
          </div>

          {/* Red Grand Total Bar with Metallic Gold Amount */}
          <div className="flex items-center justify-between gap-3 bg-gradient-to-b from-[#dc2626] to-[#991b1b] px-5 py-3.5 text-white">
            <span className="font-display text-sm font-bold tracking-wide">Grand Total</span>
            <span className="font-mono text-2xl font-bold tracking-tight text-[#ffd147] tabular-nums">
              {formatINR(summary.grandTotal)}
            </span>
          </div>
        </aside>
      </div>

      {/* Bottom Action Bar Matching Reference + Direct WhatsApp Share */}
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-5 text-sm font-bold text-black shadow-[0_6px_14px_rgba(220,38,38,0.28)] transition-all hover:from-[#ff6b6b] hover:to-[#ef4444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-black" />
            Add Item
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-red-400 bg-[#fff6e3] px-5 text-sm font-bold text-black shadow-xs transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4 text-black" />
            Clear
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onShareWhatsAppDirect}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-700 bg-emerald-400 px-5 text-sm font-bold text-black shadow-[0_6px_14px_rgba(5,150,105,0.22)] transition-colors hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
          >
            <WhatsAppIcon className="h-4 w-4" />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={onGenerateBillOk}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-6 text-sm font-bold text-black shadow-[0_6px_14px_rgba(220,38,38,0.28)] transition-all hover:from-[#ff6b6b] hover:to-[#ef4444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626] whitespace-nowrap shrink-0"
          >
            <Check className="h-4 w-4 text-black" />
            Generate Bill
          </button>
        </div>
      </div>
    </section>
  );
};

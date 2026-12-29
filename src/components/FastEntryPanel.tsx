import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Layers,
  Minus,
  PackagePlus,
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
  loadJewelleryCatalog,
  loadRawMaterialCatalog,
  parsePositiveNumber,
  roundMoney,
  saveJewelleryCatalog,
  saveRawMaterialCatalog,
} from '../utils/pos';
import { AddProductModal, CatalogMode } from './AddProductModal';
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
  const [catalogMode, setCatalogMode] = useState<CatalogMode>('jewellery');
  const [jewelleryItems, setJewelleryItems] = useState<string[]>(() => loadJewelleryCatalog());
  const [rawMaterialItems, setRawMaterialItems] = useState<string[]>(() => loadRawMaterialCatalog());
  const [addModalOpen, setAddModalOpen] = useState(false);

  const activeCatalog = catalogMode === 'raw' ? rawMaterialItems : jewelleryItems;

  // Load latest catalog from Google Sheets (via /api/catalog) if configured
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/catalog');
        if (!res.ok) return;
        const data = (await res.json()) as {
          configured?: boolean;
          jewellery?: string[] | null;
          rawMaterials?: string[] | null;
        };
        if (cancelled || !data.configured) return;
        if (Array.isArray(data.jewellery) && data.jewellery.length > 0) {
          setJewelleryItems(data.jewellery);
          saveJewelleryCatalog(data.jewellery);
        }
        if (Array.isArray(data.rawMaterials)) {
          setRawMaterialItems(data.rawMaterials);
          saveRawMaterialCatalog(data.rawMaterials);
        }
      } catch {
        // Offline / local fallback already loaded from localStorage
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const syncCatalogToSheet = (payload: Record<string, unknown>) => {
    void fetch('/api/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {
      // Saved locally in localStorage; ignore transient network failure
    });
  };

  const handleAddCatalogItem = (mode: CatalogMode, name: string) => {
    if (mode === 'raw') {
      setRawMaterialItems((prev) => {
        const next = [...prev, name];
        saveRawMaterialCatalog(next);
        syncCatalogToSheet({ action: 'add', category: 'raw', name, rawMaterials: next });
        return next;
      });
    } else {
      setJewelleryItems((prev) => {
        const next = [...prev, name];
        saveJewelleryCatalog(next);
        syncCatalogToSheet({ action: 'add', category: 'jewellery', name, jewellery: next });
        return next;
      });
    }
  };

  const handleRemoveCatalogItem = (mode: CatalogMode, index: number) => {
    if (mode === 'raw') {
      setRawMaterialItems((prev) => {
        const removed = prev[index];
        const next = prev.filter((_, i) => i !== index);
        saveRawMaterialCatalog(next);
        syncCatalogToSheet({ action: 'remove', category: 'raw', name: removed, rawMaterials: next });
        return next;
      });
    } else {
      setJewelleryItems((prev) => {
        const removed = prev[index];
        const next = prev.filter((_, i) => i !== index);
        saveJewelleryCatalog(next);
        syncCatalogToSheet({ action: 'remove', category: 'jewellery', name: removed, jewellery: next });
        return next;
      });
    }
  };

  const handleResetJewellery = () => {
    const defaults = [...JEWELLERY_ITEM_PRESETS];
    setJewelleryItems(defaults);
    saveJewelleryCatalog(defaults);
    syncCatalogToSheet({ action: 'sync', category: 'jewellery', jewellery: defaults });
  };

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

  const totalQty = rows.reduce((sum, r) => {
    if (r.name.trim() !== '' && parsePositiveNumber(r.price) > 0 && parsePositiveNumber(r.qty) > 0) {
      return sum + parsePositiveNumber(r.qty);
    }
    return sum;
  }, 0);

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
          <div className="inline-flex items-center gap-3 rounded-r-full rounded-l-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-5 py-2.5 text-black shadow-[0_6px_14px_rgba(220,38,38,0.28)] sm:px-7">
            <ShoppingCart className="h-5 w-5 text-black" />
            <h1 className="font-display text-lg font-bold tracking-tight text-black sm:text-xl whitespace-nowrap">
              New Bill
            </h1>
            <span aria-hidden="true" className="text-black/60">
              ·
            </span>
            <span className="font-mono text-xs font-bold text-black tabular-nums">
              {billNumber}
            </span>
          </div>

          {/* Bill / Paper Size Selector */}
          <div className="relative inline-flex items-center">
            <Printer className="pointer-events-none absolute left-3 h-4 w-4 text-black" />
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
            <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-black" />
          </div>
          {/* Separate Covering & Raw Material Mode Buttons */}
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCatalogMode('jewellery')}
              aria-pressed={catalogMode === 'jewellery'}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold shadow-xs transition-all sm:text-sm whitespace-nowrap shrink-0 ${
                catalogMode === 'jewellery'
                  ? 'border-black bg-gradient-to-b from-[#ff5757] to-[#dc2626] text-black'
                  : 'border-red-400 bg-[#fff5e1] text-black hover:bg-red-50'
              }`}
            >
              <span>Covering</span>
            </button>

            <button
              type="button"
              onClick={() => setCatalogMode('raw')}
              aria-pressed={catalogMode === 'raw'}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold shadow-xs transition-all sm:text-sm whitespace-nowrap shrink-0 ${
                catalogMode === 'raw'
                  ? 'border-black bg-gradient-to-b from-[#ff5757] to-[#dc2626] text-black'
                  : 'border-red-400 bg-[#fff5e1] text-black hover:bg-red-50'
              }`}
            >
              <Layers className="h-4 w-4 text-black" />
              <span>Raw Material</span>
            </button>
          </div>
        </div>

        {/* Search Item Input + Add Product Button */}
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Item..."
              aria-label="Search item in current bill"
              className="h-10 w-full rounded-lg border border-black bg-white pl-10 pr-3 text-sm font-medium text-black placeholder:text-black/60 shadow-xs focus:border-[#dc2626] focus:outline-none focus:ring-2 focus:ring-[#dc2626]/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-3.5 text-xs font-bold text-black shadow-xs transition-all hover:from-[#ff6b6b] hover:to-[#ef4444] sm:text-sm whitespace-nowrap"
          >
            <PackagePlus className="h-4 w-4 text-black" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace: Left Table + Right Bill Summary */}
      <div className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_310px]">
        {/* Left Red-Header Item Table Card */}
        <div className="flex min-h-[290px] flex-col overflow-visible rounded-xl border border-[#dfcba8] bg-white shadow-xs">
          {/* Table Header (Desktop/Tablet) — S.No | Item Name | Qty | Price (₹) | Total (₹) | Action */}
          <div className="hidden grid-cols-[54px_minmax(0,1fr)_138px_128px_124px_64px] items-center overflow-hidden rounded-t-[11px] bg-gradient-to-b from-[#ff5757] to-[#dc2626] text-sm font-bold text-black sm:grid">
            <div className="px-2 py-3 text-center">S.No</div>
            <div className="px-4 py-3 text-center">Item Name</div>
            <div className="px-2 py-3 text-center">Qty</div>
            <div className="px-3 py-3 text-center">Price (₹)</div>
            <div className="px-3 py-3 text-center">Total (₹)</div>
            <div className="px-2 py-3 text-center">Action</div>
          </div>

          {/* Dynamic Item Rows */}
          <div className="flex-1 divide-y divide-[#efe2cd]">
            {visibleRows.length === 0 ? (
              <div className="flex min-h-[140px] items-center justify-center px-6 py-10 text-center text-sm font-medium text-black">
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
                    className="grid grid-cols-1 gap-3 px-4 py-3.5 sm:grid-cols-[54px_minmax(0,1fr)_138px_128px_124px_64px] sm:items-center sm:gap-0 sm:p-0"
                  >
                    {/* # Index */}
                    <div className="flex items-center justify-between sm:h-full sm:justify-center sm:px-2 sm:py-3">
                      <span className="font-mono text-sm font-bold text-black tabular-nums">
                        {realIdx + 1}
                      </span>
                      <span className="font-mono text-sm font-bold text-black tabular-nums sm:hidden">
                        {formatINR(rowTotal)}
                      </span>
                    </div>

                    {/* Item Name Input with Searchable Jewellery / Raw Material Dropdown + Free Type */}
                    <div className="relative sm:px-3 sm:py-2.5">
                      <label
                        htmlFor={`row-name-${row.id}`}
                        className="mb-1 block text-xs font-bold text-black sm:sr-only"
                      >
                        {catalogMode === 'raw' ? 'Raw Material' : 'Item Name'}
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
                          onFocus={() => setOpenDropdownRowId(row.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdownRowId(row.id);
                          }}
                          onChange={(e) => {
                            onUpdateRow(row.id, 'name', e.target.value);
                            setOpenDropdownRowId(row.id);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setOpenDropdownRowId(null);
                              return;
                            }
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              setOpenDropdownRowId(null);
                              if (!row.name.trim() && itemCount > 0) {
                                onGenerateBillOk();
                                return;
                              }
                              qtyRefs.current[row.id]?.focus();
                              qtyRefs.current[row.id]?.select();
                            }
                          }}
                          placeholder={
                            catalogMode === 'raw'
                              ? 'Select Raw Material or Type...'
                              : 'Select Covering Item or Type...'
                          }
                          className="h-10 w-full rounded-lg border-2 border-black bg-white pl-3 pr-9 text-sm font-semibold text-black placeholder:text-black/55 focus:border-[#dc2626] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#dc2626]/20"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenDropdownRowId(isDropdownOpen ? null : row.id);
                          }}
                          aria-label={
                            catalogMode === 'raw'
                              ? 'Choose raw material item'
                              : 'Choose covering item'
                          }
                          className="absolute right-1 inline-flex h-8 w-8 items-center justify-center rounded-md text-black transition-colors hover:bg-red-50"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${
                              isDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {isDropdownOpen && (() => {
                        const query = row.name.trim().toLowerCase();
                        const filteredPresets = query
                          ? activeCatalog.filter((preset) =>
                              preset.toLowerCase().includes(query)
                            )
                          : activeCatalog;
                        const exactMatch = query
                          ? activeCatalog.some(
                              (preset) => preset.trim().toLowerCase() === query
                            )
                          : false;

                        return (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-lg border-2 border-black bg-white py-1 shadow-xl sm:left-3 sm:right-3"
                          >
                            <div className="flex items-center justify-between border-b border-black/10 bg-[#fff4dd] px-3 py-1.5 text-[10px] font-bold tracking-wide text-black uppercase">
                              <span>
                                {catalogMode === 'raw'
                                  ? 'Raw Material Items'
                                  : 'Covering Items'}{' '}
                                ({filteredPresets.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenDropdownRowId(null);
                                  setAddModalOpen(true);
                                }}
                                className="text-[10px] font-bold text-[#dc2626] underline"
                              >
                                + Manage
                              </button>
                            </div>

                            {filteredPresets.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => {
                                  onUpdateRow(row.id, 'name', preset);
                                  setOpenDropdownRowId(null);
                                  qtyRefs.current[row.id]?.focus();
                                  qtyRefs.current[row.id]?.select();
                                }}
                                className="block w-full px-3.5 py-2 text-left text-xs font-semibold text-black transition-colors hover:bg-red-50"
                              >
                                {preset}
                              </button>
                            ))}

                            {filteredPresets.length === 0 && (
                              <div className="px-3.5 py-2.5 text-xs font-medium text-black/70">
                                {query
                                  ? `No saved match for "${row.name.trim()}" — you can keep typing it directly.`
                                  : catalogMode === 'raw'
                                    ? 'No raw material items added yet. Click "+ Manage" or "Add" to add.'
                                    : 'No items saved yet.'}
                              </div>
                            )}

                            {query && !exactMatch && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleAddCatalogItem(catalogMode, row.name.trim());
                                  setOpenDropdownRowId(null);
                                  qtyRefs.current[row.id]?.focus();
                                  qtyRefs.current[row.id]?.select();
                                }}
                                className="flex w-full items-center gap-1.5 border-t border-black/15 bg-red-50/70 px-3.5 py-2 text-left text-xs font-bold text-black transition-colors hover:bg-red-100"
                              >
                                <PackagePlus className="h-3.5 w-3.5 shrink-0 text-black" />
                                <span className="truncate">
                                  Save &ldquo;{row.name.trim()}&rdquo; to{' '}
                                  {catalogMode === 'raw' ? 'Raw Material' : 'Covering'}
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Qty + Price */}
                    <div className="grid grid-cols-2 gap-3 sm:contents">
                      {/* Circular Red - Qty + Stepper */}
                      <div className="sm:px-2 sm:py-2.5">
                        <label
                          htmlFor={`row-qty-${row.id}`}
                          className="mb-1 block text-xs font-bold text-black sm:sr-only"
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
                                priceRefs.current[row.id]?.focus();
                                priceRefs.current[row.id]?.select();
                              }
                            }}
                            className="h-9 w-11 rounded-md border-2 border-black bg-white text-center font-mono text-sm font-bold text-black tabular-nums focus:border-[#dc2626] focus:outline-none"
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

                      {/* Price (₹) */}
                      <div className="sm:px-2.5 sm:py-2.5">
                        <label
                          htmlFor={`row-price-${row.id}`}
                          className="mb-1 block text-xs font-bold text-black sm:sr-only"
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
                              if (isLastRow) {
                                onAddRow();
                              } else {
                                const nextRow = rows[realIdx + 1];
                                if (nextRow) nameRefs.current[nextRow.id]?.focus();
                              }
                            }
                          }}
                          placeholder="0.00"
                          className="h-10 w-full rounded-lg border-2 border-black bg-white px-2 text-right font-mono text-sm font-bold text-black tabular-nums placeholder:text-black/50 focus:border-[#dc2626] focus:bg-white focus:outline-none sm:text-[15px]"
                        />
                      </div>
                    </div>

                    {/* Desktop Live Total */}
                    <div className="hidden text-right font-mono text-[15px] font-bold text-black tabular-nums sm:flex sm:h-full sm:items-center sm:justify-end sm:px-3 sm:py-3">
                      {formatNumber(rowTotal)}
                    </div>

                    {/* Delete Row Action */}
                    <div className="flex justify-end sm:justify-center sm:px-2 sm:py-2.5">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => onRemoveRow(row.id)}
                        aria-label={`Remove item ${realIdx + 1}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-black transition-colors hover:bg-red-50 hover:text-[#dc2626]"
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
          <div className="flex items-center justify-center gap-2.5 bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-5 py-3 text-black">
            <GoldDiamondIcon className="h-5 w-5 shrink-0" />
            <h2 className="font-display text-lg font-bold tracking-tight text-black">Bill Summary</h2>
          </div>

          {/* Summary Rows */}
          <div className="space-y-3 px-5 py-4 text-sm text-black">
            {/* Customer Name & Mobile Number — for WhatsApp PDF delivery */}
            <div className="space-y-2.5 border-b border-[#e5c991] pb-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="summary-customer-name"
                  className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-black"
                >
                  <User className="h-3.5 w-3.5 text-black" />
                  Customer Name
                </label>
                <input
                  id="summary-customer-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => onCustomerNameChange(e.target.value)}
                  placeholder="Enter customer name"
                  className="h-10 w-full rounded-lg border border-black bg-white px-3 text-sm font-medium text-black placeholder:text-xs placeholder:font-normal placeholder:text-black/55 focus:border-[#dc2626] focus:outline-none focus:ring-2 focus:ring-[#dc2626]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="summary-customer-phone"
                  className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-black"
                >
                  <Phone className="h-3.5 w-3.5 text-black" />
                  Customer Mobile Number
                </label>
                <div className="flex h-10 items-center overflow-hidden rounded-lg border border-black bg-white focus-within:border-[#dc2626] focus-within:ring-2 focus-within:ring-[#dc2626]/20">
                  <span className="flex h-full items-center border-r border-black/30 bg-[#fff4dd] px-2.5 font-mono text-xs font-bold text-black select-none">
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
                    className="h-full w-full px-3 font-mono text-sm font-semibold text-black placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-black/55 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-black">
              <span className="font-bold">Items</span>
              <span className="font-mono font-bold tabular-nums">: {itemCount}</span>
            </div>

            <div className="flex items-center justify-between gap-2 text-black">
              <span className="font-bold">Total Qty</span>
              <span className="font-mono font-bold tabular-nums">: {totalQty}</span>
            </div>

            <div className="flex items-center justify-between gap-2 text-black">
              <span className="font-bold">Subtotal</span>
              <span className="font-mono font-bold tabular-nums">
                : {formatINR(summary.subtotal)}
              </span>
            </div>

            <div className="border-t border-[#d8ab4a]/70 pt-1" />
          </div>

          {/* Red Grand Total Bar with Black Text */}
          <div className="flex items-center justify-between gap-3 bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-5 py-3.5 text-black">
            <span className="font-display text-sm font-bold tracking-wide text-black">Grand Total</span>
            <span className="font-mono text-2xl font-bold tracking-tight text-black tabular-nums">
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

      {/* Add / Manage Jewellery & Raw Material Items Modal */}
      <AddProductModal
        open={addModalOpen}
        initialMode={catalogMode}
        jewelleryItems={jewelleryItems}
        rawMaterialItems={rawMaterialItems}
        onAddItem={handleAddCatalogItem}
        onRemoveItem={handleRemoveCatalogItem}
        onResetJewellery={handleResetJewellery}
        onClose={() => setAddModalOpen(false)}
      />
    </section>
  );
};

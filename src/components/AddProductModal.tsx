import React, { useEffect, useState } from 'react';
import { PackagePlus, RotateCcw, Trash2, X } from 'lucide-react';
import { JEWELLERY_ITEM_PRESETS } from '../utils/pos';

export type CatalogMode = 'jewellery' | 'raw';

interface AddProductModalProps {
  open: boolean;
  initialMode: CatalogMode;
  jewelleryItems: string[];
  rawMaterialItems: string[];
  onAddItem: (mode: CatalogMode, name: string) => void;
  onRemoveItem: (mode: CatalogMode, index: number) => void;
  onResetJewellery: () => void;
  onClose: () => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  open,
  initialMode,
  jewelleryItems,
  rawMaterialItems,
  onAddItem,
  onRemoveItem,
  onResetJewellery,
  onClose,
}) => {
  const [mode, setMode] = useState<CatalogMode>(initialMode);
  const [newItemName, setNewItemName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setNewItemName('');
      setError(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeList = mode === 'raw' ? rawMaterialItems : jewelleryItems;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) {
      setError('Please enter an item name.');
      return;
    }
    const alreadyExists = activeList.some(
      (item) => item.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setError('This item is already in the list.');
      return;
    }
    onAddItem(mode, trimmed);
    setNewItemName('');
    setError(null);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border-2 border-[#e0aa3a] bg-[#fffaf0] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-5 py-3.5 text-black">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="h-5 w-5 text-black shrink-0" />
            <div>
              <h2
                id="add-product-modal-title"
                className="font-display text-base font-bold text-black"
              >
                Add / Manage Items
              </h2>
              <p className="text-[11px] font-semibold text-black/80">
                Add new Jewellery or Raw Material products to dropdown
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add items dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-black transition-colors hover:bg-black/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Switcher Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-2 border-b border-[#e5c991] bg-[#fff4dd] p-3">
          <button
            type="button"
            onClick={() => {
              setMode('jewellery');
              setError(null);
            }}
            className={`h-10 rounded-xl border-2 text-xs font-bold transition-colors sm:text-sm ${
              mode === 'jewellery'
                ? 'border-black bg-gradient-to-b from-[#ff5757] to-[#dc2626] text-black shadow-xs'
                : 'border-red-300 bg-white text-black hover:bg-red-50'
            }`}
          >
            Jewellery Items ({jewelleryItems.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('raw');
              setError(null);
            }}
            className={`h-10 rounded-xl border-2 text-xs font-bold transition-colors sm:text-sm ${
              mode === 'raw'
                ? 'border-black bg-gradient-to-b from-[#ff5757] to-[#dc2626] text-black shadow-xs'
                : 'border-red-300 bg-white text-black hover:bg-red-50'
            }`}
          >
            Raw Material ({rawMaterialItems.length})
          </button>
        </div>

        {/* Add Form */}
        <form onSubmit={handleSubmit} className="shrink-0 space-y-2 border-b border-[#e5c991] p-4">
          <label
            htmlFor="new-catalog-item-name"
            className="block text-xs font-bold text-black"
          >
            {mode === 'raw'
              ? 'New Raw Material Name (English or Tamil)'
              : 'New Jewellery Item Name (English or Tamil)'}
          </label>
          <div className="flex gap-2">
            <input
              id="new-catalog-item-name"
              type="text"
              value={newItemName}
              onChange={(e) => {
                setNewItemName(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                mode === 'raw'
                  ? 'e.g. குண்டு எம் or Hook Ring'
                  : 'e.g. "24" Fancy Chain'
              }
              className="h-10 flex-1 rounded-xl border-2 border-black bg-white px-3 text-sm font-semibold text-black placeholder:text-black/50 focus:border-[#dc2626] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#b91c1c] bg-gradient-to-b from-[#ff5757] to-[#dc2626] px-4 text-sm font-bold text-black shadow-xs transition-all hover:from-[#ff6b6b] hover:to-[#ef4444]"
            >
              <PackagePlus className="h-4 w-4 text-black" />
              Add
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs font-bold text-rose-700">
              {error}
            </p>
          )}
        </form>

        {/* Scrollable Saved List */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {activeList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/30 bg-white px-4 py-8 text-center text-xs font-semibold text-black/70">
              {mode === 'raw'
                ? 'No raw material items added yet. Type a name above and click Add.'
                : 'No items in this list.'}
            </div>
          ) : (
            <ul className="divide-y divide-[#efe2cd] overflow-hidden rounded-xl border border-black/20 bg-white">
              {activeList.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm font-semibold text-black"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-6 shrink-0 font-mono text-xs font-bold text-black/60 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="truncate">{item}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(mode, idx)}
                    aria-label={`Delete ${item}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-black transition-colors hover:bg-red-50 hover:text-[#dc2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#e5c991] bg-[#fff4dd] px-4 py-3">
          {mode === 'jewellery' ? (
            <button
              type="button"
              onClick={() => {
                onResetJewellery();
                setError(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/40 bg-white px-3 text-xs font-bold text-black transition-colors hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5 text-black" />
              Reset Defaults ({JEWELLERY_ITEM_PRESETS.length})
            </button>
          ) : (
            <span className="text-xs font-semibold text-black/70">
              Tamil &amp; English names stay exact on bills
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg border border-black bg-white px-4 text-xs font-bold text-black transition-colors hover:bg-red-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect } from 'react';
import { Languages, X } from 'lucide-react';
import { BillLanguage } from '../types/pos';
import { formatINR } from '../utils/pos';

interface LanguageChoiceModalProps {
  open: boolean;
  itemCount: number;
  grandTotal: number;
  onSelect: (language: BillLanguage) => void;
  onCancel: () => void;
}

export const LanguageChoiceModal: React.FC<LanguageChoiceModalProps> = ({
  open,
  itemCount,
  grandTotal,
  onSelect,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === '1' || e.key.toLowerCase() === 't') {
        e.preventDefault();
        onSelect('ta');
      } else if (e.key === '2' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        onSelect('en');
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onSelect, onCancel]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#2a0306]/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-choice-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#e0aa3a] bg-[#fffaf0] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#e0aa3a]/40 bg-gradient-to-b from-[#7b0a14] to-[#52040a] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Languages className="h-5 w-5 text-[#f6cc5f] shrink-0" />
            <div>
              <h2 id="lang-choice-title" className="font-luxury text-base font-bold">
                Select Bill Language
              </h2>
              <p
                style={{ fontFamily: '"Noto Sans Tamil", sans-serif' }}
                className="text-xs text-[#f9e5b4]"
              >
                பில் மொழியைத் தேர்ந்தெடுக்கவும்
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel language selection"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#f9e5b4] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between rounded-xl border border-[#dfb466] bg-[#fff4dd] px-4 py-3 text-xs text-[#4b1a1d]">
            <span className="font-semibold">
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
            <span className="font-mono text-base font-bold text-[#5e070f] tabular-nums">
              {formatINR(grandTotal)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSelect('ta')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#dfc38c] bg-white px-4 py-5 text-center transition-colors hover:border-[#740812] hover:bg-[#fff4dd] focus-visible:outline-2 focus-visible:outline-[#740812]"
            >
              <span
                style={{ fontFamily: '"Noto Sans Tamil", sans-serif' }}
                className="text-xl font-bold text-[#5e070f]"
              >
                தமிழ்
              </span>
              <span className="text-xs font-medium text-[#70493e]">Tamil Bill</span>
            </button>

            <button
              type="button"
              onClick={() => onSelect('en')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-[#dfc38c] bg-white px-4 py-5 text-center transition-colors hover:border-[#740812] hover:bg-[#fff4dd] focus-visible:outline-2 focus-visible:outline-[#740812]"
            >
              <span className="font-luxury text-xl font-bold text-[#5e070f]">English</span>
              <span className="text-xs font-medium text-[#70493e]">English Bill</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

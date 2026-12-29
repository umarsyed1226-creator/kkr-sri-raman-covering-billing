import React from 'react';
import { BillLanguage, BillPaperSize, CartItem } from '../types/pos';
import {
  BILL_COPY,
  STORE_BILL_ADDRESS_LINE,
  STORE_BILL_ADDRESS_LINE_EN,
  STORE_ENGLISH_NAME,
  STORE_TAMIL_NAME,
  calculateCartTotal,
  formatBillDateTime,
  formatCompactRate,
  formatINR,
  formatNumber,
  formatQty,
  localizeBillNumber,
  localizeItemName,
  normalizeWhatsAppDigits,
  splitRupeesPaise,
} from '../utils/pos';
import { KkrWordmarkSvg } from './KkrBrandMarks';

interface ThermalReceiptProps {
  businessName?: string;
  storeTagline: string;
  senderPhone?: string;
  customerName?: string;
  customerPhone?: string;
  language: BillLanguage;
  billNumber: string;
  timestamp: number;
  items: CartItem[];
  subtotal?: number;
  discount?: number;
  grandTotal?: number;
  paperSize?: BillPaperSize;
  isReprint?: boolean;
  mode: 'preview' | 'print';
}

export const ThermalReceipt: React.FC<ThermalReceiptProps> = ({
  customerName,
  customerPhone,
  language,
  billNumber,
  timestamp,
  items,
  subtotal,
  discount: _discount,
  grandTotal,
  paperSize = '80mm',
  isReprint = false,
  mode,
}) => {
  const copy = BILL_COPY[language];
  const { dateStr, timeStr } = formatBillDateTime(timestamp, language);
  const resolvedSubtotal =
    typeof subtotal === 'number' ? subtotal : calculateCartTotal(items);
  const resolvedGrandTotal =
    typeof grandTotal === 'number' ? grandTotal : Math.max(0, resolvedSubtotal);
  const isPrint = mode === 'print';
  const isTamil = language === 'ta';

  const displayBillNo = localizeBillNumber(billNumber, language);
  const trimmedCustomerName = customerName?.trim() || '';
  const trimmedCustomerPhone = customerPhone?.trim() || '';
  const customerPhoneDigits = trimmedCustomerPhone
    ? normalizeWhatsAppDigits(trimmedCustomerPhone)
    : '';
  const displayCustomerPhone =
    customerPhoneDigits.length === 12 && customerPhoneDigits.startsWith('91')
      ? `+91 ${customerPhoneDigits.slice(2, 7)} ${customerPhoneDigits.slice(7)}`
      : trimmedCustomerPhone;

  const isA5 = paperSize === 'a5';
  const a5RowCount = Math.max(17, items.length);
  const a5GrandTotalParts = splitRupeesPaise(resolvedGrandTotal);
  const totalQty = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

  const previewWidthClass =
    paperSize === '58mm'
      ? 'max-w-[300px] px-3 py-5 text-[11px]'
      : paperSize === 'a5'
        ? 'max-w-[560px] px-6 py-6 text-[13px]'
        : paperSize === 'a4'
          ? 'max-w-[680px] px-9 py-10 text-[15px]'
          : 'max-w-[392px] px-5 py-6 text-[13px]';

  const printSizeClass =
    paperSize === '58mm'
      ? 'text-[10.5px] leading-[1.35]'
      : paperSize === 'a5'
        ? 'text-[13.5px] leading-[1.55]'
        : paperSize === 'a4'
          ? 'text-[15px] leading-[1.6]'
          : 'text-[12px] leading-[1.45]';

  // Mini dark K.K.R. crest so SRI RAMAN COVERING / ஸ்ரீ ராமன் கவரிங் stands out larger
  const logoSizeClass =
    paperSize === '58mm'
      ? isPrint
        ? 'mx-auto h-auto w-[84px]'
        : 'mx-auto h-auto w-[92px]'
      : paperSize === 'a5'
        ? 'mx-auto h-auto w-[136px]'
        : paperSize === 'a4'
          ? 'mx-auto h-auto w-[160px]'
          : isPrint
            ? 'mx-auto h-auto w-[104px]'
            : 'mx-auto h-auto w-[116px]';

  const storeNameSizeClass =
    paperSize === '58mm'
      ? isTamil
        ? 'text-[16px]'
        : 'text-[17px]'
      : paperSize === 'a5'
        ? isTamil
          ? 'text-[26px]'
          : 'text-[28px]'
        : paperSize === 'a4'
          ? isTamil
            ? 'text-[32px]'
            : 'text-[34px]'
          : isTamil
            ? 'text-[19px]'
            : 'text-[21px]';

  const addressSizeClass =
    paperSize === '58mm'
      ? 'text-[10px]'
      : paperSize === 'a5'
        ? 'text-[13px]'
        : paperSize === 'a4'
          ? 'text-[14.5px]'
          : 'text-[11.5px]';

  const metaSizeClass =
    paperSize === '58mm'
      ? 'text-[10.5px]'
      : paperSize === 'a5'
        ? 'text-[14px]'
        : paperSize === 'a4'
          ? 'text-[15.5px]'
          : 'text-[12.5px]';

  const tableSizeClass =
    paperSize === '58mm'
      ? 'text-[10px]'
      : paperSize === 'a5'
        ? 'text-[13.5px]'
        : paperSize === 'a4'
          ? 'text-[15px]'
          : 'text-[12px]';

  const grandTotalSizeClass =
    paperSize === '58mm'
      ? 'text-[15px]'
      : paperSize === 'a5'
        ? 'text-[20px]'
        : paperSize === 'a4'
          ? 'text-[23px]'
          : 'text-[17.5px]';

  return (
    <div
      style={{
        fontFamily: isTamil
          ? '"Noto Sans Tamil", "DM Sans", sans-serif'
          : '"DM Sans", "IBM Plex Mono", sans-serif',
      }}
      className={
        isPrint
          ? `bill-double-dark w-full bg-white font-black uppercase text-black tabular-nums ${printSizeClass}`
          : `bill-double-dark mx-auto w-full rounded-xl border-2 border-[#e0aa3a] bg-white font-black uppercase leading-[1.45] text-black shadow-md tabular-nums ${previewWidthClass}`
      }
    >
      {/* Store Header: Mini Dark Tilted-Crown K.K.R -> Large Bold ஸ்ரீ ராமன் கவரிங் / SRI RAMAN COVERING -> Address & Phone */}
      <div className="flex flex-col items-center text-center">
        <KkrWordmarkSvg
          idPrefix={isPrint ? 'prnKkr' : 'prvKkr'}
          monochrome={true}
          className={logoSizeClass}
        />
        <p
          style={
            isTamil
              ? { fontFamily: '"Noto Sans Tamil", sans-serif' }
              : { fontFamily: '"Playfair Display", Georgia, serif' }
          }
          className={`mt-0.5 font-black uppercase leading-tight tracking-tight text-black ${storeNameSizeClass}`}
        >
          {isTamil ? STORE_TAMIL_NAME : STORE_ENGLISH_NAME}
        </p>
        <p
          className={`mt-1 font-black uppercase leading-snug text-black ${addressSizeClass}`}
        >
          {isTamil ? STORE_BILL_ADDRESS_LINE : STORE_BILL_ADDRESS_LINE_EN}
        </p>
        {isReprint && (
          <p className="mt-1.5 text-[11px] font-black tracking-widest text-black uppercase">
            {copy.reprint}
          </p>
        )}
      </div>

      <div className="my-3 border-t-[3px] border-solid border-black" />

      {/* Bill Metadata: Compact left-aligned extra-dark uppercase rows */}
      <div className={`space-y-1 uppercase text-black ${metaSizeClass}`}>
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2">
          <span className="font-black text-black">{copy.billNo}</span>
          <span className="font-black text-black">{displayBillNo}</span>
        </div>
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2">
          <span className="font-black text-black">{copy.date}</span>
          <span className="font-black text-black">
            {dateStr} · {timeStr}
          </span>
        </div>
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2">
          <span className="font-black text-black">{copy.customerName}</span>
          {trimmedCustomerName ? (
            <span className="break-words font-black text-black">
              {trimmedCustomerName}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="mb-0.5 border-b-2 border-dotted border-black"
            />
          )}
        </div>
        <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-2">
          <span className="font-black text-black">{isTamil ? 'போன்:' : 'PHONE:'}</span>
          {displayCustomerPhone ? (
            <span className="break-words font-black tabular-nums text-black">
              {displayCustomerPhone}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="mb-0.5 border-b-2 border-dotted border-black"
            />
          )}
        </div>
      </div>

      <div className="my-3 border-t-[3px] border-solid border-black" />

      {isA5 ? (
        /* A5-only boxed 6-column bill-book grid matching official reference (rows 1..17 + TOTAL) */
        <table
          className={`w-full table-fixed border-collapse border-2 border-solid border-black uppercase text-black ${
            isPrint ? 'text-[11.5px] leading-[1.2]' : 'text-[12.5px] leading-[1.25]'
          }`}
        >
          <thead>
            <tr className="border-b-2 border-solid border-black">
              <th
                className={`${
                  isTamil ? 'w-[11%]' : 'w-[9%]'
                } border-r-[1.5px] border-solid border-black px-1 py-1.5 text-center font-black whitespace-nowrap`}
              >
                {isTamil ? 'வ.எண்' : 'S.NO.'}
              </th>
              <th
                className={`${
                  isTamil ? 'w-[41%]' : 'w-[43%]'
                } border-r-[1.5px] border-solid border-black px-2 py-1.5 text-center font-black`}
              >
                {isTamil ? 'பொருள்' : 'PARTICULARS'}
              </th>
              <th className="w-[11%] border-r-[1.5px] border-solid border-black px-1 py-1.5 text-center font-black whitespace-nowrap">
                {isTamil ? 'அளவு' : 'QTY'}
              </th>
              <th className="w-[13%] border-r-[1.5px] border-solid border-black px-1 py-1.5 text-center font-black whitespace-nowrap">
                {isTamil ? 'விலை' : 'RATE'}
              </th>
              <th className="w-[16%] border-r-[1.5px] border-solid border-black px-1.5 py-1.5 text-center font-black whitespace-nowrap">
                {isTamil ? 'ரூ.' : 'RS.'}
              </th>
              <th className="w-[8%] px-1 py-1.5 text-center font-black whitespace-nowrap">
                {isTamil ? 'பை.' : 'P.'}
              </th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: a5RowCount }, (_, index) => {
              const item = items[index];
              const amountParts = item ? splitRupeesPaise(item.lineTotal) : null;
              return (
                <tr
                  key={item ? item.id : `empty-${index + 1}`}
                  className={`border-b border-solid border-black font-black text-black ${
                    isPrint ? 'h-[6.6mm]' : 'h-[30px]'
                  }`}
                >
                  <td className="border-r-[1.5px] border-solid border-black px-1 py-0.5 text-center align-middle font-black tabular-nums">
                    {index + 1}
                  </td>
                  <td className="border-r-[1.5px] border-solid border-black px-2 py-0.5 text-left align-middle break-words font-black uppercase">
                    {item ? localizeItemName(item.name, language) : ''}
                  </td>
                  <td className="border-r-[1.5px] border-solid border-black px-1 py-0.5 text-center align-middle font-black tabular-nums">
                    {item ? formatQty(item.qty) : ''}
                  </td>
                  <td className="border-r-[1.5px] border-solid border-black px-1.5 py-0.5 text-right align-middle font-black tabular-nums">
                    {item ? formatCompactRate(item.price) : ''}
                  </td>
                  <td className="border-r-[1.5px] border-solid border-black px-1.5 py-0.5 text-right align-middle font-black tabular-nums">
                    {amountParts ? amountParts.rupees : ''}
                  </td>
                  <td className="px-1 py-0.5 text-center align-middle font-black tabular-nums">
                    {amountParts ? amountParts.paise : ''}
                  </td>
                </tr>
              );
            })}
            <tr
              className={`border-t-2 border-solid border-black font-black text-black ${
                isPrint ? 'h-[8.5mm] text-[13.5px]' : 'h-[38px] text-[14.5px]'
              }`}
            >
              <td
                colSpan={2}
                className="border-r-[1.5px] border-solid border-black px-2 py-1 text-right align-middle font-black tracking-wide"
              >
                {isTamil ? 'மொத்த அளவு' : 'TOTAL QTY'}
              </td>
              <td className="border-r-[1.5px] border-solid border-black px-1 py-1 text-center align-middle font-black tabular-nums">
                {formatQty(totalQty)}
              </td>
              <td className="border-r-[1.5px] border-solid border-black px-1.5 py-1 text-right align-middle font-black tracking-wide">
                {isTamil ? 'மொத்தம்' : 'TOTAL'}
              </td>
              <td className="border-r-[1.5px] border-solid border-black px-1.5 py-1 text-right align-middle font-black tabular-nums">
                {a5GrandTotalParts.rupees}
              </td>
              <td className="px-1 py-1 text-center align-middle font-black tabular-nums">
                {a5GrandTotalParts.paise}
              </td>
            </tr>
          </tbody>
        </table>
      ) : (
        <>
          {/* Itemized Table: Extra dark, heavy bold, all uppercase with clean S.NO spacing */}
          <table className={`w-full table-fixed border-collapse uppercase text-black ${tableSizeClass}`}>
            <thead>
              <tr className="border-b-[3px] border-solid border-black">
                <th
                  className={`${
                    isTamil ? 'w-[18%]' : 'w-[14%]'
                  } whitespace-nowrap pb-1.5 pr-1.5 text-left font-black`}
                >
                  {copy.sno}
                </th>
                <th
                  className={`${
                    isTamil ? 'w-[28%]' : 'w-[32%]'
                  } pb-1.5 pr-1 text-left font-black`}
                >
                  {copy.item}
                </th>
                <th className="w-[12%] pb-1.5 pr-1 text-right font-black">{copy.qty}</th>
                <th className="w-[20%] pb-1.5 pr-1 text-right font-black">{copy.price}</th>
                <th className="w-[22%] pb-1.5 text-right font-black">{copy.total}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={item.id} className="align-top font-black text-black">
                  <td className="py-1.5 pr-1.5 text-left font-black tabular-nums">
                    {index + 1}
                  </td>
                  <td className="py-1.5 pr-1 break-words font-black uppercase">
                    {localizeItemName(item.name, language)}
                  </td>
                  <td className="py-1.5 pr-1 text-right font-black tabular-nums">
                    {formatQty(item.qty)}
                  </td>
                  <td className="py-1.5 pr-1 text-right font-black tabular-nums">
                    {formatNumber(item.price)}
                  </td>
                  <td className="py-1.5 text-right font-black tabular-nums">
                    {formatNumber(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Total Qty & Grand Total */}
          <div className="mt-3 uppercase text-black">
            <div className={`flex items-baseline justify-between gap-2 border-t-[3px] border-solid border-black py-1.5 font-black text-black ${metaSizeClass}`}>
              <span>{copy.totalQty}</span>
              <span className="font-black tabular-nums">{formatQty(totalQty)}</span>
            </div>
            <div className={`flex items-baseline justify-between gap-2 border-y-[3px] border-solid border-black py-2 font-black text-black ${grandTotalSizeClass}`}>
              <span>{copy.grandTotal}</span>
              <span className="font-black tabular-nums">{formatINR(resolvedGrandTotal)}</span>
            </div>
          </div>
        </>
      )}

      {/* Footer */}
      <div className={`mt-4 text-center uppercase text-black ${metaSizeClass}`}>
        <p className="font-black">{copy.thankYou}</p>
      </div>
    </div>
  );
};

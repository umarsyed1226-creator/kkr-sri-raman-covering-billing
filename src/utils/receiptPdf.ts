import { getKkrLogoSvgMarkup } from '../components/KkrBrandMarks';
import { BillPaperSize, CompletedBill } from '../types/pos';
import {
  BILL_COPY,
  STORE_BILL_ADDRESS_LINE,
  STORE_BILL_ADDRESS_LINE_EN,
  STORE_ENGLISH_NAME,
  STORE_SHORT_NAME,
  STORE_TAMIL_NAME,
  formatBillDateTime,
  formatCompactRate,
  formatINR,
  formatNumber,
  formatQty,
  getPaperSizeConfig,
  localizeBillNumber,
  localizeItemName,
  normalizeWhatsAppDigits,
  splitRupeesPaise,
} from './pos';

const MM_TO_PT = 72 / 25.4;

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function buildSinglePagePdf(
  jpegBytes: Uint8Array,
  widthPx: number,
  heightPx: number,
  widthMm: number,
  heightMm: number
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  const widthPt = (widthMm * MM_TO_PT).toFixed(2);
  const heightPt = (heightMm * MM_TO_PT).toFixed(2);
  const offsets: number[] = new Array(6).fill(0);

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = offset;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [5 0 R] /Count 1 >>\nendobj\n');

  offsets[3] = offset;
  pushStr(
    `3 0 obj\n<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const cmd = `q\n${widthPt} 0 0 ${heightPt} 0 0 cm\n/Im0 Do\nQ\n`;
  const cmdBytes = encoder.encode(cmd);
  offsets[4] = offset;
  pushStr(`4 0 obj\n<< /Length ${cmdBytes.length} >>\nstream\n`);
  pushBytes(cmdBytes);
  pushStr('endstream\nendobj\n');

  offsets[5] = offset;
  pushStr(
    `5 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt} ${heightPt}] /Resources << /ProcSet [/PDF /ImageC] /XObject << /Im0 3 0 R >> >> /Contents 4 0 R >>\nendobj\n`
  );

  const xrefOffset = offset;
  pushStr('xref\n0 6\n');
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const parts: BlobPart[] = chunks.map((chunk) => {
    const copy = new Uint8Array(chunk.byteLength);
    copy.set(chunk);
    return copy.buffer;
  });

  return new Blob(parts, { type: 'application/pdf' });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let piece = '';
        for (const ch of word) {
          if (ctx.measureText(piece + ch).width > maxWidth && piece) {
            lines.push(piece);
            piece = ch;
          } else {
            piece += ch;
          }
        }
        current = piece;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadSvgImage(svgMarkup: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  });
}

export async function generateReceiptPdfFile(
  bill: CompletedBill,
  paperSize: BillPaperSize = '80mm'
): Promise<{
  blob: Blob;
  file: File;
  filename: string;
}> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const logoImg = await loadSvgImage(getKkrLogoSvgMarkup(true));
  const sizeConfig = getPaperSizeConfig(paperSize);

  const lang = bill.language || 'en';
  const copy = BILL_COPY[lang];
  const displayBillNo = localizeBillNumber(bill.billNumber, lang);

  // Render at fixed 800px logical layout width so typography stays crisp,
  // then map onto the chosen physical PDF page size (58mm, 80mm, A5, A4).
  const widthMm = sizeConfig.widthMm;
  const widthPx = 800;
  const pxPerMm = widthPx / widthMm;
  const marginX = 40;
  const contentW = widthPx - marginX * 2;
  const rightX = marginX + contentW;

  const FONT_TEXT =
    lang === 'ta'
      ? '"Noto Sans Tamil", "DM Sans", sans-serif'
      : '"DM Sans", "IBM Plex Mono", sans-serif';
  const FONT_MONO = '"DM Sans", "IBM Plex Mono", sans-serif';

  const { dateStr, timeStr } = formatBillDateTime(bill.createdAt, lang);

  const colSnoW = lang === 'ta' ? 128 : 96;
  const colItemX = marginX + colSnoW;
  const colItemW = lang === 'ta' ? 200 : 232;
  const colQtyRight = colItemX + colItemW + 84;
  const colRateRight = colQtyRight + 144;
  const colTotalRight = rightX;

  const render = (ctx: CanvasRenderingContext2D, measureOnly: boolean): number => {
    let y = 36;

    const drawDarkText = (text: string, x: number, yPos: number, strokeW = 1.4) => {
      ctx.save();
      ctx.strokeStyle = '#000000';
      ctx.fillStyle = '#000000';
      ctx.lineWidth = strokeW;
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;
      ctx.strokeText(text, x, yPos);
      ctx.fillText(text, x, yPos);
      ctx.restore();
    };

    const drawDashed = () => {
      if (!measureOnly) {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(marginX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();
        ctx.restore();
      }
      y += 28;
    };

    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';

    // Mini dark tilted-crown K.K.R logo so store name stands out larger
    const logoW = 240;
    const logoH = Math.round((logoW * 185) / 600);
    if (logoImg) {
      if (!measureOnly) {
        ctx.drawImage(logoImg, (widthPx - logoW) / 2, y, logoW, logoH);
      }
      y += logoH + 6;
    } else {
      ctx.font = '900 34px "Playfair Display", Georgia, serif';
      if (!measureOnly) drawDarkText(STORE_SHORT_NAME, widthPx / 2, y, 1.8);
      y += 42;
    }

    // Store Name prominently larger, heavy sans-serif Tamil matching official reference
    ctx.font =
      lang === 'ta'
        ? '900 48px "Noto Sans Tamil", sans-serif'
        : '900 48px "Playfair Display", Georgia, serif';
    if (!measureOnly) {
      drawDarkText(
        (lang === 'ta' ? STORE_TAMIL_NAME : STORE_ENGLISH_NAME).toUpperCase(),
        widthPx / 2,
        y,
        2.0
      );
    }
    y += lang === 'ta' ? 62 : 60;

    const billAddressLine = (
      lang === 'ta' ? STORE_BILL_ADDRESS_LINE : STORE_BILL_ADDRESS_LINE_EN
    ).toUpperCase();
    ctx.font =
      lang === 'ta'
        ? `900 22px "Noto Sans Tamil", ${FONT_TEXT}`
        : `900 22px ${FONT_TEXT}`;
    const tagLines = wrapText(ctx, billAddressLine, contentW);
    for (const line of tagLines) {
      if (!measureOnly) drawDarkText(line.toUpperCase(), widthPx / 2, y, 1.3);
      y += 32;
    }

    y += 10;
    drawDashed();

    const metaValX = marginX + 190;
    const drawMetaRow = (label: string, val: string) => {
      if (!measureOnly) {
        ctx.textAlign = 'left';
        ctx.font = `900 24px ${FONT_TEXT}`;
        drawDarkText(label.toUpperCase(), marginX, y, 1.4);
        ctx.font = `900 24px ${FONT_TEXT}`;
        drawDarkText(val.toUpperCase(), metaValX, y, 1.4);
      }
      y += 38;
    };

    drawMetaRow(copy.billNo, displayBillNo);
    drawMetaRow(copy.date, `${dateStr} · ${timeStr}`);
    drawMetaRow(copy.customerName, bill.customerName?.trim() || '__________________');
    const rawCustPhone = bill.customerPhone?.trim() || '';
    const custDigits = rawCustPhone ? normalizeWhatsAppDigits(rawCustPhone) : '';
    const formattedCustPhone =
      custDigits.length === 12 && custDigits.startsWith('91')
        ? `+91 ${custDigits.slice(2, 7)} ${custDigits.slice(7)}`
        : rawCustPhone;
    drawMetaRow(
      lang === 'ta' ? 'போன்:' : 'PHONE:',
      formattedCustPhone || '__________________'
    );

    y += 10;
    drawDashed();

    if (paperSize === 'a5') {
      // A5-only boxed 6-column bill-book grid (S.No. | Particulars | Qty | Rate | Rs. | P., min 17 rows + TOTAL)
      const colWidths =
        lang === 'ta'
          ? [0.11, 0.41, 0.11, 0.13, 0.16, 0.08]
          : [0.09, 0.43, 0.11, 0.13, 0.16, 0.08];
      const colX: number[] = [marginX];
      for (const ratio of colWidths) {
        colX.push(colX[colX.length - 1] + contentW * ratio);
      }
      const colW = colWidths.map((r) => contentW * r);
      const colCenter = (i: number) => colX[i] + colW[i] / 2;

      const tableTopY = y;
      const headerH = 42;
      const totalRows = Math.max(17, bill.items.length);
      const rowHDefault = 38;
      const totalRowH = 48;

      const headers =
        lang === 'ta'
          ? ['வ.எண்', 'பொருள்', 'அளவு', 'விலை', 'ரூ.', 'பை.']
          : ['S.NO.', 'PARTICULARS', 'QTY', 'RATE', 'RS.', 'P.'];

      if (!measureOnly) {
        ctx.font = `900 19px ${FONT_TEXT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        headers.forEach((h, i) => {
          drawDarkText(h, colCenter(i), tableTopY + headerH / 2, 1.1);
        });
      }

      y = tableTopY + headerH;

      // Track horizontal line Y positions so vertical borders span cleanly
      const rowBottomYs: number[] = [];

      for (let idx = 0; idx < totalRows; idx++) {
        const item = bill.items[idx];
        let rowH = rowHDefault;
        let itemLines: string[] = [];

        if (item) {
          ctx.font = `900 19px ${FONT_TEXT}`;
          const localizedName = localizeItemName(item.name, lang).toUpperCase();
          itemLines = wrapText(ctx, localizedName, colW[1] - 18);
          rowH = Math.max(rowHDefault, itemLines.length * 26 + 14);
        }

        const rowTop = y;
        const rowMid = rowTop + rowH / 2;

        if (!measureOnly) {
          ctx.textBaseline = 'middle';
          ctx.font = `900 19px ${FONT_MONO}`;
          ctx.textAlign = 'center';
          drawDarkText(String(idx + 1), colCenter(0), rowMid, 1.0);

          if (item) {
            ctx.font = `900 19px ${FONT_TEXT}`;
            ctx.textAlign = 'left';
            const lineStep = 25;
            const startTextY = rowMid - ((itemLines.length - 1) * lineStep) / 2;
            itemLines.forEach((line, li) => {
              drawDarkText(line, colX[1] + 10, startTextY + li * lineStep, 1.1);
            });

            ctx.font = `900 19px ${FONT_MONO}`;
            ctx.textAlign = 'center';
            drawDarkText(formatQty(item.qty), colCenter(2), rowMid, 1.0);

            ctx.textAlign = 'right';
            drawDarkText(formatCompactRate(item.price), colX[4] - 10, rowMid, 1.0);

            const parts = splitRupeesPaise(item.lineTotal);
            drawDarkText(parts.rupees, colX[5] - 10, rowMid, 1.1);
            if (parts.paise) {
              ctx.textAlign = 'center';
              drawDarkText(parts.paise, colCenter(5), rowMid, 1.0);
            }
          }
        }

        y += rowH;
        rowBottomYs.push(y);
      }

      const totalTopY = y;
      const totalMidY = totalTopY + totalRowH / 2;
      const grandParts = splitRupeesPaise(bill.grandTotal);
      const a5TotalQty = bill.items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

      if (!measureOnly) {
        ctx.textBaseline = 'middle';
        ctx.font = `900 18px ${FONT_TEXT}`;
        ctx.textAlign = 'right';
        drawDarkText(
          (lang === 'ta' ? 'மொத்த அளவு' : 'TOTAL QTY').toUpperCase(),
          colX[2] - 12,
          totalMidY,
          1.1
        );

        ctx.font = `900 22px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        drawDarkText(formatQty(a5TotalQty), colCenter(2), totalMidY, 1.3);

        ctx.font = `900 20px ${FONT_TEXT}`;
        ctx.textAlign = 'right';
        drawDarkText(lang === 'ta' ? 'மொத்தம்' : 'TOTAL', colX[4] - 10, totalMidY, 1.2);

        ctx.font = `900 24px ${FONT_MONO}`;
        drawDarkText(grandParts.rupees, colX[5] - 10, totalMidY, 1.5);
        if (grandParts.paise) {
          ctx.textAlign = 'center';
          drawDarkText(grandParts.paise, colCenter(5), totalMidY, 1.3);
        }

        // Draw crisp black boxed grid borders
        const tableBottomY = totalTopY + totalRowH;
        ctx.save();
        ctx.strokeStyle = '#000000';

        // Outer border (thick)
        ctx.lineWidth = 3.5;
        ctx.strokeRect(marginX, tableTopY, contentW, tableBottomY - tableTopY);

        // Header divider (thick)
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(marginX, tableTopY + headerH);
        ctx.lineTo(rightX, tableTopY + headerH);
        ctx.stroke();

        // Row dividers (solid thin)
        ctx.lineWidth = 1.6;
        for (let i = 0; i < rowBottomYs.length - 1; i++) {
          ctx.beginPath();
          ctx.moveTo(marginX, rowBottomYs[i]);
          ctx.lineTo(rightX, rowBottomYs[i]);
          ctx.stroke();
        }

        // Total row top divider (thick)
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(marginX, totalTopY);
        ctx.lineTo(rightX, totalTopY);
        ctx.stroke();

        // Vertical column lines (extend QTY & RATE dividers down through TOTAL row)
        ctx.lineWidth = 2.2;
        for (let c = 1; c < colX.length - 1; c++) {
          const endY = c === 1 ? totalTopY : tableBottomY;
          ctx.beginPath();
          ctx.moveTo(colX[c], tableTopY);
          ctx.lineTo(colX[c], endY);
          ctx.stroke();
        }

        ctx.restore();
      }

      y = totalTopY + totalRowH + 24;
      ctx.textBaseline = 'top';
      if (!measureOnly) {
        ctx.textAlign = 'center';
        ctx.font = `900 22px ${FONT_TEXT}`;
        drawDarkText(copy.thankYou.toUpperCase(), widthPx / 2, y, 1.3);
      }
      y += 46;
      return y;
    }

    if (!measureOnly) {
      ctx.font = `900 22px ${FONT_TEXT}`;
      ctx.textAlign = 'left';
      drawDarkText(copy.sno.toUpperCase(), marginX, y, 1.3);
      drawDarkText(copy.item.toUpperCase(), colItemX, y, 1.3);
      ctx.textAlign = 'right';
      drawDarkText(copy.qty.toUpperCase(), colQtyRight - 8, y, 1.3);
      drawDarkText(copy.price.toUpperCase(), colRateRight - 8, y, 1.3);
      drawDarkText(copy.total.toUpperCase(), colTotalRight, y, 1.3);
    }
    y += 38;
    drawDashed();

    bill.items.forEach((item, index) => {
      ctx.font = `900 23px ${FONT_TEXT}`;
      const localizedName = localizeItemName(item.name, lang).toUpperCase();
      const itemLines = wrapText(ctx, localizedName, colItemW - 10);
      const rowH = Math.max(44, itemLines.length * 36 + 12);

      if (!measureOnly) {
        ctx.textAlign = 'left';
        ctx.font = `900 23px ${FONT_MONO}`;
        drawDarkText(String(index + 1), marginX, y, 1.4);

        ctx.font = `900 23px ${FONT_TEXT}`;
        itemLines.forEach((line, i) =>
          drawDarkText(line.toUpperCase(), colItemX, y + i * 36, 1.4)
        );

        ctx.textAlign = 'right';
        ctx.font = `900 23px ${FONT_MONO}`;
        drawDarkText(formatQty(item.qty), colQtyRight - 8, y, 1.4);
        drawDarkText(formatNumber(item.price), colRateRight - 8, y, 1.4);
        ctx.font = `900 24px ${FONT_MONO}`;
        drawDarkText(formatNumber(item.lineTotal), colTotalRight, y, 1.5);
      }
      y += rowH;
    });

    y += 14;

    if (!measureOnly) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();
    }
    y += 14;

    const totalQtySum = bill.items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    if (!measureOnly) {
      ctx.font = `900 24px ${FONT_TEXT}`;
      ctx.textAlign = 'left';
      drawDarkText(copy.totalQty.toUpperCase(), marginX, y, 1.4);
      ctx.font = `900 25px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      drawDarkText(formatQty(totalQtySum), rightX, y, 1.5);
    }
    y += 42;

    if (!measureOnly) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();
    }
    y += 16;

    if (!measureOnly) {
      ctx.font = `900 32px ${FONT_TEXT}`;
      ctx.textAlign = 'left';
      drawDarkText(copy.grandTotal.toUpperCase(), marginX, y, 1.9);
      ctx.font = `900 34px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      drawDarkText(formatINR(bill.grandTotal), rightX, y, 2.0);
    }
    y += 54;

    if (!measureOnly) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();
    }
    y += 38;

    if (!measureOnly) {
      ctx.textAlign = 'center';
      ctx.font = `900 25px ${FONT_TEXT}`;
      drawDarkText(copy.thankYou.toUpperCase(), widthPx / 2, y, 1.4);
    }
    y += 60;
    return y;
  };

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = widthPx;
  measureCanvas.height = 100;
  const measuredHeightPx = Math.ceil(render(measureCanvas.getContext('2d')!, true));
  const minHeightPx = sizeConfig.minHeightMm
    ? Math.ceil(sizeConfig.minHeightMm * pxPerMm)
    : 560;
  const heightPx = Math.max(minHeightPx, measuredHeightPx);

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, widthPx, heightPx);
  render(ctx, false);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const jpegBytes = base64ToUint8Array(dataUrl.slice(dataUrl.indexOf(',') + 1));
  const blob = buildSinglePagePdf(
    jpegBytes,
    widthPx,
    heightPx,
    widthMm,
    heightPx / pxPerMm
  );

  const filename = `${bill.billNumber}_${lang.toUpperCase()}_${paperSize.toUpperCase()}.pdf`;
  const file = new File([blob], filename, { type: 'application/pdf' });

  return { blob, file, filename };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadReceiptPdf(
  bill: CompletedBill,
  paperSize: BillPaperSize = '80mm'
): Promise<void> {
  const { blob, filename } = await generateReceiptPdfFile(bill, paperSize);
  triggerBlobDownload(blob, filename);
}

import { batchGenerateQRDataURLs } from '@/lib/qr';
import type { Bin } from '@/types';
import { generateLabelPDF } from './generateLabelPDF';
import { batchRenderIconDataURLs } from './iconToDataUrl';
import type { LabelFormat } from './labelFormats';
import { buildColorMap } from './labelFormats';
import type { LabelOptions, QrStyleOptions } from './usePrintSettings';
import { isDefaultQrStyle } from './usePrintSettings';

interface DownloadLabelPDFParams {
  bins: Bin[];
  format: LabelFormat;
  labelOptions: LabelOptions;
  iconSize: string;
  qrStyle?: QrStyleOptions;
  print?: boolean;
}

let printFrame: HTMLIFrameElement | null = null;
let printUrl: string | null = null;

function printBlob(blob: Blob) {
  if (printFrame) printFrame.remove();
  if (printUrl) URL.revokeObjectURL(printUrl);
  printUrl = URL.createObjectURL(blob);
  const frame = document.createElement('iframe');
  frame.style.cssText =
    'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;border:0;margin:0;padding:0';
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  frame.src = printUrl;
  document.body.appendChild(frame);
  printFrame = frame;
}

export async function downloadLabelPDF(params: DownloadLabelPDFParams): Promise<void> {
  const { bins, format, labelOptions, iconSize, qrStyle, print } = params;

  // 1. Generate QR data URLs (cache-hit from LRU cache since LabelSheet already generated them)
  const qrPixelSize = Math.round(parseFloat(format.qrSize) * 150);
  const colorMap = buildColorMap(bins, labelOptions.showColorSwatch);
  let qrMap: Map<string, string>;
  if (!labelOptions.showQrCode) {
    qrMap = new Map();
  } else if (!isDefaultQrStyle(qrStyle)) {
    const { batchGenerateStyledQRDataURLs } = await import('@/lib/styledQr');
    qrMap = await batchGenerateStyledQRDataURLs(bins.map((b) => b.id), qrPixelSize, qrStyle as QrStyleOptions, colorMap);
  } else {
    qrMap = await batchGenerateQRDataURLs(bins.map((b) => b.id), qrPixelSize, undefined, colorMap);
  }

  // 2. Render icon PNGs (if showIcon enabled)
  let iconMap = new Map<string, string>();
  if (labelOptions.showIcon) {
    const uniqueIcons = [...new Set(bins.map((b) => b.icon))];
    iconMap = await batchRenderIconDataURLs(uniqueIcons, 128);
  }

  // 3. Generate PDF blob
  const blob = await generateLabelPDF({ bins, format, labelOptions, qrMap, iconMap, iconSize });

  if (print) {
    printBlob(blob);
    return;
  }

  // 4. Trigger download via temporary <a> element
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `labels-${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

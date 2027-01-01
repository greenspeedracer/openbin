import { apiFetch } from '@/lib/api';
import { generateQRDataURL } from '@/lib/qr';
import type { Bin } from '@/types';
import liberationMonoBold from './fonts/LiberationMono-Bold.ttf?url';

const SIZE = 696;
const QR_SIZE = 447;
const QR_TOP = 37;
const NAME_BASELINE = 574;
const CODE_BASELINE = 684;
const FONT_SIZE = 74;
const MAX_TEXT_WIDTH = 660;
const FONT_FAMILY = 'OpenBinRollMono';

let fontPromise: Promise<void> | null = null;

function loadFont(): Promise<void> {
  fontPromise ??= new FontFace(FONT_FAMILY, `url(${liberationMonoBold})`).load().then((font) => {
    document.fonts.add(font);
  });
  return fontPromise;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load QR code'));
    image.src = src;
  });
}

function drawFitted(ctx: CanvasRenderingContext2D, text: string, baseline: number): void {
  ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
  const width = ctx.measureText(text).width;
  if (width > MAX_TEXT_WIDTH) {
    ctx.font = `${(FONT_SIZE * MAX_TEXT_WIDTH) / width}px ${FONT_FAMILY}`;
  }
  ctx.fillText(text, SIZE / 2, baseline);
}

async function renderRollLabel(bin: Bin): Promise<string> {
  await loadFont();
  const qr = await loadImage(await generateQRDataURL(bin.id, QR_SIZE));
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(qr, (SIZE - QR_SIZE) / 2, QR_TOP, QR_SIZE, QR_SIZE);
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  drawFitted(ctx, [bin.area_name, bin.name].filter(Boolean).join(' '), NAME_BASELINE);
  drawFitted(ctx, bin.short_code, CODE_BASELINE);
  return canvas.toDataURL('image/png');
}

export async function printRollLabel(bin: Bin): Promise<void> {
  const image = await renderRollLabel(bin);
  await apiFetch('/api/label-print', { method: 'POST', body: { image } });
}

import type { ColorFilterOptions, FrameVideoOptions, LetterboxOptions, VignetteOptions, WatermarkOptions } from './types';
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export function colorFilterString(opts: ColorFilterOptions): string {
  const presets = { none: '', cinematic: 'contrast(1.12) saturate(1.15) sepia(0.14)', noir: 'grayscale(1) contrast(1.28)', vivid: 'saturate(1.42) contrast(1.08)', vintage: 'sepia(0.38) contrast(0.95) brightness(1.04)', cool: 'hue-rotate(-14deg) saturate(1.12) contrast(1.06)' };
  return `${presets[opts.preset]} brightness(${opts.brightness}%) contrast(${opts.contrast}%) saturate(${opts.saturation}%)`.trim();
}
export function drawWatermark(ctx: Context, source: CanvasImageSource, w: number, h: number, options: WatermarkOptions, logo: ImageBitmap | null): void {
  ctx.drawImage(source, 0, 0, w, h);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, options.opacity));
  const pad = Math.round(Math.min(w, h) * 0.04);
  const fontPx = Math.max(10, Math.round(options.fontSize / 100 * h * 0.055));
  ctx.font = `600 ${fontPx}px -apple-system, BlinkMacSystemFont, sans-serif`;
  const boxW = logo ? Math.min(w - 2 * pad, w * (options.logoWidthPercent ?? 20) / 100) : Math.min(w - 2 * pad, ctx.measureText(options.text.trim()).width + fontPx * 1.3);
  const boxH = logo ? Math.min(h - 2 * pad, boxW * logo.height / logo.width) : fontPx * 1.7;
  const drawW = logo ? boxH * logo.width / logo.height : boxW;
  let x = options.position.includes('left') ? pad : w - drawW - pad;
  let y = options.position.includes('top') ? pad : h - boxH - pad;
  if (options.position === 'center') { x = (w - drawW) / 2; y = (h - boxH) / 2; }
  if (logo) ctx.drawImage(logo, x, y, drawW, boxH);
  else {
    if (options.pillBackground) { ctx.fillStyle = 'rgba(17,17,17,0.72)'; ctx.beginPath(); ctx.roundRect(x, y, boxW, boxH, boxH * 0.35); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
    ctx.fillText(options.text.trim(), x + fontPx * 0.65, y + boxH / 2, Math.max(1, boxW - fontPx * 1.3));
  }
  ctx.restore();
}
export function drawLetterbox(ctx: Context, source: CanvasImageSource, w: number, h: number, options: LetterboxOptions): void {
  ctx.drawImage(source, 0, 0, w, h);
  const ratio = Number.parseFloat(options.ratio);
  const bars = Math.max(0, Math.round((h - w / ratio) / 2));
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, bars); ctx.fillRect(0, h - bars, w, bars);
}
export function drawVignette(ctx: Context, source: CanvasImageSource, w: number, h: number, options: VignetteOptions): void {
  ctx.drawImage(source, 0, 0, w, h);
  const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
  grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, options.intensity)})`);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
}
export function drawBorder(ctx: Context, source: CanvasImageSource, w: number, h: number, options: FrameVideoOptions): void {
  const pad = Math.min(Math.floor(Math.min(w, h) * 0.16), Math.max(0, options.borderPx));
  ctx.fillStyle = options.color || '#ffffff'; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.beginPath(); ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, options.rounded ? 24 : 0); ctx.clip();
  // Contain the image instead of stretching its aspect ratio inside the border.
  const scale = Math.min((w - 2 * pad) / w, (h - 2 * pad) / h);
  const dw = w * scale, dh = h * scale;
  ctx.drawImage(source, (w - dw) / 2, (h - dh) / 2, dw, dh); ctx.restore();
}

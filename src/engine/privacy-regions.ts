import type { BlurVideoOptions, PrivacyRegion } from './types';

export function regionAtTime(region: PrivacyRegion, time: number): PrivacyRegion {
  const frames = [...(region.keyframes ?? [])].sort((a, b) => a.time - b.time);
  if (!frames.length) return region;
  const before = [...frames].reverse().find(f => f.time <= time) ?? frames[0]!;
  const after = frames.find(f => f.time >= time) ?? frames.at(-1)!;
  const mix = after.time === before.time ? 0 : Math.max(0, Math.min(1, (time - before.time) / (after.time - before.time)));
  const lerp = (key: 'xPercent' | 'yPercent' | 'widthPercent' | 'heightPercent') => before[key] + (after[key] - before[key]) * mix;
  return { ...region, xPercent: lerp('xPercent'), yPercent: lerp('yPercent'), widthPercent: lerp('widthPercent'), heightPercent: lerp('heightPercent') };
}

export function privacyRegions(options: BlurVideoOptions): PrivacyRegion[] {
  return [options, ...(options.regions ?? [])];
}

/** Geometry shared by preview and export; opaque masks are available for sensitive text. */
export function drawPrivacyRegions(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, source: CanvasImageSource, width: number, height: number, options: BlurVideoOptions, timestamp: number): void {
  ctx.filter = 'none';
  ctx.drawImage(source, 0, 0, width, height);
  for (const raw of privacyRegions(options)) {
    if (timestamp < (raw.startSec ?? 0) || (raw.endSec != null && timestamp >= raw.endSec)) continue;
    const region = regionAtTime(raw, timestamp);
    const x = Math.max(0, Math.min(width, region.xPercent / 100 * width));
    const y = Math.max(0, Math.min(height, region.yPercent / 100 * height));
    const w = Math.max(1, Math.min(width - x, region.widthPercent / 100 * width));
    const h = Math.max(1, Math.min(height - y, region.heightPercent / 100 * height));
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    if (region.mode === 'solid') {
      ctx.fillStyle = '#000000'; ctx.fillRect(x, y, w, h);
    } else if (region.mode === 'pixelate') {
      const tiny = new OffscreenCanvas(Math.max(1, Math.ceil(w / region.strength)), Math.max(1, Math.ceil(h / region.strength)));
      const smallCtx = tiny.getContext('2d')!;
      smallCtx.drawImage(source, x, y, w, h, 0, 0, tiny.width, tiny.height);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny, x, y, w, h);
    } else {
      ctx.filter = `blur(${Math.max(1, region.strength)}px)`;
      ctx.drawImage(source, 0, 0, width, height);
    }
    ctx.restore();
  }
}

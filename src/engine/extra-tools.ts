import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  CanvasSink,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  CanvasSource,
} from 'mediabunny';
import { downloadZip } from 'client-zip';
import { ensureAacEncoder } from './codecs';
import { createAdaptiveOutputTarget } from './io';
import { makeEven } from './quality';
import { runMergeTool } from './processor';
import { runCanvasTransform } from './pro-tools';
import { runAudioEffect } from './audio-processing';
import { frameClock, requireDuration, limitSample } from './media-plans';
import { drawWatermark, colorFilterString } from './visual-effects';
import type {
  ColorFilterOptions,
  ExtractFramesOptions,
  LoopVideoOptions,
  MediaProbeInfo,
  ProcessResult,
  ReplaceAudioOptions,
  ReverseVideoOptions,
  VolumeBoostOptions,
  WatermarkOptions,
} from './types';

function replaceExt(fileName: string, suffix: string, newExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  return `${base}${suffix}.${newExt}`;
}

async function canvasToBlob(
  c: OffscreenCanvas | HTMLCanvasElement,
  mime: string,
  quality = 0.92
): Promise<Blob> {
  if (typeof OffscreenCanvas !== 'undefined' && c instanceof OffscreenCanvas) {
    return c.convertToBlob({ type: mime, quality });
  }
  return new Promise<Blob>((resolve, reject) => {
    (c as HTMLCanvasElement).toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode frame image.'))),
      mime,
      quality
    );
  });
}

/* ============================================================================
 * TOOL 13: VIDEO FRAME EXTRACTOR / THUMBNAIL GRABBER
 * ========================================================================== */
export async function runExtractFramesTool(
  file: File,
  probe: MediaProbeInfo,
  options: ExtractFramesOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  const mime =
    options.format === 'png'
      ? 'image/png'
      : options.format === 'webp'
        ? 'image/webp'
        : 'image/jpeg';
  const ext = options.format === 'jpeg' ? 'jpg' : options.format;

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) throw new Error('No video track found to extract frames from.');
    const duration = Math.max(0.1, probe.duration || (await input.computeDuration()));

    const sink = new CanvasSink(videoTrack);

    if (options.mode === 'single') {
      const ts = Math.max(0, Math.min(duration - 0.02, options.timestampSec));
      const wrapped = await sink.getCanvas(ts);
      if (!wrapped?.canvas) throw new Error('Could not decode frame at selected timestamp.');
      const blob = await canvasToBlob(wrapped.canvas as HTMLCanvasElement, mime, options.imageQuality ?? 0.92);
      onProgress?.(1);
      return {
        blob,
        fileName: replaceExt(file.name, `-frame-${ts.toFixed(2)}s`, ext),
        mimeType: mime,
        sizeBytes: blob.size,
        durationSec: 0,
        elapsedMs: Math.round(performance.now() - t0),
        usedStreamCopy: false,
        engineLabel: `Full-resolution ${ext.toUpperCase()} Frame Grab`,
        summaryNote: `Extracted full-resolution ${probe.displayWidth || probe.width}×${probe.displayHeight || probe.height} frame at ${ts.toFixed(2)}s`,
      };
    }

    const count = options.burstCount;
    const entries: Array<{ name: string; input: Blob }> = [];
    const tileW = 320, tileH = Math.round(tileW * (probe.displayHeight || probe.height) / Math.max(1, probe.displayWidth || probe.width));
    const columns = Math.min(4, count);
    const sheet = options.mode === 'sheet' ? new OffscreenCanvas(columns * tileW, Math.ceil(count / columns) * (Math.min(480, tileH) + 28)) : null;
    const sheetCtx = sheet?.getContext('2d');
    if (sheetCtx && sheet) { sheetCtx.fillStyle = '#111111'; sheetCtx.fillRect(0, 0, sheet.width, sheet.height); }
    for (let i = 0; i < count; i++) {
      const ts = (i / Math.max(1, count - 1)) * Math.max(0.05, duration - 0.04);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        if (sheet && sheetCtx) {
          const x = (i % columns) * tileW, y = Math.floor(i / columns) * (Math.min(480, tileH) + 28);
          const scale = Math.min(tileW / wrapped.canvas.width, Math.min(480, tileH) / wrapped.canvas.height);
          const dw = wrapped.canvas.width * scale, dh = wrapped.canvas.height * scale;
          sheetCtx.drawImage(wrapped.canvas, x + (tileW - dw) / 2, y + (Math.min(480, tileH) - dh) / 2, dw, dh);
          sheetCtx.fillStyle = '#ffffff'; sheetCtx.font = '14px monospace';
          sheetCtx.fillText(`${i + 1} · ${ts.toFixed(3)}s`, x + 8, y + Math.min(480, tileH) + 19);
        }
        const blob = await canvasToBlob(wrapped.canvas as HTMLCanvasElement, mime, options.imageQuality ?? 0.92);
        entries.push({
          name: `frame-${String(i + 1).padStart(2, '0')}-${ts.toFixed(2)}s.${ext}`,
          input: blob,
        });
      }
      onProgress?.((i + 1) / (count + 1));
    }

    if (sheet) {
      const blob = await sheet.convertToBlob({ type: 'image/png' });
      onProgress?.(1);
      return { blob, fileName: replaceExt(file.name, '-contact-sheet', 'png'), mimeType: 'image/png', sizeBytes: blob.size, durationSec: 0, elapsedMs: Math.round(performance.now() - t0), usedStreamCopy: false, engineLabel: 'Timestamped Contact Sheet', summaryNote: `${count} frames with source timestamps` };
    }
    const zipBlob = await downloadZip(entries).blob();
    onProgress?.(1);
    return {
      blob: zipBlob,
      fileName: replaceExt(file.name, `-${entries.length}-frames`, 'zip'),
      mimeType: 'application/zip',
      sizeBytes: zipBlob.size,
      durationSec: 0,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: `Burst Frame Extractor (${entries.length} × ${ext.toUpperCase()})`,
      summaryNote: `Extracted ${entries.length} full-resolution frames into a streaming ZIP`,
    };
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 14: AUDIO VOLUME BOOSTER (SOFT-CLIP PROTECTED)
 * ========================================================================== */
export async function runVolumeBoostTool(
  file: File, probe: MediaProbeInfo, options: VolumeBoostOptions, onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  if (probe.audioTrackCount === 0) throw new Error('This video has no audio track to boost.');
  const gain = Math.max(0, Math.min(4, options.gainPercent / 100));
  return runAudioEffect({
    file, probe, suffix: `-volume-${options.gainPercent}pct`,
    summary: `Audio gain ${options.gainPercent}%${options.softClip ? ' with soft knee protection' : ''}`,
    transform: (data) => { for (let i = 0; i < data.length; i++) data[i] = limitSample(data[i]! * gain, options.softClip); },
    onProgress,
  });
}

/* ============================================================================
 * TOOL 15: SEAMLESS VIDEO LOOP MAKER
 * ========================================================================== */
export async function runLoopVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: LoopVideoOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const count = Math.max(2, Math.min(8, options.loopCount));
  const repeatedFiles = Array.from({ length: count }, () => file);
  const res = await runMergeTool(
    repeatedFiles,
    {
      targetWidth: makeEven(probe.displayWidth || probe.width || 1280),
      targetHeight: makeEven(probe.displayHeight || probe.height || 720),
      targetFps: probe.fps.fps || 30,
      preferStreamCopy: true,
      qualityTier: 'high',
    },
    onProgress,
    replaceExt(file.name, `-loop-${count}x`, 'mp4')
  );
  res.engineLabel = `${count}× Video Looper · ${res.usedStreamCopy ? 'Lossless join' : 'Normalized export'}`;
  res.summaryNote = `Looped clip ${count} times (${res.durationSec.toFixed(1)}s total)`;
  return res;
}

/* ============================================================================
 * TOOL 17: VIDEO REVERSE & BOOMERANG
 * ========================================================================== */
export async function runReverseVideoTool(
  file: File, probe: MediaProbeInfo, options: ReverseVideoOptions, onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();
  const duration = requireDuration(probe.duration);
  const fps = Math.min(30, Math.max(1, probe.fps.fps || 24));
  const clock = frameClock(duration, fps);
  const width = makeEven(probe.displayWidth || probe.width || 1280);
  const height = makeEven(probe.displayHeight || probe.height || 720);
  // Bound the bitmap cache by bytes, not by shortening the user's clip.
  const windowFrames = Math.max(1, Math.min(60, Math.floor(32 * 1024 * 1024 / (width * height * 4))));
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const handle = await createAdaptiveOutputTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: handle.target });
  const bitmaps: ImageBitmap[] = [];
  try {
    const video = await input.getPrimaryVideoTrack();
    if (!video) throw new Error('No video track found to reverse.');
    const audio = options.includeAudio ? await input.getPrimaryAudioTrack() : null;
    if (audio) await ensureAacEncoder();
    const sink = new CanvasSink(video, { width, height, fit: 'contain' });
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d')!;
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource);
    const audioSource = audio ? new AudioBufferSource({ codec: 'aac', bitrate: 192_000 }) : null;
    if (audioSource) output.addAudioTrack(audioSource);
    await output.start();
    const passes = options.mode === 'boomerang' ? [false, true] : [true];
    for (let pass = 0; pass < passes.length; pass++) {
      for (let start = 0; start < clock.count; start += windowFrames) {
        const count = Math.min(windowFrames, clock.count - start);
        for (let j = 0; j < count; j++) {
          const index = passes[pass] ? clock.count - start - count + j : start + j;
          const wrapped = await sink.getCanvas(clock.timestamp(index));
          if (!wrapped) throw new Error(`Could not decode frame at ${clock.timestamp(index).toFixed(3)}s. No partial export was saved.`);
          bitmaps.push(await createImageBitmap(wrapped.canvas));
        }
        if (passes[pass]) bitmaps.reverse();
        for (let j = 0; j < count; j++) {
          ctx.drawImage(bitmaps[j]!, 0, 0);
          await videoSource.add(pass * duration + clock.timestamp(start + j), clock.duration(start + j));
          onProgress?.(0.8 * (pass + (start + j + 1) / clock.count) / passes.length);
        }
        for (const bitmap of bitmaps) bitmap.close();
        bitmaps.length = 0;
      }
    }
    videoSource.close();
    if (audio && audioSource) {
      const sampleRate = audio.sampleRate;
      const channels = audio.numberOfChannels;
      const totalSamples = Math.round(duration * sampleRate);
      const blockSize = sampleRate;
      const audioSink = new AudioBufferSink(audio);
      for (let pass = 0; pass < passes.length; pass++) {
        for (let start = 0; start < totalSamples; start += blockSize) {
          const length = Math.min(blockSize, totalSamples - start);
          const sourceStart = passes[pass] ? totalSamples - start - length : start;
          const buffer = new AudioBuffer({ length, numberOfChannels: channels, sampleRate });
          for await (const wrapped of audioSink.buffers(sourceStart / sampleRate, (sourceStart + length) / sampleRate)) {
            for (let ch = 0; ch < channels; ch++) {
              const data = wrapped.buffer.getChannelData(ch);
              const offset = Math.round(wrapped.timestamp * sampleRate) - sourceStart;
              const low = Math.max(0, -offset), high = Math.min(data.length, length - offset);
              if (high > low) buffer.getChannelData(ch).set(data.subarray(low, high), Math.max(0, offset));
            }
          }
          if (passes[pass]) for (let ch = 0; ch < channels; ch++) buffer.getChannelData(ch).reverse();
          await audioSource.add(buffer);
          onProgress?.(0.8 + 0.19 * (pass + (start + length) / totalSamples) / passes.length);
        }
      }
      audioSource.close();
    }
    await output.finalize();
    const blob = await handle.finalize('video/mp4');
    onProgress?.(1);
    return { blob, fileName: replaceExt(file.name, options.mode === 'boomerang' ? '-boomerang' : '-reversed', 'mp4'), mimeType: 'video/mp4', sizeBytes: blob.size, durationSec: duration * passes.length, elapsedMs: Math.round(performance.now() - t0), usedStreamCopy: false, engineLabel: 'Bounded-memory Reverse Engine', summaryNote: `Entire ${duration.toFixed(2)}s source · ${width}×${height} · ${fps.toFixed(3)} fps · ${options.mode}` };
  } catch (error) {
    await output.cancel().catch(() => {});
    await handle.cleanup();
    throw error;
  } finally {
    for (const bitmap of bitmaps) bitmap.close();
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 18: WATERMARK & CREATOR HANDLE OVERLAY
 * ========================================================================== */
export async function runWatermarkTool(
  file: File, probe: MediaProbeInfo, options: WatermarkOptions, onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const label = options.text.trim();
  if (!label && !options.logoFile) throw new Error('Add watermark text or choose a logo image.');
  const logo = options.logoFile ? await createImageBitmap(options.logoFile) : null;
  try {
    return await runCanvasTransform({ file, probe, suffix: '-watermarked', engineLabel: 'Logo & Text Watermark',
      summaryNote: `Your ${logo ? 'logo' : 'text'} · ${options.position} · ${Math.round(options.opacity * 100)}% opacity`, onProgress,
      drawFrame: (ctx, vf, w, h) => drawWatermark(ctx, vf, w, h, options, logo),
    });
  } finally { logo?.close(); }
}

/* ============================================================================
 * TOOL 19: COLOR GRADE & FILTER STUDIO
 * ========================================================================== */
export async function runColorFilterTool(
  file: File, probe: MediaProbeInfo, options: ColorFilterOptions, onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({ file, probe, suffix: `-${options.preset === 'none' ? 'graded' : options.preset}`,
    engineLabel: 'Color Grade Studio', summaryNote: `Applied ${options.preset} look`, onProgress,
    drawFrame: (ctx, vf, w, h) => {
      ctx.filter = colorFilterString(options);
      ctx.drawImage(vf, 0, 0, w, h);
      ctx.filter = 'none';
    },
  });
}

/* ============================================================================
 * TOOL 20: BACKGROUND MUSIC & AUDIO REPLACER
 * ========================================================================== */
export async function runReplaceAudioTool(
  file: File, probe: MediaProbeInfo, options: ReplaceAudioOptions, onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const { runMusicMix } = await import('./music-mixer');
  return runMusicMix(file, probe, options, onProgress);
}

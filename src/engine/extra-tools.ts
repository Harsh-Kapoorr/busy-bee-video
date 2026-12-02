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
  VideoSampleSink,
  CanvasSource,
} from 'mediabunny';
import { downloadZip } from 'client-zip';
import { ensureAacEncoder } from './codecs';
import { GpuFramePipeline } from './gpu-pipeline';
import { createAdaptiveOutputTarget } from './io';
import { makeEven } from './quality';
import { runMergeTool } from './processor';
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
      const blob = await canvasToBlob(wrapped.canvas as HTMLCanvasElement, mime);
      onProgress?.(1);
      return {
        blob,
        fileName: replaceExt(file.name, `-frame-${ts.toFixed(2)}s`, ext),
        mimeType: mime,
        sizeBytes: blob.size,
        durationSec: 0,
        elapsedMs: Math.round(performance.now() - t0),
        usedStreamCopy: false,
        engineLabel: `Lossless-Precision ${ext.toUpperCase()} Frame Grab`,
        summaryNote: `Extracted full-resolution ${probe.displayWidth || probe.width}×${probe.displayHeight || probe.height} frame at ${ts.toFixed(2)}s`,
      };
    }

    const count = options.burstCount;
    const entries: Array<{ name: string; input: Blob }> = [];
    for (let i = 0; i < count; i++) {
      const ts = (i / Math.max(1, count - 1)) * Math.max(0.05, duration - 0.04);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        const blob = await canvasToBlob(wrapped.canvas as HTMLCanvasElement, mime);
        entries.push({
          name: `frame-${String(i + 1).padStart(2, '0')}-${ts.toFixed(2)}s.${ext}`,
          input: blob,
        });
      }
      onProgress?.((i + 1) / (count + 1));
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
  file: File,
  probe: MediaProbeInfo,
  options: VolumeBoostOptions,
  onProgress?: (progress: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  if (probe.audioTrackCount === 0) {
    throw new Error('This video has no audio track to boost.');
  }

  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = probe.fps.fps || 30;
  const gain = Math.max(0.1, Math.min(4.0, options.gainPercent / 100));

  const pipeline = new GpuFramePipeline(outW, outH);
  const targetHandle = await createAdaptiveOutputTarget();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    const aTrack = await input.getPrimaryAudioTrack();
    if (!aTrack) throw new Error('No audio track found.');

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });

    const videoSource = new CanvasSource(pipeline.getCanvas(), {
      codec: 'avc',
      bitrate: QUALITY_HIGH,
    });
    if (vTrack) output.addVideoTrack(videoSource, { frameRate: fps });

    const audioSource = new AudioBufferSource({
      codec: 'aac',
      bitrate: 192_000,
    });
    output.addAudioTrack(audioSource);

    await output.start();

    if (vTrack) {
      const vSink = new VideoSampleSink(vTrack);
      const totalDur = Math.max(0.1, probe.duration || 1);
      for await (const sample of vSink.samples()) {
        const vf = sample.toVideoFrame();
        try {
          pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
            targetWidth: outW,
            targetHeight: outH,
            fitMode: 'crop',
          });
          await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
          onProgress?.(Math.min(0.6, (sample.timestamp / totalDur) * 0.6));
        } finally {
          vf.close();
          sample.close();
        }
      }
      videoSource.close();
    }

    const aSink = new AudioBufferSink(aTrack);
    for await (const wrapped of aSink.buffers()) {
      const srcBuf = wrapped.buffer;
      const offline = new OfflineAudioContext(srcBuf.numberOfChannels, srcBuf.length, srcBuf.sampleRate);
      const outBuf = offline.createBuffer(srcBuf.numberOfChannels, srcBuf.length, srcBuf.sampleRate);
      for (let ch = 0; ch < srcBuf.numberOfChannels; ch++) {
        const inp = srcBuf.getChannelData(ch);
        const out = outBuf.getChannelData(ch);
        for (let i = 0; i < inp.length; i++) {
          const v = inp[i]! * gain;
          out[i] = options.softClip ? Math.tanh(v) : Math.max(-1, Math.min(1, v));
        }
      }
      await audioSource.add(outBuf);
    }

    audioSource.close();
    await output.finalize();
    onProgress?.(1);

    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, `-boost-${options.gainPercent}pct`, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: probe.duration,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: options.softClip ? 'DSP Gain + Soft-Clip Limiter' : 'DSP Volume Booster',
      summaryNote: `Boosted audio to ${options.gainPercent}%${options.softClip ? ' with anti-distortion soft limiter' : ''}`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runVolumeBoostTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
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
      preferStreamCopy: false,
      qualityTier: 'high',
    },
    onProgress,
    replaceExt(file.name, `-loop-${count}x`, 'mp4')
  );
  res.engineLabel = `Seamless ${count}× Video Looper`;
  res.summaryNote = `Looped clip ${count} times (${res.durationSec.toFixed(1)}s total)`;
  return res;
}

/* ============================================================================
 * TOOL 17: VIDEO REVERSE & BOOMERANG
 * ========================================================================== */
export async function runReverseVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: ReverseVideoOptions,
  onProgress?: (progress: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const fps = Math.min(30, Math.max(10, Math.round(probe.fps.fps || 24)));
  const maxDur = Math.min(probe.duration || 5, 15);
  const outW = makeEven(Math.min(1280, probe.displayWidth || probe.width || 1280));
  const outH = makeEven(
    Math.round((outW / Math.max(1, probe.displayWidth || 1280)) * (probe.displayHeight || 720))
  );

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    if (!vTrack) throw new Error('No video track found to reverse.');
    const aTrack = options.includeAudio ? await input.getPrimaryAudioTrack() : null;

    const sink = new CanvasSink(vTrack, { width: outW, height: outH });
    const totalFrames = Math.max(2, Math.min(360, Math.round(maxDur * fps)));
    const frames: ImageBitmap[] = [];

    for (let i = 0; i < totalFrames; i++) {
      const ts = (i / Math.max(1, totalFrames - 1)) * Math.max(0.05, maxDur - 0.02);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        frames.push(await createImageBitmap(wrapped.canvas as HTMLCanvasElement));
      }
      onProgress?.((i / totalFrames) * 0.45);
    }

    if (frames.length === 0) throw new Error('Unable to decode video frames for reversal.');

    const sequence =
      options.mode === 'boomerang'
        ? [...frames, ...frames.slice(0, -1).reverse()]
        : [...frames].reverse();

    const canvas =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(outW, outH)
        : Object.assign(document.createElement('canvas'), { width: outW, height: outH });
    const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: fps });

    let audioSource: AudioBufferSource | null = null;
    if (aTrack) {
      audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 160_000 });
      output.addAudioTrack(audioSource);
    }

    await output.start();
    const frameDur = 1 / fps;
    for (let i = 0; i < sequence.length; i++) {
      ctx.drawImage(sequence[i]!, 0, 0, outW, outH);
      await videoSource.add(i * frameDur, frameDur);
      onProgress?.(0.45 + (i / sequence.length) * 0.45);
    }
    videoSource.close();
    for (const bmp of frames) bmp.close();

    if (aTrack && audioSource) {
      const aSink = new AudioBufferSink(aTrack);
      const chunks: AudioBuffer[] = [];
      for await (const wrapped of aSink.buffers(0, maxDur)) {
        chunks.push(wrapped.buffer);
      }
      if (chunks.length > 0) {
        const sr = chunks[0]!.sampleRate;
        const chCount = chunks[0]!.numberOfChannels;
        const totalLen = chunks.reduce((s, c) => s + c.length, 0);
        const offline = new OfflineAudioContext(chCount, Math.max(1, totalLen), sr);
        const merged = offline.createBuffer(chCount, Math.max(1, totalLen), sr);
        let offset = 0;
        for (const c of chunks) {
          for (let ch = 0; ch < chCount; ch++) {
            merged.getChannelData(ch).set(c.getChannelData(Math.min(ch, c.numberOfChannels - 1)), offset);
          }
          offset += c.length;
        }
        for (let ch = 0; ch < chCount; ch++) {
          merged.getChannelData(ch).reverse();
        }
        await audioSource.add(merged);
      }
      audioSource.close();
    }

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, options.mode === 'boomerang' ? '-boomerang' : '-reversed', 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: sequence.length * frameDur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: options.mode === 'boomerang' ? 'Boomerang Frame Engine' : 'Reverse Frame Engine',
      summaryNote: `${options.mode === 'boomerang' ? 'Boomerang' : 'Reversed'} ${sequence.length} frames (${(sequence.length * frameDur).toFixed(1)}s)`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runReverseVideoTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 18: WATERMARK & CREATOR HANDLE OVERLAY
 * ========================================================================== */
export async function runWatermarkTool(
  file: File,
  probe: MediaProbeInfo,
  options: WatermarkOptions,
  onProgress?: (progress: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = probe.fps.fps || 30;
  const label = (options.text || 'trydemotion.com').trim();

  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(outW, outH)
      : Object.assign(document.createElement('canvas'), { width: outW, height: outH });
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    const aTrack = await input.getPrimaryAudioTrack();
    if (!vTrack) throw new Error('No video track found.');

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: fps });

    let audioSource: AudioBufferSource | null = null;
    if (aTrack) {
      audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 160_000 });
      output.addAudioTrack(audioSource);
    }

    await output.start();
    const vSink = new VideoSampleSink(vTrack);
    const totalDur = Math.max(0.1, probe.duration || 1);
    const pad = Math.round(Math.min(outW, outH) * 0.04);
    const fontPx = Math.max(14, Math.round((options.fontSize / 100) * (outH * 0.055)));

    for await (const sample of vSink.samples()) {
      const vf = sample.toVideoFrame();
      try {
        ctx.drawImage(vf, 0, 0, outW, outH);
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, Math.min(1, options.opacity));
        ctx.font = `600 ${fontPx}px -apple-system, BlinkMacSystemFont, sans-serif`;
        const metrics = ctx.measureText(label);
        const textW = metrics.width;
        const boxPadX = Math.round(fontPx * 0.65);
        const boxPadY = Math.round(fontPx * 0.35);
        const boxW = textW + boxPadX * 2;
        const boxH = fontPx + boxPadY * 2;

        let x = outW - boxW - pad;
        let y = outH - boxH - pad;
        if (options.position === 'bottom-left') {
          x = pad;
          y = outH - boxH - pad;
        } else if (options.position === 'top-right') {
          x = outW - boxW - pad;
          y = pad;
        } else if (options.position === 'top-left') {
          x = pad;
          y = pad;
        } else if (options.position === 'center') {
          x = (outW - boxW) / 2;
          y = (outH - boxH) / 2;
        }

        if (options.pillBackground) {
          ctx.fillStyle = 'rgba(17, 17, 17, 0.72)';
          ctx.beginPath();
          ctx.roundRect(x, y, boxW, boxH, Math.round(boxH * 0.35));
          ctx.fill();
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x + boxPadX, y + boxH / 2 + 1);
        ctx.restore();

        await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
        onProgress?.(Math.min(0.85, (sample.timestamp / totalDur) * 0.85));
      } finally {
        vf.close();
        sample.close();
      }
    }
    videoSource.close();

    if (aTrack && audioSource) {
      const aSink = new AudioBufferSink(aTrack);
      for await (const wrapped of aSink.buffers()) {
        await audioSource.add(wrapped.buffer);
      }
      audioSource.close();
    }

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, '-watermarked', 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: probe.duration,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'GPU Canvas Watermark Compositor',
      summaryNote: `Stamped "${label}" (${options.position}, ${Math.round(options.opacity * 100)}% opacity)`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runWatermarkTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 19: COLOR GRADE & FILTER STUDIO
 * ========================================================================== */
function buildCanvasFilterString(opts: ColorFilterOptions): string {
  const parts: string[] = [];
  if (opts.preset === 'cinematic') {
    parts.push('contrast(1.12) saturate(1.15) sepia(0.14)');
  } else if (opts.preset === 'noir') {
    parts.push('grayscale(1) contrast(1.28)');
  } else if (opts.preset === 'vivid') {
    parts.push('saturate(1.42) contrast(1.08)');
  } else if (opts.preset === 'vintage') {
    parts.push('sepia(0.38) contrast(0.95) brightness(1.04)');
  } else if (opts.preset === 'cool') {
    parts.push('hue-rotate(-14deg) saturate(1.12) contrast(1.06)');
  }
  parts.push(`brightness(${opts.brightness}%) contrast(${opts.contrast}%) saturate(${opts.saturation}%)`);
  return parts.join(' ');
}

export async function runColorFilterTool(
  file: File,
  probe: MediaProbeInfo,
  options: ColorFilterOptions,
  onProgress?: (progress: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = probe.fps.fps || 30;
  const filterStr = buildCanvasFilterString(options);

  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(outW, outH)
      : Object.assign(document.createElement('canvas'), { width: outW, height: outH });
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    const aTrack = await input.getPrimaryAudioTrack();
    if (!vTrack) throw new Error('No video track found.');

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: fps });

    let audioSource: AudioBufferSource | null = null;
    if (aTrack) {
      audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 160_000 });
      output.addAudioTrack(audioSource);
    }

    await output.start();
    const vSink = new VideoSampleSink(vTrack);
    const totalDur = Math.max(0.1, probe.duration || 1);

    for await (const sample of vSink.samples()) {
      const vf = sample.toVideoFrame();
      try {
        ctx.filter = filterStr;
        ctx.drawImage(vf, 0, 0, outW, outH);
        ctx.filter = 'none';
        await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
        onProgress?.(Math.min(0.85, (sample.timestamp / totalDur) * 0.85));
      } finally {
        vf.close();
        sample.close();
      }
    }
    videoSource.close();

    if (aTrack && audioSource) {
      const aSink = new AudioBufferSink(aTrack);
      for await (const wrapped of aSink.buffers()) {
        await audioSource.add(wrapped.buffer);
      }
      audioSource.close();
    }

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, `-${options.preset === 'none' ? 'graded' : options.preset}`, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: probe.duration,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: `Color Grade Studio (${options.preset})`,
      summaryNote: `Applied ${options.preset} look (${options.brightness}% bri / ${options.contrast}% con / ${options.saturation}% sat)`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runColorFilterTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 20: BACKGROUND MUSIC & AUDIO REPLACER
 * ========================================================================== */
export async function runReplaceAudioTool(
  file: File,
  probe: MediaProbeInfo,
  options: ReplaceAudioOptions,
  onProgress?: (progress: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  if (!options.audioFile) {
    throw new Error('Select an MP3, WAV, or M4A music track first.');
  }
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = probe.fps.fps || 30;
  const pipeline = new GpuFramePipeline(outW, outH);

  const audioCtx = new AudioContext();
  let decodedMusic: AudioBuffer;
  try {
    const raw = await options.audioFile.arrayBuffer();
    decodedMusic = await audioCtx.decodeAudioData(raw);
  } finally {
    await audioCtx.close().catch(() => {});
  }

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    if (!vTrack) throw new Error('No video track found.');
    const duration = Math.max(0.2, probe.duration || 1);

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(pipeline.getCanvas(), { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: fps });

    const audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
    output.addAudioTrack(audioSource);

    await output.start();
    const vSink = new VideoSampleSink(vTrack);
    for await (const sample of vSink.samples()) {
      const vf = sample.toVideoFrame();
      try {
        pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
          targetWidth: outW,
          targetHeight: outH,
          fitMode: 'crop',
        });
        await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
        onProgress?.(Math.min(0.8, (sample.timestamp / duration) * 0.8));
      } finally {
        vf.close();
        sample.close();
      }
    }
    videoSource.close();

    const sr = decodedMusic.sampleRate;
    const chCount = Math.min(2, decodedMusic.numberOfChannels);
    const targetSamples = Math.max(1, Math.round(duration * sr));
    const offline = new OfflineAudioContext(chCount, targetSamples, sr);
    const outBuf = offline.createBuffer(chCount, targetSamples, sr);
    const gain = Math.max(0.05, Math.min(2, options.musicVolume / 100));
    for (let ch = 0; ch < chCount; ch++) {
      const src = decodedMusic.getChannelData(ch);
      const dst = outBuf.getChannelData(ch);
      for (let i = 0; i < targetSamples; i++) {
        dst[i] = Math.tanh((src[i % src.length] ?? 0) * gain);
      }
    }
    await audioSource.add(outBuf);
    audioSource.close();

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, '-music-replaced', 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: duration,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'Local Audio Track Muxer (AAC)',
      summaryNote: `Replaced soundtrack with ${options.audioFile.name} (${options.musicVolume}% level)`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runReplaceAudioTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
}

import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  AudioSample,
  BlobSource,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
} from 'mediabunny';
import { downloadZip } from 'client-zip';
import { ensureAacEncoder } from './codecs';
import { createAdaptiveOutputTarget } from './io';
import { makeEven } from './quality';
import { runTrimTool, runMediabunnyConversion } from './processor';
import { frameClock, planSegments, requireDuration } from './media-plans';
import { runAudioEffect } from './audio-processing';
import { drawPrivacyRegions, privacyRegions } from './privacy-regions';
import { drawBorder, drawLetterbox, drawVignette } from './visual-effects';
import type {
  BlurVideoOptions,
  ChangeFpsOptions,
  FadeVideoOptions,
  FrameVideoOptions,
  ImageToVideoOptions,
  LetterboxOptions,
  MediaProbeInfo,
  NormalizeAudioOptions,
  ProcessResult,
  SplitVideoOptions,
  TimelapseOptions,
  VignetteOptions,
} from './types';

function replaceExt(fileName: string, suffix: string, newExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  return `${base}${suffix}.${newExt}`;
}

function makeCanvas(w: number, h: number): {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
} {
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(w, h)
      : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
  return { canvas, ctx };
}

/** Visual effects share the conversion engine: unchanged audio is copied when compatible. */
export async function runCanvasTransform(params: {
  file: File;
  probe: MediaProbeInfo;
  suffix: string;
  engineLabel: string;
  summaryNote: string;
  outFps?: number;
  fadeAudioSec?: { inSec: number; outSec: number };
  drawFrame: (ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D, vf: VideoFrame, w: number, h: number, ts: number, dur: number) => void;
  onProgress?: (p: number) => void;
}): Promise<ProcessResult> {
  const { file, probe } = params;
  const w = makeEven(probe.displayWidth || probe.width || 1280);
  const h = makeEven(probe.displayHeight || probe.height || 720);
  const { canvas, ctx } = makeCanvas(w, h);
  const fade = params.fadeAudioSec;
  if (probe.audioTrackCount > 0) await ensureAacEncoder();
  return runMediabunnyConversion({
    file,
    tracks: 'primary',
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, params.suffix, 'mp4'),
    video: {
      codec: 'avc', quality: QUALITY_HIGH, forceTranscode: true,
      allowTransformationMetadata: false,
      frameRate: params.outFps,
      process: (sample) => {
        const vf = sample.toVideoFrame();
        try {
          params.drawFrame(ctx, vf, w, h, sample.timestamp, probe.duration);
          return canvas;
        } finally { vf.close(); }
      },
    },
    audio: fade ? {
      codec: 'aac', bitrate: 192_000, forceTranscode: true,
      process: (sample) => {
        const buffer = sample.toAudioBuffer();
        for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
          const data = buffer.getChannelData(ch);
          for (let i = 0; i < data.length; i++) {
            const t = sample.timestamp + i / buffer.sampleRate;
            const gainIn = fade.inSec > 0 ? Math.min(1, Math.max(0, t / fade.inSec)) : 1;
            const gainOut = fade.outSec > 0 ? Math.min(1, Math.max(0, (probe.duration - t) / fade.outSec)) : 1;
            data[i] = data[i]! * Math.min(gainIn, gainOut);
          }
        }
        return AudioSample.fromAudioBuffer(buffer, sample.timestamp);
      },
    } : undefined,
    usedStreamCopy: false,
    engineLabel: params.engineLabel,
    summaryNote: params.summaryNote,
    onProgress: params.onProgress,
  });
}

/* ============================================================================
 * TOOL 21: PRIVACY BLUR / REGION REDACT
 * ========================================================================== */
export function runBlurVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: BlurVideoOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: '-blurred',
    engineLabel: 'Privacy Region Blur',
    summaryNote: `Applied ${privacyRegions(options).length} privacy regions with timed masks; review the exported video before sharing.`,
    onProgress,
    drawFrame: (ctx, vf, w, h, ts) => drawPrivacyRegions(ctx, vf, w, h, options, ts),
  });
}

/* ============================================================================
 * TOOL 22: VIDEO FADE IN & FADE OUT
 * ========================================================================== */
export function runFadeVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: FadeVideoOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: '-faded',
    engineLabel: 'Smooth Fade In & Out',
    summaryNote: `Fade in ${options.fadeInSec}s · Fade out ${options.fadeOutSec}s`,
    fadeAudioSec: options.fadeAudio ? { inSec: options.fadeInSec, outSec: options.fadeOutSec } : undefined,
    onProgress,
    drawFrame: (ctx, vf, w, h, ts, dur) => {
      ctx.drawImage(vf, 0, 0, w, h);
      let darkAlpha = 0;
      if (options.fadeInSec > 0 && ts < options.fadeInSec) {
        darkAlpha = Math.max(darkAlpha, 1 - ts / options.fadeInSec);
      }
      if (options.fadeOutSec > 0 && dur - ts < options.fadeOutSec) {
        darkAlpha = Math.max(darkAlpha, 1 - Math.max(0, dur - ts) / options.fadeOutSec);
      }
      if (darkAlpha > 0.005) {
        ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, darkAlpha)})`;
        ctx.fillRect(0, 0, w, h);
      }
    },
  });
}

/* ============================================================================
 * TOOL 23: SPLIT VIDEO INTO EQUAL PARTS (STORIES / STATUS ZIP)
 * ========================================================================== */
export async function runSplitVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: SplitVideoOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();
  const dur = requireDuration(probe.duration);
  const step = options.segmentSec;
  const segments = planSegments(dur, step);
  const partCount = segments.length;
  let allCopied = true;
  const entries: Array<{ name: string; input: Blob }> = [];

  for (let i = 0; i < partCount; i++) {
    const { start: startSec, end: endSec } = segments[i]!;
    onProgress?.(i / (partCount + 1));
    const res = await runTrimTool(file, probe, {
      startSec,
      endSec,
      mode: options.mode ?? 'accurate',
      cutMode: 'keep',
    }, (p) => onProgress?.((i + p) / (partCount + 1)));
    allCopied &&= res.usedStreamCopy;
    entries.push({
      name: `part-${String(i + 1).padStart(2, '0')}.mp4`,
      input: res.blob,
    });
    onProgress?.((i + 1) / (partCount + 1));
  }

  entries.push({ name: 'segments.json', input: new Blob([JSON.stringify({
    source: file.name, duration: dur, mode: options.mode ?? 'accurate',
    note: options.mode === 'lossless' ? 'Fast cuts may align to keyframes.' : 'Frame-accurate cuts.',
    segments: segments.map((range, i) => ({ file: entries[i]!.name, ...range })),
  }, null, 2)], { type: 'application/json' }) });
  const zipBlob = await downloadZip(entries).blob();
  onProgress?.(1);
  return {
    blob: zipBlob,
    fileName: replaceExt(file.name, `-split-${partCount}parts`, 'zip'),
    mimeType: 'application/zip',
    sizeBytes: zipBlob.size,
    durationSec: dur,
    elapsedMs: Math.round(performance.now() - t0),
    usedStreamCopy: allCopied,
    engineLabel: `Story Splitter (${partCount} parts)`,
    summaryNote: `Entire ${dur.toFixed(2)}s source split into ${partCount} parts with a boundary manifest`,
  };
}

/* ============================================================================
 * TOOL 24: VIDEO TO TIMELAPSE (4× TO 32×)
 * ========================================================================== */
export async function runTimelapseTool(
  file: File,
  probe: MediaProbeInfo,
  options: TimelapseOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();
  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(Math.round((outW / Math.max(1, probe.displayWidth || 1280)) * (probe.displayHeight || 720)));
  const outFps = 30;
  const dur = requireDuration(probe.duration);
  const outDur = dur / options.speedMultiplier;
  const clock = frameClock(outDur, outFps);
  const totalFrames = clock.count;

  const { canvas, ctx } = makeCanvas(outW, outH);
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();
  let output: Output | undefined;

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    if (!vTrack) throw new Error('No video track found.');
    const sink = new CanvasSink(vTrack, { width: outW, height: outH, fit: 'contain' });

    output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: outFps });
    await output.start();

    for (let i = 0; i < totalFrames; i++) {
      const ts = clock.timestamp(i) * options.speedMultiplier;
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        ctx.drawImage(wrapped.canvas as HTMLCanvasElement, 0, 0, outW, outH);
        await videoSource.add(clock.timestamp(i), clock.duration(i));
      }
      onProgress?.((i + 1) / (totalFrames + 2));
    }

    videoSource.close();
    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, `-timelapse-${options.speedMultiplier}x`, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: outDur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: `${options.speedMultiplier}× Timelapse Engine`,
      summaryNote: `Sped up ${dur.toFixed(1)}s clip to ${outDur.toFixed(1)}s (${options.speedMultiplier}×)`,
    };
  } catch (err) {
    await output?.cancel().catch(() => {});
    await targetHandle.cleanup();
    throw err;
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 25: CINEMATIC LETTERBOX BARS
 * ========================================================================== */
export function runLetterboxTool(
  file: File,
  probe: MediaProbeInfo,
  options: LetterboxOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: '-cinema',
    engineLabel: `Cinematic ${options.ratio} Bars`,
    summaryNote: `Added authentic ${options.ratio} widescreen letterbox bars`,
    onProgress,
    drawFrame: (ctx, vf, w, h) => drawLetterbox(ctx, vf, w, h, options),
  });
}

/* ============================================================================
 * TOOL 26: FRAME RATE CONVERTER (15 / 24 / 30 / 60 FPS)
 * ========================================================================== */
export async function runChangeFpsTool(
  file: File,
  probe: MediaProbeInfo,
  options: ChangeFpsOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: `-${options.targetFps}fps`,
    engineLabel: `${options.targetFps} FPS Converter`,
    summaryNote: `Constant ${options.targetFps} fps using frame duplication/drop; original duration retained`,
    outFps: options.targetFps,
    onProgress,
    drawFrame: (ctx, vf, w, h) => {
      ctx.drawImage(vf, 0, 0, w, h);
    },
  });
}

/* ============================================================================
 * TOOL 27: PHOTO + AUDIO TO VIDEO
 * ========================================================================== */
export async function runImageToVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: ImageToVideoOptions,
  onProgress?: (p: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);
  const outW = 1280;
  const outH = 720;
  const fps = 24;
  const { canvas, ctx } = makeCanvas(outW, outH);

  let decodedAudio: AudioBuffer | null = null;
  if (options.audioFile) {
    const audioCtx = new AudioContext();
    try {
      decodedAudio = await audioCtx.decodeAudioData(await options.audioFile.arrayBuffer());
    } finally {
      await audioCtx.close().catch(() => {});
    }
  }

  const dur = requireDuration(decodedAudio ? decodedAudio.duration : options.durationSec);
  const clock = frameClock(dur, fps);
  const totalFrames = clock.count;
  const targetHandle = await createAdaptiveOutputTarget();
  let output: Output | undefined;

  let imgBitmap: ImageBitmap | null = null;
  if (options.imageFile) {
    imgBitmap = await createImageBitmap(options.imageFile);
  }

  try {
    output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: fps });

    let audioSource: AudioBufferSource | null = null;
    if (decodedAudio) {
      audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
      output.addAudioTrack(audioSource);
    }

    await output.start();
    for (let i = 0; i < totalFrames; i++) {
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, outW, outH);
      if (imgBitmap) {
        const scale = Math.min(outW / imgBitmap.width, outH / imgBitmap.height);
        const dw = imgBitmap.width * scale;
        const dh = imgBitmap.height * scale;
        ctx.drawImage(imgBitmap, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      }
      await videoSource.add(clock.timestamp(i), clock.duration(i));
      if (i % 12 === 0) onProgress?.((i / totalFrames) * 0.85);
    }
    videoSource.close();
    imgBitmap?.close();

    if (decodedAudio && audioSource) {
      await audioSource.add(decodedAudio);
      audioSource.close();
    }

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(options.imageFile?.name || file.name, '-video', 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: dur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'Photo + Audio Video Maker',
      summaryNote: `Created ${dur.toFixed(1)}s HD MP4 video`,
    };
  } catch (err) {
    await output?.cancel().catch(() => {});
    await targetHandle.cleanup();
    imgBitmap?.close();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runImageToVideoTool(file, probe, options, onProgress, true);
    }
    throw err;
  }
}

/* ============================================================================
 * TOOL 28: VIGNETTE & FILM LOOK
 * ========================================================================== */
export function runVignetteTool(
  file: File,
  probe: MediaProbeInfo,
  options: VignetteOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: '-vignette',
    engineLabel: 'Cinema Lens Vignette',
    summaryNote: `Applied ${Math.round(options.intensity * 100)}% vignette`,
    onProgress,
    drawFrame: (ctx, vf, w, h) => drawVignette(ctx, vf, w, h, options),
  });
}

/* ============================================================================
 * TOOL 29: BORDERS & ROUNDED FRAME
 * ========================================================================== */
export function runFrameVideoTool(
  file: File,
  probe: MediaProbeInfo,
  options: FrameVideoOptions,
  onProgress?: (p: number) => void
): Promise<ProcessResult> {
  return runCanvasTransform({
    file,
    probe,
    suffix: '-framed',
    engineLabel: 'Border & Frame Studio',
    summaryNote: `Added ${options.borderPx}px aesthetic frame`,
    onProgress,
    drawFrame: (ctx, vf, w, h) => drawBorder(ctx, vf, w, h, options),
  });
}

/* ============================================================================
 * TOOL 30: AUTO LEVEL & NORMALIZE AUDIO
 * ========================================================================== */
export async function runNormalizeAudioTool(
  file: File, probe: MediaProbeInfo, options: NormalizeAudioOptions, onProgress?: (p: number) => void
): Promise<ProcessResult> {
  if (probe.audioTrackCount === 0) throw new Error('This video has no audio track to level.');
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  let peak = 0;
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) throw new Error('No audio track found.');
    for await (const wrapped of new AudioBufferSink(track).buffers()) {
      for (let ch = 0; ch < wrapped.buffer.numberOfChannels; ch++) {
        const data = wrapped.buffer.getChannelData(ch);
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]!));
      }
      onProgress?.(0.3 * Math.min(1, (wrapped.timestamp + wrapped.buffer.duration) / probe.duration));
    }
  } finally { input.dispose(); }
  const target = Math.pow(10, Math.max(-24, Math.min(-0.1, options.targetPeakDb)) / 20);
  const gain = peak > 1e-8 ? target / peak : 1;
  const result = await runAudioEffect({
    file, probe, suffix: '-peak-normalized',
    summary: peak > 1e-8 ? `Sample peak ${ (20 * Math.log10(peak)).toFixed(1) } → ${options.targetPeakDb} dBFS; ${(20 * Math.log10(gain)).toFixed(1)} dB gain` : 'Silent audio retained',
    transform: (data, timestamp, sampleRate) => {
      for (let i = 0; i < data.length; i++) {
        const t = timestamp + i / sampleRate;
        const fade = options.fadeEnds ? Math.max(0, Math.min(1, t / 0.35, (probe.duration - t) / 0.35)) : 1;
        data[i] = data[i]! * gain * fade;
      }
    },
    onProgress: (p) => onProgress?.(0.3 + p * 0.7),
  });
  return result;
}

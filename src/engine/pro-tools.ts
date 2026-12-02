import {
  ALL_FORMATS,
  AudioBufferSink,
  AudioBufferSource,
  BlobSource,
  CanvasSink,
  CanvasSource,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  VideoSampleSink,
} from 'mediabunny';
import { downloadZip } from 'client-zip';
import { ensureAacEncoder } from './codecs';
import { createAdaptiveOutputTarget } from './io';
import { makeEven } from './quality';
import { runTrimTool } from './processor';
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

/** Helper to run a per-frame 2D Canvas visual transform + audio copy cleanly */
async function runCanvasTransform(params: {
  file: File;
  probe: MediaProbeInfo;
  suffix: string;
  engineLabel: string;
  summaryNote: string;
  outFps?: number;
  fadeAudioSec?: { inSec: number; outSec: number };
  drawFrame: (
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    vf: VideoFrame,
    w: number,
    h: number,
    ts: number,
    dur: number
  ) => void;
  onProgress?: (p: number) => void;
  _retriedAacPolyfill?: boolean;
}): Promise<ProcessResult> {
  const { file, probe, suffix, engineLabel, summaryNote, onProgress, _retriedAacPolyfill = false } = params;
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = params.outFps ?? (probe.fps.fps || 30);
  const dur = Math.max(0.1, probe.duration || 1);
  const { canvas, ctx } = makeCanvas(outW, outH);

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
    for await (const sample of vSink.samples()) {
      const vf = sample.toVideoFrame();
      try {
        params.drawFrame(ctx, vf, outW, outH, Math.max(0, sample.timestamp), dur);
        await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
        onProgress?.(Math.min(0.85, (sample.timestamp / dur) * 0.85));
      } finally {
        vf.close();
        sample.close();
      }
    }
    videoSource.close();

    if (aTrack && audioSource) {
      const aSink = new AudioBufferSink(aTrack);
      let cursorSec = 0;
      for await (const wrapped of aSink.buffers()) {
        const buf = wrapped.buffer;
        if (params.fadeAudioSec && (params.fadeAudioSec.inSec > 0 || params.fadeAudioSec.outSec > 0)) {
          const sr = buf.sampleRate;
          const offline = new OfflineAudioContext(buf.numberOfChannels, buf.length, sr);
          const outBuf = offline.createBuffer(buf.numberOfChannels, buf.length, sr);
          for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = outBuf.getChannelData(ch);
            for (let i = 0; i < src.length; i++) {
              const t = cursorSec + i / sr;
              let g = 1;
              if (params.fadeAudioSec.inSec > 0 && t < params.fadeAudioSec.inSec) {
                g *= Math.max(0, t / params.fadeAudioSec.inSec);
              }
              if (params.fadeAudioSec.outSec > 0 && dur - t < params.fadeAudioSec.outSec) {
                g *= Math.max(0, (dur - t) / params.fadeAudioSec.outSec);
              }
              dst[i] = src[i]! * g;
            }
          }
          await audioSource.add(outBuf);
        } else {
          await audioSource.add(buf);
        }
        cursorSec += buf.duration;
      }
      audioSource.close();
    }

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, suffix, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: dur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel,
      summaryNote,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runCanvasTransform({ ...params, _retriedAacPolyfill: true });
    }
    throw err;
  } finally {
    input.dispose();
  }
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
    summaryNote: `Blurred selected region (${options.strength}px radius)`,
    onProgress,
    drawFrame: (ctx, vf, w, h) => {
      ctx.filter = 'none';
      ctx.drawImage(vf, 0, 0, w, h);
      const rx = Math.round((options.xPercent / 100) * w);
      const ry = Math.round((options.yPercent / 100) * h);
      const rw = Math.max(20, Math.round((options.widthPercent / 100) * w));
      const rh = Math.max(20, Math.round((options.heightPercent / 100) * h));
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 12);
      ctx.clip();
      ctx.filter = `blur(${options.strength}px)`;
      ctx.drawImage(vf, 0, 0, w, h);
      ctx.restore();
      ctx.filter = 'none';
    },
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
  const dur = Math.max(1, probe.duration || 10);
  const step = options.segmentSec;
  const partCount = Math.max(1, Math.min(20, Math.ceil(dur / step)));
  const entries: Array<{ name: string; input: Blob }> = [];

  for (let i = 0; i < partCount; i++) {
    const startSec = i * step;
    const endSec = Math.min(dur, (i + 1) * step);
    if (endSec - startSec < 0.25) break;
    const res = await runTrimTool(file, probe, {
      startSec,
      endSec,
      mode: 'lossless',
      cutMode: 'keep',
    });
    entries.push({
      name: `part-${String(i + 1).padStart(2, '0')}.mp4`,
      input: res.blob,
    });
    onProgress?.((i + 1) / (partCount + 1));
  }

  const zipBlob = await downloadZip(entries).blob();
  onProgress?.(1);
  return {
    blob: zipBlob,
    fileName: replaceExt(file.name, `-split-${entries.length}parts`, 'zip'),
    mimeType: 'application/zip',
    sizeBytes: zipBlob.size,
    durationSec: dur,
    elapsedMs: Math.round(performance.now() - t0),
    usedStreamCopy: true,
    engineLabel: `Story Splitter (${entries.length} × ${step}s)`,
    summaryNote: `Split into ${entries.length} clips of ${step}s inside one ZIP`,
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
  const outW = makeEven(Math.min(1280, probe.displayWidth || probe.width || 1280));
  const outH = makeEven(Math.round((outW / Math.max(1, probe.displayWidth || 1280)) * (probe.displayHeight || 720)));
  const outFps = 30;
  const dur = Math.max(0.5, probe.duration || 5);
  const outDur = Math.max(0.5, dur / options.speedMultiplier);
  const totalFrames = Math.max(4, Math.min(450, Math.round(outDur * outFps)));

  const { canvas, ctx } = makeCanvas(outW, outH);
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    if (!vTrack) throw new Error('No video track found.');
    const sink = new CanvasSink(vTrack, { width: outW, height: outH });

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    output.addVideoTrack(videoSource, { frameRate: outFps });
    await output.start();

    const frameDur = 1 / outFps;
    for (let i = 0; i < totalFrames; i++) {
      const ts = (i / Math.max(1, totalFrames - 1)) * Math.max(0.05, dur - 0.04);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        ctx.drawImage(wrapped.canvas as HTMLCanvasElement, 0, 0, outW, outH);
        await videoSource.add(i * frameDur, frameDur);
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
      durationSec: totalFrames * frameDur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: `${options.speedMultiplier}× Timelapse Engine`,
      summaryNote: `Sped up ${dur.toFixed(1)}s clip to ${(totalFrames * frameDur).toFixed(1)}s (${options.speedMultiplier}×)`,
    };
  } catch (err) {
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
  const ratioNum = options.ratio === '2.39:1' ? 2.39 : options.ratio === '2.35:1' ? 2.35 : 1.85;
  return runCanvasTransform({
    file,
    probe,
    suffix: '-cinema',
    engineLabel: `Cinematic ${options.ratio} Bars`,
    summaryNote: `Added authentic ${options.ratio} widescreen letterbox bars`,
    onProgress,
    drawFrame: (ctx, vf, w, h) => {
      ctx.drawImage(vf, 0, 0, w, h);
      const targetVisibleH = w / ratioNum;
      const barH = Math.max(0, Math.round((h - targetVisibleH) / 2));
      if (barH > 0) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, barH);
        ctx.fillRect(0, h - barH, w, barH);
      }
    },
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
    summaryNote: `Converted frame rate to smooth ${options.targetFps} fps`,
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

  const dur = decodedAudio ? Math.min(180, Math.max(2, decodedAudio.duration)) : Math.max(2, options.durationSec);
  const totalFrames = Math.max(12, Math.round(dur * fps));
  const targetHandle = await createAdaptiveOutputTarget();

  let imgBitmap: ImageBitmap | null = null;
  if (options.imageFile) {
    imgBitmap = await createImageBitmap(options.imageFile);
  }

  try {
    const output = new Output({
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
    const frameDur = 1 / fps;
    for (let i = 0; i < totalFrames; i++) {
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, outW, outH);
      if (imgBitmap) {
        const scale = Math.min(outW / imgBitmap.width, outH / imgBitmap.height);
        const dw = imgBitmap.width * scale;
        const dh = imgBitmap.height * scale;
        ctx.drawImage(imgBitmap, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      }
      await videoSource.add(i * frameDur, frameDur);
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
    drawFrame: (ctx, vf, w, h) => {
      ctx.drawImage(vf, 0, 0, w, h);
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, options.intensity)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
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
    drawFrame: (ctx, vf, w, h) => {
      const pad = Math.min(Math.floor(Math.min(w, h) * 0.16), Math.max(8, options.borderPx));
      ctx.fillStyle = options.color || '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, options.rounded ? 24 : 0);
      ctx.clip();
      ctx.drawImage(vf, pad, pad, w - pad * 2, h - pad * 2);
      ctx.restore();
    },
  });
}

/* ============================================================================
 * TOOL 30: AUTO LEVEL & NORMALIZE AUDIO
 * ========================================================================== */
export async function runNormalizeAudioTool(
  file: File,
  probe: MediaProbeInfo,
  options: NormalizeAudioOptions,
  onProgress?: (p: number) => void,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  if (probe.audioTrackCount === 0) {
    throw new Error('This video has no audio track to level.');
  }
  const t0 = performance.now();
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const fps = probe.fps.fps || 30;
  const dur = Math.max(0.1, probe.duration || 1);
  const { canvas, ctx } = makeCanvas(outW, outH);

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const targetHandle = await createAdaptiveOutputTarget();

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    const aTrack = await input.getPrimaryAudioTrack();
    if (!aTrack) throw new Error('No audio track found.');

    // Pass 1: find true peak amplitude
    const aSink1 = new AudioBufferSink(aTrack);
    const buffers: AudioBuffer[] = [];
    let peak = 0.001;
    for await (const wrapped of aSink1.buffers()) {
      const buf = wrapped.buffer;
      buffers.push(buf);
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          const a = Math.abs(data[i]!);
          if (a > peak) peak = a;
        }
      }
    }
    const targetLinear = Math.pow(10, options.targetPeakDb / 20);
    const gain = Math.min(6, targetLinear / peak);

    const output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const videoSource = new CanvasSource(canvas, { codec: 'avc', bitrate: QUALITY_HIGH });
    if (vTrack) output.addVideoTrack(videoSource, { frameRate: fps });
    const audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 192_000 });
    output.addAudioTrack(audioSource);

    await output.start();
    if (vTrack) {
      const vSink = new VideoSampleSink(vTrack);
      for await (const sample of vSink.samples()) {
        const vf = sample.toVideoFrame();
        try {
          ctx.drawImage(vf, 0, 0, outW, outH);
          await videoSource.add(Math.max(0, sample.timestamp), Math.max(1 / fps, sample.duration || 1 / fps));
          onProgress?.(Math.min(0.75, (sample.timestamp / dur) * 0.75));
        } finally {
          vf.close();
          sample.close();
        }
      }
      videoSource.close();
    }

    let cursorSec = 0;
    for (const buf of buffers) {
      const sr = buf.sampleRate;
      const offline = new OfflineAudioContext(buf.numberOfChannels, buf.length, sr);
      const outBuf = offline.createBuffer(buf.numberOfChannels, buf.length, sr);
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const src = buf.getChannelData(ch);
        const dst = outBuf.getChannelData(ch);
        for (let i = 0; i < src.length; i++) {
          const t = cursorSec + i / sr;
          let g = gain;
          if (options.fadeEnds) {
            if (t < 0.35) g *= t / 0.35;
            if (dur - t < 0.35) g *= Math.max(0, (dur - t) / 0.35);
          }
          dst[i] = Math.tanh(src[i]! * g);
        }
      }
      await audioSource.add(outBuf);
      cursorSec += buf.duration;
    }
    audioSource.close();

    await output.finalize();
    onProgress?.(1);
    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, '-normalized', 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: dur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'Auto Peak Audio Normalizer',
      summaryNote: `Leveled audio cleanly to ${options.targetPeakDb} dB peak`,
    };
  } catch (err) {
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runNormalizeAudioTool(file, probe, options, onProgress, true);
    }
    throw err;
  } finally {
    input.dispose();
  }
}

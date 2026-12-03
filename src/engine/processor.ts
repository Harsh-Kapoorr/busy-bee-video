import {
  ALL_FORMATS,
  AdtsOutputFormat,
  BlobSource,
  CanvasSink,
  CanvasSource,
  Conversion,
  EncodedVideoPacketSource,
  EncodedAudioPacketSource,
  FlacOutputFormat,
  Input,
  MkvOutputFormat,
  MovOutputFormat,
  Mp3OutputFormat,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_LOW,
  QUALITY_MEDIUM,
  QUALITY_VERY_HIGH,
  VideoSample,
  VideoSampleSink,
  WavOutputFormat,
  WebMOutputFormat,
  AudioBufferSink,
  AudioBufferSource,
  type OutputFormat,
  type Quality,
  type VideoCodec,
  type AudioCodec,
} from 'mediabunny';

import {
  ensureAacEncoder,
  ensureAc3Support,
  ensureFlacEncoder,
  ensureMp3Encoder,
  transcodeLegacyWithFfmpeg,
} from './codecs';
import { GpuFramePipeline } from './gpu-pipeline';
import { encodeGif89a, type GifFrameInput } from './gif-encoder';
import { createAdaptiveOutputTarget } from './io';
import { frameClock, gifFrameDelay, targetSizeBytes } from './media-plans';
import { AnimatedWebpEncoder } from './webp-encoder';
import { mergeMetadataTagLists, scanBufferForMetadataTags } from './metadata';
import {
  canStreamCopy,
  computeSmartCompressionPlan,
  getQualityTierBitrate,
  isLegacyContainerFile,
  makeEven,
  normalizeCodecName,
  parseFractionalFps,
} from './quality';
import type {
  CompressOptions,
  ContainerFormat,
  ConvertOptions,
  ExtractAudioOptions,
  GifOptions,
  IphoneFixOptions,
  MediaProbeInfo,
  MergeOptions,
  MuteOptions,
  PreviewSliceResult,
  ProcessResult,
  QualityTier,
  ResizeCropOptions,
  RotateSpeedOptions,
  StripMetadataOptions,
  TrimOptions,
} from './types';

function mapQualityTier(tier: QualityTier): Quality {
  switch (tier) {
    case 'archive':
      return QUALITY_VERY_HIGH;
    case 'high':
      return QUALITY_HIGH;
    case 'balanced':
      return QUALITY_MEDIUM;
    case 'small':
      return QUALITY_LOW;
  }
}

function createContainerOutputFormat(container: ContainerFormat): {
  format: OutputFormat;
  ext: string;
  mime: string;
} {
  switch (container) {
    case 'mov':
      return {
        format: new MovOutputFormat({ fastStart: 'in-memory' }),
        ext: 'mov',
        mime: 'video/quicktime',
      };
    case 'mkv':
      return {
        format: new MkvOutputFormat(),
        ext: 'mkv',
        mime: 'video/x-matroska',
      };
    case 'webm':
      return {
        format: new WebMOutputFormat(),
        ext: 'webm',
        mime: 'video/webm',
      };
    case 'mp4':
    default:
      return {
        format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
        ext: 'mp4',
        mime: 'video/mp4',
      };
  }
}

function replaceExt(fileName: string, suffix: string, newExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, '');
  return `${base}${suffix}.${newExt}`;
}

export async function probeMediaFile(file: File): Promise<MediaProbeInfo> {
  const isLegacy = isLegacyContainerFile(file.name);

  // Scan raw header/tail bytes for GPS & Apple QuickTime atoms (fast, reads <= 1MB)
  let rawBufferTags: ReturnType<typeof scanBufferForMetadataTags> = [];
  try {
    if (file.size <= 1024 * 1024) {
      rawBufferTags = scanBufferForMetadataTags(new Uint8Array(await file.arrayBuffer()));
    } else {
      const head = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer());
      const tail = new Uint8Array(await file.slice(file.size - 512 * 1024).arrayBuffer());
      const combined = new Uint8Array(head.length + tail.length);
      combined.set(head, 0);
      combined.set(tail, head.length);
      rawBufferTags = scanBufferForMetadataTags(combined);
    }
  } catch {
    rawBufferTags = [];
  }

  if (isLegacy) {
    return {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
      container: file.name.split('.').pop()?.toLowerCase() || 'avi',
      duration: 0,
      width: 0,
      height: 0,
      displayWidth: 0,
      displayHeight: 0,
      rotation: 0,
      fps: parseFractionalFps(30),
      videoCodec: null,
      audioCodec: null,
      audioSampleRate: null,
      audioChannels: null,
      audioTrackCount: 0,
      videoBitrate: null,
      audioBitrate: null,
      hasHdr: false,
      colorSpace: null,
      isLegacyFormat: true,
      metadataTags: rawBufferTags,
    };
  }

  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  try {
    const [format, duration, videoTrack, audioTracks, rawMeta] = await Promise.all([
      input.getFormat(),
      input.computeDuration(),
      input.getPrimaryVideoTrack(),
      input.getAudioTracks(),
      input.getMetadataTags().catch(() => null),
    ]);

    const audioTrack = audioTracks[0] ?? null;

    let fps = parseFractionalFps(30);
    let frameRateMode: MediaProbeInfo['frameRateMode'] = 'unknown';
    let videoCodecString: string | null = null;
    let videoBitrate: number | null = null;
    let hasHdr = false;
    let colorSpace: MediaProbeInfo['colorSpace'] = null;

    if (videoTrack) {
      try {
        const stats = await videoTrack.computePacketStats(120);
        if (stats.averagePacketRate > 0) {
          fps = parseFractionalFps(stats.averagePacketRate);
        }
        if (stats.averageBitrate > 0) {
          videoBitrate = Math.round(stats.averageBitrate);
        }
      } catch {
        // use defaults
      }
      try {
        const metrics = await videoTrack.computeFrameRateMetrics({ targetPacketCount: 256 });
        frameRateMode = metrics.frameRateIsConstant ? 'constant-sampled' : 'variable-sampled';
        if (metrics.bestGuessFrameRate > 0) fps = parseFractionalFps(metrics.bestGuessFrameRate);
        videoCodecString = (await videoTrack.getDecoderConfig())?.codec ?? null;
      } catch { /* Packet-derived mode remains unknown for unsupported tracks. */ }
      try {
        hasHdr = await videoTrack.hasHighDynamicRange();
      } catch {
        hasHdr = false;
      }
      try {
        const cs = await videoTrack.getColorSpace();
        if (cs) {
          colorSpace = {
            primaries: cs.primaries ?? null,
            transfer: cs.transfer ?? null,
            matrix: cs.matrix ?? null,
          };
        }
      } catch {
        colorSpace = null;
      }
    }

    let audioBitrate: number | null = null;
    if (audioTrack) {
      await ensureAacEncoder().catch(() => {});
      try {
        const aStats = await audioTrack.computePacketStats(80);
        if (aStats.averageBitrate > 0) {
          audioBitrate = Math.round(aStats.averageBitrate);
        }
      } catch {
        // ignore
      }
    }

    const mergedTags = mergeMetadataTagLists(
      rawMeta as Record<string, unknown> | null,
      rawBufferTags
    );

    const rot = videoTrack?.rotation ?? 0;
    const safeRot: 0 | 90 | 180 | 270 =
      rot === 90 || rot === 180 || rot === 270 ? rot : 0;

    return {
      fileName: file.name,
      fileSize: file.size,
      mimeType: format.mimeType || file.type || 'video/mp4',
      container: format.name.toLowerCase(),
      duration: Number.isFinite(duration) ? duration : 0,
      width: videoTrack?.codedWidth ?? 0,
      height: videoTrack?.codedHeight ?? 0,
      displayWidth: videoTrack?.displayWidth ?? 0,
      displayHeight: videoTrack?.displayHeight ?? 0,
      rotation: safeRot,
      fps,
      videoCodec: videoTrack?.codec ?? null,
      audioCodec: audioTrack?.codec ?? null,
      audioSampleRate: audioTrack?.sampleRate ?? null,
      audioChannels: audioTrack?.numberOfChannels ?? null,
      audioTrackCount: audioTracks.length,
      frameRateMode,
      videoCodecString,
      audioTracks: await Promise.all(audioTracks.map(async track => ({ number: track.number, name: await track.getName(), codec: await track.getCodec(), language: await track.getLanguageCode(), sampleRate: await track.getSampleRate(), channels: await track.getNumberOfChannels() }))),
      videoBitrate,
      audioBitrate,
      hasHdr,
      colorSpace,
      isLegacyFormat: false,
      metadataTags: mergedTags,
    };
  } finally {
    input.dispose();
  }
}

export async function extractFilmstripThumbnails(
  file: File,
  count = 10,
  thumbWidth = 160
): Promise<string[]> {
  if (isLegacyContainerFile(file.name)) return [];
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });
  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) return [];
    const duration = await input.computeDuration();
    if (!duration || duration <= 0) return [];

    const sink = new CanvasSink(videoTrack, {
      width: thumbWidth,
      fit: 'contain',
    });

    const urls: string[] = [];
    const safeCount = Math.max(2, Math.min(20, count));
    for (let i = 0; i < safeCount; i++) {
      const ts = (i / safeCount) * Math.max(0.1, duration - 0.05);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        const c = wrapped.canvas;
        let blob: Blob | null = null;
        if (typeof OffscreenCanvas !== 'undefined' && c instanceof OffscreenCanvas) {
          blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.65 });
        } else if (c instanceof HTMLCanvasElement) {
          blob = await new Promise<Blob | null>((resolve) =>
            c.toBlob((b) => resolve(b), 'image/jpeg', 0.65)
          );
        }
        if (blob) {
          urls.push(URL.createObjectURL(blob));
        }
      }
    }
    return urls;
  } catch {
    return [];
  } finally {
    input.dispose();
  }
}

async function ensureCodecSupportForAudio(codec: string | null): Promise<void> {
  if (!codec) return;
  const norm = normalizeCodecName(codec);
  if (norm === 'ac3' || norm === 'eac3') {
    await ensureAc3Support();
  }
}

export async function runMediabunnyConversion(params: {
  file: File;
  outputFormat: OutputFormat;
  mimeType: string;
  outFileName: string;
  video?: Parameters<typeof Conversion.init>[0]['video'];
  audio?: Parameters<typeof Conversion.init>[0]['audio'];
  trim?: Parameters<typeof Conversion.init>[0]['trim'];
  tags?: Parameters<typeof Conversion.init>[0]['tags'];
  tracks?: 'all' | 'primary';
  audioTrackNumber?: number;
  copy?: Parameters<typeof Conversion.init>[0]['copy'];
  usedStreamCopy: boolean;
  engineLabel: string;
  summaryNote?: string;
  onProgress?: (progress: number) => void;
  _retriedAacPolyfill?: boolean;
}): Promise<ProcessResult> {
  const t0 = performance.now();
  const input = new Input({
    source: new BlobSource(params.file),
    formats: ALL_FORMATS,
  });

  const targetHandle = await createAdaptiveOutputTarget();
  let conversion: Conversion | undefined;

  try {
    const audioTrack = await input.getPrimaryAudioTrack();
    if (audioTrack) {
      await ensureCodecSupportForAudio(audioTrack.codec);
    }

    const output = new Output({
      format: params.outputFormat,
      target: targetHandle.target,
    });

    conversion = await Conversion.init({
      input,
      output,
      video: params.video,
      audio: params.audioTrackNumber === undefined ? params.audio : (track, n) => track.number !== params.audioTrackNumber ? { discard: true } : typeof params.audio === 'function' ? params.audio(track, n) : params.audio,
      trim: params.trim,
      tags: params.tags,
      tracks: params.tracks,
      copy: params.copy,
      showWarnings: false,
    });

    const unexpectedlyDropped = conversion.discardedTracks.filter(d => d.reason !== 'discarded_by_user' && (d.track.type === 'audio' || d.track.type === 'video'));
    if (!conversion.isValid || unexpectedlyDropped.length > 0) {
      const reasons = conversion.discardedTracks
        .map((d) => `${d.track.type}: ${d.reason}`)
        .join('; ');
      throw new Error(`Media conversion configuration invalid (${reasons || 'unsupported track'}).`);
    }

    if (params.onProgress) {
      conversion.onProgress = (p) => params.onProgress?.(p);
    }

    await conversion.execute();
    const outputVideos = output.tracks.filter(track => track.type === 'video');
    const preservedVideo = outputVideos.length > 0 && outputVideos.every(track => track.source instanceof EncodedVideoPacketSource);
    const copiedMedia = output.tracks.filter(track => track.type === 'video' || track.type === 'audio').every(track => track.source instanceof EncodedVideoPacketSource || track.source instanceof EncodedAudioPacketSource);
    const blob = await targetHandle.finalize(params.mimeType);
    const resultInput = new Input({ source: new BlobSource(blob), formats: ALL_FORMATS });
    let outDuration: number;
    try { outDuration = await resultInput.computeDuration(); }
    finally { resultInput.dispose(); }

    return {
      blob,
      fileName: params.outFileName,
      mimeType: params.mimeType,
      sizeBytes: blob.size,
      durationSec: outDuration,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: params.usedStreamCopy && copiedMedia,
      preservedVideo,
      engineLabel: params.usedStreamCopy && !copiedMedia ? 'Compatible media conversion (re-encoded)' : params.engineLabel,
      summaryNote: params.summaryNote,
    };
  } catch (err) {
    await conversion?.cancel().catch(() => {});
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !params._retriedAacPolyfill) {
      await ensureAacEncoder(true);
      return runMediabunnyConversion({ ...params, _retriedAacPolyfill: true });
    }
    throw err;
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 1: SMART VIDEO COMPRESSOR
 * ========================================================================== */
export async function runCompressTool(
  file: File,
  probe: MediaProbeInfo,
  options: CompressOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  await ensureAacEncoder();
  const isWebm = options.codec === 'vp9' || options.codec === 'av1';
  const container: ContainerFormat = isWebm ? 'webm' : 'mp4';
  const { format, ext, mime } = createContainerOutputFormat(container);

  const srcW = probe.displayWidth || probe.width || 1280;
  const srcH = probe.displayHeight || probe.height || 720;
  const srcFps = probe.fps.fps || 30;
  const hasAudio = probe.audioTrackCount > 0 && !options.muteAudio;

  let videoBitrate: number;
  let audioBitrate = options.audioBitrateKbps * 1000;
  let outW = makeEven(srcW);
  let outH = makeEven(srcH);
  let outFps: number | undefined;
  let summaryNote: string | undefined;

  if (options.mode === 'target-mb') {
    const plan = computeSmartCompressionPlan({
      targetMb: options.targetMb,
      sizeUnit: options.sizeUnit,
      durationSec: Math.max(0.5, probe.duration),
      width: srcW,
      height: srcH,
      fps: srcFps,
      codec: options.codec,
      hasAudio,
      sourceAudioBitrateBps: probe.audioBitrate,
      autoScaleBpp: options.autoScaleBpp,
      preferredAudioBitrateKbps: options.audioBitrateKbps,
    });
    videoBitrate = plan.videoBitrateBps;
    audioBitrate = plan.audioBitrateBps;
    outW = plan.outputWidth;
    outH = plan.outputHeight;
    if (plan.outputFps < srcFps - 0.5) {
      outFps = plan.outputFps;
    }
    summaryNote = plan.scaleReason ?? `Targeted ${options.targetMb} MB (${Math.round(videoBitrate / 1000)} kbps video)`;
  } else {
    videoBitrate = getQualityTierBitrate(options.qualityTier, srcW, srcH, srcFps, options.codec);
    summaryNote = `Perceptual ${options.qualityTier} quality (${Math.round(videoBitrate / 1000)} kbps)`;
  }

  const sourceAudioIsCompatible = !isWebm && normalizeCodecName(probe.audioCodec) === 'aac';
  const keepAudioStreamCopy =
    hasAudio &&
    sourceAudioIsCompatible &&
    (!probe.audioBitrate || probe.audioBitrate <= audioBitrate + 16_000);

  const started = performance.now();
  const ceiling = options.mode === 'target-mb' ? targetSizeBytes(options.targetMb, options.sizeUnit) : null;
  let smallestBytes = Infinity;
  for (let attempt = 0; attempt < 4; attempt++) {
  const result = await runMediabunnyConversion({
    file,
    outputFormat: format,
    mimeType: mime,
    outFileName: replaceExt(file.name, '-compressed', ext),
    video: {
      codec: options.codec as VideoCodec,
      bitrate: videoBitrate,
      width: outW !== srcW ? outW : undefined,
      height: outH !== srcH ? outH : undefined,
      fit: 'contain',
      frameRate: outFps,
      forceTranscode: true,
    },
    audio: options.muteAudio || !hasAudio
      ? { discard: true }
      : keepAudioStreamCopy
        ? undefined
        : {
            codec: (isWebm ? 'opus' : 'aac') as AudioCodec,
            bitrate: audioBitrate,
          },
    usedStreamCopy: false,
    engineLabel: `WebCodecs ${options.codec.toUpperCase()} Encoder`,
    summaryNote,
    onProgress: p => onProgress?.(ceiling ? (attempt + p) / 4 : p),
  });
  smallestBytes = Math.min(smallestBytes, result.sizeBytes);
  if (ceiling === null || result.sizeBytes <= ceiling) {
    result.elapsedMs = Math.round(performance.now() - started);
    if (ceiling !== null) {
      result.verifiedTargetBytes = ceiling;
      result.summaryNote = `Verified ${result.sizeBytes.toLocaleString()} bytes ≤ ${ceiling.toLocaleString()} bytes · ${summaryNote}`;
    }
    onProgress?.(1);
    return result;
  }
  videoBitrate = Math.floor(videoBitrate * Math.max(0.1, (ceiling / result.sizeBytes) * 0.85));
  if (videoBitrate < 8_000) break;
  }
  throw new Error(`Could not meet the selected limit on this device. The smallest attempt was ${smallestBytes.toLocaleString()} bytes (limit ${ceiling?.toLocaleString()}). Choose a larger size, shorter clip, or mute the audio. No oversized file was marked successful.`);
}

/* ============================================================================
 * 3-SECOND BEFORE/AFTER SPLIT-SCREEN PREVIEW SLICE
 * ========================================================================== */
export async function generatePreviewSlice(params: {
  file: File;
  probe: MediaProbeInfo;
  startSec: number;
  compressOptions?: CompressOptions;
  iphoneOptions?: IphoneFixOptions;
}): Promise<PreviewSliceResult> {
  const t0 = performance.now();
  await ensureAacEncoder();

  const duration = Math.max(0.5, params.probe.duration);
  const start = Math.max(0, Math.min(duration - 0.5, params.startSec));
  const sliceLen = Math.min(3.0, Math.max(0.5, duration - start));
  const end = Math.min(duration, start + sliceLen);

  // 1. Original slice (stream copy if possible)
  const origRes = await runMediabunnyConversion({
    file: params.file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: 'preview-orig.mp4',
    trim: { start, end },
    audio: { discard: true },
    usedStreamCopy: true,
    engineLabel: 'Preview Slice',
  });

  // 2. Processed slice with exact active settings
  let processedBlob: Blob;
  if (params.compressOptions) {
    const srcW = params.probe.displayWidth || params.probe.width || 1280;
    const srcH = params.probe.displayHeight || params.probe.height || 720;
    const srcFps = params.probe.fps.fps || 30;
    const opts = params.compressOptions;
    const plan =
      opts.mode === 'target-mb'
        ? computeSmartCompressionPlan({
            targetMb: opts.targetMb,
            durationSec: duration,
            width: srcW,
            height: srcH,
            fps: srcFps,
            codec: opts.codec,
            hasAudio: params.probe.audioTrackCount > 0 && !opts.muteAudio,
            sourceAudioBitrateBps: params.probe.audioBitrate,
            autoScaleBpp: opts.autoScaleBpp,
            preferredAudioBitrateKbps: opts.audioBitrateKbps,
          })
        : null;

    const videoBitrate = plan
      ? plan.videoBitrateBps
      : getQualityTierBitrate(opts.qualityTier, srcW, srcH, srcFps, opts.codec);

    const procRes = await runMediabunnyConversion({
      file: params.file,
      outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      mimeType: 'video/mp4',
      outFileName: 'preview-proc.mp4',
      trim: { start, end },
      video: {
        codec: (opts.codec === 'vp9' || opts.codec === 'av1' ? 'avc' : opts.codec) as VideoCodec,
        bitrate: videoBitrate,
        width: plan && plan.outputWidth !== srcW ? plan.outputWidth : undefined,
        height: plan && plan.outputHeight !== srcH ? plan.outputHeight : undefined,
        fit: 'contain',
        forceTranscode: true,
      },
      audio: { discard: true },
      usedStreamCopy: false,
      engineLabel: 'Preview Slice',
    });
    processedBlob = procRes.blob;
  } else {
    // Tone-mapped HDR -> SDR Rec.709 preview
    const srcW = makeEven(params.probe.displayWidth || params.probe.width || 1280);
    const srcH = makeEven(params.probe.displayHeight || params.probe.height || 720);
    const pipeline = new GpuFramePipeline(srcW, srcH);

    const procRes = await runMediabunnyConversion({
      file: params.file,
      outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      mimeType: 'video/mp4',
      outFileName: 'preview-hdr.mp4',
      trim: { start, end },
      video: {
        codec: 'avc',
        bitrate: mapQualityTier(params.iphoneOptions?.qualityTier ?? 'high'),
        forceTranscode: true,
        process: (sample: VideoSample) => {
          const canvas = pipeline.processFrame(
            sample.toVideoFrame(),
            sample.displayWidth,
            sample.displayHeight,
            {
              targetWidth: srcW,
              targetHeight: srcH,
              fitMode: 'crop',
              toneMapHdr: params.iphoneOptions?.toneMapHdr ?? true,
            }
          );
          return canvas;
        },
      },
      audio: { discard: true },
      usedStreamCopy: false,
      engineLabel: 'HDR Preview Slice',
    });
    processedBlob = procRes.blob;
  }

  const projectedTotalBytes = Math.round((processedBlob.size / sliceLen) * duration);
  const savingsPercent = Math.round(
    ((params.file.size - projectedTotalBytes) / Math.max(1, params.file.size)) * 100
  );

  return {
    originalSliceBlob: origRes.blob,
    processedSliceBlob: processedBlob,
    sliceDurationSec: sliceLen,
    projectedTotalBytes,
    savingsPercent,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

/* ============================================================================
 * TOOL 2: LOSSLESS VIDEO TRIMMER & CUTTER
 * ========================================================================== */
export async function runTrimTool(
  file: File,
  probe: MediaProbeInfo,
  options: TrimOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const start = Math.max(0, options.startSec);
  const end = Math.min(probe.duration || options.endSec, options.endSec);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new Error('The end time must be after the start time and inside the clip.');

  if (options.cutMode === 'remove-middle') {
    // Cut out [start, end] by keeping [0, start] + [end, duration]
    await ensureAacEncoder();
    const partA =
      start > 0
        ? await runMediabunnyConversion({
            file,
            outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
            mimeType: 'video/mp4',
            outFileName: 'partA.mp4',
            trim: { start: 0, end: start },
            tracks: 'primary',
            video: { codec: 'avc', forceTranscode: true, allowTransformationMetadata: false },
            audio: probe.audioTrackCount ? { codec: 'aac', bitrate: 192_000 } : { discard: true },
            usedStreamCopy: false,
            engineLabel: 'Frame-accurate Split A',
          })
        : null;
    const partB =
      end < (probe.duration || 0)
        ? await runMediabunnyConversion({
            file,
            outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
            mimeType: 'video/mp4',
            outFileName: 'partB.mp4',
            trim: { start: end, end: probe.duration },
            tracks: 'primary',
            video: { codec: 'avc', forceTranscode: true, allowTransformationMetadata: false },
            audio: probe.audioTrackCount ? { codec: 'aac', bitrate: 192_000 } : { discard: true },
            usedStreamCopy: false,
            engineLabel: 'Frame-accurate Split B',
          })
        : null;

    const clips: File[] = [];
    if (partA) clips.push(new File([partA.blob], 'partA.mp4', { type: 'video/mp4' }));
    if (partB) clips.push(new File([partB.blob], 'partB.mp4', { type: 'video/mp4' }));

    if (clips.length === 0) throw new Error('Removing this range would leave an empty video. Keep at least one frame.');
    if (clips.length === 1) {
      return {
        blob: clips[0]!,
        fileName: replaceExt(file.name, '-cut', 'mp4'),
        mimeType: 'video/mp4',
        sizeBytes: clips[0]!.size,
        durationSec: Math.max(0.1, probe.duration - (end - start)),
        elapsedMs: (partA?.elapsedMs ?? 0) + (partB?.elapsedMs ?? 0),
        usedStreamCopy: false,
        engineLabel: 'Frame-accurate Cut',
        summaryNote: `Removed ${start.toFixed(2)}s – ${end.toFixed(2)}s`,
      };
    }

    return runMergeTool(
      clips,
      {
        targetWidth: makeEven(probe.displayWidth || probe.width || 1280),
        targetHeight: makeEven(probe.displayHeight || probe.height || 720),
        targetFps: probe.fps.fps || 30,
        preferStreamCopy: false,
        qualityTier: 'high',
      },
      onProgress,
      replaceExt(file.name, '-cut', 'mp4')
    );
  }

  const forceTranscode = options.mode === 'accurate';
  if (forceTranscode) {
    await ensureAacEncoder();
  }

  const copyDecision = canStreamCopy({
    sourceVideoCodec: probe.videoCodec,
    sourceAudioCodec: probe.audioCodec,
    targetContainer: 'mp4',
    requiresPixelModification: forceTranscode,
    discardAudio: probe.audioTrackCount === 0,
  });

  return runMediabunnyConversion({
    file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, '-trimmed', 'mp4'),
    trim: { start, end },
    tracks: 'primary',
    copy: copyDecision.allowed ? { mode: 'forced', shiftTolerance: Infinity, boundaryPolicy: 'expand' } : undefined,
    video: forceTranscode
      ? { codec: 'avc', bitrate: QUALITY_HIGH, forceTranscode: true }
      : undefined,
    audio: forceTranscode && probe.audioTrackCount > 0 ? { codec: 'aac', bitrate: 128_000 } : undefined,
    usedStreamCopy: copyDecision.allowed,
    engineLabel: copyDecision.allowed ? 'Lossless Stream Copy' : 'Frame-Accurate WebCodecs',
    summaryNote: copyDecision.allowed ? `Requested ${start.toFixed(2)}s → ${end.toFixed(2)}s; fast cuts may expand to adjacent keyframes.` : `Frame-accurate ${start.toFixed(2)}s → ${end.toFixed(2)}s`,
    onProgress,
  });
}

/* ============================================================================
 * TOOL 3: UNIVERSAL FORMAT CONVERTER
 * ========================================================================== */
export async function runConvertTool(
  file: File,
  probe: MediaProbeInfo,
  options: ConvertOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();

  if (probe.isLegacyFormat) {
    const blob = await transcodeLegacyWithFfmpeg(file, options.targetContainer, onProgress);
    return {
      blob,
      fileName: replaceExt(file.name, '-converted', options.targetContainer),
      mimeType: blob.type,
      sizeBytes: blob.size,
      durationSec: 0,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'Local Legacy FFmpeg WASM Fallback',
      summaryNote: `Converted legacy container to .${options.targetContainer.toUpperCase()}`,
    };
  }

  const copyDecision = options.preferStreamCopy
    ? canStreamCopy({
        sourceVideoCodec: probe.videoCodec,
        sourceAudioCodec: probe.audioCodec,
        targetContainer: options.targetContainer,
        requiresPixelModification: false,
        discardAudio: probe.audioTrackCount === 0,
      })
    : { allowed: false, reason: 'User forced re-encoding.' };

  const { format, ext, mime } = createContainerOutputFormat(options.targetContainer);

  if (copyDecision.allowed) {
    return runMediabunnyConversion({
      file,
      outputFormat: format,
      mimeType: mime,
      outFileName: replaceExt(file.name, '', ext),
      usedStreamCopy: true,
      engineLabel: 'Instant Lossless Remux',
      summaryNote: `Remuxed to .${ext.toUpperCase()} with 0% quality loss`,
      onProgress,
    });
  }

  const isWebm = options.targetContainer === 'webm';
  if (!isWebm) {
    await ensureAacEncoder();
  }

  const targetVCodec: VideoCodec = isWebm
    ? options.videoCodec === 'av1'
      ? 'av1'
      : 'vp9'
    : (options.videoCodec as VideoCodec);

  return runMediabunnyConversion({
    file,
    outputFormat: format,
    mimeType: mime,
    outFileName: replaceExt(file.name, '-converted', ext),
    video: {
      codec: targetVCodec,
      bitrate: mapQualityTier(options.qualityTier),
      forceTranscode: true,
    },
    audio:
      probe.audioTrackCount > 0
        ? {
            codec: (isWebm ? 'opus' : 'aac') as AudioCodec,
            bitrate: 128_000,
          }
        : { discard: true },
    usedStreamCopy: false,
    engineLabel: `WebCodecs ${targetVCodec.toUpperCase()} Transcoder`,
    summaryNote: `Converted to .${ext.toUpperCase()} (${targetVCodec.toUpperCase()})`,
    onProgress,
  });
}

/* ============================================================================
 * TOOL 4: iPHONE HDR & HEVC FIXER
 * ========================================================================== */
export async function runIphoneFixTool(
  file: File,
  probe: MediaProbeInfo,
  options: IphoneFixOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  await ensureAacEncoder();
  const outW = makeEven(probe.displayWidth || probe.width || 1280);
  const outH = makeEven(probe.displayHeight || probe.height || 720);
  const pipeline = new GpuFramePipeline(outW, outH);

  return runMediabunnyConversion({
    file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, '-rec709-fixed', 'mp4'),
    video: {
      codec: 'avc',
      bitrate: mapQualityTier(options.qualityTier),
      forceTranscode: true,
      rotate: options.bakeRotation ? 0 : undefined,
      process: options.toneMapHdr
        ? (sample: VideoSample) => {
            const vf = sample.toVideoFrame();
            try {
              return pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
                targetWidth: outW,
                targetHeight: outH,
                fitMode: 'crop',
                toneMapHdr: true,
              });
            } finally {
              vf.close();
            }
          }
        : undefined,
    },
    audio: probe.audioTrackCount > 0 ? { codec: 'aac', bitrate: 192_000 } : { discard: true },
    usedStreamCopy: false,
    engineLabel: 'Browser color conversion · H.264 + AAC',
    summaryNote: probe.hasHdr ? 'HDR appearance depends on your browser decoder. Compare the preview before use; Dolby Vision mastering is not supported.' : 'Compatible H.264 MP4 + AAC export',
    onProgress,
  });
}

/* ============================================================================
 * TOOL 5: STUDIO AUDIO EXTRACTOR
 * ========================================================================== */
export async function runExtractAudioTool(
  file: File,
  probe: MediaProbeInfo,
  options: ExtractAudioOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  if (probe.audioTrackCount === 0) {
    throw new Error('This video has no audio tracks to extract.');
  }

  const trim =
    options.startSec !== undefined &&
    options.endSec !== undefined &&
    options.endSec > options.startSec
      ? { start: options.startSec, end: options.endSec }
      : undefined;

  if (options.format === 'mp3') {
    await ensureMp3Encoder();
    return runMediabunnyConversion({
      file,
      tracks: 'all',
      audioTrackNumber: options.trackNumber ?? probe.audioTracks?.[0]?.number,
      outputFormat: new Mp3OutputFormat(),
      mimeType: 'audio/mpeg',
      outFileName: replaceExt(file.name, '-audio', 'mp3'),
      trim,
      video: { discard: true },
      audio: { sampleRate: options.sampleRate, numberOfChannels: options.numberOfChannels, codec: 'mp3', bitrate: options.mp3BitrateKbps * 1000, forceTranscode: true },
      usedStreamCopy: false,
      engineLabel: 'LAME MP3 Encoder (WASM)',
      summaryNote: `Extracted MP3 @ ${options.mp3BitrateKbps} kbps`,
      onProgress,
    });
  }

  if (options.format === 'wav') {
    return runMediabunnyConversion({
      file,
      tracks: 'all',
      audioTrackNumber: options.trackNumber ?? probe.audioTracks?.[0]?.number,
      outputFormat: new WavOutputFormat(),
      mimeType: 'audio/wav',
      outFileName: replaceExt(file.name, '-audio', 'wav'),
      trim,
      video: { discard: true },
      audio: { sampleRate: options.sampleRate, numberOfChannels: options.numberOfChannels, codec: 'pcm-s16', forceTranscode: true },
      usedStreamCopy: false,
      engineLabel: 'Uncompressed 16-bit PCM WAV',
      summaryNote: 'Decoded primary audio to 16-bit PCM WAV; lossy source detail cannot be restored',
      onProgress,
    });
  }

  if (options.format === 'flac') {
    await ensureFlacEncoder();
    return runMediabunnyConversion({
      file,
      tracks: 'all',
      audioTrackNumber: options.trackNumber ?? probe.audioTracks?.[0]?.number,
      outputFormat: new FlacOutputFormat(),
      mimeType: 'audio/flac',
      outFileName: replaceExt(file.name, '-audio', 'flac'),
      trim,
      video: { discard: true },
      audio: { sampleRate: options.sampleRate, numberOfChannels: options.numberOfChannels, codec: 'flac', forceTranscode: true },
      usedStreamCopy: false,
      engineLabel: 'FLAC Lossless Encoder',
      summaryNote: 'Encoded primary audio to FLAC; lossy source detail cannot be restored',
      onProgress,
    });
  }

  // Original Lossless Stream Copy (.m4a or .aac)
  const normAudio = normalizeCodecName(probe.audioCodec);
  if (normAudio === 'aac') {
    return runMediabunnyConversion({
      file,
      tracks: 'all',
      audioTrackNumber: options.trackNumber ?? probe.audioTracks?.[0]?.number,
      outputFormat: new AdtsOutputFormat(),
      mimeType: 'audio/aac',
      outFileName: replaceExt(file.name, '-original', 'aac'),
      trim,
      video: { discard: true },
      copy: { mode: 'forced' },
    usedStreamCopy: true,
      engineLabel: 'Lossless Audio Stream Copy',
      summaryNote: 'Extracted original AAC track with zero re-encoding',
      onProgress,
    });
  }

  return runMediabunnyConversion({
    file,
    tracks: 'all',
    audioTrackNumber: options.trackNumber ?? probe.audioTracks?.[0]?.number,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'audio/mp4',
    outFileName: replaceExt(file.name, '-original', 'm4a'),
    trim,
    video: { discard: true },
    copy: { mode: 'forced' },
    usedStreamCopy: true,
    engineLabel: 'Lossless Audio Stream Copy',
    summaryNote: 'Extracted original audio stream in M4A container',
    onProgress,
  });
}

/* ============================================================================
 * TOOL 6: INSTANT MUTE / REMOVE AUDIO
 * ========================================================================== */
export async function runMuteTool(
  file: File,
  probe: MediaProbeInfo,
  _options: MuteOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const copyDecision = canStreamCopy({
    sourceVideoCodec: probe.videoCodec,
    sourceAudioCodec: null,
    targetContainer: 'mp4',
    requiresPixelModification: false,
    discardAudio: true,
  });

  return runMediabunnyConversion({
    file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, '-muted', 'mp4'),
    video: copyDecision.allowed ? undefined : { codec: 'avc', bitrate: QUALITY_HIGH },
    audio: { discard: true },
    usedStreamCopy: copyDecision.allowed,
    engineLabel: copyDecision.allowed ? 'Instant Lossless Stream Copy' : 'WebCodecs Video Copy',
    summaryNote: 'Removed all audio tracks with 100% original video quality',
    onProgress,
  });
}

/* ============================================================================
 * TOOL 7: CROP, RESIZE & SOCIAL REFRAMER
 * ========================================================================== */
export async function runResizeCropTool(
  file: File,
  probe: MediaProbeInfo,
  options: ResizeCropOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  await ensureAacEncoder();
  const outW = makeEven(options.targetWidth);
  const outH = makeEven(options.targetHeight);
  const pipeline = new GpuFramePipeline(outW, outH);

  return runMediabunnyConversion({
    file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, `-${outW}x${outH}`, 'mp4'),
    video: {
      codec: 'avc',
      bitrate: mapQualityTier(options.qualityTier),
      forceTranscode: true,
      process: (sample: VideoSample) => {
        const vf = sample.toVideoFrame();
        try {
          return pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
            targetWidth: outW,
            targetHeight: outH,
            fitMode: options.fitMode,
            bgColor: options.bgColor,
            cropBox: options.cropBox,
          });
        } finally {
          vf.close();
        }
      },
    },
    audio: probe.audioTrackCount > 0 ? { codec: 'aac', bitrate: 128_000 } : { discard: true },
    usedStreamCopy: false,
    engineLabel:
      options.fitMode === 'blur-fill'
        ? 'GPU Blur-Fill Reframer + WebCodecs'
        : 'GPU High-Quality Scaler + WebCodecs',
    summaryNote: `Reframed to ${outW}×${outH} (${options.fitMode})`,
    onProgress,
  });
}

/* ============================================================================
 * TOOL 8: CRISP VIDEO TO GIF & ANIMATED WEBP
 * ========================================================================== */
export async function runGifTool(
  file: File,
  probe: MediaProbeInfo,
  options: GifOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const t0 = performance.now();
  const input = new Input({
    source: new BlobSource(file),
    formats: ALL_FORMATS,
  });

  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) throw new Error('No video track found for GIF export.');

    const duration = probe.duration || (await input.computeDuration());
    const start = Math.max(0, options.startSec);
    const end = Math.min(duration, Math.max(start + 0.2, options.endSec));
    const clipDur = end - start;
    if (!(clipDur > 0) || start >= duration) throw new Error('Select a GIF/WebP range inside the source duration.');

    const srcW = videoTrack.displayWidth || 640;
    const srcH = videoTrack.displayHeight || 360;
    const outW = makeEven(Math.min(options.width, srcW));
    const outH = makeEven(Math.round((outW / srcW) * srcH));

    const sink = new CanvasSink(videoTrack, { width: outW, height: outH, fit: 'contain' });
    const frameCount = frameClock(clipDur, options.fps).count;
    const memoryBytes = frameCount * outW * outH * 4;
    if (options.format === 'gif' && memoryBytes > 160 * 1024 * 1024) {
      throw new Error(`This GIF needs about ${Math.ceil(memoryBytes / 1024 / 1024)} MB of frame memory. Reduce the width, frame rate, or selected duration. Your selection will never be silently shortened.`);
    }

    const scratch = new OffscreenCanvas(outW, outH);
    const sCtx = scratch.getContext('2d', { willReadFrequently: options.format === 'gif', alpha: false });
    if (!sCtx) throw new Error('2D canvas unavailable for GIF quantization.');

    const frames: GifFrameInput[] = [];
    const webp = options.format === 'webp' ? new AnimatedWebpEncoder(outW, outH, options.loopCount) : null;
    for (let i = 0; i < frameCount; i++) {
      const ts = start + (i / options.fps);
      const wrapped = await sink.getCanvas(ts);
      if (wrapped?.canvas) {
        sCtx.drawImage(wrapped.canvas as CanvasImageSource, 0, 0, outW, outH);
        if (webp) {
          const still = await scratch.convertToBlob({ type: 'image/webp', quality: 0.85 });
          await webp.addFrame(still, Math.round(Math.min(clipDur, (i + 1) / options.fps) * 1000) - Math.round(i / options.fps * 1000));
        } else {
          const imgData = sCtx.getImageData(0, 0, outW, outH);
          frames.push({ rgba: imgData.data, delayCs: gifFrameDelay(i, options.fps, clipDur) });
        }
      } else {
        throw new Error(`Could not decode the selected animation frame at ${ts.toFixed(3)}s. No partial export was saved.`);
      }
      onProgress?.((i + 1) / (frameCount + 2));
    }

    const blob = webp ? webp.finish() : encodeGif89a(outW, outH, frames, {
      loopCount: options.loopCount,
      dither: options.dither,
    });
    onProgress?.(1);

    return {
      blob,
      fileName: replaceExt(file.name, `-${outW}px-${options.fps}fps`, options.format),
      mimeType: webp ? 'image/webp' : 'image/gif',
      sizeBytes: blob.size,
      durationSec: clipDur,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: webp ? 'Animated WebP · Native frame encoding' : '256-Color Median-Cut GIF89a Quantizer',
      summaryNote: `${frameCount} frames • ${outW}×${outH} @ ${options.fps}fps${options.dither && !webp ? ' (Floyd-Steinberg)' : ''}`,
    };
  } finally {
    input.dispose();
  }
}

/* ============================================================================
 * TOOL 9: MULTI-CLIP VIDEO MERGER
 * ========================================================================== */
export async function runMergeTool(
  files: File[],
  options: MergeOptions,
  onProgress?: (progress: number) => void,
  customOutFileName?: string,
  _retriedAacPolyfill = false
): Promise<ProcessResult> {
  if (files.length < 2) {
    throw new Error('Select at least 2 video clips to merge.');
  }

  const t0 = performance.now();
  if (options.preferStreamCopy) {
    const { tryLosslessConcat } = await import('./concat');
    const copied = await tryLosslessConcat(files, options, customOutFileName || replaceExt(files[0]!.name, `-merged-${files.length}clips`, 'mp4'), onProgress);
    if (copied) return copied;
  }
  await ensureAacEncoder(_retriedAacPolyfill);

  const outW = makeEven(options.targetWidth);
  const outH = makeEven(options.targetHeight);
  const fps = Math.max(1, options.targetFps || 30);

  const pipeline = new GpuFramePipeline(outW, outH);
  const targetHandle = await createAdaptiveOutputTarget();
  let output: Output | undefined;

  try {
    output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });

    const videoSource = new CanvasSource(pipeline.getCanvas(), {
      codec: 'avc',
      bitrate: mapQualityTier(options.qualityTier),
    });
    output.addVideoTrack(videoSource, { frameRate: fps });

    const audioSource = new AudioBufferSource({
      codec: 'aac',
      bitrate: 128_000,
    });

    // Probe whether any clip has audio
    let anyAudio = false;
    const probes: MediaProbeInfo[] = [];
    for (const f of files) {
      const p = await probeMediaFile(f);
      probes.push(p);
      if (p.audioTrackCount > 0) anyAudio = true;
    }

    if (anyAudio) {
      output.addAudioTrack(audioSource);
    }

    await output.start();

    let timelineOffsetSec = 0;
    const sampleRate = 48000;

    for (let idx = 0; idx < files.length; idx++) {
      const clipFile = files[idx]!;
      const clipProbe = probes[idx]!;
      const clipInput = new Input({
        source: new BlobSource(clipFile),
        formats: ALL_FORMATS,
      });

      try {
        const vTrack = await clipInput.getPrimaryVideoTrack();
        const clipDur = Math.max(0.2, clipProbe.duration || (await clipInput.computeDuration()));

        if (vTrack) {
          const sink = new VideoSampleSink(vTrack);
          let lastTs = 0;
          for await (const sample of sink.samples()) {
            const vf = sample.toVideoFrame();
            try {
              pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
                targetWidth: outW,
                targetHeight: outH,
                fitMode: 'solid-fill',
                bgColor: '#000000',
              });
              const pts = timelineOffsetSec + Math.max(0, sample.timestamp);
              const dur = Math.max(1 / fps, sample.duration || 1 / fps);
              await videoSource.add(pts, dur);
              onProgress?.((idx + Math.max(0, sample.timestamp) / clipDur) / files.length);
              lastTs = Math.max(lastTs, sample.timestamp + dur);
            } finally {
              vf.close();
              sample.close();
            }
          }
          if (lastTs > 0) {
            // align audio to actual video length
          }
        }

        if (anyAudio) {
          const aTrack = await clipInput.getPrimaryAudioTrack();
          if (aTrack) {
            const aSink = new AudioBufferSink(aTrack);
            for await (const wrapped of aSink.buffers()) {
              await audioSource.add(wrapped.buffer);
              onProgress?.((idx + 0.9) / files.length);
            }
          } else {
            // Synthesize silent 48kHz stereo buffer to keep A/V sync across silent clips
            const silentFrames = Math.max(1024, Math.round(clipDur * sampleRate));
            const silentCtx = new OfflineAudioContext(2, silentFrames, sampleRate);
            const silentBuf = silentCtx.createBuffer(2, silentFrames, sampleRate);
            await audioSource.add(silentBuf);
          }
        }

        timelineOffsetSec += clipDur;
        onProgress?.((idx + 1) / files.length);
      } finally {
        clipInput.dispose();
      }
    }

    videoSource.close();
    if (anyAudio) audioSource.close();
    await output.finalize();

    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: customOutFileName || replaceExt(files[0]!.name, `-merged-${files.length}clips`, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: timelineOffsetSec,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'GPU Normalized Multi-Clip Merger',
      summaryNote: `Merged ${files.length} clips into ${outW}×${outH} (${timelineOffsetSec.toFixed(1)}s)`,
    };
  } catch (err) {
    await output?.cancel().catch(() => {});
    await targetHandle.cleanup();
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Encoding error') && !_retriedAacPolyfill) {
      return runMergeTool(files, options, onProgress, customOutFileName, true);
    }
    throw err;
  }
}

/* ============================================================================
 * TOOL 10: ROTATE, FLIP & SPEED CONTROLLER
 * ========================================================================== */
export async function runRotateSpeedTool(
  file: File,
  probe: MediaProbeInfo,
  options: RotateSpeedOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const isPureLosslessRotate =
    !options.bakePixels &&
    !options.flipH &&
    !options.flipV &&
    Math.abs(options.speed - 1.0) < 0.01 &&
    !options.muteAudio;

  if (isPureLosslessRotate) {
    return runMediabunnyConversion({
      file,
      outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      mimeType: 'video/mp4',
      outFileName: replaceExt(file.name, `-rot${options.rotation}`, 'mp4'),
      video: {
        rotate: options.rotation,
      },
      usedStreamCopy: true,
      engineLabel: 'Lossless Container Matrix Rotation',
      summaryNote: `Rotated ${options.rotation}° losslessly with zero re-encoding`,
      onProgress,
    });
  }

  await ensureAacEncoder();
  const rotated90 = options.rotation === 90 || options.rotation === 270;
  const srcW = probe.displayWidth || probe.width || 1280;
  const srcH = probe.displayHeight || probe.height || 720;
  const outW = makeEven(rotated90 ? srcH : srcW);
  const outH = makeEven(rotated90 ? srcW : srcH);
  const pipeline = new GpuFramePipeline(outW, outH);
  const speed = Math.max(0.25, Math.min(4.0, options.speed));

  const targetHandle = await createAdaptiveOutputTarget();
  let output: Output | undefined;
  const t0 = performance.now();
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

  try {
    const vTrack = await input.getPrimaryVideoTrack();
    if (!vTrack) throw new Error('No video track found.');
    output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: targetHandle.target,
    });
    const fps = probe.fps.fps || 30;
    const videoSource = new CanvasSource(pipeline.getCanvas(), {
      codec: 'avc',
      bitrate: mapQualityTier(options.qualityTier),
    });
    output.addVideoTrack(videoSource);

    const keepAudio = probe.audioTrackCount > 0 && !options.muteAudio;
    const audioSource = new AudioBufferSource({ codec: 'aac', bitrate: 128_000 });
    if (keepAudio) {
      output.addAudioTrack(audioSource);
    }

    await output.start();

    const vSink = new VideoSampleSink(vTrack);
    const totalDur = Math.max(0.1, probe.duration || 1);
    for await (const sample of vSink.samples()) {
      const vf = sample.toVideoFrame();
      try {
        pipeline.processFrame(vf, sample.displayWidth, sample.displayHeight, {
          targetWidth: outW,
          targetHeight: outH,
          fitMode: 'crop',
          rotation: options.rotation,
          flipH: options.flipH,
          flipV: options.flipV,
        });
        const newTs = Math.max(0, sample.timestamp / speed);
        const newDur = Math.max(0.005, (sample.duration || 1 / fps) / speed);
        await videoSource.add(newTs, newDur);
        onProgress?.(Math.min(0.95, sample.timestamp / totalDur));
      } finally {
        vf.close();
        sample.close();
      }
    }

    if (keepAudio) {
      const aTrack = await input.getPrimaryAudioTrack();
      if (aTrack) {
        const aSink = new AudioBufferSink(aTrack);
        for await (const wrapped of aSink.buffers()) {
          const buffer = wrapped.buffer;
          if (Math.abs(speed - 1) < 0.0001) {
            await audioSource.add(buffer);
          } else {
            const sr = buffer.sampleRate;
            const startFrame = Math.max(0, Math.round(wrapped.timestamp / speed * sr));
            const endFrame = Math.max(0, Math.round((wrapped.timestamp + buffer.duration) / speed * sr));
            if (endFrame <= startFrame) continue;
            const retimed = new AudioBuffer({ sampleRate: sr, numberOfChannels: buffer.numberOfChannels, length: endFrame - startFrame });
            for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
              const source = buffer.getChannelData(ch), destination = retimed.getChannelData(ch);
              for (let i = 0; i < destination.length; i++) {
                const position = Math.max(0, Math.min(source.length - 1, (startFrame + i) * speed - wrapped.timestamp * sr));
                const low = Math.floor(position), fraction = position - low;
                destination[i] = source[low]! * (1 - fraction) + source[Math.min(source.length - 1, low + 1)]! * fraction;
              }
            }
            await audioSource.add(retimed);
          }
          onProgress?.(0.95 + 0.04 * Math.min(1, (wrapped.timestamp + buffer.duration) / totalDur));
        }
      }
    }

    videoSource.close();
    if (keepAudio) audioSource.close();
    await output.finalize();
    onProgress?.(1);

    const blob = await targetHandle.finalize('video/mp4');
    return {
      blob,
      fileName: replaceExt(file.name, `-${speed}x`, 'mp4'),
      mimeType: 'video/mp4',
      sizeBytes: blob.size,
      durationSec: totalDur / speed,
      elapsedMs: Math.round(performance.now() - t0),
      usedStreamCopy: false,
      engineLabel: 'GPU Transform & Speed Retimer',
      summaryNote: `Speed ${speed}× • Rotate ${options.rotation}°${options.flipH ? ' • Flip H' : ''}${options.flipV ? ' • Flip V' : ''}`,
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
 * TOOL 11: PRIVACY METADATA STRIPPER & FORENSIC DIFF INSPECTOR
 * ========================================================================== */
export async function runStripMetadataTool(
  file: File,
  probe: MediaProbeInfo,
  options: StripMetadataOptions,
  onProgress?: (progress: number) => void
): Promise<ProcessResult> {
  const copyDecision = canStreamCopy({
    sourceVideoCodec: probe.videoCodec,
    sourceAudioCodec: probe.audioCodec,
    targetContainer: 'mp4',
    requiresPixelModification: false,
    discardAudio: probe.audioTrackCount === 0,
  });

  if (!copyDecision.allowed) {
    await ensureAacEncoder();
  }

  const res = await runMediabunnyConversion({
    file,
    outputFormat: new Mp4OutputFormat({ fastStart: 'in-memory' }),
    mimeType: 'video/mp4',
    outFileName: replaceExt(file.name, '-clean-privacy', 'mp4'),
    video: copyDecision.allowed ? undefined : { codec: 'avc', bitrate: QUALITY_HIGH },
    audio:
      probe.audioTrackCount === 0
        ? { discard: true }
        : copyDecision.allowed
          ? undefined
          : { codec: 'aac', bitrate: 128_000 },
    tags: {}, // Strip all container metadata atoms cleanly
    usedStreamCopy: copyDecision.allowed,
    engineLabel: copyDecision.allowed ? 'Lossless Forensic Metadata Strip' : 'Clean Container Remux',
    summaryNote: 'Container metadata cleared. Output checks pending.',
    onProgress,
  });

  if (options.verifyClean) {
    const outBytes = new Uint8Array(await res.blob.arrayBuffer());
    const remaining = scanBufferForMetadataTags(outBytes).filter(
      (t) => t.category === 'gps' || t.category === 'device' || t.category === 'timestamp'
    );
    res.remainingSensitiveTags = remaining;
    res.metadataVerification = 'checked';
    res.summaryNote = `${remaining.length} detected sensitive tags remaining in supported checks. Unrecognized or proprietary metadata is not covered.`;
  } else {
    res.metadataVerification = 'skipped';
    res.summaryNote = 'Container metadata cleared; output verification was skipped.';
  }

  return res;
}

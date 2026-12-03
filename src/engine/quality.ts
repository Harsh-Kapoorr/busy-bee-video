import { targetSizeBytes } from './media-plans';
import type {
  CompressionPlan,
  ContainerFormat,
  FractionalFps,
  QualityTier,
  VideoCodecId,
} from './types';

const STANDARD_FRACTIONAL_RATES: Array<{
  approx: number;
  num: number;
  den: number;
  label: string;
}> = [
  { approx: 23.976, num: 24000, den: 1001, label: '23.976 (24000/1001)' },
  { approx: 29.97, num: 30000, den: 1001, label: '29.97 (30000/1001)' },
  { approx: 59.94, num: 60000, den: 1001, label: '59.94 (60000/1001)' },
  { approx: 47.952, num: 48000, den: 1001, label: '47.952 (48000/1001)' },
  { approx: 119.88, num: 120000, den: 1001, label: '119.88 (120000/1001)' },
];

export function parseFractionalFps(rawFps: number): FractionalFps {
  if (!Number.isFinite(rawFps) || rawFps <= 0) {
    return { fps: 30, numerator: 30, denominator: 1, label: '30', isFractional: false };
  }

  // Exact integer footage must not be mistaken for its nearby NTSC rate (30 vs 29.97).
  const integerRate = Math.round(rawFps);
  if (Math.abs(rawFps - integerRate) < 0.005 && integerRate > 0) {
    return { fps: integerRate, numerator: integerRate, denominator: 1, label: String(integerRate), isFractional: false };
  }
  for (const rate of STANDARD_FRACTIONAL_RATES) {
    if (Math.abs(rawFps - rate.approx) < 0.01) {
      return {
        fps: rate.num / rate.den,
        numerator: rate.num,
        denominator: rate.den,
        label: rate.label,
        isFractional: true,
      };
    }
  }

  const rounded = Math.round(rawFps);
  if (Math.abs(rawFps - rounded) < 0.05 && rounded > 0) {
    return {
      fps: rounded,
      numerator: rounded,
      denominator: 1,
      label: String(rounded),
      isFractional: false,
    };
  }

  const scaled = Math.round(rawFps * 1000);
  return {
    fps: rawFps,
    numerator: scaled,
    denominator: 1000,
    label: rawFps.toFixed(2),
    isFractional: true,
  };
}

export function makeEven(n: number): number {
  const clamped = Math.max(2, Math.round(n));
  return clamped % 2 === 0 ? clamped : clamped - 1;
}

export function scaleDimensionsPreservingAspect(
  srcWidth: number,
  srcHeight: number,
  targetLongOrShortHeight: number
): { width: number; height: number } {
  const isPortrait = srcHeight > srcWidth;
  const srcShort = isPortrait ? srcWidth : srcHeight;
  if (srcShort <= targetLongOrShortHeight) {
    return { width: makeEven(srcWidth), height: makeEven(srcHeight) };
  }
  const ratio = targetLongOrShortHeight / srcShort;
  return {
    width: makeEven(srcWidth * ratio),
    height: makeEven(srcHeight * ratio),
  };
}

export function calculateOptimalAudioBitrate(
  totalBitrateBps: number,
  hasAudio: boolean,
  sourceAudioBitrateBps: number | null,
  preferredAudioBitrateKbps = 128
): { audioBitrateBps: number; keepOriginalAudio: boolean } {
  if (!hasAudio) {
    return { audioBitrateBps: 0, keepOriginalAudio: false };
  }

  let targetBps = preferredAudioBitrateKbps * 1000;
  if (totalBitrateBps < 450_000) {
    targetBps = Math.min(targetBps, 64_000);
  } else if (totalBitrateBps < 900_000) {
    targetBps = Math.min(targetBps, 96_000);
  } else if (totalBitrateBps < 2_000_000) {
    targetBps = Math.min(targetBps, 128_000);
  }

  // Never re-encode audio if source audio is already smaller than target
  if (sourceAudioBitrateBps && sourceAudioBitrateBps > 0 && sourceAudioBitrateBps <= targetBps) {
    return { audioBitrateBps: sourceAudioBitrateBps, keepOriginalAudio: true };
  }

  return { audioBitrateBps: targetBps, keepOriginalAudio: false };
}

const HEIGHT_LADDER = [2160, 1440, 1080, 720, 540, 480, 360];

export function computeSmartCompressionPlan(params: {
  targetMb: number;
  sizeUnit?: 'MB' | 'MiB';
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  codec: VideoCodecId;
  hasAudio: boolean;
  sourceAudioBitrateBps?: number | null;
  autoScaleBpp?: boolean;
  preferredAudioBitrateKbps?: number;
}): CompressionPlan {
  const duration = Math.max(0.25, params.durationSec);
  const targetBytes = targetSizeBytes(params.targetMb, params.sizeUnit);
  const usableBytes = Math.floor(targetBytes * 0.96); // 4% container/muxing safety margin
  const totalBitrateBps = Math.floor((usableBytes * 8) / duration);

  const { audioBitrateBps, keepOriginalAudio } = calculateOptimalAudioBitrate(
    totalBitrateBps,
    params.hasAudio,
    params.sourceAudioBitrateBps ?? null,
    params.preferredAudioBitrateKbps ?? 128
  );

  const videoBitrateBps = Math.max(150_000, totalBitrateBps - audioBitrateBps);
  const minBpp = params.codec === 'avc' ? 0.055 : 0.038;

  let outWidth = makeEven(params.width);
  let outHeight = makeEven(params.height);
  let outFps = Math.max(10, params.fps || 30);
  let bpp = videoBitrateBps / Math.max(1, outWidth * outHeight * outFps);
  let autoScaled = false;
  let scaleReason: string | null = null;

  const origShort = Math.min(outWidth, outHeight);

  if (params.autoScaleBpp !== false && bpp < minBpp) {
    for (const rung of HEIGHT_LADDER) {
      if (rung >= origShort) continue;
      const candidate = scaleDimensionsPreservingAspect(params.width, params.height, rung);
      const candidateBpp = videoBitrateBps / Math.max(1, candidate.width * candidate.height * outFps);
      outWidth = candidate.width;
      outHeight = candidate.height;
      bpp = candidateBpp;
      autoScaled = true;
      if (bpp >= minBpp) break;
    }

    // If still starved and high-FPS (>= 48fps), halve frame rate to protect sharpness
    if (bpp < minBpp && outFps >= 48) {
      outFps = Math.round((outFps / 2) * 100) / 100;
      bpp = videoBitrateBps / Math.max(1, outWidth * outHeight * outFps);
      autoScaled = true;
    }

    if (autoScaled) {
      const origLabel = origShort >= 2160 ? '4K' : `${origShort}p`;
      const newLabel = `${Math.min(outWidth, outHeight)}p`;
      scaleReason = `Auto-scaled ${origLabel} → ${newLabel}${
        outFps !== params.fps ? ` @ ${Math.round(outFps)}fps` : ''
      } so your ${params.targetMb} MB export has a higher bit budget per pixel.`;
    }
  }

  return {
    targetBytes,
    usableBytes,
    totalBitrateBps,
    videoBitrateBps,
    audioBitrateBps,
    keepOriginalAudio,
    outputWidth: outWidth,
    outputHeight: outHeight,
    outputFps: outFps,
    bpp: Number(bpp.toFixed(4)),
    autoScaled,
    scaleReason,
  };
}

export function getQualityTierBitrate(
  tier: QualityTier,
  width: number,
  height: number,
  fps: number,
  codec: VideoCodecId
): number {
  const bppByTier: Record<QualityTier, number> = {
    archive: 0.24,
    high: 0.14,
    balanced: 0.09,
    small: 0.055,
  };
  const codecFactor = codec === 'avc' ? 1.0 : codec === 'hevc' ? 0.72 : codec === 'vp9' ? 0.7 : 0.58;
  const raw = width * height * Math.max(15, fps) * bppByTier[tier] * codecFactor;
  return Math.max(250_000, Math.min(45_000_000, Math.round(raw)));
}

const CONTAINER_VIDEO_COMPAT: Record<ContainerFormat, Set<string>> = {
  mp4: new Set(['avc', 'h264', 'hevc', 'h265', 'av1', 'vp9']),
  mov: new Set(['avc', 'h264', 'hevc', 'h265']),
  mkv: new Set(['avc', 'h264', 'hevc', 'h265', 'vp9', 'vp8', 'av1']),
  webm: new Set(['vp9', 'vp8', 'av1']),
};

const CONTAINER_AUDIO_COMPAT: Record<ContainerFormat, Set<string>> = {
  mp4: new Set(['aac', 'mp3', 'opus', 'flac', 'ac3', 'eac3']),
  mov: new Set(['aac', 'mp3', 'pcm', 'pcm-s16', 'pcm-s24', 'flac', 'alac']),
  mkv: new Set(['aac', 'opus', 'vorbis', 'mp3', 'flac', 'ac3', 'eac3', 'pcm']),
  webm: new Set(['opus', 'vorbis']),
};

export function normalizeCodecName(codec: string | null | undefined): string {
  if (!codec) return '';
  const lower = codec.toLowerCase();
  if (lower.startsWith('avc') || lower.includes('h264') || lower.includes('264')) return 'avc';
  if (lower.startsWith('hvc') || lower.startsWith('hev') || lower.includes('265')) return 'hevc';
  if (lower.startsWith('vp09') || lower === 'vp9') return 'vp9';
  if (lower.startsWith('vp08') || lower === 'vp8') return 'vp8';
  if (lower.startsWith('av01') || lower === 'av1') return 'av1';
  if (lower.startsWith('mp4a') || lower.includes('aac')) return 'aac';
  if (lower.includes('opus')) return 'opus';
  if (lower.includes('mp3')) return 'mp3';
  if (lower.includes('flac')) return 'flac';
  if (lower.includes('vorbis')) return 'vorbis';
  if (lower.includes('pcm')) return 'pcm';
  return lower;
}

export function canStreamCopy(params: {
  sourceVideoCodec: string | null;
  sourceAudioCodec: string | null;
  targetContainer: ContainerFormat;
  requiresPixelModification: boolean;
  discardAudio?: boolean;
}): { allowed: boolean; reason: string } {
  if (params.requiresPixelModification) {
    return { allowed: false, reason: 'Pixel modification (resize, crop, tone-map, or bitrate target) requires re-encoding.' };
  }

  const vCodec = normalizeCodecName(params.sourceVideoCodec);
  const aCodec = normalizeCodecName(params.sourceAudioCodec);

  if (vCodec && !CONTAINER_VIDEO_COMPAT[params.targetContainer].has(vCodec)) {
    return {
      allowed: false,
      reason: `${vCodec.toUpperCase()} video is not natively supported in .${params.targetContainer.toUpperCase()} without transcoding.`,
    };
  }

  if (!params.discardAudio && aCodec && !CONTAINER_AUDIO_COMPAT[params.targetContainer].has(aCodec)) {
    return {
      allowed: false,
      reason: `${aCodec.toUpperCase()} audio must be transcoded for .${params.targetContainer.toUpperCase()}.`,
    };
  }

  return {
    allowed: true,
    reason: 'Source codecs are natively compatible — Lossless Stream Copy (100% Original Quality).',
  };
}

export function isLegacyContainerFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return (
    lower.endsWith('.avi') ||
    lower.endsWith('.wmv') ||
    lower.endsWith('.flv') ||
    lower.endsWith('.3gp') ||
    lower.endsWith('.asf')
  );
}

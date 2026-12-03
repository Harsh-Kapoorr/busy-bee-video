export type ToolId =
  | 'compress'
  | 'trim'
  | 'convert'
  | 'iphone-fix'
  | 'extract-audio'
  | 'mute'
  | 'resize-crop'
  | 'gif'
  | 'merge'
  | 'rotate-speed'
  | 'strip-metadata'
  | 'batch'
  | 'extract-frames'
  | 'volume-boost'
  | 'loop-video'
  | 'video-inspector'
  | 'reverse-video'
  | 'watermark'
  | 'color-filter'
  | 'replace-audio'
  | 'blur-video'
  | 'fade-video'
  | 'split-video'
  | 'timelapse'
  | 'letterbox'
  | 'change-fps'
  | 'image-to-video'
  | 'vignette'
  | 'frame-video'
  | 'normalize-audio';

export type ContainerFormat = 'mp4' | 'mov' | 'mkv' | 'webm';
export type VideoCodecId = 'avc' | 'hevc' | 'vp9' | 'av1';
export type AudioOutputFormat = 'copy' | 'mp3' | 'wav' | 'flac';
export type QualityTier = 'archive' | 'high' | 'balanced' | 'small';

export interface FractionalFps {
  fps: number;
  numerator: number;
  denominator: number;
  label: string;
  isFractional: boolean;
}

export interface MetadataTagEntry {
  key: string;
  value: string;
  category: 'gps' | 'device' | 'timestamp' | 'software' | 'general';
  risk: 'high' | 'medium' | 'low';
  description: string;
}

export interface MediaProbeInfo {
  fileName: string;
  fileSize: number;
  mimeType: string;
  container: string;
  duration: number;
  width: number;
  height: number;
  displayWidth: number;
  displayHeight: number;
  rotation: 0 | 90 | 180 | 270;
  fps: FractionalFps;
  videoCodec: string | null;
  audioCodec: string | null;
  audioSampleRate: number | null;
  audioChannels: number | null;
  audioTrackCount: number;
  frameRateMode?: 'constant-sampled' | 'variable-sampled' | 'unknown';
  videoCodecString?: string | null;
  audioTracks?: Array<{ number: number; name: string | null; codec: string | null; language: string; sampleRate: number; channels: number }>;
  videoBitrate: number | null;
  audioBitrate: number | null;
  hasHdr: boolean;
  colorSpace: {
    primaries?: string | null;
    transfer?: string | null;
    matrix?: string | null;
  } | null;
  isLegacyFormat: boolean;
  metadataTags: MetadataTagEntry[];
}

export interface DeviceProfile {
  hasWebCodecs: boolean;
  hasWebGpu: boolean;
  hasWebGl2: boolean;
  storageTier: 1 | 2 | 3;
  storageLabel: string;
  isMobile: boolean;
  maxInFlightFrames: number;
  maxConcurrentBatch: number;
  supportedVideoEncoders: {
    avc: boolean;
    hevc: boolean;
    vp9: boolean;
    av1: boolean;
  };
  supportedAudioEncoders: {
    aac: boolean;
    opus: boolean;
    mp3: boolean;
    flac: boolean;
  };
  hardwareAcceleration: 'hardware' | 'software' | 'unknown';
}

export interface CompressionPlan {
  targetBytes: number;
  usableBytes: number;
  totalBitrateBps: number;
  videoBitrateBps: number;
  audioBitrateBps: number;
  keepOriginalAudio: boolean;
  outputWidth: number;
  outputHeight: number;
  outputFps: number;
  bpp: number;
  autoScaled: boolean;
  scaleReason: string | null;
}

export interface CompressOptions {
  mode: 'target-mb' | 'quality';
  targetMb: number;
  sizeUnit?: 'MB' | 'MiB';
  qualityTier: QualityTier;
  codec: VideoCodecId;
  autoScaleBpp: boolean;
  muteAudio: boolean;
  audioBitrateKbps: number;
}

export interface TrimOptions {
  startSec: number;
  endSec: number;
  mode: 'lossless' | 'accurate';
  cutMode: 'keep' | 'remove-middle';
}

export interface ConvertOptions {
  targetContainer: ContainerFormat;
  videoCodec: VideoCodecId;
  qualityTier: QualityTier;
  preferStreamCopy: boolean;
}

export interface IphoneFixOptions {
  toneMapHdr: boolean;
  qualityTier: QualityTier;
  bakeRotation: boolean;
}

export interface ExtractAudioOptions {
  format: AudioOutputFormat;
  mp3BitrateKbps: 128 | 192 | 320;
  trackNumber?: number;
  sampleRate?: number;
  numberOfChannels?: number;
  startSec?: number;
  endSec?: number;
}

export interface MuteOptions {
  keepTrackIndices: number[];
}

export interface ResizeCropOptions {
  aspectPreset: 'free' | '16:9' | '9:16' | '1:1' | '4:5';
  fitMode: 'crop' | 'blur-fill' | 'solid-fill';
  bgColor: string;
  targetWidth: number;
  targetHeight: number;
  cropBox: { x: number; y: number; w: number; h: number }; // normalized 0..1
  qualityTier: QualityTier;
}

export interface GifOptions {
  format: 'gif' | 'webp';
  startSec: number;
  endSec: number;
  fps: 10 | 15 | 24 | 30;
  width: 320 | 480 | 640 | 720;
  loopCount: 0 | 1; // 0 = infinite
  dither: boolean;
}

export interface MergeOptions {
  targetWidth: number;
  targetHeight: number;
  targetFps: number;
  preferStreamCopy: boolean;
  qualityTier: QualityTier;
}

export interface RotateSpeedOptions {
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  bakePixels: boolean;
  speed: number; // 0.25 .. 4.0
  muteAudio: boolean;
  qualityTier: QualityTier;
}

export interface StripMetadataOptions {
  verifyClean: boolean;
}

export interface ExtractFramesOptions {
  mode: 'single' | 'burst' | 'sheet';
  format: 'png' | 'jpeg' | 'webp';
  timestampSec: number;
  burstCount: 4 | 8 | 12 | 20;
  imageQuality?: number;
}

export interface VolumeBoostOptions {
  gainPercent: number;
  softClip: boolean;
}

export interface LoopVideoOptions {
  loopCount: 2 | 3 | 4 | 5 | 8;
}

export interface ReverseVideoOptions {
  mode: 'reverse' | 'boomerang';
  includeAudio: boolean;
}

export interface WatermarkOptions {
  text: string;
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center';
  opacity: number;
  fontSize: number;
  pillBackground: boolean;
  logoFile?: File | null;
  logoWidthPercent?: number;
}

export type ColorFilterPreset = 'none' | 'cinematic' | 'noir' | 'vivid' | 'vintage' | 'cool';

export interface ColorFilterOptions {
  preset: ColorFilterPreset;
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface ReplaceAudioOptions {
  audioFile: File | null;
  keepOriginalAudio: boolean;
  musicVolume: number;
  originalVolume?: number;
  loopMusic?: boolean;
  fadeSec?: number;
  offsetSec?: number;
}

export interface PrivacyRegion {
  mode?: 'blur' | 'pixelate' | 'solid';
  startSec?: number;
  endSec?: number;
  keyframes?: Array<{ time: number; xPercent: number; yPercent: number; widthPercent: number; heightPercent: number }>;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  strength: number;
}

export interface BlurVideoOptions extends PrivacyRegion {
  regions?: PrivacyRegion[];
}

export interface FadeVideoOptions {
  fadeInSec: number;
  fadeOutSec: number;
  fadeAudio: boolean;
}

export interface SplitVideoOptions {
  segmentSec: number;
  mode?: 'lossless' | 'accurate';
}

export interface TimelapseOptions {
  speedMultiplier: 4 | 8 | 16 | 32;
}

export interface LetterboxOptions {
  ratio: '2.39:1' | '2.35:1' | '1.85:1';
}

export interface ChangeFpsOptions {
  targetFps: number;
}

export interface ImageToVideoOptions {
  audioFile: File | null;
  imageFile: File | null;
  durationSec: number;
}

export interface VignetteOptions {
  intensity: number;
  grain: number;
}

export interface FrameVideoOptions {
  borderPx: number;
  color: string;
  rounded: boolean;
}

export interface NormalizeAudioOptions {
  targetPeakDb: number;
  fadeEnds: boolean;
}

export interface ProcessResult {
  blob: Blob;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  elapsedMs: number;
  usedStreamCopy: boolean;
  engineLabel: string;
  summaryNote?: string;
  remainingSensitiveTags?: MetadataTagEntry[];
  metadataVerification?: 'checked' | 'skipped';
  preservedVideo?: boolean;
  verifiedTargetBytes?: number;
}

export interface PreviewSliceResult {
  originalSliceBlob: Blob;
  processedSliceBlob: Blob;
  sliceDurationSec: number;
  projectedTotalBytes: number;
  savingsPercent: number;
  elapsedMs: number;
}

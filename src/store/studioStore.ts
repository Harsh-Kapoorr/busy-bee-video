import { create } from 'zustand';
import type {
  BlurVideoOptions,
  ChangeFpsOptions,
  ColorFilterOptions,
  CompressOptions,
  ConvertOptions,
  DeviceProfile,
  ExtractAudioOptions,
  ExtractFramesOptions,
  FadeVideoOptions,
  FrameVideoOptions,
  GifOptions,
  ImageToVideoOptions,
  IphoneFixOptions,
  LetterboxOptions,
  LoopVideoOptions,
  MediaProbeInfo,
  MergeOptions,
  MuteOptions,
  NormalizeAudioOptions,
  PreviewSliceResult,
  ProcessResult,
  ReplaceAudioOptions,
  ResizeCropOptions,
  ReverseVideoOptions,
  RotateSpeedOptions,
  SplitVideoOptions,
  StripMetadataOptions,
  TimelapseOptions,
  ToolId,
  TrimOptions,
  VignetteOptions,
  VolumeBoostOptions,
  WatermarkOptions,
} from '@/engine/types';

export interface BatchItem {
  id: string;
  file: File;
  status: 'queued' | 'processing' | 'done' | 'error';
  progress: number;
  result?: ProcessResult;
  error?: string;
}

export interface ToolPresetOverride {
  tool: ToolId;
  compress?: Partial<CompressOptions>;
  trim?: Partial<TrimOptions>;
  convert?: Partial<ConvertOptions>;
  iphoneFix?: Partial<IphoneFixOptions>;
  extractAudio?: Partial<ExtractAudioOptions>;
  resizeCrop?: Partial<ResizeCropOptions>;
  gif?: Partial<GifOptions>;
  rotateSpeed?: Partial<RotateSpeedOptions>;
  stripMetadata?: Partial<StripMetadataOptions>;
}

interface StudioState {
  activeTool: ToolId;
  file: File | null;
  videoUrl: string | null;
  probe: MediaProbeInfo | null;
  isProbing: boolean;
  thumbnails: string[];
  currentTime: number;
  isPlaying: boolean;

  // Multi-file lists (Merge & Batch)
  mergeFiles: File[];
  batchItems: BatchItem[];
  batchOperation: 'compress' | 'convert' | 'mute' | 'extract-audio' | 'strip-metadata';

  // Processing state
  isProcessing: boolean;
  progress: number;
  statusMessage: string;
  error: string | null;
  result: ProcessResult | null;

  // 3-second Before/After split-screen preview
  previewSlice: PreviewSliceResult | null;
  isGeneratingPreview: boolean;

  // Hardware & UI chrome
  deviceProfile: DeviceProfile | null;
  showPrivacyDrawer: boolean;
  showShortcutsModal: boolean;
  theme: 'dark' | 'light';

  // Tool options
  compress: CompressOptions;
  trim: TrimOptions;
  convert: ConvertOptions;
  iphoneFix: IphoneFixOptions;
  extractAudio: ExtractAudioOptions;
  mute: MuteOptions;
  resizeCrop: ResizeCropOptions;
  gif: GifOptions;
  merge: MergeOptions;
  rotateSpeed: RotateSpeedOptions;
  stripMetadata: StripMetadataOptions;
  extractFrames: ExtractFramesOptions;
  volumeBoost: VolumeBoostOptions;
  loopVideo: LoopVideoOptions;
  reverseVideo: ReverseVideoOptions;
  watermark: WatermarkOptions;
  colorFilter: ColorFilterOptions;
  replaceAudio: ReplaceAudioOptions;
  blurVideo: BlurVideoOptions;
  fadeVideo: FadeVideoOptions;
  splitVideo: SplitVideoOptions;
  timelapse: TimelapseOptions;
  letterbox: LetterboxOptions;
  changeFps: ChangeFpsOptions;
  imageToVideo: ImageToVideoOptions;
  vignette: VignetteOptions;
  frameVideo: FrameVideoOptions;
  normalizeAudio: NormalizeAudioOptions;

  // Actions
  setActiveTool: (tool: ToolId) => void;
  applyPreset: (preset: ToolPresetOverride) => void;
  setLoadedMedia: (file: File, probe: MediaProbeInfo, videoUrl: string) => void;
  setProbing: (isProbing: boolean) => void;
  setThumbnails: (urls: string[]) => void;
  clearMedia: () => void;
  setCurrentTime: (t: number) => void;
  setIsPlaying: (playing: boolean) => void;

  setMergeFiles: (files: File[]) => void;
  reorderMergeFiles: (fromIdx: number, toIdx: number) => void;
  removeMergeFile: (idx: number) => void;

  setBatchItems: (items: BatchItem[]) => void;
  updateBatchItem: (id: string, patch: Partial<BatchItem>) => void;
  setBatchOperation: (op: StudioState['batchOperation']) => void;

  setProcessing: (isProcessing: boolean, statusMessage?: string) => void;
  setProgress: (progress: number) => void;
  setError: (error: string | null) => void;
  setResult: (result: ProcessResult | null) => void;

  setPreviewSlice: (slice: PreviewSliceResult | null) => void;
  setGeneratingPreview: (v: boolean) => void;

  setDeviceProfile: (profile: DeviceProfile) => void;
  setShowPrivacyDrawer: (open: boolean) => void;
  setShowShortcutsModal: (open: boolean) => void;
  toggleTheme: () => void;

  updateCompress: (patch: Partial<CompressOptions>) => void;
  updateTrim: (patch: Partial<TrimOptions>) => void;
  updateConvert: (patch: Partial<ConvertOptions>) => void;
  updateIphoneFix: (patch: Partial<IphoneFixOptions>) => void;
  updateExtractAudio: (patch: Partial<ExtractAudioOptions>) => void;
  updateMute: (patch: Partial<MuteOptions>) => void;
  updateResizeCrop: (patch: Partial<ResizeCropOptions>) => void;
  updateGif: (patch: Partial<GifOptions>) => void;
  updateMerge: (patch: Partial<MergeOptions>) => void;
  updateRotateSpeed: (patch: Partial<RotateSpeedOptions>) => void;
  updateStripMetadata: (patch: Partial<StripMetadataOptions>) => void;
  updateExtractFrames: (patch: Partial<ExtractFramesOptions>) => void;
  updateVolumeBoost: (patch: Partial<VolumeBoostOptions>) => void;
  updateLoopVideo: (patch: Partial<LoopVideoOptions>) => void;
  updateReverseVideo: (patch: Partial<ReverseVideoOptions>) => void;
  updateWatermark: (patch: Partial<WatermarkOptions>) => void;
  updateColorFilter: (patch: Partial<ColorFilterOptions>) => void;
  updateReplaceAudio: (patch: Partial<ReplaceAudioOptions>) => void;
  updateBlurVideo: (patch: Partial<BlurVideoOptions>) => void;
  updateFadeVideo: (patch: Partial<FadeVideoOptions>) => void;
  updateSplitVideo: (patch: Partial<SplitVideoOptions>) => void;
  updateTimelapse: (patch: Partial<TimelapseOptions>) => void;
  updateLetterbox: (patch: Partial<LetterboxOptions>) => void;
  updateChangeFps: (patch: Partial<ChangeFpsOptions>) => void;
  updateImageToVideo: (patch: Partial<ImageToVideoOptions>) => void;
  updateVignette: (patch: Partial<VignetteOptions>) => void;
  updateFrameVideo: (patch: Partial<FrameVideoOptions>) => void;
  updateNormalizeAudio: (patch: Partial<NormalizeAudioOptions>) => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  activeTool: 'compress',
  file: null,
  videoUrl: null,
  probe: null,
  isProbing: false,
  thumbnails: [],
  currentTime: 0,
  isPlaying: false,

  mergeFiles: [],
  batchItems: [],
  batchOperation: 'compress',

  isProcessing: false,
  progress: 0,
  statusMessage: '',
  error: null,
  result: null,

  previewSlice: null,
  isGeneratingPreview: false,

  deviceProfile: null,
  showPrivacyDrawer: false,
  showShortcutsModal: false,
  theme: 'light',

  compress: {
    mode: 'target-mb',
    targetMb: 10,
    qualityTier: 'high',
    codec: 'avc',
    autoScaleBpp: true,
    muteAudio: false,
    audioBitrateKbps: 128,
  },
  trim: {
    startSec: 0,
    endSec: 5,
    mode: 'lossless',
    cutMode: 'keep',
  },
  convert: {
    targetContainer: 'mp4',
    videoCodec: 'avc',
    qualityTier: 'high',
    preferStreamCopy: true,
  },
  iphoneFix: {
    toneMapHdr: true,
    qualityTier: 'high',
    bakeRotation: true,
  },
  extractAudio: {
    format: 'mp3',
    mp3BitrateKbps: 192,
  },
  mute: {
    keepTrackIndices: [],
  },
  resizeCrop: {
    aspectPreset: '9:16',
    fitMode: 'blur-fill',
    bgColor: '#000000',
    targetWidth: 1080,
    targetHeight: 1920,
    cropBox: { x: 0, y: 0, w: 1, h: 1 },
    qualityTier: 'high',
  },
  gif: {
    format: 'gif',
    startSec: 0,
    endSec: 4,
    fps: 15,
    width: 480,
    loopCount: 0,
    dither: true,
  },
  merge: {
    targetWidth: 1280,
    targetHeight: 720,
    targetFps: 30,
    preferStreamCopy: true,
    qualityTier: 'high',
  },
  rotateSpeed: {
    rotation: 90,
    flipH: false,
    flipV: false,
    bakePixels: false,
    speed: 1.0,
    muteAudio: false,
    qualityTier: 'high',
  },
  stripMetadata: {
    verifyClean: true,
  },
  extractFrames: {
    mode: 'single',
    format: 'png',
    timestampSec: 0,
    burstCount: 8,
  },
  volumeBoost: {
    gainPercent: 200,
    softClip: true,
  },
  loopVideo: {
    loopCount: 3,
  },
  reverseVideo: {
    mode: 'reverse',
    includeAudio: false,
  },
  watermark: {
    text: '@yourhandle',
    logoFile: null,
    logoWidthPercent: 20,
    position: 'bottom-right',
    opacity: 0.85,
    fontSize: 100,
    pillBackground: true,
  },
  colorFilter: {
    preset: 'cinematic',
    brightness: 100,
    contrast: 105,
    saturation: 110,
  },
  replaceAudio: {
    audioFile: null,
    keepOriginalAudio: false,
    musicVolume: 100,
    originalVolume: 100,
    loopMusic: true,
    fadeSec: 0,
    offsetSec: 0,
  },
  blurVideo: {
    xPercent: 25,
    yPercent: 25,
    widthPercent: 40,
    heightPercent: 30,
    strength: 18,
  },
  fadeVideo: {
    fadeInSec: 1,
    fadeOutSec: 1.5,
    fadeAudio: true,
  },
  splitVideo: {
    segmentSec: 30,
    mode: 'accurate',
  },
  timelapse: {
    speedMultiplier: 8,
  },
  letterbox: {
    ratio: '2.39:1',
  },
  changeFps: {
    targetFps: 30,
  },
  imageToVideo: {
    audioFile: null,
    imageFile: null,
    durationSec: 5,
  },
  vignette: {
    intensity: 0.55,
    grain: 0,
  },
  frameVideo: {
    borderPx: 36,
    color: '#FFFFFF',
    rounded: true,
  },
  normalizeAudio: {
    targetPeakDb: -1,
    fadeEnds: true,
  },

  setActiveTool: (tool) =>
    set({
      activeTool: tool,
      error: null,
      result: null,
      previewSlice: null,
    }),

  applyPreset: (preset) =>
    set((s) => ({
      activeTool: preset.tool,
      compress: preset.compress ? { ...s.compress, ...preset.compress } : s.compress,
      trim: preset.trim ? { ...s.trim, ...preset.trim } : s.trim,
      convert: preset.convert ? { ...s.convert, ...preset.convert } : s.convert,
      iphoneFix: preset.iphoneFix ? { ...s.iphoneFix, ...preset.iphoneFix } : s.iphoneFix,
      extractAudio: preset.extractAudio ? { ...s.extractAudio, ...preset.extractAudio } : s.extractAudio,
      resizeCrop: preset.resizeCrop ? { ...s.resizeCrop, ...preset.resizeCrop } : s.resizeCrop,
      gif: preset.gif ? { ...s.gif, ...preset.gif } : s.gif,
      rotateSpeed: preset.rotateSpeed ? { ...s.rotateSpeed, ...preset.rotateSpeed } : s.rotateSpeed,
    })),

  setLoadedMedia: (file, probe, videoUrl) => {
    const prevUrl = get().videoUrl;
    if (prevUrl && prevUrl !== videoUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    const prevThumbs = get().thumbnails;
    for (const u of prevThumbs) URL.revokeObjectURL(u);

    const dur = Math.max(0.001, probe.duration || 5);
    set((s) => ({
      file,
      probe,
      videoUrl,
      isProbing: false,
      thumbnails: [],
      currentTime: 0,
      isPlaying: false,
      error: null,
      result: null,
      previewSlice: null,
      extractAudio: { ...s.extractAudio, trackNumber: undefined },
      trim: {
        ...s.trim,
        startSec: 0,
        endSec: Number(dur.toFixed(2)),
      },
      gif: {
        ...s.gif,
        startSec: 0,
        endSec: Number(Math.min(dur, 4).toFixed(2)),
      },
    }));
  },

  setProbing: (isProbing) => set({ isProbing }),
  setThumbnails: (urls) => set({ thumbnails: urls }),

  clearMedia: () => {
    const prevUrl = get().videoUrl;
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    for (const u of get().thumbnails) URL.revokeObjectURL(u);
    set({
      file: null,
      videoUrl: null,
      probe: null,
      thumbnails: [],
      currentTime: 0,
      isPlaying: false,
      result: null,
      previewSlice: null,
      error: null,
    });
  },

  setCurrentTime: (currentTime) => set({ currentTime }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  setMergeFiles: (mergeFiles) => set({ mergeFiles, result: null, error: null }),
  reorderMergeFiles: (fromIdx, toIdx) =>
    set((s) => {
      const next = [...s.mergeFiles];
      if (fromIdx < 0 || toIdx < 0 || fromIdx >= next.length || toIdx >= next.length) return s;
      const [moved] = next.splice(fromIdx, 1);
      if (moved) next.splice(toIdx, 0, moved);
      return { mergeFiles: next };
    }),
  removeMergeFile: (idx) =>
    set((s) => ({ mergeFiles: s.mergeFiles.filter((_, i) => i !== idx) })),

  setBatchItems: (batchItems) => set({ batchItems }),
  updateBatchItem: (id, patch) =>
    set((s) => ({
      batchItems: s.batchItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    })),
  setBatchOperation: (batchOperation) => set({ batchOperation }),

  setProcessing: (isProcessing, statusMessage = '') =>
    set({ isProcessing, statusMessage, progress: isProcessing ? 0 : get().progress }),
  setProgress: (progress) => set({ progress }),
  setError: (error) => set({ error, isProcessing: false }),
  setResult: (result) => set({ result, isProcessing: false, progress: 1 }),

  setPreviewSlice: (previewSlice) => set({ previewSlice, isGeneratingPreview: false }),
  setGeneratingPreview: (isGeneratingPreview) => set({ isGeneratingPreview }),

  setDeviceProfile: (deviceProfile) => set({ deviceProfile }),
  setShowPrivacyDrawer: (showPrivacyDrawer) => set({ showPrivacyDrawer }),
  setShowShortcutsModal: (showShortcutsModal) => set({ showShortcutsModal }),

  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', next);
      }
      try {
        localStorage.setItem('busybee-theme', next);
      } catch {
        // ignore
      }
      return { theme: next };
    }),

  updateCompress: (patch) => set((s) => ({ compress: { ...s.compress, ...patch } })),
  updateTrim: (patch) => set((s) => ({ trim: { ...s.trim, ...patch } })),
  updateConvert: (patch) => set((s) => ({ convert: { ...s.convert, ...patch } })),
  updateIphoneFix: (patch) => set((s) => ({ iphoneFix: { ...s.iphoneFix, ...patch } })),
  updateExtractAudio: (patch) => set((s) => ({ extractAudio: { ...s.extractAudio, ...patch } })),
  updateMute: (patch) => set((s) => ({ mute: { ...s.mute, ...patch } })),
  updateResizeCrop: (patch) => set((s) => ({ resizeCrop: { ...s.resizeCrop, ...patch } })),
  updateGif: (patch) => set((s) => ({ gif: { ...s.gif, ...patch } })),
  updateMerge: (patch) => set((s) => ({ merge: { ...s.merge, ...patch } })),
  updateRotateSpeed: (patch) => set((s) => ({ rotateSpeed: { ...s.rotateSpeed, ...patch } })),
  updateStripMetadata: (patch) => set((s) => ({ stripMetadata: { ...s.stripMetadata, ...patch } })),
  updateExtractFrames: (patch) => set((s) => ({ extractFrames: { ...s.extractFrames, ...patch } })),
  updateVolumeBoost: (patch) => set((s) => ({ volumeBoost: { ...s.volumeBoost, ...patch } })),
  updateLoopVideo: (patch) => set((s) => ({ loopVideo: { ...s.loopVideo, ...patch } })),
  updateReverseVideo: (patch) => set((s) => ({ reverseVideo: { ...s.reverseVideo, ...patch } })),
  updateWatermark: (patch) => set((s) => ({ watermark: { ...s.watermark, ...patch } })),
  updateColorFilter: (patch) => set((s) => ({ colorFilter: { ...s.colorFilter, ...patch } })),
  updateReplaceAudio: (patch) => set((s) => ({ replaceAudio: { ...s.replaceAudio, ...patch } })),
  updateBlurVideo: (patch) => set((s) => ({ blurVideo: { ...s.blurVideo, ...patch } })),
  updateFadeVideo: (patch) => set((s) => ({ fadeVideo: { ...s.fadeVideo, ...patch } })),
  updateSplitVideo: (patch) => set((s) => ({ splitVideo: { ...s.splitVideo, ...patch } })),
  updateTimelapse: (patch) => set((s) => ({ timelapse: { ...s.timelapse, ...patch } })),
  updateLetterbox: (patch) => set((s) => ({ letterbox: { ...s.letterbox, ...patch } })),
  updateChangeFps: (patch) => set((s) => ({ changeFps: { ...s.changeFps, ...patch } })),
  updateImageToVideo: (patch) => set((s) => ({ imageToVideo: { ...s.imageToVideo, ...patch } })),
  updateVignette: (patch) => set((s) => ({ vignette: { ...s.vignette, ...patch } })),
  updateFrameVideo: (patch) => set((s) => ({ frameVideo: { ...s.frameVideo, ...patch } })),
  updateNormalizeAudio: (patch) => set((s) => ({ normalizeAudio: { ...s.normalizeAudio, ...patch } })),
}));

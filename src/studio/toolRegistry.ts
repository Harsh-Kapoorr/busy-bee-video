import type { ToolId } from '@/engine/types';

export interface ToolMeta {
  id: ToolId;
  name: string;
  shortName: string;
  slug: string;
  tagline: string;
  supportsMultiFile?: boolean;
  supportsPreviewSlice?: boolean;
}

export const TOOL_REGISTRY: ToolMeta[] = [
  {
    id: 'compress',
    name: 'Smart Compressor',
    shortName: 'Compress',
    slug: '/compress-video',
    tagline: 'Shrink videos to exact MB targets (Discord, WhatsApp, Email) with BPP sharpness protection.',
    supportsPreviewSlice: true,
  },
  {
    id: 'trim',
    name: 'Lossless Trimmer',
    shortName: 'Trim',
    slug: '/trim-video',
    tagline: 'Instant keyframe-aligned stream-copy cuts in <1s or frame-accurate trims & cut-middle.',
  },
  {
    id: 'convert',
    name: 'Format Converter',
    shortName: 'Convert',
    slug: '/convert-video',
    tagline: 'Instant lossless remux (MOV → MP4) or hardware-accelerated transcoding (MP4, WebM, MOV, MKV).',
  },
  {
    id: 'iphone-fix',
    name: 'iPhone HDR Fixer',
    shortName: 'iPhone HDR',
    slug: '/iphone-video-converter',
    tagline: 'Fix washed-out 10-bit Dolby Vision / HLG iPhone MOV videos into crisp universal Rec.709 MP4.',
    supportsPreviewSlice: true,
  },
  {
    id: 'extract-audio',
    name: 'Audio Extractor',
    shortName: 'Audio',
    slug: '/extract-audio',
    tagline: 'Extract lossless original audio, MP3 (128–320 kbps), uncompressed WAV, or lossless FLAC.',
  },
  {
    id: 'mute',
    name: 'Instant Mute',
    shortName: 'Mute',
    slug: '/mute-video',
    tagline: 'Strip audio tracks instantaneously via zero-reencode stream copy with 100% original video quality.',
  },
  {
    id: 'resize-crop',
    name: 'Crop & Reframe',
    shortName: 'Crop/Resize',
    slug: '/resize-crop-video',
    tagline: 'Reframe 16:9 ↔ 9:16 for Reels, TikTok & Shorts with interactive crop or GPU blur-fill background.',
  },
  {
    id: 'gif',
    name: 'Video to GIF',
    shortName: 'GIF',
    slug: '/video-to-gif',
    tagline: 'Crisp 256-color median-cut palette quantization with Floyd-Steinberg dithering.',
  },
  {
    id: 'merge',
    name: 'Clip Merger',
    shortName: 'Merge',
    slug: '/merge-videos',
    tagline: 'Combine 2–20 video clips with automatic resolution/aspect normalization and touch reordering.',
    supportsMultiFile: true,
  },
  {
    id: 'rotate-speed',
    name: 'Rotate & Speed',
    shortName: 'Rotate/Speed',
    slug: '/rotate-speed-video',
    tagline: 'Instant lossless matrix rotation, horizontal/vertical flip, and 0.25×–4× speed control.',
  },
  {
    id: 'strip-metadata',
    name: 'Privacy Stripper',
    shortName: 'Privacy',
    slug: '/strip-video-metadata',
    tagline: 'Detect and forensically strip GPS coordinates, Apple/Android device IDs, and timestamps.',
  },
  {
    id: 'batch',
    name: 'Batch Queue',
    shortName: 'Batch',
    slug: '/batch-video-tools',
    tagline: 'Process up to 25 videos sequentially with streaming zero-RAM ZIP export.',
    supportsMultiFile: true,
  },
];

export function getToolMeta(id: ToolId): ToolMeta {
  return TOOL_REGISTRY.find((t) => t.id === id) ?? TOOL_REGISTRY[0]!;
}

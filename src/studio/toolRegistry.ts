import type { ToolId } from '@/engine/types';
import type { ToolPresetOverride } from '@/store/studioStore';

export type ToolGroupId = 'optimize' | 'edit' | 'audio' | 'privacy';

export interface ToolGroupMeta {
  id: ToolGroupId;
  label: string;
  color: string;
}

export const TOOL_GROUPS: ToolGroupMeta[] = [
  { id: 'optimize', label: 'Optimize & Convert', color: '#D97706' }, // Busy Bee Honey Gold
  { id: 'edit', label: 'Cut & Transform', color: '#DC2626' },        // Editorial Vermilion
  { id: 'audio', label: 'Audio, Frames & GIF', color: '#2563EB' },   // Cobalt
  { id: 'privacy', label: 'Privacy, Inspect & Batch', color: '#059669' }, // Emerald
];

export interface ToolMeta {
  id: ToolId;
  group: ToolGroupId;
  name: string;
  shortName: string;
  slug: string;
  tagline: string;
  accent: string;
  visualChip: string;
  keywords: string[];
  supportsMultiFile?: boolean;
  supportsPreviewSlice?: boolean;
}

export const TOOL_REGISTRY: ToolMeta[] = [
  // Optimize & Convert (Honey Gold #D97706)
  {
    id: 'compress',
    group: 'optimize',
    name: 'Compress Video',
    shortName: 'Compress',
    slug: '/compress-video',
    tagline: 'Set a byte limit, compare quality, and verify the finished file stays under your target.',
    accent: '#D97706',
    visualChip: '42 MB → 9.8 MB',
    keywords: ['shrink', 'size', 'discord', 'whatsapp', 'email', 'gmail', 'mb', 'bitrate', 'smaller'],
    supportsPreviewSlice: true,
  },
  {
    id: 'convert',
    group: 'optimize',
    name: 'Convert Format',
    shortName: 'Convert',
    slug: '/convert-video',
    tagline: 'Instant lossless remux (MOV → MP4) or hardware transcoding for MP4, WebM, MOV, MKV.',
    accent: '#D97706',
    visualChip: 'MOV → MP4',
    keywords: ['remux', 'mov', 'mp4', 'mkv', 'webm', 'avi', 'wmv', 'flv', 'hevc', 'h264'],
  },
  {
    id: 'iphone-fix',
    group: 'optimize',
    name: 'iPhone HDR Fixer',
    shortName: 'iPhone HDR',
    slug: '/iphone-video-converter',
    tagline: 'Convert compatible iPhone clips to H.264 MP4 with a browser-managed color preview.',
    accent: '#D97706',
    visualChip: 'HDR → Rec.709',
    keywords: ['dolby', 'hlg', 'washed out', 'overexposed', 'ios', 'apple', 'tone map'],
    supportsPreviewSlice: true,
  },

  // Cut & Transform (Vermilion #DC2626)
  {
    id: 'trim',
    group: 'edit',
    name: 'Trim & Cut',
    shortName: 'Trim',
    slug: '/trim-video',
    tagline: 'Instant lossless stream-copy cuts in under a second, frame-accurate trim, or cut middle.',
    accent: '#DC2626',
    visualChip: '00:02 — 00:14',
    keywords: ['cut', 'clip', 'shorten', 'split', 'middle', 'start', 'end'],
  },
  {
    id: 'resize-crop',
    group: 'edit',
    name: 'Crop & Reframe',
    shortName: 'Crop / Reframe',
    slug: '/resize-crop-video',
    tagline: 'Reframe 16:9 to 9:16 for Reels, TikTok & Shorts with crop or GPU blur-fill background.',
    accent: '#DC2626',
    visualChip: '16:9 → 9:16',
    keywords: ['reels', 'tiktok', 'shorts', 'instagram', 'vertical', 'square', 'blur', 'aspect'],
  },
  {
    id: 'rotate-speed',
    group: 'edit',
    name: 'Rotate & Speed',
    shortName: 'Rotate / Speed',
    slug: '/rotate-speed-video',
    tagline: 'Lossless 90°/180° rotation, horizontal or vertical flip, and 0.25× to 4× speed control.',
    accent: '#DC2626',
    visualChip: '90° · 2.0×',
    keywords: ['flip', 'mirror', 'slow motion', 'fast', 'timelapse', 'sideways', 'orientation'],
  },
  {
    id: 'merge',
    group: 'edit',
    name: 'Merge Clips',
    shortName: 'Merge',
    slug: '/merge-videos',
    tagline: 'Combine 2 to 20 clips with reordering and automatic resolution normalization.',
    accent: '#DC2626',
    visualChip: 'A + B → MP4',
    keywords: ['join', 'combine', 'concat', 'stitch', 'append', 'multiple'],
    supportsMultiFile: true,
  },
  {
    id: 'loop-video',
    group: 'edit',
    name: 'Loop Video',
    shortName: 'Loop Video',
    slug: '/loop-video',
    tagline: 'Repeat any short clip 2× to 8× seamlessly for Reels, TikTok, and product demos.',
    accent: '#DC2626',
    visualChip: 'Loop 2×–8×',
    keywords: ['repeat', 'extend', 'reels', 'loop', 'seamless'],
  },
  {
    id: 'reverse-video',
    group: 'edit',
    name: 'Reverse & Boomerang',
    shortName: 'Reverse / Boom',
    slug: '/reverse-video',
    tagline: 'Reverse the full clip or create a forward-and-back Boomerang with bounded frame memory.',
    accent: '#DC2626',
    visualChip: '◀▶ Boomerang',
    keywords: ['reverse', 'backwards', 'rewind', 'boomerang', 'instagram', 'tiktok'],
  },
  {
    id: 'watermark',
    group: 'edit',
    name: 'Watermark & Handle',
    shortName: 'Watermark',
    slug: '/add-watermark',
    tagline: 'Add your own logo or @handle with placement, size, opacity, and reusable settings.',
    accent: '#DC2626',
    visualChip: '@Handle Stamp',
    keywords: ['watermark', 'brand', 'logo', 'stamp', 'handle', 'protect', 'copyright'],
  },
  {
    id: 'color-filter',
    group: 'edit',
    name: 'Color Grade & Filters',
    shortName: 'Color Grade',
    slug: '/color-filter',
    tagline: 'Brighten dark clips or apply Cinematic, Noir, Vivid, Vintage, and Cool looks.',
    accent: '#DC2626',
    visualChip: 'LUT · Filter',
    keywords: ['color', 'filter', 'lut', 'grade', 'noir', 'bw', 'vintage', 'cinematic', 'brightness'],
  },
  {
    id: 'fade-video',
    group: 'edit',
    name: 'Fade In & Out',
    shortName: 'Fade In/Out',
    slug: '/fade-video',
    tagline: 'Add smooth black fade in and fade out transitions to video and audio.',
    accent: '#DC2626',
    visualChip: 'Smooth Fade',
    keywords: ['fade', 'intro', 'outro', 'transition', 'black', 'smooth'],
  },
  {
    id: 'split-video',
    group: 'edit',
    name: 'Split into Parts',
    shortName: 'Split Video',
    slug: '/split-video',
    tagline: 'Split the entire clip at custom intervals, with exact-cut or fast modes and a ZIP manifest.',
    accent: '#DC2626',
    visualChip: '15s · 30s · 60s',
    keywords: ['split', 'whatsapp status', 'stories', 'chunks', 'parts', 'slice'],
  },
  {
    id: 'timelapse',
    group: 'edit',
    name: 'Video to Timelapse',
    shortName: 'Timelapse',
    slug: '/timelapse-video',
    tagline: 'Turn long recordings into smooth 4x, 8x, 16x, or 32x timelapses.',
    accent: '#DC2626',
    visualChip: '4× to 32×',
    keywords: ['timelapse', 'hyperlapse', 'fast', 'speed', '32x', '16x'],
  },
  {
    id: 'letterbox',
    group: 'edit',
    name: 'Cinematic Bars',
    shortName: 'Cinema Bars',
    slug: '/letterbox-video',
    tagline: 'Add widescreen movie letterbox bars (2.39:1 or 2.35:1) with live preview.',
    accent: '#DC2626',
    visualChip: '2.39:1 Movie',
    keywords: ['letterbox', 'cinemascope', 'bars', 'movie', 'widescreen', 'anamorphic'],
  },
  {
    id: 'vignette',
    group: 'edit',
    name: 'Cinema Vignette',
    shortName: 'Vignette',
    slug: '/vignette-video',
    tagline: 'Add soft dark cinema lens corners to draw focus right to the center.',
    accent: '#DC2626',
    visualChip: 'Lens Focus',
    keywords: ['vignette', 'film', 'cinema', 'dark corners', 'mood', 'lens'],
  },
  {
    id: 'frame-video',
    group: 'edit',
    name: 'Borders & Frame',
    shortName: 'Add Frame',
    slug: '/frame-video',
    tagline: 'Wrap any video in a clean colored border with optional rounded corners.',
    accent: '#DC2626',
    visualChip: 'Rounded Frame',
    keywords: ['border', 'frame', 'polaroid', 'padding', 'rounded', 'aesthetic'],
  },
  {
    id: 'change-fps',
    group: 'optimize',
    name: 'Change Frame Rate',
    shortName: 'Change FPS',
    slug: '/change-fps',
    tagline: 'Export constant 15–60 fps, including NTSC rates, using frame duplication and dropping.',
    accent: '#D97706',
    visualChip: '24 · 30 · 60fps',
    keywords: ['fps', 'framerate', '60fps', '24fps', 'smooth', 'cinema'],
  },
  {
    id: 'image-to-video',
    group: 'audio',
    name: 'Photo + Audio to MP4',
    shortName: 'Photo to Video',
    slug: '/image-to-video',
    tagline: 'Combine any cover photo with an MP3 or WAV song to create a ready HD video.',
    accent: '#2563EB',
    visualChip: 'IMG + MP3',
    keywords: ['photo to video', 'cover', 'podcast', 'youtube', 'audio visualizer', 'picture'],
  },
  {
    id: 'normalize-audio',
    group: 'audio',
    name: 'Auto Level Audio',
    shortName: 'Level Audio',
    slug: '/normalize-audio',
    tagline: 'Normalize the primary audio sample peak while preserving compatible video quality.',
    accent: '#2563EB',
    visualChip: 'Auto -1 dB',
    keywords: ['normalize', 'level', 'loudness', 'balance', 'audio', 'podcast'],
  },
  {
    id: 'blur-video',
    group: 'privacy',
    name: 'Blur Part of Video',
    shortName: 'Privacy Blur',
    slug: '/blur-video',
    tagline: 'Add multiple timed blur, pixelation, or opaque masks with manual movement keyframes.',
    accent: '#059669',
    visualChip: 'Hide Region',
    keywords: ['blur', 'censor', 'hide', 'face', 'plate', 'privacy', 'redact'],
  },

  // Audio, Frames & GIF (Cobalt #2563EB)
  {
    id: 'extract-audio',
    group: 'audio',
    name: 'Extract Audio',
    shortName: 'Extract Audio',
    slug: '/extract-audio',
    tagline: 'Export original lossless audio, 320 kbps MP3, uncompressed 16-bit WAV, or lossless FLAC.',
    accent: '#2563EB',
    visualChip: 'MP3 · WAV · FLAC',
    keywords: ['mp3', 'wav', 'flac', 'aac', 'sound', 'music', 'podcast', 'voice'],
  },
  {
    id: 'volume-boost',
    group: 'audio',
    name: 'Volume Booster',
    shortName: 'Volume Boost',
    slug: '/volume-booster',
    tagline: 'Boost quiet video audio up to 400% (+12 dB) with smooth anti-distortion soft limiting.',
    accent: '#2563EB',
    visualChip: '+12 dB Boost',
    keywords: ['louder', 'gain', 'amplify', 'quiet', 'audio', 'normalize', 'db'],
  },
  {
    id: 'mute',
    group: 'audio',
    name: 'Mute Video',
    shortName: 'Mute',
    slug: '/mute-video',
    tagline: 'Strip audio tracks instantaneously with zero re-encoding and 100% original video quality.',
    accent: '#2563EB',
    visualChip: '0 dB · Instant',
    keywords: ['silence', 'remove sound', 'no audio', 'strip audio', 'quiet'],
  },
  {
    id: 'replace-audio',
    group: 'audio',
    name: 'Add / Replace Music',
    shortName: 'Replace Music',
    slug: '/replace-audio',
    tagline: 'Swap any video soundtrack with your own MP3, WAV, or M4A music track in seconds.',
    accent: '#2563EB',
    visualChip: 'Video + MP3',
    keywords: ['music', 'song', 'soundtrack', 'replace audio', 'dub', 'add audio', 'mp3'],
  },
  {
    id: 'extract-frames',
    group: 'audio',
    name: 'Frame Grabber',
    shortName: 'Extract Frames',
    slug: '/extract-frames',
    tagline: 'Export full-resolution stills, a burst ZIP, or a timestamped PNG contact sheet.',
    accent: '#2563EB',
    visualChip: 'PNG · Burst ZIP',
    keywords: ['screenshot', 'thumbnail', 'still', 'frame', 'snapshot', 'png', 'jpg', 'youtube'],
  },
  {
    id: 'gif',
    group: 'audio',
    name: 'Video to GIF',
    shortName: 'Video to GIF',
    slug: '/video-to-gif',
    tagline: 'Sharp 256-color median-cut palette quantization with optional Floyd-Steinberg dithering.',
    accent: '#2563EB',
    visualChip: 'GIF89a · 256c',
    keywords: ['animated', 'loop', 'meme', 'sticker', 'dither', 'palette'],
  },

  // Privacy, Inspect & Batch (Emerald #059669)
  {
    id: 'strip-metadata',
    group: 'privacy',
    name: 'Strip Metadata',
    shortName: 'Strip Metadata',
    slug: '/strip-video-metadata',
    tagline: 'Clear container metadata and check the output for supported GPS, device, and date tags.',
    accent: '#059669',
    visualChip: 'GPS Removed',
    keywords: ['gps', 'exif', 'location', 'metadata', 'forensic', 'anonymous', 'iphone model'],
  },
  {
    id: 'video-inspector',
    group: 'privacy',
    name: 'Spec Inspector',
    shortName: 'Spec Inspector',
    slug: '/video-inspector',
    tagline: 'Inspect codec profile, fractional FPS, HDR color space, bitrate, and copy a clean spec sheet.',
    accent: '#059669',
    visualChip: 'Codec · Bitrate',
    keywords: ['probe', 'ffprobe', 'mediainfo', 'specs', 'hdr', 'fps', 'bitrate', 'info'],
  },
  {
    id: 'batch',
    group: 'privacy',
    name: 'Batch Queue',
    shortName: 'Batch Queue',
    slug: '/batch-video-tools',
    tagline: 'Process up to 25 videos locally and download everything in one streaming ZIP archive.',
    accent: '#059669',
    visualChip: '25× → .ZIP',
    keywords: ['bulk', 'zip', 'queue', 'multiple', 'folder', 'all'],
    supportsMultiFile: true,
  },
];

export interface QuickActionPreset {
  id: string;
  label: string;
  badge: string;
  accent: string;
  preset: ToolPresetOverride;
}

export const QUICK_ACTION_PRESETS: QuickActionPreset[] = [
  {
    id: 'discord-10mb',
    label: 'Discord (10 MB)',
    badge: 'Compress',
    accent: '#D97706',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 10, codec: 'avc', autoScaleBpp: true } },
  },
  {
    id: 'mov-to-mp4',
    label: 'MOV → MP4',
    badge: 'Lossless',
    accent: '#D97706',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', preferStreamCopy: true } },
  },
  {
    id: 'reels-9-16',
    label: '9:16 Reels',
    badge: 'Reframe',
    accent: '#DC2626',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    id: 'grab-thumb',
    label: 'Grab PNG Frame',
    badge: 'Thumbnail',
    accent: '#2563EB',
    preset: { tool: 'extract-frames' },
  },
  {
    id: 'boost-audio',
    label: 'Boost Audio +6dB',
    badge: 'Volume',
    accent: '#2563EB',
    preset: { tool: 'volume-boost' },
  },
  {
    id: 'strip-gps',
    label: 'Remove GPS',
    badge: 'Privacy',
    accent: '#059669',
    preset: { tool: 'strip-metadata', stripMetadata: { verifyClean: true } },
  },
  {
    id: 'to-gif',
    label: 'Video to GIF',
    badge: 'GIF89a',
    accent: '#2563EB',
    preset: { tool: 'gif', gif: { fps: 15, width: 480, dither: true } },
  },
  {
    id: 'loop-3x',
    label: 'Loop 3×',
    badge: 'Repeat',
    accent: '#DC2626',
    preset: { tool: 'loop-video' },
  },
];

export function getToolMeta(id: ToolId): ToolMeta {
  return TOOL_REGISTRY.find((t) => t.id === id) ?? TOOL_REGISTRY[0]!;
}

import type { ToolPresetOverride } from '@/store/studioStore';

export interface SeoFaq {
  q: string;
  a: string;
}

export interface SeoPageEntry {
  slug: string;
  title: string; // 30-65 chars
  description: string; // 110-160 chars
  headline: string;
  subheadline: string;
  category: 'core' | 'compress' | 'convert' | 'workflow';
  preset: ToolPresetOverride;
  highlights: string[];
  faqs: SeoFaq[];
}

interface SeedSpec {
  slug: string;
  title: string;
  description: string;
  headline: string;
  subheadline: string;
  category: SeoPageEntry['category'];
  preset: ToolPresetOverride;
  highlights?: string[];
  faqs?: SeoFaq[];
}

function buildEntry(spec: SeedSpec): SeoPageEntry {
  const defaultHighlights = [
    '100% client-side WebCodecs & WebGPU processing — zero server uploads.',
    'Lossless stream-copy fast path whenever pixels do not need modification.',
    'Works completely offline in Airplane Mode after initial page load.',
  ];
  const defaultFaqs: SeoFaq[] = [
    {
      q: `Are my videos uploaded to a server when using ${spec.headline}?`,
      a: 'No. LocalCut runs 100% inside your browser using hardware-accelerated WebCodecs and OPFS streaming. Zero bytes of your media ever leave your device, enforced by a strict Content-Security-Policy (connect-src self).',
    },
    {
      q: 'Does this tool add watermarks or require an account?',
      a: 'Never. Every export is 100% watermark-free, unlimited, and free forever with no sign-up or paywall.',
    },
    {
      q: 'Does it work on iPhone, iPad, Mac, and Windows?',
      a: 'Yes. LocalCut adapts automatically to iOS Safari, iPadOS, Android Chrome, macOS, Windows, and Linux with mobile memory guards and native Share Sheet export.',
    },
  ];

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    headline: spec.headline,
    subheadline: spec.subheadline,
    category: spec.category,
    preset: spec.preset,
    highlights: spec.highlights ?? defaultHighlights,
    faqs: spec.faqs ?? defaultFaqs,
  };
}

const SEEDS: SeedSpec[] = [
  // ==================== 12 CORE TOOL HUBS ====================
  {
    slug: 'compress-video',
    title: 'Smart Video Compressor Online — 100% Local | LocalCut',
    description: 'Compress videos to exact MB targets (Discord, WhatsApp, Email) 100% locally in your browser with BPP sharpness guards and zero uploads.',
    headline: 'Smart Video Compressor',
    subheadline: 'Hit exact MB limits (Discord, WhatsApp, Gmail) with perceptual BPP auto-scaling and 3-second split preview.',
    category: 'core',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 10, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'trim-video',
    title: 'Lossless Video Trimmer & Cutter — Instant | LocalCut',
    description: 'Trim and cut videos instantaneously in your browser with lossless keyframe stream-copy or frame-accurate cutting. Zero uploads, zero watermarks.',
    headline: 'Lossless Video Trimmer & Cutter',
    subheadline: 'Trim start/end or cut out the middle instantaneously with lossless stream-copy or frame-accurate WebCodecs.',
    category: 'core',
    preset: { tool: 'trim', trim: { mode: 'lossless', cutMode: 'keep' } },
  },
  {
    slug: 'convert-video',
    title: 'Universal Video Format Converter — Local | LocalCut',
    description: 'Convert MP4, MOV, MKV, WebM, AVI, and WMV 100% locally in your browser. Instant lossless remux when codecs match, with zero uploads.',
    headline: 'Universal Format Converter',
    subheadline: 'Auto-detects instant lossless remux (MOV → MP4 in ~1s) or transcodes via hardware WebCodecs.',
    category: 'core',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', preferStreamCopy: true } },
  },
  {
    slug: 'iphone-video-converter',
    title: 'iPhone HDR & HEVC Video Fixer — Rec.709 MP4 | LocalCut',
    description: 'Fix washed-out 10-bit Dolby Vision and HLG iPhone MOV videos into crisp universal Rec.709 H.264 MP4 100% locally in your browser.',
    headline: 'iPhone HDR & HEVC Fixer',
    subheadline: 'Tone-map washed-out 10-bit iPhone Dolby Vision / HLG .MOV files into crisp universal Rec.709 H.264 MP4.',
    category: 'core',
    preset: { tool: 'iphone-fix', iphoneFix: { toneMapHdr: true, bakeRotation: true } },
  },
  {
    slug: 'extract-audio',
    title: 'Studio Audio Extractor — MP3, WAV & FLAC | LocalCut',
    description: 'Extract lossless original audio, high-bitrate MP3, uncompressed WAV, or lossless FLAC from any video 100% locally in your browser.',
    headline: 'Studio Audio Extractor',
    subheadline: 'Pull original lossless streams in <1s, or export 320 kbps MP3, 16-bit PCM WAV, and lossless FLAC.',
    category: 'core',
    preset: { tool: 'extract-audio', extractAudio: { format: 'mp3', mp3BitrateKbps: 192 } },
  },
  {
    slug: 'mute-video',
    title: 'Instant Mute Video — Remove Audio Losslessly | LocalCut',
    description: 'Remove audio from any video instantaneously via zero-reencode stream copy. Preserves 100% original video quality with zero uploads.',
    headline: 'Instant Mute / Remove Audio',
    subheadline: 'Strip audio tracks in under a second with zero re-encoding and 100% original video quality.',
    category: 'core',
    preset: { tool: 'mute' },
  },
  {
    slug: 'resize-crop-video',
    title: 'Crop, Resize & Social Video Reframer | LocalCut',
    description: 'Reframe videos to 9:16 Reels, TikTok, Shorts, 1:1 Square, or 16:9 with interactive cropping and GPU blur-fill backgrounds locally.',
    headline: 'Crop, Resize & Social Reframer',
    subheadline: 'Convert 16:9 ↔ 9:16 with GPU Gaussian blur-fill backgrounds or crisp crop-to-fill framing.',
    category: 'core',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'video-to-gif',
    title: 'Crisp Video to GIF Maker — 256-Color Local | LocalCut',
    description: 'Convert videos into sharp, non-muddy GIFs locally in your browser using 256-color median-cut quantization and Floyd-Steinberg dithering.',
    headline: 'Crisp Video to GIF Maker',
    subheadline: '256-color median-cut palette quantization with optional Floyd-Steinberg dithering, 100% local.',
    category: 'core',
    preset: { tool: 'gif', gif: { fps: 15, width: 480, dither: true } },
  },
  {
    slug: 'merge-videos',
    title: 'Multi-Clip Video Merger — Combine Locally | LocalCut',
    description: 'Merge 2 to 20 video clips in your browser with touch-friendly reordering and automatic resolution normalization. Zero uploads, zero limits.',
    headline: 'Multi-Clip Video Merger',
    subheadline: 'Combine 2–20 clips with touch-friendly reordering and smart cross-orientation normalization.',
    category: 'core',
    preset: { tool: 'merge' },
  },
  {
    slug: 'rotate-speed-video',
    title: 'Rotate, Flip & Video Speed Controller | LocalCut',
    description: 'Rotate videos 90°/180° losslessly, flip horizontally or vertically, and change playback speed from 0.25x to 4x locally in your browser.',
    headline: 'Rotate, Flip & Speed Controller',
    subheadline: 'Lossless instant container rotation, horizontal/vertical flip, and 0.25× to 4× speed retiming.',
    category: 'core',
    preset: { tool: 'rotate-speed', rotateSpeed: { rotation: 90, speed: 1.0 } },
  },
  {
    slug: 'strip-video-metadata',
    title: 'Strip Video Metadata & Remove GPS Locally | LocalCut',
    description: 'Inspect and forensically strip GPS coordinates, iPhone/Android device IDs, and timestamps from videos losslessly in your browser.',
    headline: 'Privacy Metadata Stripper & Inspector',
    subheadline: 'Detect hidden GPS coordinates and device tags, then strip them losslessly with forensic verification.',
    category: 'core',
    preset: { tool: 'strip-metadata', stripMetadata: { verifyClean: true } },
  },
  {
    slug: 'batch-video-tools',
    title: 'Batch Video Processor & Streaming ZIP Export | LocalCut',
    description: 'Batch compress, remux, mute, extract MP3, or strip metadata from up to 25 videos locally with streaming zero-RAM ZIP download.',
    headline: 'Batch Queue Video Processor',
    subheadline: 'Process up to 25 videos sequentially on your device and download all results in a single streaming ZIP.',
    category: 'core',
    preset: { tool: 'batch' },
  },

  // ==================== 12 PLATFORM & SIZE COMPRESSOR PRESETS ====================
  {
    slug: 'compress-video-for-discord',
    title: 'Compress Video for Discord (Under 10MB) | LocalCut',
    description: 'Shrink any video under Discord’s 10 MB free upload limit locally in your browser with smart BPP resolution scaling and zero uploads.',
    headline: 'Compress Video for Discord (10 MB)',
    subheadline: 'Pre-configured for Discord’s 10 MB limit with BPP sharpness protection and 3-second split preview.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 10, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-for-whatsapp',
    title: 'Compress Video for WhatsApp (Under 16MB) | LocalCut',
    description: 'Compress videos cleanly under WhatsApp’s 16 MB sharing limit 100% locally in your browser with universal H.264 + AAC compatibility.',
    headline: 'Compress Video for WhatsApp (16 MB)',
    subheadline: 'Pre-tuned for WhatsApp 16 MB compatibility using universal H.264 video and crisp AAC audio.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 16, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-for-email',
    title: 'Compress Video for Email & Gmail (25MB) | LocalCut',
    description: 'Shrink video attachments under Gmail and Outlook’s 25 MB limit 100% locally in your browser without uploading private footage.',
    headline: 'Compress Video for Email / Gmail (25 MB)',
    subheadline: 'Fits Gmail, Outlook, and Apple Mail 25 MB attachment limits while keeping private videos on your device.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 25, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-for-slack',
    title: 'Compress Video for Slack — Fast & Local | LocalCut',
    description: 'Compress screen recordings and product demos for Slack channels locally in your browser with crisp text legibility and zero cloud uploads.',
    headline: 'Compress Video for Slack (50 MB)',
    subheadline: 'Ideal for screen recordings and team demos — zero uploads so confidential work stays on your machine.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 50, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-for-telegram',
    title: 'Compress Video for Telegram — 100% Local | LocalCut',
    description: 'Optimize videos for fast Telegram sharing locally in your browser using hardware-accelerated WebCodecs H.264 encoding with zero watermarks.',
    headline: 'Compress Video for Telegram',
    subheadline: 'Fast H.264 MP4 compression tuned for instant inline playback in Telegram chats and channels.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 20, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-for-twitter',
    title: 'Compress Video for X / Twitter — Local MP4 | LocalCut',
    description: 'Compress videos into X (Twitter)-ready H.264 MP4 files with crisp bitrates 100% locally in your browser. Zero uploads, zero sign-up.',
    headline: 'Compress Video for X / Twitter',
    subheadline: 'Universal H.264 MP4 with balanced bitrate so X doesn’t crush your video quality on upload.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'quality', qualityTier: 'high', codec: 'avc' } },
  },
  {
    slug: 'compress-video-for-instagram',
    title: 'Compress Video for Instagram Reels & Feed | LocalCut',
    description: 'Compress videos for Instagram Reels, Stories, and Feed locally in your browser with high perceptual clarity and zero cloud uploads.',
    headline: 'Compress Video for Instagram',
    subheadline: 'Crisp H.264 Rec.709 MP4 export tuned for Instagram Reels, Stories, and Feed posts.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'quality', qualityTier: 'high', codec: 'avc' } },
  },
  {
    slug: 'compress-video-under-8mb',
    title: 'Compress Video Under 8MB — Exact Target | LocalCut',
    description: 'Compress any video strictly under 8 MB locally in your browser with automatic BPP resolution protection and zero server uploads.',
    headline: 'Compress Video Under 8 MB',
    subheadline: 'Strict 8 MB target with 4% container safety margin and automatic BPP resolution protection.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 8, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-under-10mb',
    title: 'Compress Video Under 10MB — Exact Target | LocalCut',
    description: 'Compress videos strictly under 10 MB locally in your browser using hardware WebCodecs with live 3-second before/after split preview.',
    headline: 'Compress Video Under 10 MB',
    subheadline: 'Exact 10 MB target size with real-time 3-second before/after quality verification.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 10, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-under-25mb',
    title: 'Compress Video Under 25MB — Exact Target | LocalCut',
    description: 'Shrink large videos cleanly under 25 MB for email and web portals 100% locally in your browser without losing sharpness.',
    headline: 'Compress Video Under 25 MB',
    subheadline: 'Hit the 25 MB ceiling accurately using hardware-accelerated WebCodecs encoding.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 25, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-video-under-50mb',
    title: 'Compress Video Under 50MB — Exact Target | LocalCut',
    description: 'Compress HD and 4K videos under 50 MB locally in your browser with zero file-size paywalls and zero cloud upload wait times.',
    headline: 'Compress Video Under 50 MB',
    subheadline: 'High-bitrate 50 MB target ideal for long screen recordings and 1080p/4K client reviews.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'target-mb', targetMb: 50, codec: 'avc', autoScaleBpp: true } },
  },
  {
    slug: 'compress-4k-video',
    title: 'Compress 4K Video Locally — Fast GPU Tool | LocalCut',
    description: 'Compress massive 4K videos directly on your device using hardware WebCodecs and OPFS streaming without uploading gigabytes to the cloud.',
    headline: 'Compress 4K Video Locally',
    subheadline: 'Skip multi-hour cloud uploads — compress 4K footage straight on your GPU with OPFS streaming.',
    category: 'compress',
    preset: { tool: 'compress', compress: { mode: 'quality', qualityTier: 'balanced', codec: 'avc', autoScaleBpp: true } },
  },

  // ==================== 16 FORMAT CONVERTER PAIRS ====================
  {
    slug: 'mov-to-mp4',
    title: 'MOV to MP4 Converter — Instant Lossless Remux | LocalCut',
    description: 'Convert QuickTime MOV to MP4 instantaneously via lossless stream-copy in your browser. Zero re-encoding, 100% original quality, zero uploads.',
    headline: 'MOV to MP4 Converter',
    subheadline: 'Instant lossless remux converts compatible H.264/AAC .MOV files to .MP4 in ~1 second with 0% quality loss.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', preferStreamCopy: true } },
  },
  {
    slug: 'mkv-to-mp4',
    title: 'MKV to MP4 Converter — Instant Local Remux | LocalCut',
    description: 'Convert MKV to MP4 locally in your browser with automatic lossless stream-copy when codecs are compatible. Zero uploads, zero size limits.',
    headline: 'MKV to MP4 Converter',
    subheadline: 'Remuxes H.264/HEVC .MKV files to universal .MP4 instantaneously without re-encoding.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', preferStreamCopy: true } },
  },
  {
    slug: 'webm-to-mp4',
    title: 'WebM to MP4 Converter — Hardware WebCodecs | LocalCut',
    description: 'Convert WebM (VP9/Opus) videos to universal H.264 MP4 100% locally in your browser using hardware-accelerated WebCodecs.',
    headline: 'WebM to MP4 Converter',
    subheadline: 'Transcodes VP9/AV1 WebM files into universal H.264 + AAC .MP4 locally on your GPU.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', videoCodec: 'avc', preferStreamCopy: false } },
  },
  {
    slug: 'mp4-to-webm',
    title: 'MP4 to WebM Converter (VP9 + Opus) — Local | LocalCut',
    description: 'Convert MP4 videos to lightweight web-optimized VP9 + Opus WebM files 100% locally in your browser with zero server uploads.',
    headline: 'MP4 to WebM Converter',
    subheadline: 'Create compact VP9 + Opus .WebM assets for websites and documentation locally.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'webm', videoCodec: 'vp9', preferStreamCopy: false } },
  },
  {
    slug: 'mp4-to-mov',
    title: 'MP4 to MOV Converter — Instant Lossless | LocalCut',
    description: 'Convert MP4 to QuickTime MOV losslessly in your browser for Final Cut Pro, iMovie, and macOS workflows with zero uploads.',
    headline: 'MP4 to MOV Converter',
    subheadline: 'Losslessly re-wrap H.264/HEVC .MP4 files into QuickTime .MOV in under a second.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mov', preferStreamCopy: true } },
  },
  {
    slug: 'hevc-to-mp4',
    title: 'HEVC (H.265) to H.264 MP4 Converter — Local | LocalCut',
    description: 'Convert HEVC / H.265 videos to universally playable H.264 MP4 locally in your browser so videos play on Windows, Discord, and older devices.',
    headline: 'HEVC to Universal H.264 MP4',
    subheadline: 'Converts H.265/HEVC footage into universally compatible H.264 MP4 right on your device.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', videoCodec: 'avc', preferStreamCopy: false } },
  },
  {
    slug: 'h265-to-h264',
    title: 'H.265 to H.264 Converter — Fast GPU Local | LocalCut',
    description: 'Transcode H.265 (HEVC) videos to standard H.264 (AVC) MP4 100% locally in your browser using hardware WebCodecs acceleration.',
    headline: 'H.265 to H.264 Converter',
    subheadline: 'Hardware-accelerated H.265 → H.264 transcoding for maximum editing and playback compatibility.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', videoCodec: 'avc', preferStreamCopy: false } },
  },
  {
    slug: 'avi-to-mp4',
    title: 'AVI to MP4 Converter — 100% Local Browser | LocalCut',
    description: 'Convert legacy AVI video files to modern H.264 MP4 locally in your browser using our self-hosted lazy WASM decoder with zero uploads.',
    headline: 'AVI to MP4 Converter',
    subheadline: 'Converts legacy .AVI files to modern H.264 MP4 locally via self-hosted WASM fallback.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', videoCodec: 'avc', preferStreamCopy: false } },
  },
  {
    slug: 'ts-to-mp4',
    title: 'MPEG-TS (.TS) to MP4 Converter — Instant | LocalCut',
    description: 'Convert MPEG-TS (.ts) broadcast and OBS recordings to MP4 losslessly in your browser with zero re-encoding and zero uploads.',
    headline: 'TS to MP4 Converter',
    subheadline: 'Instantly remux MPEG-TS (.ts) streams into fast-start .MP4 files with zero quality loss.',
    category: 'convert',
    preset: { tool: 'convert', convert: { targetContainer: 'mp4', preferStreamCopy: true } },
  },
  {
    slug: 'mp4-to-mp3',
    title: 'MP4 to MP3 Audio Converter — 320kbps Local | LocalCut',
    description: 'Extract crisp 128, 192, or 320 kbps MP3 audio from MP4 videos 100% locally in your browser with zero uploads and zero watermarks.',
    headline: 'MP4 to MP3 Converter',
    subheadline: 'Convert any MP4 video into high-quality 128/192/320 kbps MP3 audio right in your browser.',
    category: 'convert',
    preset: { tool: 'extract-audio', extractAudio: { format: 'mp3', mp3BitrateKbps: 192 } },
  },
  {
    slug: 'mov-to-mp3',
    title: 'MOV to MP3 Converter — Local iPhone Audio | LocalCut',
    description: 'Extract clean MP3 audio from QuickTime and iPhone MOV videos 100% locally in your browser with zero file uploads.',
    headline: 'MOV to MP3 Converter',
    subheadline: 'Turn iPhone and QuickTime .MOV recordings into crisp MP3 audio locally.',
    category: 'convert',
    preset: { tool: 'extract-audio', extractAudio: { format: 'mp3', mp3BitrateKbps: 192 } },
  },
  {
    slug: 'video-to-wav',
    title: 'Video to WAV Converter — 16-bit PCM Local | LocalCut',
    description: 'Extract uncompressed 16-bit PCM WAV audio from MP4, MOV, MKV, and WebM videos locally for DAWs, podcasts, and Premiere Pro.',
    headline: 'Video to WAV Audio Extractor',
    subheadline: 'Export studio-ready uncompressed 16-bit PCM .WAV audio locally with zero cloud uploads.',
    category: 'convert',
    preset: { tool: 'extract-audio', extractAudio: { format: 'wav' } },
  },
  {
    slug: 'video-to-flac',
    title: 'Video to FLAC Converter — Lossless Audio | LocalCut',
    description: 'Extract bit-perfect lossless FLAC audio from any video file 100% locally in your browser with zero uploads or quality degradation.',
    headline: 'Video to FLAC Lossless Extractor',
    subheadline: 'Archive crisp, lossless .FLAC audio from your videos entirely inside your browser.',
    category: 'convert',
    preset: { tool: 'extract-audio', extractAudio: { format: 'flac' } },
  },
  {
    slug: 'mp4-to-gif',
    title: 'MP4 to GIF Converter — High-Quality Palette | LocalCut',
    description: 'Convert MP4 clips into sharp, smooth GIFs locally using 256-color median-cut palette quantization and Floyd-Steinberg dithering.',
    headline: 'MP4 to GIF Converter',
    subheadline: 'Crisp, non-muddy GIFs with custom 256-color palettes and exact trim selection.',
    category: 'convert',
    preset: { tool: 'gif', gif: { fps: 15, width: 480, dither: true } },
  },
  {
    slug: 'mov-to-gif',
    title: 'MOV to GIF Converter — iPhone & Mac Local | LocalCut',
    description: 'Convert QuickTime and iPhone MOV recordings into crisp looping GIFs locally in your browser with zero uploads or watermarks.',
    headline: 'MOV to GIF Converter',
    subheadline: 'Turn Mac screen recordings and iPhone .MOV clips into sharp looping GIFs locally.',
    category: 'convert',
    preset: { tool: 'gif', gif: { fps: 15, width: 480, dither: true } },
  },
  {
    slug: 'webm-to-gif',
    title: 'WebM to GIF Converter — 100% Local Browser | LocalCut',
    description: 'Convert WebM videos into crisp, universally shareable GIFs locally in your browser with customizable FPS, width, and dithering.',
    headline: 'WebM to GIF Converter',
    subheadline: 'Decode WebM locally and quantize into sharp 256-color looping GIFs.',
    category: 'convert',
    preset: { tool: 'gif', gif: { fps: 15, width: 480, dither: true } },
  },

  // ==================== 12 ASPECT, PRIVACY & WORKFLOW PAGES ====================
  {
    slug: 'vertical-video-converter',
    title: 'Vertical Video Converter (9:16 Blur Fill) | LocalCut',
    description: 'Turn horizontal videos into vertical 9:16 clips for TikTok, Reels, and Shorts using GPU blur-fill backgrounds or focal cropping locally.',
    headline: 'Vertical 9:16 Video Converter',
    subheadline: 'Reframe widescreen footage to 9:16 vertical with cinematic GPU blurred backgrounds.',
    category: 'workflow',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'convert-16-9-to-9-16',
    title: 'Convert 16:9 to 9:16 Video — Blur Fill & Crop | LocalCut',
    description: 'Convert 16:9 landscape videos to 9:16 portrait cleanly in your browser with GPU Gaussian blur-fill or center crop-to-fill.',
    headline: 'Convert 16:9 to 9:16 Video',
    subheadline: 'Instant 16:9 → 9:16 reframing with GPU blur-fill or crop-to-fill, 100% local.',
    category: 'workflow',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'crop-video-for-reels',
    title: 'Crop Video for Instagram Reels (9:16) | LocalCut',
    description: 'Crop and resize any video into sharp 9:16 Instagram Reels format locally in your browser with blur-fill or crop-to-fill presets.',
    headline: 'Crop Video for Instagram Reels',
    subheadline: 'Exact 9:16 framing with GPU Gaussian blur-fill or crisp center crop.',
    category: 'workflow',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'crop', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'crop-video-for-tiktok',
    title: 'Crop Video for TikTok (9:16) — 100% Local | LocalCut',
    description: 'Reframe landscape or square videos for TikTok 9:16 vertical viewing locally in your browser with zero watermarks and zero uploads.',
    headline: 'Crop Video for TikTok (9:16)',
    subheadline: 'Export crisp 9:16 TikTok-ready MP4s locally with blur-fill or crop-to-fill.',
    category: 'workflow',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'crop-video-for-youtube-shorts',
    title: 'Crop Video for YouTube Shorts (9:16) | LocalCut',
    description: 'Turn YouTube 16:9 highlights into vertical 9:16 YouTube Shorts locally in your browser with GPU blur-fill and crisp H.264 export.',
    headline: 'Crop Video for YouTube Shorts',
    subheadline: 'Repurpose widescreen YouTube videos into vertical 9:16 Shorts in seconds.',
    category: 'workflow',
    preset: { tool: 'resize-crop', resizeCrop: { aspectPreset: '9:16', fitMode: 'blur-fill', targetWidth: 720, targetHeight: 1280 } },
  },
  {
    slug: 'remove-gps-from-video',
    title: 'Remove GPS Location From Video — Lossless | LocalCut',
    description: 'Detect and permanently strip ISO-6709 GPS coordinates and camera device IDs from videos losslessly in your browser with forensic proof.',
    headline: 'Remove GPS Location From Video',
    subheadline: 'Inspect hidden GPS coordinates and strip them losslessly with a verified 0-tag forensic diff.',
    category: 'workflow',
    preset: { tool: 'strip-metadata', stripMetadata: { verifyClean: true } },
  },
  {
    slug: 'fix-washed-out-iphone-video',
    title: 'Fix Washed-Out iPhone HDR Video — Rec.709 | LocalCut',
    description: 'Fix dull, gray, or overexposed iPhone 10-bit HDR videos by tone-mapping cleanly to Rec.709 8-bit H.264 MP4 locally in your browser.',
    headline: 'Fix Washed-Out iPhone HDR Video',
    subheadline: 'GPU HDR-to-SDR Rec.709 tone mapping restores rich contrast and universal playback.',
    category: 'workflow',
    preset: { tool: 'iphone-fix', iphoneFix: { toneMapHdr: true, bakeRotation: true } },
  },
  {
    slug: 'cut-middle-of-video',
    title: 'Cut Out Middle of Video — Remove Segment | LocalCut',
    description: 'Remove unwanted middle sections, pauses, or mistakes from any video locally in your browser with visual timeline scrubbing.',
    headline: 'Cut Out Middle of Video',
    subheadline: 'Select the unwanted middle segment on the filmstrip timeline and splice the rest seamlessly.',
    category: 'workflow',
    preset: { tool: 'trim', trim: { cutMode: 'remove-middle', mode: 'lossless' } },
  },
  {
    slug: 'speed-up-video',
    title: 'Speed Up Video Online (1.5x, 2x, 4x) | LocalCut',
    description: 'Speed up videos up to 4x for timelapses, tutorials, and social clips 100% locally in your browser with zero uploads or watermarks.',
    headline: 'Speed Up Video (Up to 4×)',
    subheadline: 'Accelerate clips cleanly to 1.5×, 2×, or 4× right in your browser with zero uploads.',
    category: 'workflow',
    preset: { tool: 'rotate-speed', rotateSpeed: { rotation: 0, speed: 2.0, bakePixels: true } },
  },
  {
    slug: 'slow-down-video',
    title: 'Slow Down Video (0.5x & 0.25x Slow-Mo) | LocalCut',
    description: 'Create smooth 0.5x or 0.25x slow-motion videos locally in your browser without uploading your footage to any cloud server.',
    headline: 'Slow Down Video (Slow Motion)',
    subheadline: 'Retime clips to 0.5× or 0.25× slow motion locally on your device.',
    category: 'workflow',
    preset: { tool: 'rotate-speed', rotateSpeed: { rotation: 0, speed: 0.5, bakePixels: true } },
  },
  {
    slug: 'rotate-video-90-degrees',
    title: 'Rotate Video 90° Losslessly — Zero Re-Encode | LocalCut',
    description: 'Fix sideways phone videos by rotating 90°, 180°, or 270° instantaneously via lossless container matrix rotation with zero uploads.',
    headline: 'Rotate Video 90° Losslessly',
    subheadline: 'Instant container matrix rotation fixes sideways videos in <1s with 100% original quality.',
    category: 'workflow',
    preset: { tool: 'rotate-speed', rotateSpeed: { rotation: 90, bakePixels: false, speed: 1.0 } },
  },
  {
    slug: 'flip-video-horizontally',
    title: 'Flip & Mirror Video Horizontally — Local | LocalCut',
    description: 'Mirror or flip webcam and selfie videos horizontally or vertically 100% locally in your browser with zero watermarks or uploads.',
    headline: 'Flip & Mirror Video Horizontally',
    subheadline: 'Fix mirrored front-camera or webcam videos locally on your GPU.',
    category: 'workflow',
    preset: { tool: 'rotate-speed', rotateSpeed: { rotation: 0, flipH: true, bakePixels: true, speed: 1.0 } },
  },
];

export const SEO_PAGES: SeoPageEntry[] = SEEDS.map(buildEntry);

export function getSeoPageBySlug(slug: string): SeoPageEntry | undefined {
  return SEO_PAGES.find((p) => p.slug === slug);
}

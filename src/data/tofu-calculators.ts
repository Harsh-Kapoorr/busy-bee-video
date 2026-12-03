import type { SpecItem } from '@/lib/seo-types';

export type CalculatorKind =
  | 'file-size'
  | 'bitrate'
  | 'aspect-ratio'
  | 'gif-size'
  | 'timelapse'
  | 'loudness';

export interface CalculatorPageEntry {
  slug: string;
  kind: CalculatorKind;
  title: string; // 30-65 chars
  description: string; // 110-165 chars
  headline: string;
  subheadline: string;
  eyebrow: string;
  formulaSummary: string;
  quickSpecs: SpecItem[];
  ctaTitle: string;
  ctaDescription: string;
  ctaToolSlug: string;
  ctaLabel: string;
  faqs: { q: string; a: string }[];
  relatedGuideSlugs: string[];
  relatedSpecSlugs: string[];
  relatedToolSlugs: string[];
}

export const CALCULATOR_PAGES: CalculatorPageEntry[] = [
  {
    slug: 'video-file-size-calculator',
    kind: 'file-size',
    title: 'Video File Size Calculator (MB & GB) | Busy Bee',
    description: 'Estimate exact video file size in MB and GB from duration, video bitrate, and audio bitrate. Plan exports for Discord, WhatsApp, Email, and 4K storage.',
    headline: 'Video File Size Calculator',
    subheadline: 'Calculate exact output MB and GB from duration, video bitrate, and audio bitrate before exporting.',
    eyebrow: 'ToFu Calculator · Sizing',
    formulaSummary: 'File Size (MB) ≈ ((Video kbps + Audio kbps) × Duration in seconds) ÷ 8,192 × 1.03 container overhead',
    quickSpecs: [
      { label: '1080p 30fps', value: '5–8 Mbps', note: 'Typical H.264 web export' },
      { label: '720p 30fps', value: '2.5–4 Mbps', note: 'Crisp chat & email size' },
      { label: '4K 30fps', value: '20–35 Mbps', note: 'High-detail H.264/HEVC' },
      { label: 'AAC Audio', value: '128–192 kbps', note: 'Transparent stereo sound' },
    ],
    ctaTitle: 'Need your video under an exact MB limit?',
    ctaDescription: 'Drop your clip into Busy Bee Smart Compressor to hit 8 MB, 10 MB, 16 MB, or 25 MB locally with BPP sharpness guards and zero uploads.',
    ctaToolSlug: 'compress-video',
    ctaLabel: 'Open Smart Compressor',
    faqs: [
      {
        q: 'Why is my exported MP4 slightly larger than the raw bitrate formula?',
        a: 'MP4 and MOV containers add roughly 2% to 4% muxing overhead for moov atoms, timestamps, keyframe tables, and metadata headers. Our calculator includes a 3% container overhead factor so your target estimate stays realistic.',
      },
      {
        q: 'Does changing frame rate from 30fps to 60fps double the file size?',
        a: 'Only if you also double the bitrate. At the same bitrate, 60fps produces the exact same file size as 30fps, but each individual frame receives half the bits—so fast motion needs roughly 1.4× to 1.6× more bitrate at 60fps to look equally sharp.',
      },
      {
        q: 'How much storage does 1 minute of iPhone 4K 60fps video take?',
        a: 'An iPhone recording in 4K 60fps HEVC typically averages 50–65 Mbps, which works out to roughly 380–490 MB per minute. Converting or compressing to 1080p H.264 can cut that by 80% or more.',
      },
    ],
    relatedGuideSlugs: ['discord-file-too-large-without-nitro', 'compress-confidential-videos-offline'],
    relatedSpecSlugs: ['discord-video-limits', 'gmail-video-limits', 'whatsapp-video-limits'],
    relatedToolSlugs: ['compress-video', 'compress-4k-video', 'video-inspector'],
  },
  {
    slug: 'video-bitrate-calculator',
    kind: 'bitrate',
    title: 'Video Bitrate Calculator for Target MB | Busy Bee',
    description: 'Find the exact video bitrate (kbps) and best resolution (1080p, 720p, 480p) needed to fit any video length under 8 MB, 10 MB, 16 MB, or 25 MB.',
    headline: 'Target-MB Video Bitrate Calculator',
    subheadline: 'Enter your target file size and clip length to get the exact video kbps and sharpest resolution before compression.',
    eyebrow: 'ToFu Calculator · Encoding',
    formulaSummary: 'Video kbps = ((Target MB × 8,192 × 0.96 safety margin) ÷ Duration seconds) − Audio kbps',
    quickSpecs: [
      { label: 'Discord Free', value: '10 MB', note: 'Target 9.5 MB for safety' },
      { label: 'WhatsApp Media', value: '16 MB', note: 'Target 15.2 MB for safety' },
      { label: 'Gmail / Outlook', value: '25 MB', note: 'Target 24 MB for safety' },
      { label: 'BPP Sweet Spot', value: '≥ 0.08 BPP', note: 'Downscale if below 0.06' },
    ],
    ctaTitle: 'Auto-calculate bitrate & BPP resolution in one click',
    ctaDescription: 'Busy Bee Smart Compressor computes this exact bitrate budget and automatically downscales resolution when bits-per-pixel drops too low.',
    ctaToolSlug: 'compress-video-under-10mb',
    ctaLabel: 'Compress to Target MB',
    faqs: [
      {
        q: 'What is Bits Per Pixel (BPP) and why does it matter for compression?',
        a: 'Bits Per Pixel measures how many data bits each pixel receives per frame. Pushing 1080p at 400 kbps gives a tiny BPP and creates blocky macroblocking; downscaling to 720p or 480p raises BPP so the picture looks dramatically cleaner at the exact same file size.',
      },
      {
        q: 'What audio bitrate should I budget for tight 8 MB or 10 MB targets?',
        a: 'For voice or screen recordings, 64–96 kbps AAC is crisp and frees hundreds of kbps for video detail. Keep 128–192 kbps AAC when music fidelity is the priority.',
      },
      {
        q: 'Why does Busy Bee apply a 4% safety margin to target MB budgets?',
        a: 'Variable bitrate encoders and MP4 container headers can overshoot by 1%–3% on complex scenes. Reserving a 4% margin keeps your final file safely under strict platform ceilings like Discord 10 MB or Gmail 25 MB.',
      },
    ],
    relatedGuideSlugs: ['discord-file-too-large-without-nitro', 'whatsapp-video-size-fix'],
    relatedSpecSlugs: ['discord-video-limits', 'whatsapp-video-limits', 'slack-video-limits'],
    relatedToolSlugs: ['compress-video-for-discord', 'compress-video-under-10mb', 'compress-video-for-email'],
  },
  {
    slug: 'aspect-ratio-crop-calculator',
    kind: 'aspect-ratio',
    title: 'Video Aspect Ratio & Crop Calculator | Busy Bee',
    description: 'Calculate exact pixel dimensions, crop area, and safe framing when converting 16:9 landscape video to 9:16 Reels, TikTok, Shorts, 4:5, or 1:1.',
    headline: 'Aspect Ratio & Crop Calculator',
    subheadline: 'Compute exact output dimensions and see how much frame area is cropped vs. preserved with blur-fill.',
    eyebrow: 'ToFu Calculator · Framing',
    formulaSummary: 'Cropped Width = Source Height × (Target W ÷ Target H) · Keeps even pixel dimensions for H.264',
    quickSpecs: [
      { label: 'Reels / TikTok', value: '9:16', note: '1080 × 1920 px' },
      { label: 'Instagram Feed', value: '4:5', note: '1080 × 1350 px' },
      { label: 'Square Social', value: '1:1', note: '1080 × 1080 px' },
      { label: 'CinemaScope', value: '2.39:1', note: '1920 × 804 px' },
    ],
    ctaTitle: 'Reframe your video locally with Crop or GPU Blur-Fill',
    ctaDescription: 'Convert 16:9 clips to 9:16 vertical without losing side subjects using Busy Bee’s browser Reframer.',
    ctaToolSlug: 'resize-crop-video',
    ctaLabel: 'Open Video Reframer',
    faqs: [
      {
        q: 'How much of a 16:9 video gets cut off when center-cropping to 9:16?',
        a: 'Center-cropping a 16:9 widescreen video directly to 9:16 removes roughly 68.4% of the horizontal frame width. If important text, slides, or two speakers sit near the edges, use Blur-Fill instead of hard crop.',
      },
      {
        q: 'Why must video export widths and heights be even numbers?',
        a: 'Standard H.264 and HEVC 4:2:0 chroma subsampling stores color in 2×2 pixel blocks. Odd dimensions (like 1081×1920) fail hardware encoders or trigger awkward black padding.',
      },
      {
        q: 'Is 720×1280 or 1080×1920 better for Reels and TikTok?',
        a: '1080×1920 is the native standard for sharp text and product demos on Reels, TikTok, and YouTube Shorts, while 720×1280 exports faster and keeps file sizes smaller for messaging apps.',
      },
    ],
    relatedGuideSlugs: ['repurpose-16-9-youtube-to-reels-tiktok-shorts'],
    relatedSpecSlugs: ['instagram-reels-video-specs', 'tiktok-video-specs', 'youtube-shorts-specs'],
    relatedToolSlugs: ['resize-crop-video', 'convert-16-9-to-9-16', 'letterbox-video'],
  },
  {
    slug: 'gif-file-size-estimator',
    kind: 'gif-size',
    title: 'GIF File Size Estimator (FPS & Width) | Busy Bee',
    description: 'Estimate GIF file size from duration, width, and frame rate, and compare it against lightweight H.264 MP4 loops for docs, Slack, and GitHub.',
    headline: 'GIF File Size Estimator',
    subheadline: 'Dial in width, FPS, and clip length to keep GIFs under 5 MB or 10 MB before converting.',
    eyebrow: 'ToFu Calculator · Animation',
    formulaSummary: 'Estimated GIF MB scales linearly with Duration × FPS × Pixel Count (LZW efficiency varies by motion)',
    quickSpecs: [
      { label: 'UI Demos', value: '12–15 FPS', note: 'Smooth & compact' },
      { label: 'Slack / Notion', value: '480 px wide', note: 'Sweet spot under 5 MB' },
      { label: 'GitHub PR Limit', value: '10 MB', note: 'MP4 is 5–10× smaller' },
      { label: 'Palette', value: '256 Colors', note: 'Median-cut + dithering' },
    ],
    ctaTitle: 'Convert your clip into a crisp 256-color GIF locally',
    ctaDescription: 'Use custom median-cut quantization and optional Floyd-Steinberg dithering right in your browser with zero watermarks.',
    ctaToolSlug: 'video-to-gif',
    ctaLabel: 'Open Video to GIF Maker',
    faqs: [
      {
        q: 'Why are GIF files so much larger than the exact same MP4 clip?',
        a: 'GIF89a uses 1989 LZW compression without modern inter-frame motion vectors, storing near-complete 256-color frames repeatedly. A 5-second 1080p GIF can easily exceed 25 MB, whereas the same MP4 is under 2 MB.',
      },
      {
        q: 'What is the fastest way to cut a GIF file size in half without looking choppy?',
        a: 'Reducing width from 720px to 480px cuts total pixels by 55%, and dropping FPS from 24 to 12–15 cuts frame count nearly in half while keeping screen recordings and reactions smooth.',
      },
      {
        q: 'When should I turn Floyd-Steinberg dithering off?',
        a: 'Turn dithering off for flat UI screen recordings, charts, and slides with solid colors—dithering adds pixel noise that hurts LZW compression. Keep dithering on for real-world camera footage and gradients.',
      },
    ],
    relatedGuideSlugs: ['compress-confidential-videos-offline'],
    relatedSpecSlugs: ['github-video-limits', 'slack-video-limits', 'discord-video-limits'],
    relatedToolSlugs: ['video-to-gif', 'mp4-to-gif', 'mov-to-gif'],
  },
  {
    slug: 'timelapse-speed-calculator',
    kind: 'timelapse',
    title: 'Timelapse Speed & Duration Calculator | Busy Bee',
    description: 'Calculate exact timelapse speed multiplier (2x to 32x) and final clip duration from any source video length for Reels, YouTube, and tutorials.',
    headline: 'Timelapse Speed & Duration Calculator',
    subheadline: 'Convert a long recording into an exact target length by finding the ideal speed multiplier.',
    eyebrow: 'ToFu Calculator · Retiming',
    formulaSummary: 'Speed Multiplier = Original Duration ÷ Desired Output Duration',
    quickSpecs: [
      { label: 'Coding / Art', value: '8× – 16×', note: '10 min → 37–75 sec' },
      { label: 'Clouds / Drive', value: '16× – 32×', note: '30 min → 56–112 sec' },
      { label: 'Tutorial B-Roll', value: '2× – 4×', note: 'Keeps motion readable' },
      { label: 'Audio Handling', value: 'Auto-muted', note: 'Prevents chipmunk pitch' },
    ],
    ctaTitle: 'Turn your long video into a crisp timelapse locally',
    ctaDescription: 'Accelerate recordings 4×, 8×, 16×, or 32× right in your browser without waiting to upload multi-gigabyte source files.',
    ctaToolSlug: 'timelapse-video',
    ctaLabel: 'Open Timelapse Maker',
    faqs: [
      {
        q: 'What speed multiplier works best for a 10-minute drawing or coding screen recording?',
        a: '16× turns a 10-minute recording into a punchy 37.5-second Reel or Short, while 8× gives a 75-second YouTube walkthrough segment where viewers can still follow cursor movement.',
      },
      {
        q: 'Should timelapse exports keep original audio?',
        a: 'No. Speeding audio beyond 2× creates harsh pitch distortion. Mute the timelapse and drop a clean background track using Add or Replace Music.',
      },
      {
        q: 'Why does a 60fps source produce smoother timelapses than a 24fps source?',
        a: 'A 60fps source gives the encoder 2.5× more temporal samples to choose from when dropping frames at high multipliers, resulting in more even cadence.',
      },
    ],
    relatedGuideSlugs: ['repurpose-16-9-youtube-to-reels-tiktok-shorts'],
    relatedSpecSlugs: ['instagram-reels-video-specs', 'youtube-shorts-specs'],
    relatedToolSlugs: ['timelapse-video', 'speed-up-video', 'replace-audio'],
  },
  {
    slug: 'video-loudness-lufs-calculator',
    kind: 'loudness',
    title: 'Video Audio Loudness (LUFS) Reference & Gain Tool | Busy Bee',
    description: 'Check target LUFS loudness and true-peak ceilings for YouTube, TikTok, Reels, Spotify, and broadcast, and estimate needed dB gain.',
    headline: 'Video Loudness (LUFS) & Gain Calculator',
    subheadline: 'Compare your current audio level against platform loudness targets to estimate safe gain before clipping.',
    eyebrow: 'ToFu Calculator · Audio',
    formulaSummary: 'Estimated Gain (dB) = Target LUFS − Measured LUFS · Clamped to avoid exceeding Peak Ceiling',
    quickSpecs: [
      { label: 'YouTube', value: '-14 LUFS', note: '-1.0 dBTP ceiling' },
      { label: 'TikTok / Reels', value: '-14 LUFS', note: '-1.0 dBTP ceiling' },
      { label: 'Apple Podcasts', value: '-16 LUFS', note: '-1.0 dBTP ceiling' },
      { label: 'EBU R128 TV', value: '-23 LUFS', note: '-1.0 dBTP ceiling' },
    ],
    ctaTitle: 'Boost quiet videos or auto-level audio locally',
    ctaDescription: 'Raise quiet phone or screen recordings up to +12 dB with soft-clip protection, or auto-level peak volume right in your browser.',
    ctaToolSlug: 'volume-booster',
    ctaLabel: 'Open Volume Booster',
    faqs: [
      {
        q: 'What happens if I upload a video louder than -14 LUFS to YouTube?',
        a: 'YouTube automatically turns down videos louder than -14 LUFS during playback. Aiming near -14 LUFS with a -1 dB peak ceiling gives consistent punch without platform attenuation.',
      },
      {
        q: 'What is the difference between Peak Normalization and LUFS Loudness?',
        a: 'Peak normalization scales the single loudest sample to a ceiling (such as -1 dB), while integrated LUFS measures perceived loudness over the full timeline. A single loud clap can keep a peak-normalized track sounding quiet unless you apply limiting.',
      },
      {
        q: 'How much gain can I add to a quiet phone recording before it distorts?',
        a: 'Most quiet voice recordings safely tolerate +6 dB to +12 dB (200% to 400%) when paired with soft limiting. Adding more than +12 dB also amplifies background hiss.',
      },
    ],
    relatedGuideSlugs: ['compress-confidential-videos-offline'],
    relatedSpecSlugs: ['youtube-shorts-specs', 'tiktok-video-specs', 'instagram-reels-video-specs'],
    relatedToolSlugs: ['volume-booster', 'normalize-audio', 'extract-audio'],
  },
];

export function getCalculatorBySlug(slug: string): CalculatorPageEntry | undefined {
  return CALCULATOR_PAGES.find((c) => c.slug === slug);
}

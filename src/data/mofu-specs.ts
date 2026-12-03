import type { SpecItem } from '@/lib/seo-types';

export interface PlatformSpecPage {
  slug: string;
  platformName: string;
  title: string; // 30-65 chars
  description: string; // 110-165 chars
  headline: string;
  subheadline: string;
  lastVerified: string;
  specs: SpecItem[];
  recommendedSettings: string[];
  gotchas: string[];
  primaryToolSlug: string;
  primaryToolLabel: string;
  primaryToolPitch: string;
  faqs: { q: string; a: string }[];
  relatedGuideSlugs: string[];
  relatedCalcSlugs: string[];
  relatedToolSlugs: string[];
}

export const PLATFORM_SPEC_PAGES: PlatformSpecPage[] = [
  {
    slug: 'discord-video-limits',
    platformName: 'Discord',
    title: 'Discord Video Size Limit & Best Export Specs (2026)',
    description: 'Exact 2026 Discord video upload limits (10 MB Free, 50 MB Nitro Basic, 500 MB Nitro), supported H.264 MP4 codecs, and one-click local compression.',
    headline: 'Discord Video Upload Limits & Export Specs',
    subheadline: 'Exact byte caps, inline embed codecs, and bitrate sweet spots so your clips play directly in Discord chat.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Free Limit', value: '10 MB', note: 'Target 9.5 MB for safety' },
      { label: 'Nitro Basic', value: '50 MB', note: 'Paid tier' },
      { label: 'Nitro Standard', value: '500 MB', note: 'Paid tier' },
      { label: 'Best Codec', value: 'H.264 + AAC', note: 'MP4 for inline embed' },
    ],
    recommendedSettings: [
      'Container: MP4 (.mp4) with fast-start moov atom.',
      'Video Codec: H.264 (AVC) 8-bit 4:2:0 — plays inline on Windows, macOS, iOS, and Android.',
      'Resolution: 720p for 15–45s clips under 10 MB; 480p for 1–2 min clips under 10 MB.',
      'Audio: AAC-LC at 96–128 kbps stereo.',
    ],
    gotchas: [
      'HEVC (H.265) and 10-bit iPhone MOV files often fail to embed inline on Windows Discord and show as downloadable files instead.',
      'Clips right at 10.0 MB frequently bounce due to binary MiB vs. decimal MB container rounding—target 9.5 MB.',
    ],
    primaryToolSlug: 'compress-video-for-discord',
    primaryToolLabel: 'Compress for Discord (10 MB)',
    primaryToolPitch: 'Pre-set to Discord’s 10 MB limit with BPP auto-scaling and universal H.264 MP4 export.',
    faqs: [
      {
        q: 'What is the Discord free video file size limit in 2026?',
        a: 'Free Discord accounts are capped at 10 MB per upload (reduced from earlier 25 MB tests). Nitro Basic raises the cap to 50 MB, and standard Nitro raises it to 500 MB.',
      },
      {
        q: 'Why does my Discord video only show a download button instead of playing?',
        a: 'Discord requires H.264 (AVC) inside an MP4 or WebM container for universal inline playback. Videos encoded in HEVC/H.265, ProRes, or AVI display as raw file downloads.',
      },
      {
        q: 'What is the longest video I can fit under Discord’s 10 MB limit?',
        a: 'With 480p resolution and 64–96 kbps AAC audio, you can comfortably fit a 2- to 3-minute clip under 10 MB while keeping speech and motion legible.',
      },
    ],
    relatedGuideSlugs: ['discord-file-too-large-without-nitro'],
    relatedCalcSlugs: ['video-bitrate-calculator', 'video-file-size-calculator'],
    relatedToolSlugs: ['compress-video-for-discord', 'compress-video-under-10mb', 'hevc-to-mp4'],
  },
  {
    slug: 'whatsapp-video-limits',
    platformName: 'WhatsApp',
    title: 'WhatsApp Video Size Limit & Status Specs (2026)',
    description: 'Complete 2026 WhatsApp video limits: 16 MB media share, 2 GB document mode, 30s/60s Status caps, and optimal H.264 MP4 settings.',
    headline: 'WhatsApp Video Size Limit & Status Specs',
    subheadline: 'Avoid heavy mobile re-compression by matching WhatsApp’s 16 MB media cap and Status duration rules.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Media Share', value: '16 MB', note: 'Inline chat preview' },
      { label: 'Document Mode', value: '2 GB', note: 'No inline preview' },
      { label: 'Status Slide', value: '30s – 60s', note: 'Auto-splits longer clips' },
      { label: 'Best Format', value: 'MP4 (H.264)', note: 'AAC audio, 8-bit SDR' },
    ],
    recommendedSettings: [
      'Pre-compress chat clips under 15.5 MB in 720p H.264 MP4 for sharp inline playback.',
      'For full-resolution transfers to clients or family, send via Attach → Document (up to 2 GB).',
      'For WhatsApp Status, split longer stories into exact 30s or 60s segments beforehand.',
    ],
    gotchas: [
      'Sending 10-bit HDR iPhone clips through WhatsApp often results in dull colors or rejected uploads on older Android phones.',
      'Large 4K clips are aggressively downscaled by WhatsApp’s mobile encoder unless pre-compressed cleanly.',
    ],
    primaryToolSlug: 'compress-video-for-whatsapp',
    primaryToolLabel: 'Compress for WhatsApp (16 MB)',
    primaryToolPitch: 'Targets 16 MB in universal H.264 + AAC directly inside your phone or desktop browser.',
    faqs: [
      {
        q: 'Why does WhatsApp cut my video off at 16 MB?',
        a: 'Standard WhatsApp media attachments cap inline video transfers around 16 MB (or aggressively trim/re-encode larger clips) to preserve mobile bandwidth.',
      },
      {
        q: 'How can I send a 100 MB video on WhatsApp without losing quality?',
        a: 'Attach the video as a Document instead of from the Photo/Video gallery. WhatsApp allows document files up to 2 GB with zero re-encoding.',
      },
      {
        q: 'How long can a WhatsApp Status video be?',
        a: 'WhatsApp Status slides support 30 to 60 seconds per clip depending on app rollout. Use Split Video into Parts to slice longer videos cleanly.',
      },
    ],
    relatedGuideSlugs: ['whatsapp-video-size-fix'],
    relatedCalcSlugs: ['video-bitrate-calculator'],
    relatedToolSlugs: ['compress-video-for-whatsapp', 'split-video-for-whatsapp-status', 'iphone-video-converter'],
  },
  {
    slug: 'gmail-video-limits',
    platformName: 'Gmail & Email',
    title: 'Gmail & Outlook Video Attachment Size Limits (2026)',
    description: 'Exact 2026 email video attachment limits for Gmail (25 MB), Outlook (20 MB), and Apple Mail, including Base64 overhead math and local compression.',
    headline: 'Gmail, Outlook & Email Video Attachment Limits',
    subheadline: 'Account for Base64 email overhead so your video attachments land cleanly without Drive links or bounces.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Gmail Cap', value: '25 MB', note: '~18.5 MB pre-Base64' },
      { label: 'Outlook / Exchange', value: '20 MB', note: '~15 MB pre-Base64' },
      { label: 'Apple Mail', value: '20 MB', note: 'Mail Drop above 20 MB' },
      { label: 'Best Format', value: 'H.264 MP4', note: 'Plays on Windows & Mac' },
    ],
    recommendedSettings: [
      'Target 18–20 MB for reliable cross-provider delivery (Gmail → Outlook / corporate mail).',
      'Use 720p H.264 MP4 with 96–128 kbps AAC audio for crisp product demos and client approvals.',
      'Strip GPS metadata before emailing external recipients.',
    ],
    gotchas: [
      'Base64 MIME encoding increases attachment payload size by ~33%, so a 23 MB file often triggers Gmail’s Drive fallback or an Outlook bounce.',
    ],
    primaryToolSlug: 'compress-video-for-email',
    primaryToolLabel: 'Compress Video for Email',
    primaryToolPitch: 'Shrink private clips under Gmail and Outlook attachment caps locally—zero cloud uploads.',
    faqs: [
      {
        q: 'What is the maximum video size you can attach directly in Gmail?',
        a: 'Gmail caps total outgoing message size at 25 MB. Because Base64 encoding adds ~33% overhead, keep video attachments around 18–20 MB to avoid automatic Google Drive conversion.',
      },
      {
        q: 'Why did my recipient’s Outlook reject a 22 MB video I sent from Gmail?',
        a: 'Even if Gmail allows up to 25 MB, many corporate Microsoft Exchange servers reject incoming messages larger than 20 MB.',
      },
      {
        q: 'Should I zip an MP4 before emailing it?',
        a: 'No. MP4 video is already heavily compressed, so zipping saves less than 1% while forcing your recipient to unzip before watching.',
      },
    ],
    relatedGuideSlugs: ['send-video-by-email-gmail-outlook-25mb', 'compress-confidential-videos-offline'],
    relatedCalcSlugs: ['video-bitrate-calculator'],
    relatedToolSlugs: ['compress-video-for-email', 'compress-video-under-25mb', 'strip-video-metadata'],
  },
  {
    slug: 'slack-video-limits',
    platformName: 'Slack',
    title: 'Slack Video Upload Limits & Screen Demo Specs (2026)',
    description: 'Slack supports up to 1 GB files, but keeping screen recordings under 25–50 MB makes channels load fast. Best H.264 MP4 specs for Slack teams.',
    headline: 'Slack Video Upload Limits & Team Demo Specs',
    subheadline: 'Keep confidential bug reports, Loom alternatives, and product demos lightweight, sharp, and 100% private.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Hard File Cap', value: '1 GB', note: 'Slow inline buffering' },
      { label: 'Ideal Demo Size', value: '10–50 MB', note: 'Instant channel playback' },
      { label: 'Codec', value: 'H.264 MP4', note: 'Best desktop/mobile play' },
      { label: 'Text Clarity', value: '720p–1080p', note: '30fps for UI demos' },
    ],
    recommendedSettings: [
      'Compress macOS Retina screen recordings (often 200+ MB .MOV) into crisp 15–50 MB H.264 MP4.',
      'Use 30fps instead of 60fps for UI walkthroughs to keep text razor-sharp at lower bitrates.',
      'Blur sensitive customer emails or API keys locally before dropping into public Slack channels.',
    ],
    gotchas: [
      'macOS QuickTime screen recordings save as huge 60fps Retina .MOV files that stall Slack’s inline player.',
    ],
    primaryToolSlug: 'compress-video-for-slack',
    primaryToolLabel: 'Compress for Slack (50 MB)',
    primaryToolPitch: 'Shrink confidential team screen recordings locally with zero cloud uploads.',
    faqs: [
      {
        q: 'Why do macOS screen recordings take forever to play in Slack?',
        a: 'macOS records at native Retina resolution (often 2880×1800+) and high bitrates in .MOV. Compressing to 1080p/720p H.264 MP4 cuts size by 80–90% for instant playback.',
      },
      {
        q: 'Is it safe to compress internal company demos in Busy Bee Video?',
        a: 'Yes. Busy Bee processes files 100% locally in your browser with zero server uploads, keeping unreleased features and customer data on your machine.',
      },
      {
        q: 'Can I turn a short Slack bug demo into a looping GIF instead?',
        a: 'Yes—for 3 to 8 second UI bugs, converting to a 480px 12–15fps GIF gives instant auto-looping visibility right in the thread.',
      },
    ],
    relatedGuideSlugs: ['compress-confidential-videos-offline', 'blur-faces-and-license-plates-dashcam'],
    relatedCalcSlugs: ['video-file-size-calculator', 'gif-file-size-estimator'],
    relatedToolSlugs: ['compress-video-for-slack', 'mov-to-mp4', 'blur-video'],
  },
  {
    slug: 'instagram-reels-video-specs',
    platformName: 'Instagram Reels',
    title: 'Instagram Reels Video Size, Aspect Ratio & Specs (2026)',
    description: 'Exact 2026 Instagram Reels specs: 9:16 (1080×1920), H.264 MP4, 30fps, Rec.709 SDR, and safe zones so Instagram doesn’t degrade your upload.',
    headline: 'Instagram Reels Video Dimensions & Export Specs',
    subheadline: 'Export crisp 9:16 H.264 Rec.709 MP4s that survive Instagram’s re-encoder cleanly.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Aspect Ratio', value: '9:16', note: '1080 × 1920 px' },
      { label: 'Frame Rate', value: '30 FPS', note: '60fps often downsampled' },
      { label: 'Color Space', value: 'Rec.709 SDR', note: '8-bit avoids HDR washout' },
      { label: 'Audio', value: 'AAC 128k+', note: '-14 LUFS target' },
    ],
    recommendedSettings: [
      'Resolution: 1080×1920 (avoid uploading 4K—Instagram downscales aggressively and introduces softness).',
      'Codec: H.264 MP4 at 5–10 Mbps with AAC stereo audio.',
      'Reframing: Use GPU Blur-Fill when adapting 16:9 YouTube clips so nothing important gets cropped.',
    ],
    gotchas: [
      'Bottom 20% and right-hand 15% are covered by Instagram captions, audio ticker, and engagement icons.',
    ],
    primaryToolSlug: 'crop-video-for-reels',
    primaryToolLabel: 'Reframe for Instagram Reels',
    primaryToolPitch: 'Convert landscape or square clips into 9:16 Reels with Crop or GPU Blur-Fill locally.',
    faqs: [
      {
        q: 'Should I upload 4K or 1080p to Instagram Reels?',
        a: '1080×1920 at 30fps generally looks sharper after Instagram’s compression because Instagram’s pipeline downscales 4K uploads aggressively.',
      },
      {
        q: 'How do I convert a horizontal 16:9 video for Instagram Reels without cropping people out?',
        a: 'Use the 9:16 Blur-Fill mode in Busy Bee’s Reframer—it keeps the entire horizontal frame visible over a matching blurred vertical background.',
      },
      {
        q: 'What is the ideal Instagram Feed vertical ratio?',
        a: 'Instagram Feed posts perform best in 4:5 (1080×1350), while Reels and Stories fill the full 9:16 (1080×1920) screen.',
      },
    ],
    relatedGuideSlugs: ['repurpose-16-9-youtube-to-reels-tiktok-shorts', 'why-iphone-videos-look-washed-out'],
    relatedCalcSlugs: ['aspect-ratio-crop-calculator', 'video-loudness-lufs-calculator'],
    relatedToolSlugs: ['crop-video-for-reels', 'compress-video-for-instagram', 'convert-16-9-to-9-16'],
  },
  {
    slug: 'tiktok-video-specs',
    platformName: 'TikTok',
    title: 'TikTok Video Size, Dimensions & Export Specs (2026)',
    description: '2026 TikTok video export specs: 9:16 (1080×1920), H.264 MP4, file size limits (up to 287 MB iOS / 500 MB web), and clean local reframing.',
    headline: 'TikTok Video Dimensions, Limits & Export Specs',
    subheadline: 'Export clean 9:16 vertical MP4s ready for TikTok mobile and desktop uploads without editor watermarks.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Aspect Ratio', value: '9:16', note: '1080 × 1920 px' },
      { label: 'Web Upload Cap', value: 'Up to 10 GB', note: 'Mobile: 72–287 MB' },
      { label: 'Format', value: 'MP4 / MOV', note: 'H.264 recommended' },
      { label: 'Loudness', value: '-14 LUFS', note: 'AAC 128–192 kbps' },
    ],
    recommendedSettings: [
      'Export 1080×1920 H.264 MP4 at 30fps or 60fps.',
      'Keep key captions and graphics inside the center vertical safe zone.',
      'Loop short 3–6 second hooks cleanly if building seamless replay clips.',
    ],
    gotchas: [
      'Uploading videos carrying another editor’s watermark (like Clideo or VEED free tier) hurts organic reach and viewer trust.',
    ],
    primaryToolSlug: 'crop-video-for-tiktok',
    primaryToolLabel: 'Crop & Reframe for TikTok',
    primaryToolPitch: 'Export watermark-free 9:16 TikTok MP4s locally with Blur-Fill or Crop-to-Fill.',
    faqs: [
      {
        q: 'What is the best video format for TikTok uploads?',
        a: '1080×1920 H.264 MP4 with AAC audio is the most reliable format across TikTok iOS, Android, and desktop web uploads.',
      },
      {
        q: 'Does TikTok compress 60fps videos?',
        a: 'TikTok supports 60fps playback on modern devices, though 30fps often yields cleaner detail in low-light footage at the same bitrate.',
      },
      {
        q: 'How can I make a seamless looping TikTok video?',
        a: 'Use Busy Bee’s Loop Video or Reverse & Boomerang tool to repeat short clips cleanly into a single MP4.',
      },
    ],
    relatedGuideSlugs: ['repurpose-16-9-youtube-to-reels-tiktok-shorts'],
    relatedCalcSlugs: ['aspect-ratio-crop-calculator', 'video-loudness-lufs-calculator'],
    relatedToolSlugs: ['crop-video-for-tiktok', 'loop-video', 'reverse-video'],
  },
  {
    slug: 'youtube-shorts-specs',
    platformName: 'YouTube Shorts',
    title: 'YouTube Shorts Video Dimensions & Export Specs (2026)',
    description: '2026 YouTube Shorts specs: 9:16 (1080×1920), up to 3 minutes, H.264 MP4, -14 LUFS audio, and how to repurpose 16:9 YouTube clips locally.',
    headline: 'YouTube Shorts Video Specs & Repurposing Guide',
    subheadline: 'Turn widescreen YouTube highlights into crisp 9:16 Shorts with balanced audio and zero watermarks.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Aspect Ratio', value: '9:16', note: '1080 × 1920 px (or 1:1)' },
      { label: 'Max Length', value: 'Up to 3 min', note: 'Vertical or square' },
      { label: 'Frame Rate', value: '24–60 FPS', note: 'Match source CFR' },
      { label: 'Audio Target', value: '-14 LUFS', note: '-1.0 dBTP ceiling' },
    ],
    recommendedSettings: [
      'Keep native frame rate (24, 30, or 60fps CFR) rather than mismatched conversions.',
      'Use 1080×1920 H.264 MP4 at 8–12 Mbps for crisp YouTube transcode input.',
      'Normalize or boost quiet voiceovers close to -14 LUFS before uploading.',
    ],
    gotchas: [
      'Horizontal 16:9 videos will NOT enter the Shorts shelf—aspect ratio must be 1:1 square or taller (9:16 recommended).',
    ],
    primaryToolSlug: 'crop-video-for-youtube-shorts',
    primaryToolLabel: 'Reframe for YouTube Shorts',
    primaryToolPitch: 'Convert 16:9 YouTube clips to 9:16 Shorts with GPU blur-fill or center crop locally.',
    faqs: [
      {
        q: 'How long can YouTube Shorts be in 2026?',
        a: 'YouTube Shorts supports vertical or square videos up to 3 minutes long, though 30–60 second highlights remain the highest-retention sweet spot.',
      },
      {
        q: 'Why didn’t my vertical video appear in YouTube Shorts?',
        a: 'Check that the exported dimensions are strictly vertical or square (height ≥ width) and under 3 minutes; accidental horizontal letterbox exports classify as standard videos.',
      },
      {
        q: 'Can I turn a podcast audio clip and cover art into a YouTube video?',
        a: 'Yes—use Busy Bee’s Photo & Audio to MP4 tool to combine your cover image and MP3/WAV track into an HD MP4 locally.',
      },
    ],
    relatedGuideSlugs: ['repurpose-16-9-youtube-to-reels-tiktok-shorts', 'why-vfr-audio-goes-out-of-sync'],
    relatedCalcSlugs: ['aspect-ratio-crop-calculator', 'video-loudness-lufs-calculator'],
    relatedToolSlugs: ['crop-video-for-youtube-shorts', 'image-to-video', 'normalize-audio'],
  },
  {
    slug: 'x-twitter-video-specs',
    platformName: 'X (Twitter)',
    title: 'X / Twitter Video Size Limits & Export Specs (2026)',
    description: '2026 X (Twitter) video specs: 512 MB standard cap, 2m20s free duration, H.264 MP4 (YUV 4:2:0), and bitrate tips to avoid muddy feed compression.',
    headline: 'X (Twitter) Video Limits & Export Specs',
    subheadline: 'Export clean 8-bit H.264 MP4s so X’s timeline player keeps text and demos sharp.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Free Length', value: '2m 20s', note: 'Longer on X Premium' },
      { label: 'Standard Size', value: '512 MB', note: 'Target < 50 MB for speed' },
      { label: 'Codec', value: 'H.264 4:2:0', note: '8-bit SDR MP4' },
      { label: 'Max FPS', value: '60 FPS', note: '30fps keeps bitrate sharp' },
    ],
    recommendedSettings: [
      'Export 1080p or 720p H.264 MP4 with 8-bit Rec.709 color (10-bit HEVC uploads often fail or look washed out).',
      'Use 16:9 landscape or 1:1 square for product launch demos; 9:16 for mobile-first clips.',
    ],
    gotchas: [
      'X rejects videos with odd pixel dimensions or unsupported audio codecs like FLAC/AC3.',
    ],
    primaryToolSlug: 'compress-video-for-twitter',
    primaryToolLabel: 'Optimize Video for X / Twitter',
    primaryToolPitch: 'Exports clean H.264 + AAC MP4 tuned for X’s timeline encoder—100% local.',
    faqs: [
      {
        q: 'Why does X (Twitter) say my video file could not be processed?',
        a: 'The most common causes are 10-bit HEVC/HDR iPhone footage, odd frame dimensions, or non-AAC audio tracks. Converting to standard 8-bit H.264 + AAC MP4 fixes it immediately.',
      },
      {
        q: 'Does 16:9 or 1:1 look better on the X timeline?',
        a: '1:1 square takes up more vertical screen space on mobile feeds, while 16:9 is cleaner for full-screen desktop product demos.',
      },
      {
        q: 'Should I upload 60fps product demos to X?',
        a: '30fps often looks sharper on X because X caps playback bitrate tightly; 30fps gives each frame twice the bits of 60fps.',
      },
    ],
    relatedGuideSlugs: ['why-iphone-videos-look-washed-out'],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedToolSlugs: ['compress-video-for-twitter', 'iphone-video-converter', 'resize-crop-video'],
  },
  {
    slug: 'linkedin-video-limits',
    platformName: 'LinkedIn',
    title: 'LinkedIn Video Size Limits & Aspect Ratios (2026)',
    description: '2026 LinkedIn native video specs: up to 5 GB / 10 min, 16:9, 1:1, and 9:16 vertical feed formats, H.264 MP4, and crisp compression settings.',
    headline: 'LinkedIn Native Video Specs & Compression Guide',
    subheadline: 'Keep B2B demos, founder updates, and vertical clips crisp on LinkedIn desktop and mobile feeds.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Max File Size', value: '5 GB', note: 'Target 25–75 MB for fast load' },
      { label: 'Max Duration', value: '10–15 min', note: '30–90s performs best' },
      { label: 'Ratios', value: '16:9 / 1:1 / 9:16', note: 'Vertical feed growing' },
      { label: 'Format', value: 'MP4 (H.264)', note: 'AAC audio, 30fps' },
    ],
    recommendedSettings: [
      'Keep native LinkedIn videos under 50–75 MB in 1080p H.264 MP4 for fast processing.',
      'Add a subtle brand handle or clean frame border to stand out in muted auto-play feeds.',
    ],
    gotchas: [
      'LinkedIn auto-plays videos muted by default—use strong opening visuals or clear visual framing in the first 3 seconds.',
    ],
    primaryToolSlug: 'compress-video-for-linkedin',
    primaryToolLabel: 'Compress Video for LinkedIn',
    primaryToolPitch: 'Export crisp, fast-loading H.264 MP4 videos for LinkedIn locally with zero uploads.',
    faqs: [
      {
        q: 'What is the best aspect ratio for LinkedIn videos in 2026?',
        a: '9:16 vertical and 4:5 portrait occupy the most mobile screen real estate, while 16:9 remains best for horizontal SaaS screen demos.',
      },
      {
        q: 'Why does my LinkedIn video stay stuck on "Processing"?',
        a: 'Huge uncompressed MOV files or HEVC/VFR screen recordings slow down LinkedIn’s transcoder. Converting to standard 30fps H.264 MP4 fixes processing delays.',
      },
      {
        q: 'Can I extract a crisp thumbnail image from my LinkedIn video?',
        a: 'Yes—use Busy Bee’s Video Frame Grabber to pull a full-resolution PNG or JPG cover thumbnail at any exact frame.',
      },
    ],
    relatedGuideSlugs: ['compress-confidential-videos-offline'],
    relatedCalcSlugs: ['aspect-ratio-crop-calculator'],
    relatedToolSlugs: ['compress-video-for-linkedin', 'extract-frames', 'frame-video'],
  },
  {
    slug: 'shopify-video-limits',
    platformName: 'Shopify',
    title: 'Shopify Product Video Size Limits & Web Specs (2026)',
    description: '2026 Shopify product media specs: 1 GB hard cap, 10 min max, and why keeping hero/product videos under 5–15 MB protects Core Web Vitals and conversions.',
    headline: 'Shopify Product & Hero Video Size Limits',
    subheadline: 'Keep storefront product videos lightweight (5–15 MB) so pages load instantly without hurting LCP.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Shopify Cap', value: '1 GB', note: 'Up to 10 minutes' },
      { label: 'Hero Sweet Spot', value: '5–15 MB', note: 'Fast mobile LCP' },
      { label: 'Format', value: 'MP4 / WebM', note: 'H.264 MP4 universal' },
      { label: 'Audio', value: 'Mute Hero', note: 'Required for autoplay' },
    ],
    recommendedSettings: [
      'Mute background hero loops so browsers allow instant autoplay and you save audio bitrate.',
      'Compress product loops under 8–10 MB at 1080p/720p H.264 MP4 or VP9 WebM.',
      'Extract a crisp first-frame PNG/WebP poster image so zero layout shift occurs before video load.',
    ],
    gotchas: [
      'Uploading a 120 MB raw MOV straight to a Shopify theme section tanks mobile page speed and conversion rates.',
    ],
    primaryToolSlug: 'compress-video-for-shopify',
    primaryToolLabel: 'Optimize Video for Shopify',
    primaryToolPitch: 'Compress product demos under 10 MB locally, mute background loops, and grab poster frames.',
    faqs: [
      {
        q: 'What is the ideal file size for a Shopify homepage background video?',
        a: 'Aim for 3 MB to 8 MB for a 10–15 second muted background loop so mobile shoppers on 4G see instant playback without stalling Core Web Vitals.',
      },
      {
        q: 'Why won’t my Shopify hero video autoplay on iPhone Safari?',
        a: 'iOS Safari blocks autoplay on videos that contain an unmuted audio track. Stripping the audio track completely with Instant Mute guarantees lighter files and reliable autoplay.',
      },
      {
        q: 'Should I upload MP4 or WebM to Shopify?',
        a: 'Shopify’s native product media pipeline accepts MP4 and MOV; H.264 MP4 gives universal playback across Safari, Chrome, and mobile devices.',
      },
    ],
    relatedGuideSlugs: ['lossless-remuxing-vs-re-encoding-explained'],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedToolSlugs: ['compress-video-for-shopify', 'mute-video', 'extract-frames'],
  },
  {
    slug: 'canvas-lms-video-limits',
    platformName: 'Canvas LMS',
    title: 'Canvas LMS Video Upload Size Limit & Student Guide (2026)',
    description: 'Canvas LMS caps course media uploads around 500 MB (and many assignments at 25–100 MB). Compress lecture & student videos locally in H.264 MP4.',
    headline: 'Canvas LMS Video Upload Limits & Assignment Specs',
    subheadline: 'Submit student presentations and lecture clips cleanly without upload timeouts or unsupported MOV errors.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'Canvas Media Cap', value: '500 MB', note: 'Assignments often 25–100 MB' },
      { label: 'Best Format', value: 'H.264 MP4', note: 'Plays in SpeedGrader' },
      { label: 'Resolution', value: '720p', note: 'Sharp slides, small file' },
      { label: 'Audio', value: '96–128k AAC', note: 'Clear narration' },
    ],
    recommendedSettings: [
      'Convert iPhone .MOV or Mac QuickTime recordings to 720p H.264 MP4 so Canvas SpeedGrader plays them inline.',
      'Compress 5–10 minute presentations under 25–50 MB so campus Wi-Fi uploads finish in seconds.',
    ],
    gotchas: [
      'HEVC .MOV files from iPhones often fail to preview inside Canvas SpeedGrader, forcing instructors to download them.',
    ],
    primaryToolSlug: 'compress-video-for-canvas-lms',
    primaryToolLabel: 'Compress for Canvas LMS',
    primaryToolPitch: 'Shrink presentations under 25–50 MB in SpeedGrader-ready H.264 MP4 locally.',
    faqs: [
      {
        q: 'Why won’t my iPhone video upload or play in Canvas SpeedGrader?',
        a: 'Canvas SpeedGrader expects standard H.264 MP4. Converting HEVC .MOV files to H.264 MP4 resolves playback errors immediately.',
      },
      {
        q: 'How small should a 5-minute Canvas video assignment be?',
        a: 'Compressing to 25–50 MB at 720p keeps slides and speech crystal clear while uploading quickly even on slow dorm or campus Wi-Fi.',
      },
      {
        q: 'Does Busy Bee add watermarks to student presentations?',
        a: 'Never. Every export is 100% watermark-free and free with no account required.',
      },
    ],
    relatedGuideSlugs: ['why-iphone-videos-look-washed-out'],
    relatedCalcSlugs: ['video-bitrate-calculator'],
    relatedToolSlugs: ['compress-video-for-canvas-lms', 'mov-to-mp4', 'volume-booster'],
  },
  {
    slug: 'github-video-limits',
    platformName: 'GitHub PRs & Issues',
    title: 'GitHub PR & Issue Video Size Limit (10 MB Guide)',
    description: 'GitHub caps drag-and-drop MP4/MOV/GIF uploads in Pull Requests and Issues at 10 MB. Compress bug demos and screen recordings locally in seconds.',
    headline: 'GitHub Pull Request & Issue Video Size Limit (10 MB)',
    subheadline: 'Shrink Retina screen recordings under GitHub’s 10 MB PR limit—keeping private repo footage 100% local.',
    lastVerified: '2026-12-03',
    specs: [
      { label: 'PR / Issue Cap', value: '10 MB', note: 'Target 9.5 MB for safety' },
      { label: 'Supported', value: 'MP4 / MOV / GIF', note: 'MP4 is 5–10× smaller' },
      { label: 'Best Codec', value: 'H.264 MP4', note: 'Native GitHub player' },
      { label: 'Privacy', value: '100% Local', note: 'Safe for private repos' },
    ],
    recommendedSettings: [
      'Use H.264 MP4 instead of GIF for demos longer than 6 seconds—GitHub renders MP4 natively with play/pause scrubbing.',
      'Compress to 9.5 MB at 720p/1080p 30fps so code and UI text stay crisp.',
      'Mute system audio unless voice walkthrough is needed.',
    ],
    gotchas: [
      'Dragging a 10.2 MB macOS screen capture into a GitHub PR throws "Yowza, that’s a big file" immediately.',
    ],
    primaryToolSlug: 'compress-video-for-github',
    primaryToolLabel: 'Compress for GitHub PR (10 MB)',
    primaryToolPitch: 'Pre-set to 9.5 MB H.264 MP4 locally—zero uploads of proprietary code or internal UIs.',
    faqs: [
      {
        q: 'What is the maximum video file size for GitHub Issues and Pull Requests?',
        a: 'GitHub caps standard drag-and-drop video and GIF attachments in Issues and PRs at 10 MB per file.',
      },
      {
        q: 'Should I attach an MP4 or a GIF in a GitHub Pull Request?',
        a: 'MP4 is almost always better: it is 5× to 10× smaller than an equivalent GIF, supports higher resolution for crisp code text, and gives reviewers a timeline scrubber.',
      },
      {
        q: 'Is Busy Bee safe for proprietary enterprise code recordings?',
        a: 'Yes. Zero bytes leave your browser, so internal dashboards, tokens, and private repo UIs never touch a third-party server.',
      },
    ],
    relatedGuideSlugs: ['compress-confidential-videos-offline'],
    relatedCalcSlugs: ['gif-file-size-estimator', 'video-bitrate-calculator'],
    relatedToolSlugs: ['compress-video-for-github', 'mp4-to-gif', 'mute-video'],
  },
];

export function getPlatformSpecBySlug(slug: string): PlatformSpecPage | undefined {
  return PLATFORM_SPEC_PAGES.find((p) => p.slug === slug);
}

import type { ComparisonRow } from '@/lib/seo-types';

export interface FormatComparisonPage {
  slug: string;
  leftName: string;
  rightName: string;
  title: string; // 30-65 chars
  description: string; // 110-165 chars
  headline: string;
  subheadline: string;
  summaryAnswer: string;
  rows: ComparisonRow[];
  whenToUseLeft: string[];
  whenToUseRight: string[];
  primaryToolSlug: string;
  primaryToolLabel: string;
  primaryToolPitch: string;
  faqs: { q: string; a: string }[];
  relatedToolSlugs: string[];
  relatedGuideSlugs: string[];
}

export const FORMAT_COMPARISONS: FormatComparisonPage[] = [
  {
    slug: 'mov-vs-mp4',
    leftName: 'MOV (QuickTime)',
    rightName: 'MP4 (MPEG-4)',
    title: 'MOV vs MP4: Difference, Quality & When to Convert',
    description: 'Understand the exact technical difference between QuickTime MOV and MP4 containers, why quality is identical when remuxed, and which format to share.',
    headline: 'MOV vs. MP4: What’s the Actual Difference?',
    subheadline: 'Both can hold identical H.264/HEVC video—the difference is container compatibility across Apple vs. Windows and web.',
    summaryAnswer: 'MP4 is the universal standard for web, Windows, Android, Discord, and email; MOV is Apple’s native container for iPhone, macOS QuickTime, and Final Cut Pro. Converting compatible MOV to MP4 is a 1-second lossless remux.',
    rows: [
      { criterion: 'Primary Ecosystem', leftValue: 'Apple (iPhone, macOS, Final Cut Pro)', rightValue: 'Universal (Windows, Android, Web, TVs, Social)' },
      { criterion: 'Visual Quality', leftValue: 'Identical if holding same H.264/HEVC stream', rightValue: 'Identical if holding same H.264/HEVC stream' },
      { criterion: 'File Size', leftValue: 'Often larger when storing ProRes or uncompressed PCM', rightValue: 'Compact with H.264/HEVC + AAC' },
      { criterion: 'Web & Discord Embed', leftValue: 'Inconsistent on Windows & browsers', rightValue: 'Universal inline playback everywhere' },
      { criterion: 'Lossless Conversion', leftValue: 'Remuxes to MP4 in ~1s if H.264/AAC', rightValue: 'Remuxes to MOV in ~1s for Final Cut/iMovie' },
    ],
    whenToUseLeft: [
      'Editing inside Final Cut Pro, iMovie, or macOS ProRes workflows.',
      'Recording Apple ProRes or uncompressed PCM audio tracks.',
    ],
    whenToUseRight: [
      'Uploading to YouTube, Instagram, TikTok, Discord, Slack, Gmail, or Canvas LMS.',
      'Sending videos to Windows or Android recipients.',
    ],
    primaryToolSlug: 'mov-to-mp4',
    primaryToolLabel: 'Convert MOV to MP4 Losslessly',
    primaryToolPitch: 'Stream-copies compatible QuickTime .MOV files into universal .MP4 in ~1 second locally.',
    faqs: [
      {
        q: 'Is MOV higher quality than MP4?',
        a: 'Not inherently. MOV and MP4 are both container wrappers derived from the ISO Base Media File Format. An H.264 MOV and an H.264 MP4 at the same bitrate have bit-for-bit identical video quality.',
      },
      {
        q: 'Why are my iPhone MOV files sometimes larger than MP4?',
        a: 'iPhones often record high-bitrate 4K 60fps or ProRes inside .MOV. When you merely remux H.264/HEVC MOV to MP4, the file size stays virtually identical.',
      },
      {
        q: 'Can I convert MP4 back to MOV losslessly?',
        a: 'Yes—use Busy Bee’s MP4 to MOV Converter to re-wrap H.264/HEVC MP4 into QuickTime MOV in under a second.',
      },
    ],
    relatedToolSlugs: ['mov-to-mp4', 'mp4-to-mov', 'iphone-video-converter'],
    relatedGuideSlugs: ['lossless-remuxing-vs-re-encoding-explained', 'why-iphone-videos-look-washed-out'],
  },
  {
    slug: 'mkv-vs-mp4',
    leftName: 'MKV (Matroska)',
    rightName: 'MP4 (MPEG-4)',
    title: 'MKV vs MP4: OBS Recording, Editing & Playback Guide',
    description: 'Compare MKV vs. MP4 containers: why OBS records crash-safe MKV, why Premiere and iPhones prefer MP4, and how to remux MKV to MP4 in 1 second.',
    headline: 'MKV vs. MP4: Recording Safety vs. Universal Playback',
    subheadline: 'Record in MKV to survive crashes, then remux losslessly to MP4 for editing and sharing.',
    summaryAnswer: 'MKV is crash-resilient and supports unlimited audio/subtitle tracks, making it ideal for OBS recording and archiving. MP4 is required by Premiere Pro, iOS, Safari, and social platforms.',
    rows: [
      { criterion: 'Crash Resilience (OBS)', leftValue: 'High — readable even if recording crashes', rightValue: 'Low — missing moov atom corrupts file' },
      { criterion: 'Premiere / iOS / Safari Support', leftValue: 'Limited or unsupported', rightValue: 'Native support everywhere' },
      { criterion: 'Multiple Audio & Subtitle Tracks', leftValue: 'Excellent (ASS/SSA, PGS, FLAC, Opus)', rightValue: 'Basic (AAC, SRT/tx3g)' },
      { criterion: 'Conversion Speed', leftValue: 'Remuxes to MP4 instantaneously when H.264/AAC', rightValue: 'No conversion needed for sharing' },
    ],
    whenToUseLeft: [
      'Recording live streams or long tutorials in OBS Studio.',
      'Archiving movies with multiple subtitle languages and lossless audio tracks.',
    ],
    whenToUseRight: [
      'Importing into Adobe Premiere Pro, Final Cut Pro, or mobile editors.',
      'Sharing via Discord, WhatsApp, email, or web browsers.',
    ],
    primaryToolSlug: 'mkv-to-mp4',
    primaryToolLabel: 'Remux MKV to MP4 Now',
    primaryToolPitch: 'Instant local stream copy turns OBS .MKV into Premiere-ready .MP4 with zero quality loss.',
    faqs: [
      {
        q: 'Does remuxing MKV to MP4 lose quality?',
        a: 'No. Stream-copy remuxing moves the exact compressed video packets into an MP4 wrapper without re-encoding.',
      },
      {
        q: 'Why can’t my iPhone play MKV files natively?',
        a: 'Apple’s Photos app and QuickTime do not natively decode the Matroska (.mkv) container, requiring MP4 or MOV.',
      },
      {
        q: 'What if my MKV has Opus or AC3 audio?',
        a: 'Busy Bee automatically checks codec compatibility and transcodes only incompatible audio tracks to AAC while keeping your video crisp.',
      },
    ],
    relatedToolSlugs: ['mkv-to-mp4', 'convert-video', 'video-inspector'],
    relatedGuideSlugs: ['why-obs-mkv-wont-open-in-premiere', 'lossless-remuxing-vs-re-encoding-explained'],
  },
  {
    slug: 'webm-vs-mp4',
    leftName: 'WebM (VP9 / AV1)',
    rightName: 'MP4 (H.264 / AAC)',
    title: 'WebM vs MP4: File Size, Web Performance & Compatibility',
    description: 'Compare WebM (VP9 + Opus) vs. MP4 (H.264 + AAC) for websites, documentation, mobile playback, and video editing.',
    headline: 'WebM vs. MP4: Web Size vs. Universal Compatibility',
    subheadline: 'Use WebM for ultra-lightweight web embeds, and MP4 for editing, iOS sharing, and social platforms.',
    summaryAnswer: 'WebM (VP9 + Opus) produces smaller web files than H.264 MP4 at similar visual quality, but MP4 remains far more compatible with video editors, iOS Photos, PowerPoint, and messaging apps.',
    rows: [
      { criterion: 'Typical Compression Efficiency', leftValue: '20%–35% smaller than H.264 at equal quality', rightValue: 'Slightly larger, but fast hardware encode' },
      { criterion: 'Video Editor Support', leftValue: 'Poor (Premiere/Resolve often reject WebM)', rightValue: 'Universal across every NLE' },
      { criterion: 'iOS Photos / WhatsApp / Email', leftValue: 'Frequently fails or downloads unplayable', rightValue: 'Plays natively everywhere' },
      { criterion: 'Web HTML5 `<video>` Tag', leftValue: 'Excellent primary source for Chrome/Firefox/Safari 17+', rightValue: 'Essential fallback for universal reach' },
    ],
    whenToUseLeft: [
      'Embedding lightweight muted UI demos on documentation sites, landing pages, and web apps.',
    ],
    whenToUseRight: [
      'Editing clips, sending via WhatsApp/Discord/Email, or posting to Instagram/TikTok/YouTube.',
    ],
    primaryToolSlug: 'webm-to-mp4',
    primaryToolLabel: 'Convert WebM to MP4 Locally',
    primaryToolPitch: 'Hardware-accelerated WebCodecs converts VP9/WebM into universal H.264 MP4 in your browser.',
    faqs: [
      {
        q: 'Why can’t I open WebM screen recordings in Premiere Pro or QuickTime?',
        a: 'Browser screen recorders often save VP9/Opus WebM, which desktop NLEs and QuickTime do not natively import. Convert WebM to H.264 MP4 first.',
      },
      {
        q: 'Should I serve both WebM and MP4 on my website?',
        a: 'Yes—list WebM first inside your HTML5 `<video>` tag for bandwidth savings, with an H.264 MP4 `<source>` fallback for older devices.',
      },
      {
        q: 'Can Busy Bee convert MP4 to WebM too?',
        a: 'Yes—use Busy Bee’s MP4 to WebM converter to export compact VP9 + Opus web assets locally.',
      },
    ],
    relatedToolSlugs: ['webm-to-mp4', 'mp4-to-webm', 'webm-to-gif'],
    relatedGuideSlugs: ['lossless-remuxing-vs-re-encoding-explained'],
  },
  {
    slug: 'h264-vs-h265-hevc',
    leftName: 'H.264 (AVC)',
    rightName: 'H.265 (HEVC)',
    title: 'H.264 vs H.265 (HEVC): Compatibility, Size & Editing',
    description: 'Compare H.264 (AVC) vs. H.265 (HEVC): why HEVC saves 30–40% storage on iPhones and 4K cameras, and when to convert HEVC to H.264 for Windows and Discord.',
    headline: 'H.264 (AVC) vs. H.265 (HEVC): Which Codec Should You Export?',
    subheadline: 'H.265 wins on 4K file size; H.264 wins on universal playback, editing speed, and zero codec errors.',
    summaryAnswer: 'Use H.265 (HEVC) for 4K camera capture and compact archival storage. Export H.264 (AVC) whenever you need guaranteed playback on Windows PCs, Discord, web browsers, or older TVs.',
    rows: [
      { criterion: 'File Size Efficiency', leftValue: 'Baseline (standard)', rightValue: '25%–45% smaller at equivalent quality' },
      { criterion: 'Universal Playback', leftValue: '99.9% of devices, browsers & apps', rightValue: 'Windows often requires paid HEVC extension; fails in some embeds' },
      { criterion: 'Timeline Scrubbing Speed', leftValue: 'Fast & light on CPU', rightValue: 'Heavier decode load on older machines' },
      { criterion: '10-bit HDR Support', leftValue: 'Mainly 8-bit SDR in practice', rightValue: 'Standard for 10-bit iPhone HLG/Dolby Vision' },
    ],
    whenToUseLeft: [
      'Delivering client videos, Discord/WhatsApp/Email clips, Canvas LMS uploads, or web embeds.',
    ],
    whenToUseRight: [
      'Capturing 4K 60fps footage on iPhone/drones or storing large local archives where disk space is tight.',
    ],
    primaryToolSlug: 'hevc-to-mp4',
    primaryToolLabel: 'Convert HEVC to H.264 MP4',
    primaryToolPitch: 'Transcode H.265/HEVC into universally playable H.264 MP4 locally via WebCodecs.',
    faqs: [
      {
        q: 'Why does Windows ask me to buy the HEVC Video Extension?',
        a: 'Microsoft charges for the HEVC codec license on Windows 10/11. Converting HEVC clips to H.264 MP4 lets any Windows PC play them natively for free.',
      },
      {
        q: 'Does converting H.265 to H.264 increase file size?',
        a: 'To maintain identical visual quality, H.264 typically requires ~30% higher bitrate than H.265, though you can pair conversion with target-MB compression if needed.',
      },
      {
        q: 'Can I tell if my MP4 uses H.264 or H.265?',
        a: 'Drop the file into Busy Bee’s Technical Video Spec Inspector to see the exact codec string (`avc1` = H.264, `hvc1`/`hev1` = H.265) instantly.',
      },
    ],
    relatedToolSlugs: ['hevc-to-mp4', 'h265-to-h264', 'iphone-video-converter', 'video-inspector'],
    relatedGuideSlugs: ['why-iphone-videos-look-washed-out'],
  },
  {
    slug: 'mp3-vs-wav-vs-flac',
    leftName: 'MP3 (Lossy)',
    rightName: 'WAV & FLAC (Lossless)',
    title: 'MP3 vs WAV vs FLAC: Best Format When Extracting Audio',
    description: 'Should you extract MP3, WAV, or FLAC from a video? Compare file sizes, DAW editing performance, and why upconverting AAC to FLAC does not restore quality.',
    headline: 'MP3 vs. WAV vs. FLAC: Picking the Right Extracted Audio',
    subheadline: 'Match your extracted soundtrack to sharing (MP3), editing (WAV), or lossless archiving (FLAC).',
    summaryAnswer: 'Choose 192–320 kbps MP3 for sharing and mobile listening, 16-bit PCM WAV for zero-lag editing in DAWs/NLEs, and FLAC for compact lossless archiving of high-quality source recordings.',
    rows: [
      { criterion: 'Compression Type', leftValue: 'Lossy (discards psychoacoustic detail)', rightValue: 'Lossless (WAV uncompressed; FLAC ~45% smaller)' },
      { criterion: '5-Min Stereo File Size', leftValue: '~7 MB (192 kbps) / ~12 MB (320 kbps)', rightValue: '~50 MB (WAV) / ~28 MB (FLAC)' },
      { criterion: 'Best Use Case', leftValue: 'Podcasts, voice notes, messaging, universal play', rightValue: 'Premiere/Logic/Audacity editing (WAV) or archive (FLAC)' },
      { criterion: 'Restores Lost AAC Detail?', leftValue: 'No', rightValue: 'No — prevents further loss only' },
    ],
    whenToUseLeft: [
      'Sending audio clips over WhatsApp/Email, uploading podcasts, or listening on any device.',
    ],
    whenToUseRight: [
      'Importing dialogue or music stems into Premiere Pro, DaVinci Resolve, Logic, or Audacity (WAV), or archiving lossless PCM recordings (FLAC).',
    ],
    primaryToolSlug: 'extract-audio',
    primaryToolLabel: 'Extract MP3, WAV or FLAC',
    primaryToolPitch: 'Pull original streams losslessly or export MP3/WAV/FLAC locally in your browser.',
    faqs: [
      {
        q: 'Is 320 kbps MP3 audibly different from WAV for most listeners?',
        a: 'In blind listening tests, 320 kbps MP3 is virtually indistinguishable from WAV for playback—but WAV is still preferred inside editing timelines to avoid repeated lossy re-encoding.',
      },
      {
        q: 'Why is extracting "Original Copy" even faster than MP3?',
        a: 'Original Copy demuxes the existing AAC/Opus audio packets out of the video container in under a second with zero re-encoding.',
      },
      {
        q: 'Does FLAC work in every video editor?',
        a: 'Most modern editors read FLAC, though uncompressed 16-bit WAV remains the single most universal format for older DAWs and NLEs.',
      },
    ],
    relatedToolSlugs: ['extract-audio', 'mp4-to-mp3', 'video-to-wav', 'video-to-flac'],
    relatedGuideSlugs: ['extract-clean-audio-mp3-wav-flac-from-video'],
  },
  {
    slug: 'remux-vs-transcode',
    leftName: 'Remux (Stream Copy)',
    rightName: 'Transcode (Re-Encode)',
    title: 'Remux vs Transcode: Speed, Quality & When Each Runs',
    description: 'Understand the difference between lossless remuxing (stream copy) and full video transcoding so you choose the fastest, highest-quality workflow.',
    headline: 'Remux vs. Transcode: Why Some Edits Take 1 Second',
    subheadline: 'Stream copy preserves 100% of original video packets; transcoding decodes and re-compresses pixels.',
    summaryAnswer: 'Always remux when only the container, mute status, rotation tag, or keyframe trim changes. Transcode only when pixels, resolution, bitrate, speed, or incompatible codecs must change.',
    rows: [
      { criterion: 'Video Quality Impact', leftValue: '0% loss — bit-for-bit identical packets', rightValue: 'Minor to moderate generational loss depending on bitrate' },
      { criterion: 'Processing Speed', leftValue: 'Near-instant (~1s for typical clips)', rightValue: 'Depends on resolution, duration, and GPU/CPU' },
      { criterion: 'Supported Operations', leftValue: 'MOV/MKV/TS → MP4, Mute, Keyframe Trim, 90° Rotate', rightValue: 'Compress MB, Crop/Blur-Fill, Filters, Speed, HEVC→H.264' },
    ],
    whenToUseLeft: [
      'Changing container wrappers (OBS MKV → MP4, QuickTime MOV → MP4) or stripping audio/metadata.',
    ],
    whenToUseRight: [
      'Shrinking file size under 10/16/25 MB, reframing 16:9 to 9:16, fixing iPhone HDR, or adding blur/watermarks.',
    ],
    primaryToolSlug: 'convert-video',
    primaryToolLabel: 'Open Auto-Remux Converter',
    primaryToolPitch: 'Busy Bee automatically takes the lossless remux fast path whenever codecs are compatible.',
    faqs: [
      {
        q: 'Can I compress a video’s file size using remuxing?',
        a: 'No. Remuxing copies existing video packets untouched, so file size stays nearly identical (unless you remove a heavy uncompressed audio track). Shrinking file size requires transcoding.',
      },
      {
        q: 'Why does Busy Bee prefer stream copy automatically?',
        a: 'Avoiding unnecessary re-encoding saves battery, finishes in seconds instead of minutes, and preserves 100% of your original sharpness.',
      },
      {
        q: 'Does trimming losslessly work at any exact frame?',
        a: 'Lossless trim cuts on keyframes (typically every 1–5 seconds). Choose Frame-Accurate mode when you need an exact cut between keyframes.',
      },
    ],
    relatedToolSlugs: ['convert-video', 'trim-video', 'mute-video', 'rotate-video-90-degrees'],
    relatedGuideSlugs: ['lossless-remuxing-vs-re-encoding-explained'],
  },
  {
    slug: 'cfr-vs-vfr-video',
    leftName: 'CFR (Constant Frame Rate)',
    rightName: 'VFR (Variable Frame Rate)',
    title: 'CFR vs VFR Video: Fixing Audio Sync Drift in Editors',
    description: 'Learn the difference between Constant Frame Rate (CFR) and Variable Frame Rate (VFR), why phones and screen recorders use VFR, and when to convert to CFR.',
    headline: 'CFR vs. VFR Video: Why Timeline Audio Drifts Out of Sync',
    subheadline: 'VFR saves battery on phones and screen recorders; CFR keeps Premiere, Resolve, and After Effects locked in sync.',
    summaryAnswer: 'Keep VFR only for casual playback. Convert VFR recordings (iPhone, Zoom, ShadowPlay, screen captures) to Constant Frame Rate (30fps or 60fps CFR) before editing to eliminate progressive audio drift.',
    rows: [
      { criterion: 'Frame Timing', leftValue: 'Identical interval between every frame (e.g., 33.33ms)', rightValue: 'Frame intervals fluctuate dynamically with motion' },
      { criterion: 'Editor Sync Reliability', leftValue: 'Rock-solid in Premiere, Resolve, After Effects', rightValue: 'Frequent progressive A/V drift on long clips' },
      { criterion: 'Common Sources', leftValue: 'Dedicated cameras, pro recorders, CFR exports', rightValue: 'Smartphones, Zoom, Loom, ShadowPlay, browser captures' },
    ],
    whenToUseLeft: [
      'Any footage headed into a multi-track timeline editor, podcast sync, or broadcast workflow.',
    ],
    whenToUseRight: [
      'Quick casual recordings watched directly in VLC, browsers, or messaging apps without editing.',
    ],
    primaryToolSlug: 'fix-vfr-to-cfr-video',
    primaryToolLabel: 'Convert VFR to Constant FPS',
    primaryToolPitch: 'Normalize unstable phone or screen-recorder clips to steady 24, 30, or 60fps locally.',
    faqs: [
      {
        q: 'How do I know if my video is VFR or CFR?',
        a: 'Inspect the file in Busy Bee’s Video Spec Inspector or MediaInfo to check frame rate mode and fractional cadence.',
      },
      {
        q: 'Does converting VFR to CFR blur fast motion?',
        a: 'No—rational frame sampling keeps sharp individual frames without AI morphing artifacts.',
      },
      {
        q: 'Which constant frame rate should I pick for Zoom or tutorial recordings?',
        a: '30fps CFR is the clean standard for Zoom, Loom, and software tutorials; pick 60fps CFR for gameplay.',
      },
    ],
    relatedToolSlugs: ['fix-vfr-to-cfr-video', 'change-fps', 'video-inspector'],
    relatedGuideSlugs: ['why-vfr-audio-goes-out-of-sync'],
  },
  {
    slug: 'hdr-vs-sdr-rec709',
    leftName: '10-bit HDR (HLG / Dolby Vision)',
    rightName: '8-bit SDR (Rec.709)',
    title: 'HDR (HLG/Dolby Vision) vs SDR (Rec.709): Color Guide',
    description: 'Compare 10-bit iPhone HDR (HLG / Dolby Vision) vs. universal 8-bit Rec.709 SDR, why HDR looks washed out in standard players, and when to convert.',
    headline: '10-bit HDR (HLG / Dolby Vision) vs. 8-bit SDR (Rec.709)',
    subheadline: 'Understand when HDR shines on Apple OLED screens—and when universal Rec.709 SDR prevents washed-out playback.',
    summaryAnswer: '10-bit HDR delivers richer highlights on HDR displays, but breaks on non-HDR timelines, older Windows players, and many web embeds. Convert to 8-bit Rec.709 H.264 MP4 for predictable universal color.',
    rows: [
      { criterion: 'Bit Depth & Dynamic Range', leftValue: '10-bit (1.07B colors), expanded highlight curve', rightValue: '8-bit (16.7M colors), standard 100-nit Rec.709' },
      { criterion: 'Cross-Device Consistency', leftValue: 'Looks blown out/gray if player ignores HDR tags', rightValue: 'Consistent color on every monitor, phone, and browser' },
      { criterion: 'Web & Social Safety', leftValue: 'Inconsistent across Discord, X, LMS, older Android', rightValue: 'Safe universal delivery target' },
    ],
    whenToUseLeft: [
      'Delivering exclusively to modern HDR-capable TVs, YouTube HDR pipelines, or color-managed HDR timelines.',
    ],
    whenToUseRight: [
      'Sharing clips across Windows, Discord, Slack, Canvas LMS, web embeds, or standard Rec.709 editing projects.',
    ],
    primaryToolSlug: 'iphone-video-converter',
    primaryToolLabel: 'Convert iPhone HDR to Rec.709',
    primaryToolPitch: 'Fix washed-out iPhone .MOV footage into crisp universal Rec.709 H.264 MP4 locally.',
    faqs: [
      {
        q: 'Why does HDR video look super bright or gray on my PC?',
        a: 'Your player or timeline is displaying 10-bit HLG/PQ luminance values without tone-mapping them down into the 8-bit Rec.709 range.',
      },
      {
        q: 'Should I turn off HDR Video on my iPhone?',
        a: 'If you frequently edit in standard Rec.709 timelines or send clips to Windows/Android users, turning off HDR Video in iPhone Camera settings prevents conversion headaches.',
      },
      {
        q: 'Can I check if a video is HDR before uploading it?',
        a: 'Yes—drop the clip into Busy Bee’s Video Spec Inspector to check detected color primaries and transfer characteristics.',
      },
    ],
    relatedToolSlugs: ['iphone-video-converter', 'fix-washed-out-iphone-video', 'video-inspector'],
    relatedGuideSlugs: ['why-iphone-videos-look-washed-out'],
  },
];

export function getFormatComparisonBySlug(slug: string): FormatComparisonPage | undefined {
  return FORMAT_COMPARISONS.find((f) => f.slug === slug);
}

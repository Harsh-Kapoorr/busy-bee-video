export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface TofuGuideEntry {
  slug: string;
  category: 'error-fix' | 'workflow' | 'privacy';
  title: string; // 30-65 chars
  description: string; // 110-165 chars
  headline: string;
  subheadline: string;
  readMinutes: number;
  publishedDate: string;
  updatedDate: string;
  primaryToolSlug: string;
  primaryToolLabel: string;
  primaryToolPitch: string;
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  relatedCalcSlugs: string[];
  relatedSpecSlugs: string[];
  relatedToolSlugs: string[];
}

export const TOFU_GUIDES: TofuGuideEntry[] = [
  {
    slug: 'discord-file-too-large-without-nitro',
    category: 'error-fix',
    title: 'Fix Discord "Your Files Are Too Powerful" (No Nitro)',
    description: 'How to shrink any video cleanly under Discord’s 10 MB free upload cap without paying for Nitro, losing text sharpness, or uploading to a cloud server.',
    headline: 'Fix Discord "Your Files Are Too Powerful" Without Nitro',
    subheadline: 'Why Discord blocks clips over 10 MB and how to hit 9.5 MB with crisp H.264 playback in under a minute.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'compress-video-for-discord',
    primaryToolLabel: 'Compress for Discord (10 MB)',
    primaryToolPitch: 'Pre-configured with a 9.6 MB safety budget, BPP resolution protection, and a 3-second before/after quality check.',
    sections: [
      {
        heading: 'Why Discord rejects your clip even when it looks short',
        paragraphs: [
          'Free Discord accounts cap single-file attachments at 10 MB. Modern phones record 1080p at 15–25 Mbps and 4K at 50+ Mbps, meaning even a 6-second phone clip can blow past 10 MB.',
          'Simply lowering bitrate at 1080p produces smeared, blocky video. The secret is matching resolution to your bitrate budget (Bits Per Pixel) so every pixel still gets enough data.',
        ],
      },
      {
        heading: 'Fast 3-step workflow to stay under 10 MB',
        paragraphs: [
          'For clips under 30 seconds, 720p H.264 with 96 kbps AAC audio easily fits under 10 MB while keeping gameplay HUDs and chat text readable.',
        ],
        bullets: [
          'Trim dead seconds off the start and end first — cutting 20% of duration gives you 25% more bitrate for the remaining footage.',
          'Set target size to 9.5 MB (leaving room for MP4 container overhead) and enable automatic BPP resolution scaling.',
          'Export as universal H.264 + AAC MP4 so Discord plays the clip inline on Windows, macOS, iOS, and Android.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why did my 9.9 MB video still fail to upload on Discord?',
        a: 'Discord checks the exact byte count (10,485,760 bytes for 10 MiB, or 10,000,000 bytes depending on client rounding). Targeting 9.5 MB guarantees headroom for MP4 muxing overhead.',
      },
      {
        q: 'Does Discord embed HEVC or WebM videos reliably on every device?',
        a: 'H.264 (AVC) inside an MP4 container is the only format guaranteed to embed and play inline across Discord desktop, iOS, Android, and web browsers without forcing a file download.',
      },
      {
        q: 'Can I compress a 2-minute clip under 10 MB for Discord?',
        a: 'Yes, by letting the compressor step down to 480p and 64–96 kbps AAC audio. At 120 seconds, 9.5 MB leaves roughly 650 kbps total bitrate, which looks clean at 480p.',
      },
    ],
    relatedCalcSlugs: ['video-bitrate-calculator', 'video-file-size-calculator'],
    relatedSpecSlugs: ['discord-video-limits'],
    relatedToolSlugs: ['compress-video-for-discord', 'trim-video', 'compress-video-under-10mb'],
  },
  {
    slug: 'why-iphone-videos-look-washed-out',
    category: 'error-fix',
    title: 'Why iPhone Videos Look Washed Out on Windows & Editors',
    description: 'Understand why iPhone 10-bit Dolby Vision and HLG HDR .MOV files look gray, dull, or overexposed on Windows and Premiere Pro, and how to convert them to Rec.709.',
    headline: 'Why iPhone Videos Look Washed Out on Windows & Premiere',
    subheadline: 'The real technical reason 10-bit HLG/Dolby Vision .MOV footage blows out highlights—and how to convert it cleanly to Rec.709.',
    readMinutes: 5,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'iphone-video-converter',
    primaryToolLabel: 'Open iPhone HDR Fixer',
    primaryToolPitch: 'Convert iPhone 10-bit HDR .MOV clips into universally playable 8-bit Rec.709 H.264 MP4 directly on your device.',
    sections: [
      {
        heading: 'The 10-bit HLG / Dolby Vision mismatch',
        paragraphs: [
          'Recent iPhones record in 10-bit HEVC with HLG (Hybrid Log-Gamma) and Dolby Vision metadata by default. Apple displays read those HDR transfer curves and compress highlights smoothly.',
          'When you drop that same .MOV file into an 8-bit Rec.709 timeline, Windows Media Player, Discord, or an older browser, the player ignores the HDR curve and interprets high-luminance values linearly—making skin tones gray and skies nuclear white.',
        ],
      },
      {
        heading: 'Two ways to prevent washed-out exports permanently',
        paragraphs: [
          'You can either convert existing HDR clips into standard SDR Rec.709 H.264 MP4 before sharing, or disable HDR Video on future recordings when universal compatibility matters more than HDR.',
        ],
        bullets: [
          'For clips already recorded: inspect color tags first in Video Spec Inspector, then run iPhone HDR Fixer to export universal H.264 MP4 with baked rotation.',
          'For future shoots: on iPhone go to Settings → Camera → Record Video and toggle off HDR Video when shooting for Windows clients or web portals.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why does my iPhone video look fine on my phone but blown out in Premiere Pro?',
        a: 'Premiere Pro defaults standard timelines to Rec.709 SDR unless color management is configured for HLG. Without tone mapping or Interpret Footage overrides, HLG highlights clip above 100 IRE.',
      },
      {
        q: 'Does converting iPhone MOV to MP4 alone fix washed-out HDR colors?',
        a: 'No. A lossless MOV-to-MP4 remux copies the exact same 10-bit HLG/HEVC stream into an MP4 wrapper. Fixing HDR color requires tone-mapping and re-encoding to 8-bit Rec.709 H.264.',
      },
      {
        q: 'Why do rotated iPhone videos sometimes appear sideways on Windows?',
        a: 'iPhones store portrait orientation in a container rotation matrix rather than rotating pixels. Baking rotation into pixels during conversion prevents sideways playback on older Windows apps.',
      },
    ],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedSpecSlugs: ['instagram-reels-video-specs', 'discord-video-limits'],
    relatedToolSlugs: ['iphone-video-converter', 'fix-washed-out-iphone-video', 'video-inspector'],
  },
  {
    slug: 'why-obs-mkv-wont-open-in-premiere',
    category: 'error-fix',
    title: 'Fix OBS MKV Files Not Opening in Premiere or Resolve',
    description: 'Why OBS records MKV by default and how to remux MKV to MP4 instantaneously in ~1 second with zero re-encoding and zero quality loss.',
    headline: 'Why OBS .MKV Files Won’t Import in Premiere Pro (1-Second Fix)',
    subheadline: 'Keep OBS’s crash-safe MKV recording benefits and switch to Premiere-ready MP4 via lossless stream copy.',
    readMinutes: 3,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'mkv-to-mp4',
    primaryToolLabel: 'Remux MKV to MP4 Now',
    primaryToolPitch: 'Stream-copies compatible H.264/HEVC OBS recordings from MKV to MP4 locally in seconds without re-encoding.',
    sections: [
      {
        heading: 'Why OBS recommends MKV—and why editors dislike it',
        paragraphs: [
          'OBS defaults to MKV because if your PC crashes or loses power mid-stream, an MP4 file loses its final moov atom and becomes corrupted, whereas MKV stays readable up to the last second.',
          'However, Adobe Premiere Pro and QuickTime have limited or dropped MKV support. The mistake many creators make is re-encoding the entire 2-hour recording, wasting an hour and degrading sharpness.',
        ],
      },
      {
        heading: 'Remuxing vs. re-encoding explained',
        paragraphs: [
          'Because OBS already writes H.264 or HEVC video inside the MKV wrapper, you only need to swap the outer container from .mkv to .mp4—a lossless remux that copies encoded packets untouched.',
        ],
        bullets: [
          'Zero generational quality loss because video frames are never decoded or recompressed.',
          'Runs at disk/memory speed instead of waiting for CPU/GPU encoding.',
          '100% local in your browser—no uploading a 4 GB OBS recording to a cloud converter.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does remuxing MKV to MP4 reduce video quality?',
        a: 'No. When codecs are compatible (such as H.264 + AAC), stream-copy remuxing copies the exact compressed video packets into an MP4 container with zero re-encoding.',
      },
      {
        q: 'What if my OBS MKV uses Opus or FLAC audio?',
        a: 'While MP4 supports AAC broadly, some editors reject Opus or FLAC inside MP4. In that case, only the audio track needs re-encoding to AAC while the video track stays untouched.',
      },
      {
        q: 'Can I batch remux multiple OBS MKV recordings at once?',
        a: 'Yes. Use Busy Bee’s Batch Queue tool to remux up to 25 recordings sequentially on your device and download them in one streaming ZIP.',
      },
    ],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedSpecSlugs: ['youtube-shorts-specs'],
    relatedToolSlugs: ['mkv-to-mp4', 'batch-video-tools', 'video-inspector'],
  },
  {
    slug: 'whatsapp-video-size-fix',
    category: 'error-fix',
    title: 'How to Send Large Videos on WhatsApp Without Blur',
    description: 'Understand WhatsApp’s 16 MB media limit vs. 2 GB document limit and how to compress videos locally so WhatsApp doesn’t crush sharpness.',
    headline: 'How to Send Large Videos on WhatsApp Without Heavy Blur',
    subheadline: 'Beat WhatsApp’s aggressive re-compression by pre-optimizing to clean H.264 MP4 under 16 MB.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'compress-video-for-whatsapp',
    primaryToolLabel: 'Compress for WhatsApp (16 MB)',
    primaryToolPitch: 'Pre-tuned to WhatsApp’s 16 MB media cap with universal H.264 + AAC encoding, 100% private on your phone or laptop.',
    sections: [
      {
        heading: 'WhatsApp 16 MB media vs. 2 GB document sharing',
        paragraphs: [
          'When you send a video as regular media on WhatsApp, the app enforces a 16 MB cap on many flows and aggressively re-encodes large files—smearing faces, slides, and text.',
          'Sending as a Document allows up to 2 GB without re-encoding, but recipients lose inline video previews and auto-play. Pre-compressing cleanly to 15.5 MB at 720p gives you both inline playback and clean sharpness.',
        ],
      },
      {
        heading: 'WhatsApp Status 30-second & 60-second splitting',
        paragraphs: [
          'If you are posting a longer clip to WhatsApp Status, WhatsApp truncates each status slide. Splitting your clip into exact 30s or 60s parts beforehand lets you post the full story seamlessly.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why does WhatsApp make my 1080p video look blurry even under 16 MB?',
        a: 'WhatsApp applies its own fast mobile transcoder when incoming files use high bitrates or non-standard profiles. Exporting a clean 720p/1080p H.264 MP4 under 15.5 MB minimizes destructive re-compression.',
      },
      {
        q: 'Can I compress WhatsApp videos directly on my iPhone or Android browser?',
        a: 'Yes. Busy Bee Video runs locally inside iOS Safari and Android Chrome with mobile memory guards and zero uploads to third-party servers.',
      },
      {
        q: 'How do I post a 2-minute video on WhatsApp Status?',
        a: 'Use the Split Video for WhatsApp Status tool to slice the clip into equal 30-second or 60-second MP4 parts and upload them in order.',
      },
    ],
    relatedCalcSlugs: ['video-bitrate-calculator'],
    relatedSpecSlugs: ['whatsapp-video-limits'],
    relatedToolSlugs: ['compress-video-for-whatsapp', 'split-video-for-whatsapp-status', 'trim-video'],
  },
  {
    slug: 'check-and-remove-hidden-gps-from-video',
    category: 'privacy',
    title: 'How to Check & Remove Hidden GPS Location From Videos',
    description: 'Phone videos embed ISO-6709 GPS coordinates, device models, and timestamps. Learn how to inspect and strip video metadata locally before sharing.',
    headline: 'How to Check & Remove Hidden GPS Metadata From Videos',
    subheadline: 'See what location and camera tags live inside your MP4/MOV headers—and strip them locally before uploading.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'remove-gps-from-video',
    primaryToolLabel: 'Inspect & Strip Video Metadata',
    primaryToolPitch: 'Scan MP4/MOV container tags for GPS coordinates and device identifiers, then remux clean locally.',
    sections: [
      {
        heading: 'What metadata phones hide inside video files',
        paragraphs: [
          'Smartphones routinely write ISO-6709 GPS latitude/longitude coordinates, device make/model, OS build, creation timestamps, and QuickTime ©xyz atoms into the video container header.',
          'While major social networks often re-encode uploads, sending raw files via AirDrop, email, Google Drive, Telegram documents, or cloud links preserves exact home or workplace coordinates.',
        ],
      },
      {
        heading: 'Honest privacy best practices',
        paragraphs: [
          'Stripping container metadata removes standard GPS and device tags without re-encoding pixels. However, remember that metadata removal does not scrub visual clues (street signs, license plates, reflections) or proprietary nested telemetry boxes in exotic camera formats.',
        ],
        bullets: [
          'Always re-inspect your exported file in Spec Inspector or MediaInfo after stripping.',
          'Combine metadata stripping with Blur Part of Video to redact faces, plates, or screen notifications.',
          'Never upload sensitive footage to a remote "metadata remover" website just to protect your privacy.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does removing GPS metadata reduce video quality?',
        a: 'No. Stripping container metadata remuxes the video and audio tracks without re-encoding, preserving 100% of original visual quality.',
      },
      {
        q: 'Are timestamps also stored in video files?',
        a: 'Yes. MP4 and MOV containers store creation_time and modification_time fields in movie and track headers, alongside operating system file timestamps.',
      },
      {
        q: 'Why should metadata stripping happen locally in the browser?',
        a: 'Uploading a private video containing your home GPS coordinates to an unknown cloud server defeats the purpose of privacy. Local WebCodecs/remuxing keeps zero bytes on external servers.',
      },
    ],
    relatedCalcSlugs: [],
    relatedSpecSlugs: ['discord-video-limits', 'gmail-video-limits'],
    relatedToolSlugs: ['remove-gps-from-video', 'strip-video-metadata', 'blur-video'],
  },
  {
    slug: 'why-vfr-audio-goes-out-of-sync',
    category: 'error-fix',
    title: 'Fix Audio Out of Sync in VFR Screen Recordings (CFR Guide)',
    description: 'Why Zoom, OBS, ShadowPlay, and iPhone variable frame rate (VFR) recordings drift out of audio sync in Premiere and DaVinci Resolve, and how to fix them.',
    headline: 'Why Audio Drifts Out of Sync in VFR Screen Recordings',
    subheadline: 'Diagnose Variable Frame Rate (VFR) drift and convert clips to clean Constant Frame Rate (CFR) for editing.',
    readMinutes: 5,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'fix-vfr-to-cfr-video',
    primaryToolLabel: 'Convert VFR to CFR',
    primaryToolPitch: 'Normalize unstable phone or screen-recorder frame rates to steady 30fps or 60fps directly in your browser.',
    sections: [
      {
        heading: 'How Variable Frame Rate breaks editing timelines',
        paragraphs: [
          'Screen recorders (Zoom, Loom, QuickTime, Nvidia ShadowPlay) and smartphones save battery and storage by dropping frame rate during static scenes and speeding up during motion.',
          'Non-linear editors like Premiere Pro and After Effects expect evenly spaced Constant Frame Rate (CFR) frames. Over a 10-minute recording, tiny VFR timing gaps accumulate until speech lags a full second behind lips.',
        ],
      },
      {
        heading: 'How to diagnose and fix VFR before editing',
        paragraphs: [
          'Drop your recording into Video Spec Inspector to check fractional frame rate and stream metadata. If your editor shows progressive sync drift, convert the clip to a fixed 30fps or 60fps target before cutting.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why does a VFR recording play in sync in VLC but drift in Premiere Pro?',
        a: 'Media players like VLC read each frame’s individual presentation timestamp (PTS) dynamically, whereas timeline editors map frames onto a fixed project clock.',
      },
      {
        q: 'Should I convert VFR screen recordings to 30fps or 60fps?',
        a: 'Use 30fps for Zoom calls, slides, and tutorials (smaller files, cleaner text), and 60fps for fast gameplay or smooth UI animation captures.',
      },
      {
        q: 'Does converting VFR to CFR add artificial motion smoothing?',
        a: 'No. Standard CFR conversion duplicates or drops frames on a rational clock to lock timing without creating AI morphing artifacts.',
      },
    ],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedSpecSlugs: ['youtube-shorts-specs'],
    relatedToolSlugs: ['fix-vfr-to-cfr-video', 'change-fps', 'video-inspector'],
  },
  {
    slug: 'compress-confidential-videos-offline',
    category: 'privacy',
    title: 'How to Compress Confidential Client Videos 100% Offline',
    description: 'Enterprise, legal, medical, and NDA video workflows cannot touch cloud converters. Learn how local WebCodecs and PWA offline mode process files safely.',
    headline: 'How to Compress Confidential Client Videos 100% Offline',
    subheadline: 'Keep NDA footage, legal depositions, and internal product demos strictly inside your own device memory.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'compress-video-for-slack',
    primaryToolLabel: 'Open Offline Video Compressor',
    primaryToolPitch: 'Zero server uploads, strict Content-Security-Policy, and Service Worker offline support—even in Airplane Mode.',
    sections: [
      {
        heading: 'Why cloud video converters violate NDA & compliance policies',
        paragraphs: [
          'Traditional online compressors upload your full video to remote servers, store it in temporary cloud buckets for hours, and charge subscriptions to remove watermarks or raise file-size caps.',
          'For unreleased product demos, client rough cuts, HR trainings, or legal evidence, uploading raw footage to a third-party server is a direct compliance risk.',
        ],
      },
      {
        heading: 'Verifiable zero-upload processing in your browser',
        paragraphs: [
          'Busy Bee Video decodes and encodes frames inside your local browser tab using WebCodecs and OPFS streaming. Once loaded, you can literally disconnect Wi-Fi or turn on Airplane Mode and run every tool offline.',
        ],
        bullets: [
          'Zero media bytes transmitted over the network — verifiable in Chrome DevTools Network tab.',
          'No account creation, no cloud storage retention, and no per-minute credit paywalls.',
          'Batch process up to 25 confidential clips locally and export a single streaming ZIP.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can I verify that Busy Bee Video does not upload my files?',
        a: 'Yes. Open your browser DevTools Network tab (or switch on Airplane Mode after loading the page) and run an export—you will see zero media upload requests.',
      },
      {
        q: 'Why is local processing often faster than cloud tools for large files?',
        a: 'Cloud tools force you to upload hundreds of megabytes, wait in a server queue, and download the result. Local hardware encoding starts immediately with zero upload/download wait.',
      },
      {
        q: 'Does local browser encoding have any hardware limits?',
        a: 'Yes. Very large 4K files on low-RAM phones or older browsers may hit browser memory or codec caps, so desktop Chrome, Edge, or Safari is recommended for heavy multi-gigabyte encodes.',
      },
    ],
    relatedCalcSlugs: ['video-file-size-calculator', 'video-bitrate-calculator'],
    relatedSpecSlugs: ['slack-video-limits', 'gmail-video-limits'],
    relatedToolSlugs: ['compress-video-for-slack', 'compress-video-for-email', 'batch-video-tools'],
  },
  {
    slug: 'repurpose-16-9-youtube-to-reels-tiktok-shorts',
    category: 'workflow',
    title: 'Repurpose 16:9 YouTube Videos to 9:16 Reels & Shorts',
    description: 'Step-by-step workflow to trim highlights, choose between center crop and GPU blur-fill, and export sharp 9:16 vertical videos for Reels, TikTok, and Shorts.',
    headline: 'How to Repurpose 16:9 YouTube Videos Into 9:16 Reels, TikTok & Shorts',
    subheadline: 'Keep speakers, slides, and UI demos legible when moving from widescreen landscape to vertical mobile feeds.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'convert-16-9-to-9-16',
    primaryToolLabel: 'Convert 16:9 to 9:16 Now',
    primaryToolPitch: 'Switch between GPU Gaussian blur-fill and crisp focal crop with live preview—zero watermarks.',
    sections: [
      {
        heading: 'Crop-to-fill vs. Blur-fill: when to use each',
        paragraphs: [
          'Center-cropping a 16:9 frame into 9:16 cuts away 68% of the horizontal width. That works great for a single centered talking head, but destroys software tutorials, dual-host podcasts, and wide product shots.',
          'Blur-fill preserves 100% of your widescreen composition in the middle third while filling the top and bottom with a soft, color-matched Gaussian blur of the same frame.',
        ],
      },
      {
        heading: 'Fast 4-step creator repurposing pipeline',
        paragraphs: [
          'Combine four lightweight local tools without opening a heavy desktop NLE:',
        ],
        bullets: [
          'Trim your 30–60 second hook losslessly using Lossless Video Trimmer.',
          'Reframe 16:9 → 9:16 using Crop & Reframe (choose Blur-Fill for demos or Crop for talking heads).',
          'Add your creator @handle badge with Add Watermark so reposts credit your channel.',
          'Check loudness or boost quiet mic audio before posting.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What resolution should I export for Instagram Reels, TikTok, and YouTube Shorts?',
        a: 'Standard vertical exports are 9:16 at 1080×1920 or 720×1280 in H.264 MP4 with AAC audio at 30fps or 60fps.',
      },
      {
        q: 'Where are the UI safe zones on Reels and TikTok?',
        a: 'Avoid placing essential text or logos in the bottom 20% (caption/audio overlay) and the rightmost 15% (like/comment/share buttons).',
      },
      {
        q: 'Will blur-fill add black bars to my vertical video?',
        a: 'No. Blur-fill replaces black pillar/letterbox bars with a dynamic blurred copy of your video, which holds viewer attention much better in vertical feeds.',
      },
    ],
    relatedCalcSlugs: ['aspect-ratio-crop-calculator'],
    relatedSpecSlugs: ['instagram-reels-video-specs', 'tiktok-video-specs', 'youtube-shorts-specs'],
    relatedToolSlugs: ['convert-16-9-to-9-16', 'crop-video-for-reels', 'add-watermark'],
  },
  {
    slug: 'blur-faces-and-license-plates-dashcam',
    category: 'privacy',
    title: 'How to Blur Faces & License Plates in Videos Locally',
    description: 'Redact license plates, bystander faces, email addresses, and screen notifications from dashcam or tutorial videos directly in your browser with zero uploads.',
    headline: 'How to Blur Faces, Plates & Private Text in Videos Locally',
    subheadline: 'Protect privacy in dashcam clips, street vlogs, and software tutorials without uploading raw footage.',
    readMinutes: 3,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'blur-video',
    primaryToolLabel: 'Open Video Blur Tool',
    primaryToolPitch: 'Position a blur region with live preview and export clean watermark-free MP4 locally.',
    sections: [
      {
        heading: 'Why local redaction matters for sensitive recordings',
        paragraphs: [
          'If a screen recording accidentally flashes an API key, client email, or Slack DM—or a dashcam clip shows bystanders—uploading the unredacted video to a cloud editor exposes the exact secret you are trying to hide.',
        ],
      },
      {
        heading: 'Best practices for reliable video redaction',
        paragraphs: [
          'For static screen elements (browser bookmarks bar, notifications, sidebar emails) or stationary plates, a positioned blur box cleans the frame in seconds. For fast-moving subjects across complex scenes, always scrub frame-by-frame to verify coverage before publishing.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Can someone unblur a video after it has been exported?',
        a: 'When you export a new MP4 with strong Gaussian blur baked into the pixels, the original pixel data is overwritten and cannot simply be toggled off in a video player.',
      },
      {
        q: 'Does the blur tool track moving faces automatically?',
        a: 'Busy Bee currently provides a fast positioned blur box with live preview—ideal for screen recordings, watermarks, notifications, and stationary subjects. For fast-moving multi-subject tracking, inspect the export carefully or use a dedicated NLE tracker.',
      },
      {
        q: 'Should I also strip GPS metadata from dashcam clips?',
        a: 'Yes. Dashcams frequently embed GPS speed and coordinates. Run Strip Video Metadata after blurring to remove container location tags.',
      },
    ],
    relatedCalcSlugs: [],
    relatedSpecSlugs: ['youtube-shorts-specs', 'x-twitter-video-specs'],
    relatedToolSlugs: ['blur-video', 'blur-face-in-video', 'blur-license-plate-video'],
  },
  {
    slug: 'lossless-remuxing-vs-re-encoding-explained',
    category: 'workflow',
    title: 'Lossless Remuxing vs. Re-Encoding: Keep 100% Quality',
    description: 'Learn when you can convert MOV/MKV/TS to MP4, trim clips, rotate 90°, or mute audio instantaneously via stream copy with zero quality loss.',
    headline: 'Lossless Remuxing vs. Re-Encoding: How to Keep 100% Quality',
    subheadline: 'Understand container wrappers vs. video codecs so you never waste time or quality on unnecessary transcodes.',
    readMinutes: 4,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'convert-video',
    primaryToolLabel: 'Open Universal Converter',
    primaryToolPitch: 'Automatically detects lossless stream-copy eligibility (MOV/MKV/TS → MP4) before falling back to hardware encode.',
    sections: [
      {
        heading: 'Container vs. Codec in 30 seconds',
        paragraphs: [
          'Think of MP4, MOV, MKV, and WebM as shipping boxes (containers), and H.264, HEVC, VP9, and AAC as the items inside (codecs).',
          'If your MOV file already holds H.264 video and AAC audio, moving it into an MP4 box is a lossless remux (stream copy)—zero pixels are touched, and a 500 MB file finishes in about a second.',
        ],
      },
      {
        heading: 'Operations that work losslessly vs. operations that require encoding',
        paragraphs: [
          'Knowing which edits preserve original compressed packets saves hours of rendering:',
        ],
        bullets: [
          'Lossless fast path: MOV ↔ MP4 remux, MKV/TS → MP4 remux, full-track Mute, keyframe Trim, 90°/180° container rotation, and container metadata stripping.',
          'Requires re-encoding: Target-MB compression, cropping/blur-fill, color filters, watermarks, speed changes, and HEVC → H.264 or WebM → MP4 codec conversion.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why is lossless keyframe trimming sometimes off by a fraction of a second?',
        a: 'Compressed video stores full I-frames (keyframes) every 1–5 seconds. Stream-copy trimming snaps to the nearest keyframe; switch to Frame-Accurate mode when exact single-frame precision matters.',
      },
      {
        q: 'Can I convert WebM to MP4 losslessly?',
        a: 'Usually no—WebM holds VP8/VP9/AV1 + Opus, whereas universal MP4 playback requires H.264 + AAC, so transcoding is required for broad compatibility.',
      },
      {
        q: 'How can I check what codec is inside my video file?',
        a: 'Drop the file into Busy Bee’s Technical Video Spec Inspector to read its container, video codec, audio codec, FPS, and HDR tags in milliseconds.',
      },
    ],
    relatedCalcSlugs: ['video-file-size-calculator'],
    relatedSpecSlugs: [],
    relatedToolSlugs: ['convert-video', 'mov-to-mp4', 'trim-video'],
  },
  {
    slug: 'send-video-by-email-gmail-outlook-25mb',
    category: 'error-fix',
    title: 'How to Email a Large Video Under Gmail’s 25 MB Limit',
    description: 'Gmail and Outlook block video attachments above 25 MB. Here is how to shrink client approvals and clips under 24 MB locally without Google Drive links.',
    headline: 'How to Send a Video by Email Under Gmail & Outlook’s 25 MB Cap',
    subheadline: 'Fit clean, playable MP4 attachments directly inside email threads without broken cloud share permissions.',
    readMinutes: 3,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'compress-video-for-email',
    primaryToolLabel: 'Compress for Email (25 MB)',
    primaryToolPitch: 'Targets 24 MB with universal H.264 + AAC so every mail client plays your attachment cleanly.',
    sections: [
      {
        heading: 'Why 25 MB emails fail at 19–22 MB (Base64 overhead!)',
        paragraphs: [
          'Email servers encode binary attachments in Base64, which inflates file size by roughly 33%. A 20 MB MP4 becomes ~26.6 MB in transit—causing Outlook or corporate Exchange servers to bounce it.',
          'Targeting 18–22 MB for strict corporate servers (or 24 MB for Gmail-to-Gmail) guarantees reliable delivery without tripping attachment limits.',
        ],
      },
      {
        heading: 'Keeping presentations and screen recordings sharp',
        paragraphs: [
          'For 2–5 minute screen demos, 720p H.264 at 600–1,000 kbps with 96 kbps mono/stereo audio keeps UI text crisp while comfortably fitting under 20 MB.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Why did Gmail convert my 24 MB video into a Google Drive link?',
        a: 'Base64 MIME encoding plus email body/headers can push a 24 MB file over Gmail’s 25 MB message envelope. Compressing to 18–20 MB keeps it as a direct attachment.',
      },
      {
        q: 'What is Outlook and Apple Mail’s video attachment limit?',
        a: 'Outlook.com caps standard attachments at 20–25 MB (many corporate Exchange servers cap at 20 MB), and Apple Mail defaults to 20 MB before prompting Mail Drop.',
      },
      {
        q: 'Is MP4 better than MOV for email attachments?',
        a: 'Yes. H.264 MP4 plays natively on Windows, macOS, iOS, and Android, whereas iPhone HEVC .MOV attachments frequently fail on older Windows PCs.',
      },
    ],
    relatedCalcSlugs: ['video-bitrate-calculator'],
    relatedSpecSlugs: ['gmail-video-limits'],
    relatedToolSlugs: ['compress-video-for-email', 'compress-video-under-25mb', 'mov-to-mp4'],
  },
  {
    slug: 'extract-clean-audio-mp3-wav-flac-from-video',
    category: 'workflow',
    title: 'How to Extract MP3, WAV & FLAC Audio From Any Video',
    description: 'Choose the right audio format when pulling sound from MP4 or MOV recordings: lossless copy vs. 320 kbps MP3 vs. 16-bit PCM WAV vs. FLAC.',
    headline: 'How to Extract Clean MP3, WAV, or FLAC Audio From Video',
    subheadline: 'Pick the right audio format for podcasts, DAWs, transcription, and mobile listening—100% locally.',
    readMinutes: 3,
    publishedDate: '2026-12-03',
    updatedDate: '2026-12-03',
    primaryToolSlug: 'extract-audio',
    primaryToolLabel: 'Open Audio Extractor',
    primaryToolPitch: 'Pull original streams losslessly in <1s, or export 320 kbps MP3, 16-bit WAV, or lossless FLAC locally.',
    sections: [
      {
        heading: 'Which audio format should you export?',
        paragraphs: [
          'Matching the output format to your next step avoids bloated files and double lossy compression:',
        ],
        bullets: [
          'Original Copy: Fastest (<1s) with zero re-encoding — keeps the exact AAC/Opus stream from the video.',
          'MP3 (192–320 kbps): Best universal compatibility for podcasts, voice memos, and sharing.',
          'WAV (16-bit PCM): Best for editing in Premiere Pro, Logic, Audacity, or Ableton without decode lag.',
          'FLAC: Lossless compression (~45% smaller than WAV) for archiving high-quality PCM video recordings. Note: converting a lossy AAC video track to FLAC preserves it faithfully, but cannot restore detail already discarded by AAC.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Does converting MP4 to FLAC improve the sound quality of a phone video?',
        a: 'No. Phone videos typically record lossy AAC audio. Exporting to FLAC or WAV prevents any further generation loss during editing, but it cannot recover frequencies already removed during recording.',
      },
      {
        q: 'What MP3 bitrate is best for spoken voice vs. music?',
        a: '128–192 kbps MP3 is transparent for interviews, lectures, and podcasts; choose 320 kbps MP3 for music performances.',
      },
      {
        q: 'Can I extract audio from 10 videos at once?',
        a: 'Yes. Busy Bee’s Batch Queue lets you extract MP3 audio from up to 25 videos locally and download them in one ZIP.',
      },
    ],
    relatedCalcSlugs: ['video-loudness-lufs-calculator'],
    relatedSpecSlugs: [],
    relatedToolSlugs: ['extract-audio', 'mp4-to-mp3', 'video-to-wav', 'video-to-flac'],
  },
];

export function getGuideBySlug(slug: string): TofuGuideEntry | undefined {
  return TOFU_GUIDES.find((g) => g.slug === slug);
}

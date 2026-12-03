import type { WorkedExample } from '@/lib/seo-types';
import type { ToolPresetOverride } from '@/store/studioStore';

export interface BofuStep {
  title: string;
  detail: string;
}

export interface BofuEnrichment {
  uniqueIntro: string;
  workedExample: WorkedExample;
  steps: BofuStep[];
  honestLimits: string[];
  faqs: { q: string; a: string }[];
  relatedGuideSlugs: string[];
  relatedSpecSlugs: string[];
  relatedCalcSlugs: string[];
  relatedCompareSlugs: string[];
}

export interface BofuSeedInput {
  slug: string;
  headline: string;
  subheadline: string;
  category: 'core' | 'compress' | 'convert' | 'workflow';
  preset: ToolPresetOverride;
}

function getToolContext(seed: BofuSeedInput): {
  modeLabel: string;
  inputSample: string;
  settingsSample: string;
  outputSample: string;
  limits: string[];
  guides: string[];
  specs: string[];
  calcs: string[];
  compares: string[];
} {
  const { tool } = seed.preset;
  const targetMb = seed.preset.compress?.targetMb;
  const slug = seed.slug;

  if (tool === 'compress') {
    const mb = targetMb ?? 10;
    const is4k = slug.includes('4k');
    return {
      modeLabel: 'Hardware WebCodecs · BPP Auto-Scale',
      inputSample: is4k ? '4K 60fps MP4 · 420 MB · 45s' : `1080p phone MP4 · ${Math.max(48, mb * 6)} MB · 42s`,
      settingsSample: is4k ? 'Balanced 1080p H.264 + AAC 128k' : `Target ${mb} MB · H.264 + 96k AAC · BPP guard`,
      outputSample: is4k ? '1080p H.264 MP4 · 38.4 MB' : `720p H.264 MP4 · ${(mb * 0.94).toFixed(1)} MB`,
      limits: [
        'Very long clips squeezed into tiny MB targets (for example 10 minutes into 8 MB) will step down to 480p/360p to prevent severe macroblocking.',
        'Large multi-gigabyte 4K files encode significantly faster on desktop Chrome, Edge, or Safari than on low-RAM mobile devices.',
      ],
      guides: ['discord-file-too-large-without-nitro', 'compress-confidential-videos-offline'],
      specs: slug.includes('discord')
        ? ['discord-video-limits']
        : slug.includes('whatsapp')
          ? ['whatsapp-video-limits']
          : slug.includes('email')
            ? ['gmail-video-limits']
            : slug.includes('slack')
              ? ['slack-video-limits']
              : slug.includes('shopify')
                ? ['shopify-video-limits']
                : slug.includes('linkedin')
                  ? ['linkedin-video-limits']
                  : slug.includes('canvas')
                    ? ['canvas-lms-video-limits']
                    : slug.includes('github')
                      ? ['github-video-limits']
                      : ['discord-video-limits', 'gmail-video-limits'],
      calcs: ['video-bitrate-calculator', 'video-file-size-calculator'],
      compares: ['h264-vs-h265-hevc'],
    };
  }

  if (tool === 'convert') {
    const target = (seed.preset.convert?.targetContainer ?? 'mp4').toUpperCase();
    const streamCopy = Boolean(seed.preset.convert?.preferStreamCopy);
    return {
      modeLabel: streamCopy ? 'Lossless Stream-Copy Fast Path' : 'Hardware WebCodecs Transcode',
      inputSample: slug.startsWith('mkv')
        ? 'OBS recording.mkv · 310 MB · H.264/AAC'
        : slug.startsWith('mov')
          ? 'iPhone_clip.mov · 145 MB · H.264/AAC'
          : slug.startsWith('webm')
            ? 'capture.webm · 42 MB · VP9/Opus'
            : slug.startsWith('avi')
              ? 'legacy_clip.avi · 88 MB · Xvid'
              : `source_video · 120 MB → .${target}`,
      settingsSample: streamCopy ? `Container ${target} · Copy compatible packets` : `Container ${target} · H.264 + AAC transcode`,
      outputSample: streamCopy ? `export.${target.toLowerCase()} · ~120 MB (~1s)` : `export.${target.toLowerCase()} · Universal H.264`,
      limits: [
        'Instant lossless remuxing applies only when the source video/audio codecs are natively valid inside the target container; incompatible tracks automatically transcode.',
        'Legacy containers (AVI, WMV, FLV) use the self-hosted lazy WASM fallback, which runs slower than hardware WebCodecs.',
      ],
      guides: ['lossless-remuxing-vs-re-encoding-explained', 'why-obs-mkv-wont-open-in-premiere'],
      specs: ['discord-video-limits', 'canvas-lms-video-limits'],
      calcs: ['video-file-size-calculator'],
      compares: slug.includes('mkv')
        ? ['mkv-vs-mp4', 'remux-vs-transcode']
        : slug.includes('webm')
          ? ['webm-vs-mp4', 'remux-vs-transcode']
          : slug.includes('hevc') || slug.includes('h265')
            ? ['h264-vs-h265-hevc', 'hdr-vs-sdr-rec709']
            : ['mov-vs-mp4', 'remux-vs-transcode'],
    };
  }

  if (tool === 'iphone-fix') {
    return {
      modeLabel: 'Rec.709 H.264 Conversion + Baked Rotation',
      inputSample: 'IMG_4821.MOV · 10-bit HLG HDR · 185 MB',
      settingsSample: '8-bit Rec.709 H.264 MP4 · Bake portrait matrix',
      outputSample: 'IMG_4821_rec709.mp4 · Universal SDR playback',
      limits: [
        'Browser HDR decoding varies slightly across Chrome, Safari, and Firefox; inspect color tags in Video Spec Inspector if working with proprietary Dolby Vision profiles.',
        'Re-encoding 4K 60fps HDR footage uses more memory than standard 1080p SDR clips—desktop browsers handle long 4K files best.',
      ],
      guides: ['why-iphone-videos-look-washed-out'],
      specs: ['instagram-reels-video-specs', 'discord-video-limits', 'x-twitter-video-specs'],
      calcs: ['video-file-size-calculator'],
      compares: ['hdr-vs-sdr-rec709', 'h264-vs-h265-hevc'],
    };
  }

  if (tool === 'resize-crop') {
    const ratio = seed.preset.resizeCrop?.aspectPreset ?? '9:16';
    const fit = seed.preset.resizeCrop?.fitMode ?? 'blur-fill';
    return {
      modeLabel: fit === 'blur-fill' ? 'GPU Gaussian Blur-Fill Reframe' : 'Exact Focal Crop Encode',
      inputSample: 'youtube_clip.mp4 · 1920×1080 (16:9) · 35s',
      settingsSample: `Target ${ratio} · ${fit === 'blur-fill' ? 'Blur-Fill background' : 'Center Crop-to-Fill'}`,
      outputSample: `${ratio} H.264 MP4 · Clean mobile vertical export`,
      limits: [
        'Reframing modifies pixels and therefore always performs a clean WebCodecs H.264 encode rather than a stream copy.',
        'This tool provides static focal positioning and blur-fill rather than automated AI face tracking across moving speakers.',
      ],
      guides: ['repurpose-16-9-youtube-to-reels-tiktok-shorts'],
      specs: ['instagram-reels-video-specs', 'tiktok-video-specs', 'youtube-shorts-specs'],
      calcs: ['aspect-ratio-crop-calculator'],
      compares: ['remux-vs-transcode'],
    };
  }

  if (tool === 'extract-audio') {
    const fmt = (seed.preset.extractAudio?.format ?? 'mp3').toUpperCase();
    return {
      modeLabel: fmt === 'COPY' ? 'Lossless Demux (<1s)' : `Local ${fmt} Audio Encoder`,
      inputSample: 'interview_clip.mp4 · 12 min · AAC stereo',
      settingsSample: `Format ${fmt}${fmt === 'MP3' ? ' · 192–320 kbps' : ''}`,
      outputSample: `interview_clip.${fmt.toLowerCase()} · Ready for DAW or share`,
      limits: [
        'Extracting to WAV or FLAC preserves the source audio without extra generational loss, but cannot restore frequencies already discarded by a lossy phone AAC recording.',
        'Original stream-copy extraction is instant; encoding long 1-hour tracks to MP3/FLAC runs locally on your CPU.',
      ],
      guides: ['extract-clean-audio-mp3-wav-flac-from-video'],
      specs: ['youtube-shorts-specs'],
      calcs: ['video-loudness-lufs-calculator'],
      compares: ['mp3-vs-wav-vs-flac'],
    };
  }

  if (tool === 'strip-metadata') {
    return {
      modeLabel: 'Lossless Container Remux + Metadata Scan',
      inputSample: 'phone_video.mov · Contains ISO-6709 GPS & device tags',
      settingsSample: 'Strip container metadata + post-export verification scan',
      outputSample: 'phone_video_clean.mp4 · Same quality, standard tags cleared',
      limits: [
        'Metadata stripping clears standard container GPS and device fields without re-encoding, but cannot remove visual clues inside pixels (use Blur Video for faces/plates).',
        'Exotic proprietary camera telemetry boxes outside standard MP4/MOV atoms should always be re-checked with MediaInfo if strict anonymity is required.',
      ],
      guides: ['check-and-remove-hidden-gps-from-video', 'blur-faces-and-license-plates-dashcam'],
      specs: ['gmail-video-limits', 'discord-video-limits'],
      calcs: [],
      compares: ['remux-vs-transcode'],
    };
  }

  if (tool === 'blur-video') {
    return {
      modeLabel: 'Local Region Blur Redaction',
      inputSample: 'screen_demo.mp4 · 1080p · Sensitive email visible',
      settingsSample: 'Positioned Gaussian blur box · Live frame preview',
      outputSample: 'screen_demo_redacted.mp4 · Permanently blurred pixels',
      limits: [
        'Uses a positioned blur region ideal for screen recordings, notifications, watermarks, and stationary objects rather than automated moving-object tracking.',
        'Always scrub through the exported MP4 to verify sensitive details stay covered across every frame.',
      ],
      guides: ['blur-faces-and-license-plates-dashcam', 'compress-confidential-videos-offline'],
      specs: ['slack-video-limits', 'github-video-limits'],
      calcs: [],
      compares: ['remux-vs-transcode'],
    };
  }

  if (tool === 'gif') {
    return {
      modeLabel: '256-Color Median-Cut GIF89a',
      inputSample: 'ui_bug.mp4 · 5s · 1080p',
      settingsSample: '480px wide · 15 FPS · Floyd-Steinberg dithering',
      outputSample: 'ui_bug.gif · ~2.8 MB crisp looping animation',
      limits: [
        'GIF89a is inherently limited to 256 colors per frame and grows large past 10–15 seconds—keep clips short or use MP4 for longer demos.',
        'Turn dithering off for flat UI screen captures to shrink file size noticeably.',
      ],
      guides: ['compress-confidential-videos-offline'],
      specs: ['github-video-limits', 'slack-video-limits'],
      calcs: ['gif-file-size-estimator'],
      compares: ['webm-vs-mp4'],
    };
  }

  if (tool === 'change-fps') {
    return {
      modeLabel: 'Constant Frame Rate Retiming',
      inputSample: 'zoom_vfr_capture.mp4 · Variable FPS · 8 min',
      settingsSample: 'Target 30 FPS constant cadence · H.264 MP4',
      outputSample: 'zoom_cfr_30fps.mp4 · Editor-ready sync',
      limits: [
        'Frame-rate conversion duplicates or drops frames on a clean cadence rather than fabricating AI optical-flow frames.',
        'Changing FPS requires a full video re-encode so desktop browsers handle long recordings fastest.',
      ],
      guides: ['why-vfr-audio-goes-out-of-sync'],
      specs: ['youtube-shorts-specs', 'x-twitter-video-specs'],
      calcs: ['video-file-size-calculator'],
      compares: ['cfr-vs-vfr-video'],
    };
  }

  if (tool === 'split-video') {
    return {
      modeLabel: 'Multi-Segment Splitter + Streaming ZIP',
      inputSample: 'story_clip.mp4 · 2 min 15 sec · 1080p',
      settingsSample: 'Split every 30 seconds · Ordered ZIP archive',
      outputSample: '5 ready MP4 segments inside one ZIP download',
      limits: [
        'Fast keyframe splitting aligns cuts to nearby keyframes (usually within 1–2 seconds) for instant speed.',
        'Very long videos with dozens of segments consume more browser storage; download and clear between large batches.',
      ],
      guides: ['whatsapp-video-size-fix'],
      specs: ['whatsapp-video-limits', 'instagram-reels-video-specs'],
      calcs: ['video-file-size-calculator'],
      compares: ['remux-vs-transcode'],
    };
  }

  if (tool === 'trim' || tool === 'mute' || tool === 'rotate-speed') {
    const lossless = tool === 'mute' || (tool === 'trim' && seed.preset.trim?.mode === 'lossless') || (tool === 'rotate-speed' && seed.preset.rotateSpeed?.bakePixels === false);
    return {
      modeLabel: lossless ? 'Lossless Stream-Copy Fast Path' : 'Hardware WebCodecs Transform',
      inputSample: 'raw_clip.mp4 · 1080p · 95 MB',
      settingsSample: seed.subheadline.slice(0, 56),
      outputSample: lossless ? 'Instant export · 100% original video quality' : 'Clean H.264 MP4 · Browser-rendered locally',
      limits: [
        lossless
          ? 'Keyframe-aligned stream copy is instantaneous; switch to frame-accurate/pixel-bake mode when exact single-frame cuts or universal player rotation are required.'
          : 'Speed changes, flips, and middle-cut splices re-encode affected frames locally using your browser’s hardware encoder.',
        'Runs 100% inside your browser tab without uploading footage to any external server.',
      ],
      guides: ['lossless-remuxing-vs-re-encoding-explained', 'repurpose-16-9-youtube-to-reels-tiktok-shorts'],
      specs: ['instagram-reels-video-specs', 'tiktok-video-specs'],
      calcs: tool === 'rotate-speed' ? ['timelapse-speed-calculator'] : ['video-file-size-calculator'],
      compares: ['remux-vs-transcode'],
    };
  }

  // Remaining studio tools (merge, batch, extract-frames, volume-boost, loop-video, video-inspector, reverse-video, watermark, color-filter, replace-audio, fade-video, timelapse, letterbox, image-to-video, vignette, frame-video, normalize-audio)
  return {
    modeLabel: tool === 'video-inspector' ? 'Zero-Encode Instant Metadata Probe' : '100% Local Browser Studio Engine',
    inputSample: tool === 'image-to-video' ? 'cover.png + episode.mp3 (4 min)' : 'source_clip.mp4 · 1080p · 65 MB',
    settingsSample: seed.headline,
    outputSample: tool === 'extract-frames' ? 'Full-res PNG/JPG/WebP stills or burst ZIP' : tool === 'video-inspector' ? 'Copyable codec, FPS, HDR & bitrate report' : 'Clean watermark-free local export',
    limits: [
      tool === 'reverse-video'
        ? 'Reversing frames requires decoding and buffering frames in memory, so keep clips short (under 15 seconds) for smooth browser performance.'
        : tool === 'normalize-audio'
          ? 'Peak leveling raises quiet recordings cleanly against a -1 dB ceiling; for strict broadcast EBU R128 integrated LUFS compliance, verify in a dedicated loudness meter.'
          : 'Processing speed and maximum file size depend on your device’s available RAM and browser WebCodecs hardware support.',
      'Zero files are ever uploaded—works completely offline once loaded.',
    ],
    guides: ['compress-confidential-videos-offline', 'repurpose-16-9-youtube-to-reels-tiktok-shorts'],
    specs: ['instagram-reels-video-specs', 'youtube-shorts-specs'],
    calcs:
      tool === 'timelapse'
        ? ['timelapse-speed-calculator']
        : tool === 'volume-boost' || tool === 'normalize-audio'
          ? ['video-loudness-lufs-calculator']
          : ['video-file-size-calculator'],
    compares: ['remux-vs-transcode'],
  };
}

export function buildBofuEnrichment(seed: BofuSeedInput): BofuEnrichment {
  const ctx = getToolContext(seed);
  const label = seed.headline;

  const uniqueIntro = `${label} is pre-configured to handle this exact workflow right inside your browser: ${seed.subheadline} Instead of uploading large footage to remote queues or dealing with free-tier watermarks, Busy Bee runs directly on your device’s hardware so your files stay private and ready to share.`;

  const steps: BofuStep[] = [
    {
      title: `Drop your video into ${label}`,
      detail: `Drag and drop an MP4, MOV, MKV, or WebM file directly onto the studio stage above. Nothing is uploaded—the file is read locally from your disk.`,
    },
    {
      title: `Review the pre-loaded ${label} settings`,
      detail: `Busy Bee pre-selects sensible defaults (${ctx.settingsSample}). Adjust quality, trim range, or output format with live preview before exporting.`,
    },
    {
      title: 'Export locally with zero watermarks',
      detail: `Click Export to process via ${ctx.modeLabel} and save the finished file directly to your computer or mobile Share Sheet.`,
    },
  ];

  // 100% unique, intent-specific FAQs per slug (zero duplicate question strings across the entire site)
  const faqs = [
    {
      q: `How does ${label} process videos without uploading them?`,
      a: `${label} runs entirely inside your local browser tab using WebCodecs, Canvas/GPU compositing, and OPFS streaming. Zero bytes of your footage leave your device, and you can verify this in DevTools or Airplane Mode.`,
    },
    {
      q: `What settings work best in ${label} for sharp results?`,
      a: `Start with the pre-configured defaults (${ctx.settingsSample}). For tight size budgets or older players, stick to 8-bit H.264 MP4 with AAC audio and check the live preview before saving.`,
    },
    {
      q: `Are there watermarks, sign-ups, or daily caps on ${label}?`,
      a: `No. ${label} is free, watermark-free, and requires no account. Limits come only from your browser’s hardware memory rather than artificial cloud paywalls.`,
    },
  ];

  return {
    uniqueIntro,
    workedExample: {
      scenario: `Typical real-world export using ${label} on a standard browser with zero cloud uploads.`,
      inputLabel: ctx.inputSample,
      settingsSummary: ctx.settingsSample,
      outputLabel: ctx.outputSample,
      processingPath: ctx.modeLabel,
    },
    steps,
    honestLimits: ctx.limits,
    faqs,
    relatedGuideSlugs: ctx.guides,
    relatedSpecSlugs: ctx.specs,
    relatedCalcSlugs: ctx.calcs,
    relatedCompareSlugs: ctx.compares,
  };
}

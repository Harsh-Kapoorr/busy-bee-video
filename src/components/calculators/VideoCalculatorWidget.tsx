import React, { useMemo, useState } from 'react';
import type { CalculatorKind } from '@/data/tofu-calculators';

interface Props {
  kind: CalculatorKind;
  basePath: string;
}

function roundEven(n: number): number {
  return Math.max(2, Math.round(n / 2) * 2);
}

export const VideoCalculatorWidget: React.FC<Props> = ({ kind, basePath }) => {
  const base = basePath.replace(/\/+$/, '');

  // Shared / per-mode state
  const [durationSec, setDurationSec] = useState(60);
  const [videoKbps, setVideoKbps] = useState(5000);
  const [audioKbps, setAudioKbps] = useState(128);
  const [targetMb, setTargetMb] = useState(10);

  // Aspect ratio state
  const [srcW, setSrcW] = useState(1920);
  const [srcH, setSrcH] = useState(1080);
  const [targetRatio, setTargetRatio] = useState<'9:16' | '4:5' | '1:1' | '16:9' | '2.39:1'>('9:16');

  // GIF state
  const [gifDuration, setGifDuration] = useState(6);
  const [gifWidth, setGifWidth] = useState(480);
  const [gifFps, setGifFps] = useState(15);
  const [gifDither, setGifDither] = useState(true);

  // Timelapse state
  const [tlSourceMin, setTlSourceMin] = useState(10);
  const [tlTargetSec, setTlTargetSec] = useState(30);

  // Loudness state
  const [platformTarget, setPlatformTarget] = useState<-14 | -16 | -23>(-14);
  const [measuredLufs, setMeasuredLufs] = useState(-22);
  const [measuredPeak, setMeasuredPeak] = useState(-6);

  const fileSizeResult = useMemo(() => {
    const totalKbps = videoKbps + audioKbps;
    const mb = ((totalKbps * durationSec) / 8192) * 1.03;
    const gb = mb / 1024;
    return { mb, gb, totalKbps };
  }, [durationSec, videoKbps, audioKbps]);

  const bitrateResult = useMemo(() => {
    const totalBudgetKbps = (targetMb * 8192 * 0.96) / Math.max(1, durationSec);
    const vKbps = Math.max(120, Math.round(totalBudgetKbps - audioKbps));
    const bpp1080 = (vKbps * 1000) / (1920 * 1080 * 30);
    const bpp720 = (vKbps * 1000) / (1280 * 720 * 30);
    let recommendedRes = '1080p (1920×1080)';
    let reason = 'Bitrate supports crisp Full HD detail.';
    if (bpp1080 < 0.065 && bpp720 >= 0.065) {
      recommendedRes = '720p (1280×720)';
      reason = 'Downscaling to 720p avoids 1080p macroblocking at this budget.';
    } else if (bpp720 < 0.065) {
      recommendedRes = '480p (854×480)';
      reason = 'Long clip for this MB cap — 480p preserves clean motion and text.';
    }
    return { vKbps, bpp1080, bpp720, recommendedRes, reason };
  }, [targetMb, durationSec, audioKbps]);

  const aspectResult = useMemo(() => {
    const ratioMap: Record<typeof targetRatio, number> = {
      '9:16': 9 / 16,
      '4:5': 4 / 5,
      '1:1': 1,
      '16:9': 16 / 9,
      '2.39:1': 2.39,
    };
    const r = ratioMap[targetRatio];
    const srcRatio = srcW / Math.max(1, srcH);
    let cropW = srcW;
    let cropH = srcH;
    if (srcRatio > r) {
      cropW = roundEven(srcH * r);
    } else {
      cropH = roundEven(srcW / r);
    }
    const keptPct = Math.round(((cropW * cropH) / (srcW * srcH)) * 100);
    const lostPct = Math.max(0, 100 - keptPct);
    return { cropW, cropH, keptPct, lostPct };
  }, [srcW, srcH, targetRatio]);

  const gifResult = useMemo(() => {
    const height = roundEven((gifWidth * 9) / 16);
    const frames = gifDuration * gifFps;
    // Empirically grounded LZW estimate (~0.38 bytes/pixel/frame for natural motion, +18% with dithering)
    const bytesPerPixel = gifDither ? 0.36 : 0.28;
    const gifMb = (frames * gifWidth * height * bytesPerPixel) / (1024 * 1024);
    const mp4Mb = ((1200 * gifDuration) / 8192) * 1.03;
    return { height, frames, gifMb, mp4Mb };
  }, [gifDuration, gifWidth, gifFps, gifDither]);

  const timelapseResult = useMemo(() => {
    const sourceSec = tlSourceMin * 60;
    const multiplier = sourceSec / Math.max(1, tlTargetSec);
    const nearestPreset = [2, 4, 8, 16, 32].reduce((prev, curr) =>
      Math.abs(curr - multiplier) < Math.abs(prev - multiplier) ? curr : prev
    );
    const presetOutputSec = sourceSec / nearestPreset;
    return { multiplier, nearestPreset, presetOutputSec };
  }, [tlSourceMin, tlTargetSec]);

  const loudnessResult = useMemo(() => {
    const rawNeededDb = platformTarget - measuredLufs;
    const maxSafeDb = -1 - measuredPeak;
    const safeGainDb = Math.max(-12, Math.min(12, Math.min(rawNeededDb, maxSafeDb)));
    const pct = Math.round(Math.pow(10, safeGainDb / 20) * 100);
    const needsLimiter = rawNeededDb > maxSafeDb;
    return { rawNeededDb, maxSafeDb, safeGainDb, pct, needsLimiter };
  }, [platformTarget, measuredLufs, measuredPeak]);

  return (
    <div className="apple-card rounded-2xl p-5 sm:p-7 space-y-6">
      {kind === 'file-size' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Duration (seconds)</span>
                <span className="font-mono-tabular">{durationSec}s ({(durationSec / 60).toFixed(1)}m)</span>
              </div>
              <input
                type="range"
                min={5}
                max={1800}
                step={5}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Video Bitrate</span>
                <span className="font-mono-tabular">{(videoKbps / 1000).toFixed(1)} Mbps</span>
              </div>
              <input
                type="range"
                min={500}
                max={35000}
                step={250}
                value={videoKbps}
                onChange={(e) => setVideoKbps(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Audio Bitrate</span>
                <span className="font-mono-tabular">{audioKbps} kbps</span>
              </div>
              <input
                type="range"
                min={64}
                max={320}
                step={32}
                value={audioKbps}
                onChange={(e) => setAudioKbps(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Estimated File Size</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                {fileSizeResult.mb.toFixed(1)} MB
              </div>
              <div className="text-xs font-mono-tabular mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {fileSizeResult.gb.toFixed(3)} GB (incl. 3% mux overhead)
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Combined Bitrate</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1">{(fileSizeResult.totalKbps / 1000).toFixed(2)} Mbps</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Fits Discord (10 MB): {fileSizeResult.mb <= 10 ? 'Yes' : 'No — compress needed'}
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Next Action</div>
              <a href={`${base}/compress-video/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Compress to Exact MB →
              </a>
            </div>
          </div>
        </>
      )}

      {kind === 'bitrate' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Target Size</span>
                <span className="font-mono-tabular">{targetMb} MB</span>
              </div>
              <input
                type="range"
                min={2}
                max={100}
                step={1}
                value={targetMb}
                onChange={(e) => setTargetMb(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Clip Duration</span>
                <span className="font-mono-tabular">{durationSec}s</span>
              </div>
              <input
                type="range"
                min={5}
                max={600}
                step={5}
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Audio Budget</span>
                <span className="font-mono-tabular">{audioKbps} kbps</span>
              </div>
              <input
                type="range"
                min={64}
                max={256}
                step={32}
                value={audioKbps}
                onChange={(e) => setAudioKbps(Number(e.target.value))}
                className="w-full studio-range"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Discord (10 MB)', mb: 10 },
              { label: 'WhatsApp (16 MB)', mb: 16 },
              { label: 'Gmail (25 MB)', mb: 25 },
              { label: 'Slack (50 MB)', mb: 50 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setTargetMb(p.mb)}
                className="studio-control rounded-full px-3 py-1 text-xs font-medium cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Optimal Video Bitrate</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                {bitrateResult.vKbps.toLocaleString()} kbps
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Includes 4% container safety margin
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Recommended Resolution</div>
              <div className="text-lg font-bold font-mono-tabular mt-1">{bitrateResult.recommendedRes}</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{bitrateResult.reason}</div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Apply Automatically</div>
              <a href={`${base}/compress-video-under-10mb/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Compress Locally →
              </a>
            </div>
          </div>
        </>
      )}

      {kind === 'aspect-ratio' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1.5 block text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Source Width (px)</span>
              <input
                type="number"
                min={320}
                max={7680}
                step={2}
                value={srcW}
                onChange={(e) => setSrcW(Math.max(320, Number(e.target.value) || 1920))}
                className="w-full studio-control rounded-xl px-3 py-2 font-mono-tabular text-sm"
              />
            </label>
            <label className="space-y-1.5 block text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Source Height (px)</span>
              <input
                type="number"
                min={240}
                max={4320}
                step={2}
                value={srcH}
                onChange={(e) => setSrcH(Math.max(240, Number(e.target.value) || 1080))}
                className="w-full studio-control rounded-xl px-3 py-2 font-mono-tabular text-sm"
              />
            </label>
            <div className="space-y-1.5 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Target Aspect Ratio</span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {(['9:16', '4:5', '1:1', '16:9', '2.39:1'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTargetRatio(r)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular font-medium cursor-pointer"
                    style={
                      targetRatio === r
                        ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }
                        : { backgroundColor: 'var(--bg-control)', color: 'var(--text-primary)' }
                    }
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Exact Crop Box</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                {aspectResult.cropW} × {aspectResult.cropH}
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Even H.264-safe dimensions</div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Frame Area Cropped</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1">{aspectResult.lostPct}% removed</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {aspectResult.lostPct > 35 ? 'Tip: Use Blur-Fill to keep full width.' : 'Clean center crop retains most of frame.'}
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Reframe Now</div>
              <a href={`${base}/resize-crop-video/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Open Reframer Tool →
              </a>
            </div>
          </div>
        </>
      )}

      {kind === 'gif-size' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Clip Duration</span>
                <span className="font-mono-tabular">{gifDuration}s</span>
              </div>
              <input type="range" min={1} max={15} step={1} value={gifDuration} onChange={(e) => setGifDuration(Number(e.target.value))} className="w-full studio-range" />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Width (16:9)</span>
                <span className="font-mono-tabular">{gifWidth}px</span>
              </div>
              <input type="range" min={240} max={960} step={40} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="w-full studio-range" />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Frame Rate</span>
                <span className="font-mono-tabular">{gifFps} FPS</span>
              </div>
              <input type="range" min={5} max={24} step={1} value={gifFps} onChange={(e) => setGifFps(Number(e.target.value))} className="w-full studio-range" />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
            <input type="checkbox" checked={gifDither} onChange={(e) => setGifDither(e.target.checked)} />
            <span>Floyd-Steinberg dithering enabled (smoother gradients, ~25% larger)</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Estimated GIF Size</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                ~{gifResult.gifMb.toFixed(1)} MB
              </div>
              <div className="text-xs font-mono-tabular mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {gifWidth}×{gifResult.height} · {gifResult.frames} frames
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Equivalent MP4 Loop</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-emerald)' }}>
                ~{gifResult.mp4Mb.toFixed(2)} MB
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>H.264 MP4 is dramatically lighter</div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Create GIF Locally</div>
              <a href={`${base}/video-to-gif/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Open GIF Maker →
              </a>
            </div>
          </div>
        </>
      )}

      {kind === 'timelapse' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Source Recording Length</span>
                <span className="font-mono-tabular">{tlSourceMin} min</span>
              </div>
              <input type="range" min={1} max={120} step={1} value={tlSourceMin} onChange={(e) => setTlSourceMin(Number(e.target.value))} className="w-full studio-range" />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Desired Final Duration</span>
                <span className="font-mono-tabular">{tlTargetSec} sec</span>
              </div>
              <input type="range" min={5} max={180} step={5} value={tlTargetSec} onChange={(e) => setTlTargetSec(Number(e.target.value))} className="w-full studio-range" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Exact Speed Multiplier</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                {timelapseResult.multiplier.toFixed(1)}×
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>From {tlSourceMin}m to {tlTargetSec}s</div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Nearest Busy Bee Preset</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1">{timelapseResult.nearestPreset}×</div>
              <div className="text-xs font-mono-tabular mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Exports {timelapseResult.presetOutputSec.toFixed(1)}s clip
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Export Timelapse</div>
              <a href={`${base}/timelapse-video/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Open Timelapse Tool →
              </a>
            </div>
          </div>
        </>
      )}

      {kind === 'loudness' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Target Platform</span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  { label: 'YouTube/Reels (-14)', val: -14 as const },
                  { label: 'Podcast (-16)', val: -16 as const },
                  { label: 'Broadcast (-23)', val: -23 as const },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setPlatformTarget(opt.val)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                    style={
                      platformTarget === opt.val
                        ? { backgroundColor: 'var(--ink-bg)', color: 'var(--ink-fg)' }
                        : { backgroundColor: 'var(--bg-control)', color: 'var(--text-primary)' }
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Current Loudness</span>
                <span className="font-mono-tabular">{measuredLufs} LUFS</span>
              </div>
              <input type="range" min={-36} max={-8} step={1} value={measuredLufs} onChange={(e) => setMeasuredLufs(Number(e.target.value))} className="w-full studio-range" />
            </label>
            <label className="space-y-2 block">
              <div className="flex justify-between text-xs font-medium">
                <span style={{ color: 'var(--text-secondary)' }}>Current Peak Level</span>
                <span className="font-mono-tabular">{measuredPeak} dBFS</span>
              </div>
              <input type="range" min={-24} max={-1} step={1} value={measuredPeak} onChange={(e) => setMeasuredPeak(Number(e.target.value))} className="w-full studio-range" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Safe Headroom Gain</div>
              <div className="text-2xl font-bold font-mono-tabular mt-1" style={{ color: 'var(--accent-primary)' }}>
                {loudnessResult.safeGainDb >= 0 ? `+${loudnessResult.safeGainDb}` : loudnessResult.safeGainDb} dB
              </div>
              <div className="text-xs font-mono-tabular mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                ≈ {loudnessResult.pct}% volume slider
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Clipping Advisory</div>
              <div className="text-sm font-semibold mt-1">
                {loudnessResult.needsLimiter ? 'Soft Limiter Needed' : 'Clean Headroom Available'}
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Raw delta is {loudnessResult.rawNeededDb >= 0 ? `+${loudnessResult.rawNeededDb}` : loudnessResult.rawNeededDb} dB vs. {loudnessResult.maxSafeDb} dB peak room.
              </div>
            </div>
            <div className="rounded-xl p-4 studio-panel flex flex-col justify-between">
              <div className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Boost Audio Locally</div>
              <a href={`${base}/volume-booster/`} className="electric-pill-btn rounded-full px-4 py-2 text-xs font-semibold text-center mt-2">
                Open Volume Booster →
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

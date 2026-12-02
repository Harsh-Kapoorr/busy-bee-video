import React, { useMemo } from 'react';
import {
  Play,
  Loader2,
  Columns2,
  ArrowUp,
  ArrowDown,
  Trash2,
  FolderArchive,
  Download,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Plus,
} from 'lucide-react';
import { downloadZip } from 'client-zip';
import { useStudioStore } from '@/store/studioStore';
import { computeSmartCompressionPlan, canStreamCopy } from '@/engine/quality';
import { saveBlobToUserDevice } from '@/engine/io';
import { formatBytes } from './formatters';
import type {
  AudioOutputFormat,
  ContainerFormat,
  QualityTier,
  VideoCodecId,
} from '@/engine/types';

interface ToolInspectorProps {
  onRunPrimaryAction: () => void;
  onGeneratePreview: () => void;
  onAddMoreFiles: (files: File[]) => void;
}

export const ToolInspector: React.FC<ToolInspectorProps> = ({
  onRunPrimaryAction,
  onGeneratePreview,
  onAddMoreFiles,
}) => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const file = useStudioStore((s) => s.file);
  const probe = useStudioStore((s) => s.probe);
  const isProcessing = useStudioStore((s) => s.isProcessing);
  const progress = useStudioStore((s) => s.progress);
  const statusMessage = useStudioStore((s) => s.statusMessage);
  const isGeneratingPreview = useStudioStore((s) => s.isGeneratingPreview);

  const compress = useStudioStore((s) => s.compress);
  const updateCompress = useStudioStore((s) => s.updateCompress);
  const trim = useStudioStore((s) => s.trim);
  const updateTrim = useStudioStore((s) => s.updateTrim);
  const convert = useStudioStore((s) => s.convert);
  const updateConvert = useStudioStore((s) => s.updateConvert);
  const iphoneFix = useStudioStore((s) => s.iphoneFix);
  const updateIphoneFix = useStudioStore((s) => s.updateIphoneFix);
  const extractAudio = useStudioStore((s) => s.extractAudio);
  const updateExtractAudio = useStudioStore((s) => s.updateExtractAudio);
  const resizeCrop = useStudioStore((s) => s.resizeCrop);
  const updateResizeCrop = useStudioStore((s) => s.updateResizeCrop);
  const gif = useStudioStore((s) => s.gif);
  const updateGif = useStudioStore((s) => s.updateGif);
  const merge = useStudioStore((s) => s.merge);
  const updateMerge = useStudioStore((s) => s.updateMerge);
  const mergeFiles = useStudioStore((s) => s.mergeFiles);
  const reorderMergeFiles = useStudioStore((s) => s.reorderMergeFiles);
  const removeMergeFile = useStudioStore((s) => s.removeMergeFile);
  const rotateSpeed = useStudioStore((s) => s.rotateSpeed);
  const updateRotateSpeed = useStudioStore((s) => s.updateRotateSpeed);
  const batchItems = useStudioStore((s) => s.batchItems);
  const batchOperation = useStudioStore((s) => s.batchOperation);
  const setBatchOperation = useStudioStore((s) => s.setBatchOperation);

  const compressionPlan = useMemo(() => {
    if (!probe || compress.mode !== 'target-mb') return null;
    return computeSmartCompressionPlan({
      targetMb: compress.targetMb,
      durationSec: Math.max(0.5, probe.duration),
      width: probe.displayWidth || probe.width || 1280,
      height: probe.displayHeight || probe.height || 720,
      fps: probe.fps.fps || 30,
      codec: compress.codec,
      hasAudio: probe.audioTrackCount > 0 && !compress.muteAudio,
      sourceAudioBitrateBps: probe.audioBitrate,
      autoScaleBpp: compress.autoScaleBpp,
      preferredAudioBitrateKbps: compress.audioBitrateKbps,
    });
  }, [probe, compress]);

  const convertRemuxCheck = useMemo(() => {
    if (!probe) return null;
    return canStreamCopy({
      sourceVideoCodec: probe.videoCodec,
      sourceAudioCodec: probe.audioCodec,
      targetContainer: convert.targetContainer,
      requiresPixelModification: false,
      discardAudio: probe.audioTrackCount === 0,
    });
  }, [probe, convert.targetContainer]);

  const completedBatchItems = batchItems.filter((it) => it.status === 'done' && it.result);

  const handleDownloadBatchZip = async () => {
    if (completedBatchItems.length === 0) return;
    const entries = completedBatchItems.map((it) => ({
      name: it.result!.fileName,
      input: it.result!.blob,
    }));
    const zipBlob = await downloadZip(entries).blob();
    await saveBlobToUserDevice(zipBlob, `localcut-batch-${completedBatchItems.length}files.zip`);
  };

  const canExecute =
    activeTool === 'merge'
      ? mergeFiles.length >= 2
      : activeTool === 'batch'
        ? batchItems.length >= 1
        : Boolean(file && probe);

  const renderPrimaryButtonLabel = () => {
    if (isProcessing) return statusMessage || `Processing ${Math.round(progress * 100)}%...`;
    switch (activeTool) {
      case 'compress':
        return compress.mode === 'target-mb' ? `Compress to ${compress.targetMb} MB` : 'Compress Video';
      case 'trim':
        return trim.cutMode === 'remove-middle' ? 'Cut Out Selected Segment' : 'Export Trimmed Video';
      case 'convert':
        return convertRemuxCheck?.allowed && convert.preferStreamCopy
          ? `Instant Remux to .${convert.targetContainer.toUpperCase()}`
          : `Convert to .${convert.targetContainer.toUpperCase()}`;
      case 'iphone-fix':
        return 'Fix HDR & Export Rec.709 MP4';
      case 'extract-audio':
        return `Extract ${extractAudio.format === 'copy' ? 'Original Audio' : extractAudio.format.toUpperCase()}`;
      case 'mute':
        return 'Instant Mute Video';
      case 'resize-crop':
        return `Export ${resizeCrop.targetWidth}×${resizeCrop.targetHeight} Video`;
      case 'gif':
        return `Create ${gif.width}px GIF (${gif.fps}fps)`;
      case 'merge':
        return `Merge ${mergeFiles.length} Clips`;
      case 'rotate-speed':
        return 'Apply Transform & Export';
      case 'strip-metadata':
        return 'Strip All Metadata (Lossless)';
      case 'batch':
        return `Process ${batchItems.length} File${batchItems.length === 1 ? '' : 's'} Locally`;
    }
  };

  const pillBtn = (active: boolean) => ({
    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-control)',
    color: active ? '#FFFFFF' : 'var(--text-primary)',
    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
  });

  return (
    <aside className="rounded-2xl studio-panel p-4 sm:p-5 flex flex-col gap-4">
      {/* ==================== TOOL 1: COMPRESS ==================== */}
      {activeTool === 'compress' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateCompress({ mode: 'target-mb' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(compress.mode === 'target-mb')}
            >
              Exact Target MB
            </button>
            <button
              type="button"
              onClick={() => updateCompress({ mode: 'quality' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(compress.mode === 'quality')}
            >
              Perceptual Quality
            </button>
          </div>

          {compress.mode === 'target-mb' ? (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium block mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Platform Presets
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'Discord (10 MB)', mb: 10 },
                    { label: 'WhatsApp (16 MB)', mb: 16 },
                    { label: 'Email (25 MB)', mb: 25 },
                    { label: 'Slack (50 MB)', mb: 50 },
                  ].map((p) => (
                    <button
                      key={p.mb}
                      type="button"
                      onClick={() => updateCompress({ targetMb: p.mb })}
                      className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
                      style={pillBtn(compress.targetMb === p.mb)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span style={{ color: 'var(--text-secondary)' }}>Custom Target Size (MB)</span>
                  <span className="font-mono-tabular font-semibold">{compress.targetMb} MB</span>
                </div>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  step={1}
                  data-testid="compress-target-mb-input"
                  value={compress.targetMb}
                  onChange={(e) => updateCompress({ targetMb: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
                />
              </div>

              {compressionPlan?.scaleReason && (
                <div
                  className="rounded-xl p-3 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'rgba(34, 211, 238, 0.1)',
                    color: 'var(--accent-cyan)',
                    border: '1px solid rgba(34, 211, 238, 0.25)',
                  }}
                >
                  {compressionPlan.scaleReason}
                </div>
              )}

              <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
                <span style={{ color: 'var(--text-secondary)' }}>BPP Auto-Resolution Sharpness Guard</span>
                <input
                  type="checkbox"
                  checked={compress.autoScaleBpp}
                  onChange={(e) => updateCompress({ autoScaleBpp: e.target.checked })}
                  className="w-4 h-4 accent-indigo-500"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['archive', 'Archive (Lossless-like)'],
                  ['high', 'High (Recommended)'],
                  ['balanced', 'Balanced'],
                  ['small', 'Small File'],
                ] as Array<[QualityTier, string]>
              ).map(([tier, label]) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => updateCompress({ qualityTier: tier })}
                  className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(compress.qualityTier === tier)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Video Codec
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['avc', 'H.264 Universal'],
                  ['hevc', 'HEVC Compact'],
                  ['vp9', 'VP9 WebM'],
                  ['av1', 'AV1 Max Efficiency'],
                ] as Array<[VideoCodecId, string]>
              ).map(([c, label]) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateCompress({ codec: c })}
                  className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(compress.codec === c)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Mute Audio Track</span>
            <input
              type="checkbox"
              checked={compress.muteAudio}
              onChange={(e) => updateCompress({ muteAudio: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 2: TRIM ==================== */}
      {activeTool === 'trim' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateTrim({ cutMode: 'keep' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(trim.cutMode === 'keep')}
            >
              Keep Selection
            </button>
            <button
              type="button"
              onClick={() => updateTrim({ cutMode: 'remove-middle' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(trim.cutMode === 'remove-middle')}
            >
              Cut Out Middle
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Start (sec)
              </label>
              <input
                type="number"
                step={0.1}
                min={0}
                data-testid="trim-start-input"
                value={trim.startSec}
                onChange={(e) => updateTrim({ startSec: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                End (sec)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.1}
                data-testid="trim-end-input"
                value={trim.endSec}
                onChange={(e) => updateTrim({ endSec: Math.max(trim.startSec + 0.1, Number(e.target.value) || 1) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
              Cutting Engine
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateTrim({ mode: 'lossless' })}
                className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
                style={pillBtn(trim.mode === 'lossless')}
              >
                Instant Lossless
              </button>
              <button
                type="button"
                onClick={() => updateTrim({ mode: 'accurate' })}
                className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
                style={pillBtn(trim.mode === 'accurate')}
              >
                Frame-Accurate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TOOL 3: CONVERT ==================== */}
      {activeTool === 'convert' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Target Container
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['mp4', 'webm', 'mov', 'mkv'] as ContainerFormat[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  data-testid={`convert-format-${c}`}
                  onClick={() => updateConvert({ targetContainer: c })}
                  className="rounded-xl py-2 text-xs font-mono-tabular uppercase font-semibold min-h-[44px] sm:min-h-[38px] cursor-pointer"
                  style={pillBtn(convert.targetContainer === c)}
                >
                  .{c}
                </button>
              ))}
            </div>
          </div>

          {convertRemuxCheck && (
            <div
              data-testid="remux-status-banner"
              className="rounded-xl p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: convertRemuxCheck.allowed
                  ? 'rgba(16, 185, 129, 0.12)'
                  : 'rgba(99, 102, 241, 0.12)',
                color: convertRemuxCheck.allowed ? 'var(--accent-emerald)' : 'var(--accent-cyan)',
              }}
            >
              {convertRemuxCheck.allowed
                ? 'Instant Remux Available — zero re-encoding, completes in ~1 second.'
                : convertRemuxCheck.reason}
            </div>
          )}

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Auto Lossless Stream Copy when compatible</span>
            <input
              type="checkbox"
              checked={convert.preferStreamCopy}
              onChange={(e) => updateConvert({ preferStreamCopy: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 4: IPHONE HDR FIXER ==================== */}
      {activeTool === 'iphone-fix' && (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Converts iPhone 10-bit HEVC / Dolby Vision / HLG <code>.MOV</code> footage into crisp, universal 8-bit Rec.709 H.264 <code>.MP4</code> with AAC audio for Windows, Premiere, Discord, and Android.
          </p>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span>Apply GPU HDR → Rec.709 Tone Mapping</span>
            <input
              type="checkbox"
              checked={iphoneFix.toneMapHdr}
              onChange={(e) => updateIphoneFix({ toneMapHdr: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span>Bake Rotation Metadata Cleanly</span>
            <input
              type="checkbox"
              checked={iphoneFix.bakeRotation}
              onChange={(e) => updateIphoneFix({ bakeRotation: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 5: AUDIO EXTRACTOR ==================== */}
      {activeTool === 'extract-audio' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Audio Output Format
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['copy', 'Original Lossless'],
                  ['mp3', 'MP3 Universal'],
                  ['wav', 'WAV (16-bit PCM)'],
                  ['flac', 'FLAC Lossless'],
                ] as Array<[AudioOutputFormat, string]>
              ).map(([fmt, label]) => (
                <button
                  key={fmt}
                  type="button"
                  data-testid={`audio-format-${fmt}`}
                  onClick={() => updateExtractAudio({ format: fmt })}
                  className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
                  style={pillBtn(extractAudio.format === fmt)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {extractAudio.format === 'mp3' && (
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                MP3 Bitrate
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([128, 192, 320] as const).map((kbps) => (
                  <button
                    key={kbps}
                    type="button"
                    onClick={() => updateExtractAudio({ mp3BitrateKbps: kbps })}
                    className="rounded-xl py-2 text-xs font-mono-tabular min-h-[44px] sm:min-h-[36px] cursor-pointer"
                    style={pillBtn(extractAudio.mp3BitrateKbps === kbps)}
                  >
                    {kbps}k
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 6: INSTANT MUTE ==================== */}
      {activeTool === 'mute' && (
        <div className="space-y-3">
          <div
            className="rounded-xl p-3.5 text-xs leading-relaxed"
            style={{
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              color: 'var(--accent-emerald)',
            }}
          >
            Zero-reencode stream copy strips all audio tracks while keeping 100% original video packets intact.
          </div>
          {probe && (
            <div className="text-xs font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              Detected audio tracks: <strong>{probe.audioTrackCount}</strong>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 7: CROP, RESIZE & SOCIAL REFRAMER ==================== */}
      {activeTool === 'resize-crop' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Aspect Ratio Presets
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['9:16', '9:16 Reels / TikTok', 720, 1280],
                  ['16:9', '16:9 YouTube', 1280, 720],
                  ['1:1', '1:1 Square', 720, 720],
                  ['4:5', '4:5 Instagram', 720, 900],
                ] as const
              ).map(([preset, label, w, h]) => (
                <button
                  key={preset}
                  type="button"
                  data-testid={`aspect-preset-${preset.replace(':', '-')}`}
                  onClick={() =>
                    updateResizeCrop({
                      aspectPreset: preset,
                      targetWidth: w,
                      targetHeight: h,
                    })
                  }
                  className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
                  style={pillBtn(resizeCrop.aspectPreset === preset)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Background Fit Mode
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['crop', 'Crop Fill'],
                  ['blur-fill', 'Blur Fill'],
                  ['solid-fill', 'Solid Pad'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateResizeCrop({ fitMode: mode })}
                  className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(resizeCrop.fitMode === mode)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Width (px)
              </label>
              <input
                type="number"
                step={2}
                value={resizeCrop.targetWidth}
                onChange={(e) => updateResizeCrop({ targetWidth: Math.max(64, Number(e.target.value) || 640) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Height (px)
              </label>
              <input
                type="number"
                step={2}
                value={resizeCrop.targetHeight}
                onChange={(e) => updateResizeCrop({ targetHeight: Math.max(64, Number(e.target.value) || 640) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== TOOL 8: VIDEO TO GIF ==================== */}
      {activeTool === 'gif' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Start (sec)
              </label>
              <input
                type="number"
                step={0.1}
                min={0}
                value={gif.startSec}
                onChange={(e) => updateGif({ startSec: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                End (sec)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.2}
                value={gif.endSec}
                onChange={(e) => updateGif({ endSec: Math.max(gif.startSec + 0.2, Number(e.target.value) || 2) })}
                className="w-full rounded-xl px-3 py-2 text-sm font-mono-tabular studio-control min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Frame Rate
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {([10, 15, 24, 30] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => updateGif({ fps })}
                  className="rounded-xl py-2 text-xs font-mono-tabular min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(gif.fps === fps)}
                >
                  {fps}fps
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Width Preset
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {([320, 480, 640, 720] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => updateGif({ width: w })}
                  className="rounded-xl py-2 text-xs font-mono-tabular min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(gif.width === w)}
                >
                  {w}px
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Floyd-Steinberg Palette Dithering</span>
            <input
              type="checkbox"
              checked={gif.dither}
              onChange={(e) => updateGif({ dither: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 9: MULTI-CLIP MERGER ==================== */}
      {activeTool === 'merge' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Clips Queue ({mergeFiles.length}/20)
            </span>
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg studio-control text-xs cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Clips</span>
              <input
                type="file"
                multiple
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) onAddMoreFiles(Array.from(e.target.files));
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {mergeFiles.map((mf, idx) => (
              <div
                key={`${mf.name}-${idx}`}
                className="rounded-xl p-2.5 studio-control flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {idx + 1}. {mf.name}
                  </div>
                  <div className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {formatBytes(mf.size)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Move clip up"
                    onClick={() => reorderMergeFiles(idx, idx - 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg studio-panel cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move clip down"
                    onClick={() => reorderMergeFiles(idx, idx + 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg studio-panel cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove clip"
                    onClick={() => removeMergeFile(idx)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg studio-panel cursor-pointer"
                    style={{ color: 'var(--accent-rose)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateMerge({ targetWidth: 1280, targetHeight: 720 })}
              className="rounded-xl py-2 text-xs font-mono-tabular min-h-[40px] cursor-pointer"
              style={pillBtn(merge.targetWidth === 1280 && merge.targetHeight === 720)}
            >
              720p (16:9)
            </button>
            <button
              type="button"
              onClick={() => updateMerge({ targetWidth: 1080, targetHeight: 1920 })}
              className="rounded-xl py-2 text-xs font-mono-tabular min-h-[40px] cursor-pointer"
              style={pillBtn(merge.targetWidth === 1080 && merge.targetHeight === 1920)}
            >
              1080p (9:16)
            </button>
          </div>
        </div>
      )}

      {/* ==================== TOOL 10: ROTATE, FLIP & SPEED ==================== */}
      {activeTool === 'rotate-speed' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Rotation
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {([0, 90, 180, 270] as const).map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => updateRotateSpeed({ rotation: deg })}
                  className="rounded-xl py-2 text-xs font-mono-tabular min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  style={pillBtn(rotateSpeed.rotation === deg)}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateRotateSpeed({ flipH: !rotateSpeed.flipH })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
              style={pillBtn(rotateSpeed.flipH)}
            >
              Flip Horizontal
            </button>
            <button
              type="button"
              onClick={() => updateRotateSpeed({ flipV: !rotateSpeed.flipV })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[36px] cursor-pointer"
              style={pillBtn(rotateSpeed.flipV)}
            >
              Flip Vertical
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span style={{ color: 'var(--text-secondary)' }}>Playback Speed</span>
              <span className="font-mono-tabular font-semibold">{rotateSpeed.speed.toFixed(2)}×</span>
            </div>
            <div className="grid grid-cols-5 gap-1 mb-2">
              {[0.5, 1.0, 1.5, 2.0, 4.0].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => updateRotateSpeed({ speed: sp })}
                  className="rounded-lg py-1.5 text-xs font-mono-tabular min-h-[38px] sm:min-h-[32px] cursor-pointer"
                  style={pillBtn(Math.abs(rotateSpeed.speed - sp) < 0.01)}
                >
                  {sp}×
                </button>
              ))}
            </div>
            <input
              type="range"
              min={0.25}
              max={4}
              step={0.25}
              value={rotateSpeed.speed}
              onChange={(e) => updateRotateSpeed({ speed: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </div>

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Bake Pixels for Legacy Players</span>
            <input
              type="checkbox"
              checked={rotateSpeed.bakePixels}
              onChange={(e) => updateRotateSpeed({ bakePixels: e.target.checked })}
              className="w-4 h-4 accent-indigo-500"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 11: PRIVACY METADATA STRIPPER ==================== */}
      {activeTool === 'strip-metadata' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Forensic Metadata Risk Inspector</span>
            <span className="font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              {probe?.metadataTags.length ?? 0} tags found
            </span>
          </div>

          {probe && probe.metadataTags.length > 0 ? (
            <div
              data-testid="metadata-risk-table"
              className="space-y-1.5 max-h-60 overflow-y-auto"
            >
              {probe.metadataTags.map((tag, i) => (
                <div
                  key={`${tag.key}-${i}`}
                  className="rounded-xl p-2.5 studio-control text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold truncate">{tag.key}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase shrink-0"
                      style={{
                        backgroundColor:
                          tag.risk === 'high'
                            ? 'rgba(244, 63, 94, 0.16)'
                            : tag.risk === 'medium'
                              ? 'rgba(245, 158, 11, 0.16)'
                              : 'rgba(148, 163, 184, 0.16)',
                        color:
                          tag.risk === 'high'
                            ? 'var(--accent-rose)'
                            : tag.risk === 'medium'
                              ? 'var(--accent-amber)'
                              : 'var(--text-secondary)',
                      }}
                    >
                      {tag.risk} risk
                    </span>
                  </div>
                  <div className="font-mono-tabular break-all" style={{ color: 'var(--accent-cyan)' }}>
                    {tag.value}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {tag.description}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl p-3 studio-control text-xs flex items-center gap-2" style={{ color: 'var(--accent-emerald)' }}>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>No GPS or device metadata tags detected in this file.</span>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 12: BATCH QUEUE MODE ==================== */}
      {activeTool === 'batch' && (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Batch Operation
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['compress', 'Compress (10MB)'],
                  ['convert', 'Remux to MP4'],
                  ['mute', 'Mute All'],
                  ['extract-audio', 'Extract MP3'],
                  ['strip-metadata', 'Strip Metadata'],
                ] as const
              ).map(([op, label]) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setBatchOperation(op)}
                  className="rounded-xl px-2.5 py-2 text-xs font-medium min-h-[40px] cursor-pointer"
                  style={pillBtn(batchOperation === op)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 max-h-52 overflow-y-auto">
            {batchItems.map((it) => (
              <div
                key={it.id}
                className="rounded-xl p-2.5 studio-control text-xs flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-medium truncate">{it.file.name}</div>
                  <div className="font-mono-tabular text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {it.status === 'processing'
                      ? `${Math.round(it.progress * 100)}%`
                      : it.status === 'done' && it.result
                        ? `Done • ${formatBytes(it.result.sizeBytes)}`
                        : it.status === 'error'
                          ? it.error
                          : formatBytes(it.file.size)}
                  </div>
                </div>
                {it.status === 'done' && it.result ? (
                  <button
                    type="button"
                    onClick={() => saveBlobToUserDevice(it.result!.blob, it.result!.fileName)}
                    className="p-2 rounded-lg studio-panel cursor-pointer"
                    style={{ color: 'var(--accent-emerald)' }}
                    aria-label="Download processed file"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                ) : it.status === 'error' ? (
                  <XCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-rose)' }} />
                ) : it.status === 'processing' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" style={{ color: 'var(--accent-primary)' }} />
                ) : (
                  <CheckCircle2 className="w-4 h-4 opacity-30 shrink-0" />
                )}
              </div>
            ))}
          </div>

          {completedBatchItems.length > 0 && (
            <button
              type="button"
              data-testid="download-batch-zip-btn"
              onClick={handleDownloadBatchZip}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-white min-h-[44px] cursor-pointer"
              style={{ backgroundColor: 'var(--accent-emerald)' }}
            >
              <FolderArchive className="w-4 h-4" />
              <span>Download All ({completedBatchItems.length}) as ZIP</span>
            </button>
          )}
        </div>
      )}

      {/* ==================== 3-SECOND SPLIT PREVIEW BUTTON ==================== */}
      {(activeTool === 'compress' || activeTool === 'iphone-fix') && file && probe && (
        <button
          type="button"
          data-testid="generate-preview-btn"
          disabled={isGeneratingPreview || isProcessing}
          onClick={onGeneratePreview}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium min-h-[44px] studio-control cursor-pointer disabled:opacity-50"
        >
          {isGeneratingPreview ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Columns2 className="w-4 h-4" style={{ color: 'var(--accent-cyan)' }} />
          )}
          <span>{isGeneratingPreview ? 'Encoding 3s Preview...' : '3s Before/After Split Preview'}</span>
        </button>
      )}

      {/* ==================== PRIMARY EXPORT CTA ==================== */}
      <div className="pt-1 space-y-2">
        <button
          type="button"
          data-testid="run-export-btn"
          disabled={!canExecute || isProcessing}
          onClick={onRunPrimaryAction}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white min-h-[48px] transition cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          {isProcessing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
          <span>{renderPrimaryButtonLabel()}</span>
        </button>

        {isProcessing && (
          <div className="space-y-1">
            <div className="w-full h-2 rounded-full overflow-hidden studio-control">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.max(4, Math.round(progress * 100))}%`,
                  backgroundColor: 'var(--accent-cyan)',
                }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono-tabular" style={{ color: 'var(--text-muted)' }}>
              <span>100% Local Processing</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
          </div>
        )}

        {probe?.isLegacyFormat && activeTool !== 'convert' && (
          <div className="rounded-xl p-2.5 text-[11px] flex items-start gap-2 studio-control" style={{ color: 'var(--accent-amber)' }}>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Legacy container detected — switch to Format Converter to decode via local FFmpeg fallback.</span>
          </div>
        )}
      </div>
    </aside>
  );
};

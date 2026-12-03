import React, { useMemo, useState } from 'react';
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
  Copy,
  Check,
} from 'lucide-react';
import { downloadZip } from 'client-zip';
import { useStudioStore } from '@/store/studioStore';
import { computeSmartCompressionPlan, canStreamCopy } from '@/engine/quality';
import { saveBlobToUserDevice } from '@/engine/io';
import { formatBytes } from './formatters';
import { SavedToolPresets } from './SavedToolPresets';
import { PrivacyRegionControls } from './PrivacyRegionControls';
import { mediaEngine } from '@/engine/worker-client';
import type {
  AudioOutputFormat,
  ContainerFormat,
  QualityTier,
  VideoCodecId,
} from '@/engine/types';

interface ToolInspectorProps {
  onRunPrimaryAction: () => void;
  onGeneratePreview: () => void;
  onCancel: () => void;
  onAddMoreFiles: (files: File[]) => void;
}

export const ToolInspector: React.FC<ToolInspectorProps> = ({
  onRunPrimaryAction,
  onGeneratePreview,
  onCancel,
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
  const extractFrames = useStudioStore((s) => s.extractFrames);
  const updateExtractFrames = useStudioStore((s) => s.updateExtractFrames);
  const volumeBoost = useStudioStore((s) => s.volumeBoost);
  const updateVolumeBoost = useStudioStore((s) => s.updateVolumeBoost);
  const loopVideo = useStudioStore((s) => s.loopVideo);
  const updateLoopVideo = useStudioStore((s) => s.updateLoopVideo);
  const reverseVideo = useStudioStore((s) => s.reverseVideo);
  const updateReverseVideo = useStudioStore((s) => s.updateReverseVideo);
  const watermark = useStudioStore((s) => s.watermark);
  const updateWatermark = useStudioStore((s) => s.updateWatermark);
  const colorFilter = useStudioStore((s) => s.colorFilter);
  const updateColorFilter = useStudioStore((s) => s.updateColorFilter);
  const replaceAudio = useStudioStore((s) => s.replaceAudio);
  const updateReplaceAudio = useStudioStore((s) => s.updateReplaceAudio);
  const fadeVideo = useStudioStore((s) => s.fadeVideo);
  const updateFadeVideo = useStudioStore((s) => s.updateFadeVideo);
  const splitVideo = useStudioStore((s) => s.splitVideo);
  const updateSplitVideo = useStudioStore((s) => s.updateSplitVideo);
  const timelapse = useStudioStore((s) => s.timelapse);
  const updateTimelapse = useStudioStore((s) => s.updateTimelapse);
  const letterbox = useStudioStore((s) => s.letterbox);
  const updateLetterbox = useStudioStore((s) => s.updateLetterbox);
  const changeFps = useStudioStore((s) => s.changeFps);
  const updateChangeFps = useStudioStore((s) => s.updateChangeFps);
  const imageToVideo = useStudioStore((s) => s.imageToVideo);
  const updateImageToVideo = useStudioStore((s) => s.updateImageToVideo);
  const vignette = useStudioStore((s) => s.vignette);
  const updateVignette = useStudioStore((s) => s.updateVignette);
  const frameVideo = useStudioStore((s) => s.frameVideo);
  const updateFrameVideo = useStudioStore((s) => s.updateFrameVideo);
  const normalizeAudio = useStudioStore((s) => s.normalizeAudio);
  const updateNormalizeAudio = useStudioStore((s) => s.updateNormalizeAudio);
  const currentTime = useStudioStore((s) => s.currentTime);
  const [copiedSpecs, setCopiedSpecs] = useState(false);

  const compressionPlan = useMemo(() => {
    if (!probe || compress.mode !== 'target-mb') return null;
    return computeSmartCompressionPlan({
      targetMb: compress.targetMb,
      sizeUnit: compress.sizeUnit,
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
    await saveBlobToUserDevice(zipBlob, `busy-bee-batch-${completedBatchItems.length}files.zip`);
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
        return compress.mode === 'target-mb' ? `Compress under ${compress.targetMb} ${compress.sizeUnit ?? 'MB'}` : 'Compress Video';
      case 'trim':
        return trim.cutMode === 'remove-middle' ? 'Cut Out Selected Segment' : 'Export Trimmed Video';
      case 'convert':
        return convertRemuxCheck?.allowed && convert.preferStreamCopy
          ? `Instant Remux to .${convert.targetContainer.toUpperCase()}`
          : `Convert to .${convert.targetContainer.toUpperCase()}`;
      case 'iphone-fix':
        return 'Export Compatible iPhone MP4';
      case 'extract-audio':
        return `Extract ${extractAudio.format === 'copy' ? 'Original Audio' : extractAudio.format.toUpperCase()}`;
      case 'mute':
        return 'Instant Mute Video';
      case 'resize-crop':
        return `Export ${resizeCrop.targetWidth}×${resizeCrop.targetHeight} Video`;
      case 'gif':
        return `Create ${gif.width}px ${gif.format.toUpperCase()} (${gif.fps}fps)`;
      case 'merge':
        return `Merge ${mergeFiles.length} Clips`;
      case 'rotate-speed':
        return 'Apply Transform & Export';
      case 'strip-metadata':
        return 'Clear Metadata & Check Output';
      case 'batch':
        return `Process ${batchItems.length} File${batchItems.length === 1 ? '' : 's'} Locally`;
      case 'extract-frames':
        return extractFrames.mode === 'sheet' ? 'Create PNG Contact Sheet' : extractFrames.mode === 'burst'
          ? `Extract ${extractFrames.burstCount} ${extractFrames.format.toUpperCase()} Frames (ZIP)`
          : `Grab ${extractFrames.format.toUpperCase()} Frame @ ${currentTime.toFixed(1)}s`;
      case 'volume-boost':
        return `Boost Audio to ${Math.round(volumeBoost.gainPercent)}%`;
      case 'loop-video':
        return `Repeat Clip ${loopVideo.loopCount}×`;
      case 'reverse-video':
        return reverseVideo.mode === 'boomerang' ? 'Export Boomerang Clip' : 'Export Reversed Video';
      case 'watermark':
        return 'Stamp Watermark & Export';
      case 'color-filter':
        return `Apply ${colorFilter.preset === 'none' ? 'Color Grade' : colorFilter.preset} Look`;
      case 'replace-audio':
        return replaceAudio.audioFile ? 'Save Video with New Music' : 'Choose an Audio File First';
      case 'blur-video':
        return 'Apply Privacy Blur & Save';
      case 'fade-video':
        return 'Apply Smooth Fade & Save';
      case 'split-video':
        return `Split into ${splitVideo.segmentSec}s Parts (ZIP)`;
      case 'timelapse':
        return `Create ${timelapse.speedMultiplier}× Timelapse`;
      case 'letterbox':
        return `Add ${letterbox.ratio} Movie Bars`;
      case 'change-fps':
        return `Convert to ${changeFps.targetFps} FPS`;
      case 'image-to-video':
        return 'Create MP4 Video';
      case 'vignette':
        return 'Apply Vignette & Save';
      case 'frame-video':
        return 'Add Border Frame & Save';
      case 'normalize-audio':
        return 'Auto Level Audio & Save';
      case 'video-inspector':
        return 'Copy Spec Sheet';
    }
  };

  const pillBtn = (active: boolean) => ({
    backgroundColor: active ? 'var(--ink-bg)' : 'var(--bg-control)',
    color: active ? 'var(--ink-fg)' : 'var(--text-primary)',
    border: `1px solid ${active ? 'var(--ink-bg)' : 'var(--border-subtle)'}`,
  });

  return (
    <aside className="rounded-2xl studio-panel p-4 sm:p-5 flex flex-col gap-4">
      <SavedToolPresets />
      {(probe?.audioTrackCount ?? 0) > 1 && !['convert', 'extract-audio', 'mute', 'strip-metadata', 'batch'].includes(activeTool) && <p className="text-[11px]" style={{ color: 'var(--accent-amber)' }}>This edit uses the primary video and audio tracks. Use Audio Extractor to select another soundtrack.</p>}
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
              Verified Size Limit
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
                <label className="text-xs flex items-center justify-between gap-2 mb-2">Size unit
                  <select aria-label="Size unit" value={compress.sizeUnit ?? 'MB'} onChange={e => updateCompress({ sizeUnit: e.target.value as 'MB' | 'MiB' })} className="studio-control rounded-lg p-2"><option value="MB">MB (1,000,000 bytes)</option><option value="MiB">MiB (1,048,576 bytes)</option></select>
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
                      onClick={() => updateCompress({ targetMb: p.mb, sizeUnit: 'MB' })}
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
                  <span style={{ color: 'var(--text-secondary)' }}>Custom size limit</span>
                  <span className="font-mono-tabular font-semibold">{compress.targetMb} {compress.sizeUnit ?? 'MB'}</span>
                </div>
                <input
                  type="number"
                  min={0.05}
                  max={2000}
                  step={0.05}
                  data-testid="compress-target-mb-input"
                  value={compress.targetMb}
                  onChange={(e) => updateCompress({ targetMb: Math.max(0.05, Number(e.target.value) || 0.05) })}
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
                ? 'Instant Remux Available — compatible streams can be copied without re-encoding.'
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
            Export compatible H.264 MP4 with AAC audio. HDR appearance depends on your browser decoder; compare the preview before exporting. Dolby Vision mastering and reference HDR tone mapping are not supported.
          </p>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span>Use browser-managed SDR canvas conversion</span>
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
          {(probe?.audioTracks?.length ?? 0) > 0 && <label className="block text-xs">Source audio track<select aria-label="Source audio track" value={extractAudio.trackNumber ?? probe?.audioTracks?.[0]?.number} onChange={e => updateExtractAudio({ trackNumber: Number(e.target.value) })} className="w-full mt-1 studio-control rounded-lg p-2">{probe!.audioTracks!.map(t => <option key={t.number} value={t.number}>Track {t.number} · {t.name || t.language} · {t.codec} · {t.channels}ch</option>)}</select></label>}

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
          {extractAudio.format !== 'copy' && <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">Sample rate<select aria-label="Audio sample rate" value={extractAudio.sampleRate ?? ''} onChange={e => updateExtractAudio({ sampleRate: e.target.value ? Number(e.target.value) : undefined })} className="block w-full mt-1 studio-control rounded-lg p-2"><option value="">Keep source</option><option value="44100">44.1 kHz</option><option value="48000">48 kHz</option></select></label>
            <label className="text-xs">Channels<select aria-label="Audio channels" value={extractAudio.numberOfChannels ?? ''} onChange={e => updateExtractAudio({ numberOfChannels: e.target.value ? Number(e.target.value) : undefined })} className="block w-full mt-1 studio-control rounded-lg p-2"><option value="">Keep source</option><option value="1">Mono</option><option value="2">Stereo</option></select></label>
          </div>}
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Exports the selected audio track. WAV and FLAC preserve decoded audio; they cannot recover detail lost in the source.</p>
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
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">Output width<input aria-label="Output width" type="number" min={2} max={7680} step={2} value={resizeCrop.targetWidth} onChange={e => updateResizeCrop({ targetWidth: Math.max(2, Math.min(7680, Math.floor((Number(e.target.value) || 2) / 2) * 2)) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
            <label className="text-xs">Output height<input aria-label="Output height" type="number" min={2} max={7680} step={2} value={resizeCrop.targetHeight} onChange={e => updateResizeCrop({ targetHeight: Math.max(2, Math.min(7680, Math.floor((Number(e.target.value) || 2) / 2) * 2)) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
          </div>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Custom resolution is free. Available export sizes depend on your device encoder.</p>
        </div>
      )}

      {/* ==================== TOOL 8: VIDEO TO GIF ==================== */}
      {activeTool === 'gif' && (
        <div className="space-y-4">
          <label className="block text-xs">Animation format<select aria-label="Animation format" value={gif.format} onChange={e => updateGif({ format: e.target.value as 'gif' | 'webp' })} className="block w-full mt-1 studio-control rounded-lg p-2"><option value="gif">GIF · Broad compatibility</option><option value="webp">Animated WebP · Full color</option></select></label>
          <label className="block text-xs">Playback<select aria-label="Animation playback" value={gif.loopCount} onChange={e => updateGif({ loopCount: Number(e.target.value) as 0 | 1 })} className="block w-full mt-1 studio-control rounded-lg p-2"><option value="0">Loop forever</option><option value="1">Play once</option></select></label>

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
          <button type="button" disabled={!mergeFiles[0] || isProcessing} onClick={async () => {
            try { const p = await mediaEngine.probe(mergeFiles[0]!); updateMerge({ targetWidth: p.displayWidth || p.width, targetHeight: p.displayHeight || p.height, targetFps: p.fps.fps }); }
            catch (error) { useStudioStore.getState().setError(error instanceof Error ? error.message : 'Could not inspect the first clip.'); }
          }} className="w-full studio-control rounded-xl p-2 text-xs disabled:opacity-40">Match first clip resolution &amp; frame rate</button>
          <label className="flex items-center justify-between text-xs gap-2">Copy matching streams when safe<input type="checkbox" checked={merge.preferStreamCopy} onChange={e => updateMerge({ preferStreamCopy: e.target.checked })} /></label>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Matching codec configuration and aligned tracks can join without quality loss. Mixed formats use a normalized export.</p>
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
          <label className="flex items-center justify-between gap-2 text-xs">Mute soundtrack<input aria-label="Mute transformed audio" type="checkbox" checked={rotateSpeed.muteAudio} onChange={e => updateRotateSpeed({ muteAudio: e.target.checked })} /></label>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Sound follows playback speed and changes pitch. Enable mute for a silent export.</p>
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
                    data-ml-goal="download_batch_item"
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
              data-ml-goal="download_batch_zip"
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

      {/* ==================== TOOL 13: FRAME GRABBER ==================== */}
      {activeTool === 'extract-frames' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateExtractFrames({ mode: 'single' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(extractFrames.mode === 'single')}
            >
              Frame at Playhead
            </button>
            <button
              type="button"
              onClick={() => updateExtractFrames({ mode: 'burst' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[44px] sm:min-h-[38px] cursor-pointer"
              style={pillBtn(extractFrames.mode === 'burst')}
            >
              Frame ZIP
            </button>
          </div>

          <button type="button" onClick={() => updateExtractFrames({ mode: 'sheet' })} className="w-full studio-control rounded-xl p-2 text-xs" style={pillBtn(extractFrames.mode === 'sheet')}>Timestamped contact sheet (PNG)</button>
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Image Format
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => updateExtractFrames({ format: fmt })}
                  className="rounded-xl py-2 text-xs font-mono-tabular uppercase font-semibold min-h-[40px] cursor-pointer"
                  style={pillBtn(extractFrames.format === fmt)}
                >
                  .{fmt === 'jpeg' ? 'jpg' : fmt}
                </button>
              ))}
            </div>
          </div>

          {extractFrames.mode !== 'single' ? (
            <div>
              <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Frames to Extract Evenly
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {([4, 8, 12, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => updateExtractFrames({ burstCount: cnt })}
                    className="rounded-xl py-2 text-xs font-mono-tabular min-h-[40px] cursor-pointer"
                    style={pillBtn(extractFrames.burstCount === cnt)}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl p-3 studio-control text-xs" style={{ color: 'var(--text-secondary)' }}>
              Scrub the video player to any moment, then export a crisp full-resolution still at{' '}
              <strong className="font-mono-tabular" style={{ color: 'var(--text-primary)' }}>
                {currentTime.toFixed(2)}s
              </strong>
              .
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 14: AUDIO VOLUME BOOSTER ==================== */}
      {activeTool === 'volume-boost' && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span style={{ color: 'var(--text-secondary)' }}>Audio Gain Boost</span>
              <span className="font-mono-tabular font-semibold">
                {Math.round(volumeBoost.gainPercent)}% (+{(20 * Math.log10(Math.max(1, volumeBoost.gainPercent / 100))).toFixed(1)} dB)
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 mb-2.5">
              {([
                [150, '150%'],
                [200, '200%'],
                [300, '300%'],
                [400, '400%'],
              ] as const).map(([g, label]) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateVolumeBoost({ gainPercent: g })}
                  className="rounded-xl py-2 text-xs font-mono-tabular min-h-[40px] cursor-pointer"
                  style={pillBtn(Math.abs(volumeBoost.gainPercent - g) < 5)}
                >
                  {label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={100}
              max={400}
              step={10}
              value={volumeBoost.gainPercent}
              onChange={(e) => updateVolumeBoost({ gainPercent: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </div>

          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Anti-Distortion Soft Limiter (tanh)</span>
            <input
              type="checkbox"
              checked={volumeBoost.softClip}
              onChange={(e) => updateVolumeBoost({ softClip: e.target.checked })}
              className="w-4 h-4"
              style={{ accentColor: 'var(--accent-primary)' }}
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 15: SEAMLESS VIDEO LOOPER ==================== */}
      {activeTool === 'loop-video' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Repeat Count
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {([2, 3, 4, 5, 8] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => updateLoopVideo({ loopCount: cnt })}
                  className="rounded-xl py-2 text-xs font-mono-tabular font-semibold min-h-[40px] cursor-pointer"
                  style={pillBtn(loopVideo.loopCount === cnt)}
                >
                  {cnt}×
                </button>
              ))}
            </div>
          </div>
          {probe && (
            <div className="rounded-xl p-3 studio-control text-xs flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Projected output duration</span>
              <strong className="font-mono-tabular">
                {(probe.duration * loopVideo.loopCount).toFixed(1)}s
              </strong>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 16: TECHNICAL VIDEO SPEC INSPECTOR ==================== */}
      {activeTool === 'video-inspector' && probe && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold">Media Technical Spec Sheet</span>
            <button
              type="button"
              onClick={() => {
                const summary = [
                  `File: ${probe.fileName} (${formatBytes(probe.fileSize)})`,
                  `Container: ${probe.container.toUpperCase()}`,
                  `Duration: ${probe.duration.toFixed(2)}s`,
                  `Resolution: ${probe.displayWidth}x${probe.displayHeight} (rotation ${probe.rotation}°)`,
                  `Frame Rate: ${probe.fps.label} (${probe.fps.fps.toFixed(3)} fps)`,
                  `Video Codec: ${probe.videoCodec ?? 'none'} @ ${probe.videoBitrate ? Math.round(probe.videoBitrate / 1000) + ' kbps' : 'n/a'}`,
                  `Color Space: ${probe.hasHdr ? 'HDR' : 'SDR'} (${probe.colorSpace?.primaries ?? 'n/a'} / ${probe.colorSpace?.transfer ?? 'n/a'})`,
                  `Audio: ${probe.audioCodec ?? 'none'} (${probe.audioChannels ?? 0}ch, ${probe.audioSampleRate ?? 0} Hz)`,
                  `Metadata Tags: ${probe.metadataTags.length}`,
                ].join('\n');
                void navigator.clipboard?.writeText(summary);
                setCopiedSpecs(true);
                setTimeout(() => setCopiedSpecs(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg studio-control text-xs font-medium cursor-pointer"
            >
              {copiedSpecs ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent-emerald)' }} /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSpecs ? 'Copied!' : 'Copy Spec Sheet'}</span>
            </button>
          </div>
          <button type="button" onClick={() => void saveBlobToUserDevice(new Blob([JSON.stringify({ ...probe, inspectionNote: 'Null fields are unknown; detected HDR does not establish bit depth or complete metadata coverage.' }, null, 2)], { type: 'application/json' }), `${probe.fileName.replace(/\.[^.]+$/, '')}-specs.json`)} className="w-full studio-control rounded-lg p-2 text-xs">Download JSON spec sheet</button>
          <div className="rounded-xl studio-control divide-y text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
            {([
              ['Container', probe.container.toUpperCase()],
              ['File Size', formatBytes(probe.fileSize)],
              ['Duration', `${probe.duration.toFixed(2)} s`],
              ['Resolution', `${probe.displayWidth} × ${probe.displayHeight}`],
              ['Rotation', `${probe.rotation}°`],
              ['Exact FPS', probe.fps.label],
              ['Frame cadence', probe.frameRateMode === 'constant-sampled' ? 'Constant (sampled)' : probe.frameRateMode === 'variable-sampled' ? 'Variable / dropped frames (sampled)' : 'Unknown'],
              ['Codec profile string', probe.videoCodecString ?? 'Unknown'],
              ['Video Codec', probe.videoCodec ? probe.videoCodec.toUpperCase() : 'None'],
              ['Video Bitrate', probe.videoBitrate ? `${Math.round(probe.videoBitrate / 1000)} kbps` : 'Auto'],
              ['Dynamic Range', probe.hasHdr ? 'HDR signaled' : 'No HDR signal detected'],
              ['Color Transfer', probe.colorSpace?.transfer ?? 'Unknown'],
              ['Audio Codec', probe.audioCodec ? probe.audioCodec.toUpperCase() : 'No Audio'],
              ['Audio Format', probe.audioSampleRate ? `${probe.audioChannels ?? 2}ch • ${probe.audioSampleRate} Hz` : '—'],
              ['Metadata Tags', `${probe.metadataTags.length} detected`],
            ] as const).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-3 py-2 gap-2">
                <span style={{ color: 'var(--text-secondary)' }}>{k}</span>
                <span className="font-mono-tabular font-medium text-right">{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TOOL 17: REVERSE & BOOMERANG ==================== */}
      {activeTool === 'reverse-video' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateReverseVideo({ mode: 'reverse' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[40px] cursor-pointer"
              style={pillBtn(reverseVideo.mode === 'reverse')}
            >
              Play Backwards
            </button>
            <button
              type="button"
              onClick={() => updateReverseVideo({ mode: 'boomerang' })}
              className="rounded-xl py-2 text-xs font-medium min-h-[40px] cursor-pointer"
              style={pillBtn(reverseVideo.mode === 'boomerang')}
            >
              Boomerang (Fwd+Rev)
            </button>
          </div>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Include audio (forward + reverse for Boomerang)</span>
            <input
              type="checkbox"
              checked={reverseVideo.includeAudio}
              onChange={(e) => updateReverseVideo({ includeAudio: e.target.checked })}
              className="w-4 h-4"
              style={{ accentColor: 'var(--accent-primary)' }}
            />
          </label>
          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Processes your full clip in bounded frame windows at up to 30 fps. Boomerang retains both forward and reversed audio when enabled; long clips take longer.
          </p>
        </div>
      )}

      {/* ==================== TOOL 18: WATERMARK & HANDLE ==================== */}
      {activeTool === 'watermark' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Watermark Text / @Handle
            </label>
            <input
              type="text"
              value={watermark.text}
              onChange={(e) => updateWatermark({ text: e.target.value })}
              placeholder="@yourhandle"
              className="w-full rounded-xl px-3 py-2 text-sm studio-control min-h-[42px]"
            />
          </div>
          <label className="block text-xs">Logo image (optional)
            <input data-testid="watermark-logo-input" type="file" accept="image/png,image/jpeg,image/webp" className="block w-full mt-2 text-xs" onChange={e => updateWatermark({ logoFile: e.target.files?.[0] ?? null })} />
          </label>
          {watermark.logoFile && <div className="space-y-2 text-xs">
            <p className="break-all">Using {watermark.logoFile.name} instead of text.</p>
            <label className="block">Logo width: {watermark.logoWidthPercent ?? 20}%<input aria-label="Logo width" type="range" min={5} max={70} value={watermark.logoWidthPercent ?? 20} onChange={e => updateWatermark({ logoWidthPercent: Number(e.target.value) })} className="w-full studio-range" /></label>
            <button type="button" onClick={() => updateWatermark({ logoFile: null })} className="studio-control rounded-lg p-2">Remove logo</button>
          </div>}
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Corner Position
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['top-left', 'Top Left'],
                ['top-right', 'Top Right'],
                ['center', 'Center'],
                ['bottom-left', 'Bottom Left'],
                ['bottom-right', 'Bottom Right'],
              ] as const).map(([pos, label]) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateWatermark({ position: pos })}
                  className="rounded-xl py-2 text-[11px] font-medium min-h-[36px] cursor-pointer"
                  style={pillBtn(watermark.position === pos)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>Opacity</span>
              <span className="font-mono-tabular">{Math.round(watermark.opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={watermark.opacity}
              onChange={(e) => updateWatermark({ opacity: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </div>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Dark Pill Badge Backing</span>
            <input
              type="checkbox"
              checked={watermark.pillBackground}
              onChange={(e) => updateWatermark({ pillBackground: e.target.checked })}
              className="w-4 h-4"
              style={{ accentColor: 'var(--accent-primary)' }}
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 19: COLOR GRADE & FILTERS ==================== */}
      {activeTool === 'color-filter' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Instant Creator Look
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['cinematic', 'Cinematic'],
                ['noir', 'Noir B&W'],
                ['vivid', 'Vivid Pop'],
                ['vintage', 'Vintage'],
                ['cool', 'Cool Teal'],
                ['none', 'Custom'],
              ] as const).map(([p, label]) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateColorFilter({ preset: p })}
                  className="rounded-xl py-2 text-xs font-medium min-h-[38px] cursor-pointer"
                  style={pillBtn(colorFilter.preset === p)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {([
            ['Brightness', 'brightness', colorFilter.brightness],
            ['Contrast', 'contrast', colorFilter.contrast],
            ['Saturation', 'saturation', colorFilter.saturation],
          ] as const).map(([label, key, val]) => (
            <div key={key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <span className="font-mono-tabular">{val}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={160}
                step={5}
                value={val}
                onChange={(e) => updateColorFilter({ [key]: Number(e.target.value) })}
                className="w-full studio-range"
              />
            </div>
          ))}
        </div>
      )}

      {/* ==================== TOOL 20: REPLACE BACKGROUND MUSIC ==================== */}
      {activeTool === 'replace-audio' && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Replacement Music / Voice Track (MP3, WAV, M4A)
            </label>
            <label className="w-full flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-xs font-medium studio-control cursor-pointer min-h-[44px]">
              <span className="truncate">
                {replaceAudio.audioFile ? replaceAudio.audioFile.name : 'Choose audio file from device...'}
              </span>
              <input
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  updateReplaceAudio({ audioFile: f });
                }}
              />
            </label>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>Track Level</span>
              <span className="font-mono-tabular">{replaceAudio.musicVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={150}
              step={5}
              value={replaceAudio.musicVolume}
              onChange={(e) => updateReplaceAudio({ musicVolume: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </div>
          <label className="flex items-center justify-between gap-2 text-xs">Keep original audio<input data-testid="keep-original-audio" type="checkbox" checked={replaceAudio.keepOriginalAudio} onChange={e => updateReplaceAudio({ keepOriginalAudio: e.target.checked })} /></label>
          {replaceAudio.keepOriginalAudio && <label className="block text-xs">Original audio: {replaceAudio.originalVolume ?? 100}%<input aria-label="Original audio level" type="range" min={0} max={150} step={5} value={replaceAudio.originalVolume ?? 100} onChange={e => updateReplaceAudio({ originalVolume: Number(e.target.value) })} className="w-full studio-range" /></label>}
          <label className="flex items-center justify-between gap-2 text-xs">Loop music to fill video<input type="checkbox" checked={replaceAudio.loopMusic ?? true} onChange={e => updateReplaceAudio({ loopMusic: e.target.checked })} /></label>
          <label className="block text-xs">Music starts at (seconds)<input aria-label="Music offset" type="number" min={0} step={0.1} value={replaceAudio.offsetSec ?? 0} onChange={e => updateReplaceAudio({ offsetSec: Math.max(0, Number(e.target.value) || 0) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
          <label className="block text-xs">Music fade in/out (seconds)<input aria-label="Music fade" type="number" min={0} max={10} step={0.1} value={replaceAudio.fadeSec ?? 0} onChange={e => updateReplaceAudio({ fadeSec: Math.max(0, Math.min(10, Number(e.target.value) || 0)) })} className="w-full mt-1 studio-control rounded-lg p-2" /></label>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Compatible video is copied without re-encoding. Audio is mixed locally with overload protection.</p>
        </div>
      )}

      {/* ==================== TOOL 21: PRIVACY BLUR ==================== */}
      {activeTool === 'blur-video' && <PrivacyRegionControls />}

      {/* ==================== TOOL 22: FADE IN & OUT ==================== */}
      {activeTool === 'fade-video' && (
        <div className="space-y-4">
          {([
            ['Fade In Duration', 'fadeInSec', fadeVideo.fadeInSec],
            ['Fade Out Duration', 'fadeOutSec', fadeVideo.fadeOutSec],
          ] as const).map(([label, key, val]) => (
            <div key={key}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                <span className="font-mono-tabular">{val.toFixed(1)}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={0.5}
                value={val}
                onChange={(e) => updateFadeVideo({ [key]: Number(e.target.value) })}
                className="w-full studio-range"
              />
            </div>
          ))}
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Also fade audio smoothly</span>
            <input
              type="checkbox"
              checked={fadeVideo.fadeAudio}
              onChange={(e) => updateFadeVideo({ fadeAudio: e.target.checked })}
              className="w-4 h-4"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 23: SPLIT VIDEO INTO PARTS ==================== */}
      {activeTool === 'split-video' && (
        <div className="space-y-4">
          <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
            Length of each part
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {([15, 30, 60] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => updateSplitVideo({ segmentSec: sec })}
                className="rounded-xl py-2.5 text-xs font-mono-tabular font-semibold cursor-pointer"
                style={pillBtn(splitVideo.segmentSec === sec)}
              >
                {sec} sec
              </button>
            ))}
          </div>
          <label className="block text-xs">Custom part length (seconds)<input aria-label="Custom part length" type="number" min={0.1} step={0.1} value={splitVideo.segmentSec} onChange={e => updateSplitVideo({ segmentSec: Math.max(0.1, Number(e.target.value) || 0.1) })} className="mt-1 w-full studio-control rounded-lg p-2" /></label>
          <label className="block text-xs">Cut precision<select aria-label="Split precision" value={splitVideo.mode ?? 'accurate'} onChange={e => updateSplitVideo({ mode: e.target.value as 'accurate' | 'lossless' })} className="mt-1 w-full studio-control rounded-lg p-2"><option value="accurate">Exact cuts (re-encode)</option><option value="lossless">Fast cuts (may include neighboring keyframes)</option></select></label>
          <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Includes the entire source and final short part. A JSON boundary manifest is included in the ZIP.</p>
          {probe && (
            <div className="rounded-xl p-3 studio-control text-xs flex items-center justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Estimated parts</span>
              <strong className="font-mono-tabular">
                {Math.max(1, Math.ceil(probe.duration / splitVideo.segmentSec))} clips (ZIP)
              </strong>
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOL 24: TIMELAPSE ==================== */}
      {activeTool === 'timelapse' && (
        <div className="space-y-4">
          <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
            Timelapse Speed
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {([4, 8, 16, 32] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => updateTimelapse({ speedMultiplier: sp })}
                className="rounded-xl py-2.5 text-xs font-mono-tabular font-semibold cursor-pointer"
                style={pillBtn(timelapse.speedMultiplier === sp)}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TOOL 25: CINEMATIC BARS ==================== */}
      {activeTool === 'letterbox' && (
        <div className="space-y-3">
          <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
            Widescreen Movie Aspect
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(['2.39:1', '2.35:1', '1.85:1'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => updateLetterbox({ ratio: r })}
                className="rounded-xl py-2.5 text-xs font-mono-tabular font-semibold cursor-pointer"
                style={pillBtn(letterbox.ratio === r)}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TOOL 26: CHANGE FPS ==================== */}
      {activeTool === 'change-fps' && (
        <div className="space-y-3">
          <label className="text-xs font-medium block" style={{ color: 'var(--text-secondary)' }}>
            Target Frame Rate
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {([15, 24000 / 1001, 24, 30000 / 1001, 30, 60000 / 1001, 60] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => updateChangeFps({ targetFps: f })}
                className="rounded-xl py-2.5 text-xs font-mono-tabular font-semibold cursor-pointer"
                style={pillBtn(changeFps.targetFps === f)}
              >
                {Number.isInteger(f) ? f : f.toFixed(3)} fps
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TOOL 27: PHOTO + AUDIO TO VIDEO ==================== */}
      {activeTool === 'image-to-video' && (
        <div className="space-y-3">
          <label className="w-full flex items-center justify-center rounded-xl py-2.5 px-3 text-xs font-medium studio-control cursor-pointer min-h-[42px]">
            <span className="truncate">
              {imageToVideo.imageFile ? imageToVideo.imageFile.name : 'Choose cover photo (JPG / PNG)...'}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => updateImageToVideo({ imageFile: e.target.files?.[0] ?? null })}
            />
          </label>
          <label className="w-full flex items-center justify-center rounded-xl py-2.5 px-3 text-xs font-medium studio-control cursor-pointer min-h-[42px]">
            <span className="truncate">
              {imageToVideo.audioFile ? imageToVideo.audioFile.name : 'Choose audio track (MP3 / WAV)...'}
            </span>
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => updateImageToVideo({ audioFile: e.target.files?.[0] ?? null })}
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 28: VIGNETTE ==================== */}
      {activeTool === 'vignette' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span style={{ color: 'var(--text-secondary)' }}>Edge Darkness</span>
            <span className="font-mono-tabular">{Math.round(vignette.intensity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.9}
            step={0.05}
            value={vignette.intensity}
            onChange={(e) => updateVignette({ intensity: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </div>
      )}

      {/* ==================== TOOL 29: BORDERS & FRAME ==================== */}
      {activeTool === 'frame-video' && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span style={{ color: 'var(--text-secondary)' }}>Border Thickness</span>
              <span className="font-mono-tabular">{frameVideo.borderPx}px</span>
            </div>
            <input
              type="range"
              min={12}
              max={96}
              step={4}
              value={frameVideo.borderPx}
              onChange={(e) => updateFrameVideo({ borderPx: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </div>
          <div className="flex items-center gap-2">
            {['#FFFFFF', '#0B1220', '#FACC15', '#1D6CF6', '#F43F5E'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateFrameVideo({ color: c })}
                className="w-8 h-8 rounded-full border-2 cursor-pointer"
                style={{
                  backgroundColor: c,
                  borderColor: frameVideo.color === c ? '#1D6CF6' : 'var(--border-strong)',
                }}
                aria-label={`Set border color ${c}`}
              />
            ))}
          </div>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Rounded inner corners</span>
            <input
              type="checkbox"
              checked={frameVideo.rounded}
              onChange={(e) => updateFrameVideo({ rounded: e.target.checked })}
              className="w-4 h-4"
            />
          </label>
        </div>
      )}

      {/* ==================== TOOL 30: AUTO LEVEL AUDIO ==================== */}
      {activeTool === 'normalize-audio' && (
        <div className="space-y-3">
          <div className="rounded-xl p-3 studio-control text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Scans the primary audio track and adjusts sample-peak level while copying compatible video. Peak normalization does not measure broadcast loudness (LUFS) or true peak. AAC encoding can slightly change the final peak.
          </div>
          <label className="block text-xs">Target sample peak (dBFS)<input aria-label="Target sample peak" type="number" min={-24} max={-0.1} step={0.1} value={normalizeAudio.targetPeakDb} onChange={e => updateNormalizeAudio({ targetPeakDb: Math.max(-24, Math.min(-0.1, Number(e.target.value) || -1)) })} className="mt-1 w-full studio-control rounded-lg p-2" /></label>
          <label className="flex items-center justify-between gap-2 text-xs cursor-pointer min-h-[36px]">
            <span style={{ color: 'var(--text-secondary)' }}>Smooth fade at start &amp; end</span>
            <input
              type="checkbox"
              checked={normalizeAudio.fadeEnds}
              onChange={(e) => updateNormalizeAudio({ fadeEnds: e.target.checked })}
              className="w-4 h-4"
            />
          </label>
        </div>
      )}

      {/* ==================== 3-SECOND SPLIT PREVIEW BUTTON ==================== */}
      {(activeTool === 'compress' || activeTool === 'iphone-fix') && file && probe && (
        <button
          type="button"
          data-testid="generate-preview-btn"
          data-ml-goal="preview_click"
          data-ml-goal-tool={activeTool}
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
      {activeTool !== 'video-inspector' && (
        <div className="pt-1 space-y-2">
          <button
            type="button"
            data-testid="run-export-btn"
            data-ml-goal="export_click"
            data-ml-goal-tool={activeTool}
            disabled={!canExecute || isProcessing}
            onClick={onRunPrimaryAction}
            className="studio-ink-btn w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold min-h-[48px] cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>{renderPrimaryButtonLabel()}</span>
          </button>

          {isProcessing && <button type="button" data-testid="cancel-export-btn" onClick={onCancel} className="w-full studio-control rounded-xl py-2 text-xs cursor-pointer">Cancel export</button>}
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
      )}
    </aside>
  );
};

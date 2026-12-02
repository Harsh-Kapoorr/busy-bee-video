import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Columns2,
  X,
  AlertTriangle,
  CheckCircle2,
  Replace,
} from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import { formatBitrate, formatBytes, formatDurationShort } from './formatters';
import { canStreamCopy } from '@/engine/quality';

interface VideoStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
}

export const VideoStage: React.FC<VideoStageProps> = ({ videoRef }) => {
  const file = useStudioStore((s) => s.file);
  const videoUrl = useStudioStore((s) => s.videoUrl);
  const probe = useStudioStore((s) => s.probe);
  const activeTool = useStudioStore((s) => s.activeTool);
  const convert = useStudioStore((s) => s.convert);
  const trim = useStudioStore((s) => s.trim);
  const rotateSpeed = useStudioStore((s) => s.rotateSpeed);
  const resizeCrop = useStudioStore((s) => s.resizeCrop);
  const updateResizeCrop = useStudioStore((s) => s.updateResizeCrop);
  const watermark = useStudioStore((s) => s.watermark);
  const colorFilter = useStudioStore((s) => s.colorFilter);
  const blurVideo = useStudioStore((s) => s.blurVideo);
  const letterbox = useStudioStore((s) => s.letterbox);
  const vignette = useStudioStore((s) => s.vignette);
  const frameVideo = useStudioStore((s) => s.frameVideo);
  const previewSlice = useStudioStore((s) => s.previewSlice);
  const setPreviewSlice = useStudioStore((s) => s.setPreviewSlice);
  const clearMedia = useStudioStore((s) => s.clearMedia);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);

  const [splitPos, setSplitPos] = useState(50);
  const [zoom, setZoom] = useState<1 | 2>(1);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const origSplitRef = useRef<HTMLVideoElement | null>(null);
  const procSplitRef = useRef<HTMLVideoElement | null>(null);

  const previewUrls = useMemo(() => {
    if (!previewSlice) return null;
    return {
      orig: URL.createObjectURL(previewSlice.originalSliceBlob),
      proc: URL.createObjectURL(previewSlice.processedSliceBlob),
    };
  }, [previewSlice]);

  useEffect(() => {
    return () => {
      if (previewUrls) {
        URL.revokeObjectURL(previewUrls.orig);
        URL.revokeObjectURL(previewUrls.proc);
      }
    };
  }, [previewUrls]);

  // Keep split-screen dual videos strictly synchronized
  useEffect(() => {
    if (!previewUrls) return;
    const v1 = origSplitRef.current;
    const v2 = procSplitRef.current;
    if (!v1 || !v2) return;
    const sync = () => {
      if (Math.abs(v1.currentTime - v2.currentTime) > 0.08) {
        v2.currentTime = v1.currentTime;
      }
    };
    v1.addEventListener('timeupdate', sync);
    v1.play().catch(() => {});
    v2.play().catch(() => {});
    return () => {
      v1.removeEventListener('timeupdate', sync);
    };
  }, [previewUrls]);

  const isLosslessActive = useMemo(() => {
    if (!probe) return false;
    if (activeTool === 'mute' || activeTool === 'strip-metadata') {
      return canStreamCopy({
        sourceVideoCodec: probe.videoCodec,
        sourceAudioCodec: activeTool === 'mute' ? null : probe.audioCodec,
        targetContainer: 'mp4',
        requiresPixelModification: false,
        discardAudio: activeTool === 'mute' || probe.audioTrackCount === 0,
      }).allowed;
    }
    if (activeTool === 'trim') {
      return trim.mode === 'lossless' && trim.cutMode === 'keep';
    }
    if (activeTool === 'convert') {
      return (
        convert.preferStreamCopy &&
        canStreamCopy({
          sourceVideoCodec: probe.videoCodec,
          sourceAudioCodec: probe.audioCodec,
          targetContainer: convert.targetContainer,
          requiresPixelModification: false,
          discardAudio: probe.audioTrackCount === 0,
        }).allowed
      );
    }
    if (activeTool === 'rotate-speed') {
      return (
        !rotateSpeed.bakePixels &&
        !rotateSpeed.flipH &&
        !rotateSpeed.flipV &&
        Math.abs(rotateSpeed.speed - 1.0) < 0.01 &&
        !rotateSpeed.muteAudio
      );
    }
    return false;
  }, [probe, activeTool, trim, convert, rotateSpeed]);

  if (!file || !videoUrl || !probe) return null;

  const handleSplitPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0 && e.type === 'pointermove') return;
    const rect = splitContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    setSplitPos(pct);
  };

  return (
    <div className="sticky top-[106px] lg:static z-20 rounded-2xl studio-panel overflow-hidden">
      {/* Top Stage Header Bar */}
      <div
        className="px-3.5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium truncate max-w-[180px] sm:max-w-[280px]" title={file.name}>
            {file.name}
          </span>
          <span className="font-mono-tabular px-2 py-0.5 rounded studio-control shrink-0">
            {formatBytes(file.size)}
          </span>
          {probe.width > 0 && (
            <span className="hidden sm:inline font-mono-tabular px-2 py-0.5 rounded studio-control shrink-0">
              {probe.displayWidth || probe.width}×{probe.displayHeight || probe.height} • {probe.fps.label}fps
            </span>
          )}
          {probe.hasHdr && (
            <span
              className="font-mono-tabular px-2 py-0.5 rounded font-medium shrink-0"
              style={{ backgroundColor: 'rgba(245, 158, 11, 0.16)', color: 'var(--accent-amber)' }}
            >
              10-bit HDR
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {isLosslessActive && (
            <span
              data-testid="lossless-badge"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.14)',
                color: 'var(--accent-emerald)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
              }}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span className="hidden sm:inline">Lossless Mode — 100% Original Quality</span>
              <span className="sm:hidden">Lossless</span>
            </span>
          )}

          <button
            type="button"
            onClick={clearMedia}
            aria-label="Replace video"
            title="Load a different video"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg studio-control cursor-pointer min-h-[36px] sm:min-h-[30px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Replace className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Change</span>
          </button>
        </div>
      </div>

      {/* Video Canvas Area */}
      <div className="relative bg-black flex items-center justify-center max-h-[38vh] lg:max-h-[54vh] min-h-[210px] sm:min-h-[300px] overflow-hidden">
        {previewSlice && previewUrls ? (
          /* 3-Second Before/After Synchronized Split-Screen Preview */
          <div
            ref={splitContainerRef}
            data-testid="split-preview-stage"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleSplitPointer(e);
            }}
            onPointerMove={handleSplitPointer}
            className="relative w-full h-full min-h-[220px] sm:min-h-[320px] select-none touch-none cursor-ew-resize overflow-hidden flex items-center justify-center"
          >
            {/* Processed (Right / Underneath) */}
            <video
              ref={procSplitRef}
              src={previewUrls.proc}
              muted
              loop
              playsInline
              className="w-full max-h-[38vh] lg:max-h-[54vh] object-contain transition-transform"
              style={{ transform: `scale(${zoom})` }}
            />

            {/* Original (Left / Clipped overlay) */}
            <div
              className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
              style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
            >
              <video
                ref={origSplitRef}
                src={previewUrls.orig}
                muted
                loop
                playsInline
                className="w-full max-h-[38vh] lg:max-h-[54vh] object-contain transition-transform"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>

            {/* Draggable divider line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg pointer-events-none"
              style={{ left: `${splitPos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg">
                <Columns2 className="w-4 h-4" />
              </div>
            </div>

            {/* Labels */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/70 text-[11px] font-medium text-white">
              Original
            </div>
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-indigo-600/90 text-[11px] font-medium text-white font-mono-tabular">
              Processed • Est. {formatBytes(previewSlice.projectedTotalBytes)} ({previewSlice.savingsPercent >= 0 ? `-${previewSlice.savingsPercent}%` : `+${Math.abs(previewSlice.savingsPercent)}%`})
            </div>

            {/* Zoom + Exit Preview Controls */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom(zoom === 1 ? 2 : 1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/75 text-white text-xs font-mono-tabular cursor-pointer"
              >
                {zoom === 1 ? <ZoomIn className="w-3.5 h-3.5" /> : <ZoomOut className="w-3.5 h-3.5" />}
                <span>{zoom * 100}%</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPreviewSlice(null);
                  setZoom(1);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/75 text-white text-xs cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close Preview</span>
              </button>
            </div>
          </div>
        ) : (
          /* Standard Interactive Studio Video Stage */
          <div className="relative w-full flex items-center justify-center">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="w-full max-h-[38vh] lg:max-h-[54vh] object-contain transition-[filter] duration-100"
              style={{
                transform:
                  activeTool === 'rotate-speed'
                    ? `rotate(${rotateSpeed.rotation}deg) scaleX(${rotateSpeed.flipH ? -1 : 1}) scaleY(${rotateSpeed.flipV ? -1 : 1})`
                    : undefined,
                filter:
                  activeTool === 'color-filter'
                    ? [
                        colorFilter.preset === 'cinematic'
                          ? 'contrast(1.12) saturate(1.15) sepia(0.14)'
                          : colorFilter.preset === 'noir'
                            ? 'grayscale(1) contrast(1.28)'
                            : colorFilter.preset === 'vivid'
                              ? 'saturate(1.42) contrast(1.08)'
                              : colorFilter.preset === 'vintage'
                                ? 'sepia(0.38) contrast(0.95) brightness(1.04)'
                                : colorFilter.preset === 'cool'
                                  ? 'hue-rotate(-14deg) saturate(1.12) contrast(1.06)'
                                  : '',
                        `brightness(${colorFilter.brightness}%) contrast(${colorFilter.contrast}%) saturate(${colorFilter.saturation}%)`,
                      ]
                        .filter(Boolean)
                        .join(' ')
                    : undefined,
              }}
            />

            {/* Live Watermark Badge Preview when Watermark tool is active */}
            {activeTool === 'watermark' && (
              <div
                className={`absolute inset-4 pointer-events-none flex ${
                  watermark.position === 'top-left'
                    ? 'items-start justify-start'
                    : watermark.position === 'top-right'
                      ? 'items-start justify-end'
                      : watermark.position === 'bottom-left'
                        ? 'items-end justify-start'
                        : watermark.position === 'center'
                          ? 'items-center justify-center'
                          : 'items-end justify-end'
                }`}
              >
                <span
                  className="px-3 py-1.5 rounded-lg text-white font-semibold tracking-tight select-none"
                  style={{
                    opacity: Math.max(0.15, Math.min(1, watermark.opacity)),
                    fontSize: `${Math.max(11, Math.round((watermark.fontSize / 100) * 15))}px`,
                    backgroundColor: watermark.pillBackground ? 'rgba(17, 17, 17, 0.72)' : 'transparent',
                    textShadow: watermark.pillBackground ? undefined : '0 1px 4px rgba(0,0,0,0.8)',
                  }}
                >
                  {(watermark.text || '@yourhandle').trim()}
                </span>
              </div>
            )}

            {/* Live Privacy Blur Box Preview */}
            {activeTool === 'blur-video' && (
              <div
                className="absolute pointer-events-none rounded-xl border-2 border-dashed border-[#FACC15]"
                style={{
                  left: `${blurVideo.xPercent}%`,
                  top: `${blurVideo.yPercent}%`,
                  width: `${blurVideo.widthPercent}%`,
                  height: `${blurVideo.heightPercent}%`,
                  backdropFilter: `blur(${blurVideo.strength}px)`,
                  WebkitBackdropFilter: `blur(${blurVideo.strength}px)`,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}
              />
            )}

            {/* Live Cinematic Letterbox Bars Preview */}
            {activeTool === 'letterbox' && (
              <>
                <div
                  className="absolute top-0 inset-x-0 bg-black pointer-events-none"
                  style={{ height: letterbox.ratio === '2.39:1' ? '13%' : letterbox.ratio === '2.35:1' ? '11%' : '5%' }}
                />
                <div
                  className="absolute bottom-0 inset-x-0 bg-black pointer-events-none"
                  style={{ height: letterbox.ratio === '2.39:1' ? '13%' : letterbox.ratio === '2.35:1' ? '11%' : '5%' }}
                />
              </>
            )}

            {/* Live Cinema Vignette Preview */}
            {activeTool === 'vignette' && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(circle, rgba(0,0,0,0) 35%, rgba(0,0,0,${Math.min(0.92, vignette.intensity)}) 100%)`,
                }}
              />
            )}

            {/* Live Aesthetic Border & Frame Preview */}
            {activeTool === 'frame-video' && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  boxShadow: `inset 0 0 0 ${Math.min(28, Math.max(6, Math.round(frameVideo.borderPx * 0.45)))}px ${frameVideo.color}`,
                }}
              />
            )}

            {/* Visual Crop Box Overlay when Resize/Crop tool is active */}
            {activeTool === 'resize-crop' && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div
                  className="border-2 border-cyan-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)] relative"
                  style={{
                    width: `${Math.round(resizeCrop.cropBox.w * 80)}%`,
                    height: `${Math.round(resizeCrop.cropBox.h * 80)}%`,
                  }}
                >
                  <div className="absolute -top-6 left-0 px-2 py-0.5 rounded bg-cyan-500 text-[10px] font-mono-tabular font-semibold text-slate-950">
                    {resizeCrop.aspectPreset.toUpperCase()} • {resizeCrop.targetWidth}×{resizeCrop.targetHeight} ({resizeCrop.fitMode})
                  </div>
                  <button
                    type="button"
                    onClick={() => updateResizeCrop({ cropBox: { x: 0, y: 0, w: 1, h: 1 } })}
                    className="pointer-events-auto absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/75 text-[10px] text-white cursor-pointer"
                  >
                    Reset Crop
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Technical Stream Readout Strip */}
      <div
        className="px-3.5 py-2 border-t flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-tabular"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
      >
        <span>DUR {formatDurationShort(probe.duration)}</span>
        <span>VIDEO {(probe.videoCodec || 'unknown').toUpperCase()}</span>
        <span>BITRATE {formatBitrate(probe.videoBitrate)}</span>
        <span>
          AUDIO {probe.audioTrackCount > 0 ? `${(probe.audioCodec || 'AAC').toUpperCase()} ${probe.audioSampleRate ? `${Math.round(probe.audioSampleRate / 1000)}kHz` : ''}` : 'NONE'}
        </span>
        {probe.metadataTags.some((t) => t.risk === 'high') && (
          <span className="inline-flex items-center gap-1" style={{ color: 'var(--accent-amber)' }}>
            <AlertTriangle className="w-3 h-3" />
            {probe.metadataTags.filter((t) => t.risk === 'high').length} sensitive metadata tag(s) detected
          </span>
        )}
      </div>
    </div>
  );
};

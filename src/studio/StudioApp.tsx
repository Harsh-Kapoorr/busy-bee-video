import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useStudioStore, type ToolPresetOverride } from '@/store/studioStore';
import { mediaEngine } from '@/engine/worker-client';
import { cleanupOrphanOpfsFiles, requestWakeLock } from '@/engine/io';
import { TopNav } from './TopNav';
import { HeroAtmosphereCanvas } from './HeroAtmosphereCanvas';
import { PrivacyInspectorDrawer } from './PrivacyInspectorDrawer';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { CommandPalette } from './CommandPalette';
import { Dropzone } from './Dropzone';
import { VideoStage } from './VideoStage';
import { TimelineScrubber } from './TimelineScrubber';
import { ToolInspector } from './ToolInspector';
import { ExportResultCard } from './ExportResultCard';
import { getToolMeta } from './toolRegistry';

interface StudioAppProps {
  initialPreset?: ToolPresetOverride;
  pageHeadline?: string;
  pageSubheadline?: string;
}

export const StudioApp: React.FC<StudioAppProps> = ({
  initialPreset,
  pageHeadline,
  pageSubheadline,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const initializedRef = useRef(false);
  const cancelRequestedRef = useRef(false);
  const runningRef = useRef(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const activeTool = useStudioStore((s) => s.activeTool);
  const file = useStudioStore((s) => s.file);
  const probe = useStudioStore((s) => s.probe);
  const isProbing = useStudioStore((s) => s.isProbing);
  const mergeFiles = useStudioStore((s) => s.mergeFiles);
  const batchItems = useStudioStore((s) => s.batchItems);
  const error = useStudioStore((s) => s.error);

  const applyPreset = useStudioStore((s) => s.applyPreset);
  const setDeviceProfile = useStudioStore((s) => s.setDeviceProfile);
  const setProbing = useStudioStore((s) => s.setProbing);
  const setLoadedMedia = useStudioStore((s) => s.setLoadedMedia);
  const setThumbnails = useStudioStore((s) => s.setThumbnails);
  const setMergeFiles = useStudioStore((s) => s.setMergeFiles);
  const setBatchItems = useStudioStore((s) => s.setBatchItems);
  const updateBatchItem = useStudioStore((s) => s.updateBatchItem);
  const setProcessing = useStudioStore((s) => s.setProcessing);
  const setProgress = useStudioStore((s) => s.setProgress);
  const setError = useStudioStore((s) => s.setError);
  const setResult = useStudioStore((s) => s.setResult);
  const setPreviewSlice = useStudioStore((s) => s.setPreviewSlice);
  const setGeneratingPreview = useStudioStore((s) => s.setGeneratingPreview);

  useEffect(() => {
    if (!initializedRef.current && initialPreset) {
      initializedRef.current = true;
      applyPreset(initialPreset);
    }
    cleanupOrphanOpfsFiles().catch(() => {});
    mediaEngine.getProfile().then(setDeviceProfile).catch(() => {});

    const onPageHide = () => {
      cleanupOrphanOpfsFiles().catch(() => {});
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [initialPreset, applyPreset, setDeviceProfile]);

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const tool = useStudioStore.getState().activeTool;
      setError(null);

      if (tool === 'merge') {
        const existing = useStudioStore.getState().mergeFiles;
        if (existing.length + files.length > 20) { setError('Merge accepts up to 20 clips at once. No selected files were added.'); return; }
        const combined = [...existing, ...files];
        setMergeFiles(combined);
        window.minilytics?.('goal', 'video_loaded', { tool });
        return;
      }

      if (tool === 'batch') {
        const existing = useStudioStore.getState().batchItems;
        if (existing.length + files.length > 25) { setError('The queue accepts up to 25 files at once. No selected files were added.'); return; }
        const added = files.map((f, i) => ({
          id: `${Date.now()}-${i}-${f.name}`,
          file: f,
          status: 'queued' as const,
          progress: 0,
        }));
        setBatchItems([...existing, ...added]);
        window.minilytics?.('goal', 'video_loaded', { tool });
        return;
      }

      const selected = files[0]!;
      setProbing(true);
      try {
        const probed = await mediaEngine.probe(selected);
        if (!probed.isLegacyFormat && probed.duration <= 0 && probed.width === 0) {
          throw new Error(
            'This file appears to be corrupted, truncated, or not a valid video container.'
          );
        }
        const url = URL.createObjectURL(selected);
        setLoadedMedia(selected, probed, url);
        window.minilytics?.('goal', 'video_loaded', { tool });

        import('@/engine/processor')
          .then(({ extractFilmstripThumbnails }) => extractFilmstripThumbnails(selected, 8, 128))
          .then((thumbs) => {
            if (useStudioStore.getState().file === selected) {
              setThumbnails(thumbs);
            }
          })
          .catch(() => {});
      } catch (err) {
        setProbing(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to read this video file. Please verify it is a valid video.'
        );
      }
    },
    [setError, setMergeFiles, setBatchItems, setProbing, setLoadedMedia, setThumbnails]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length > 0) {
        handleFilesSelected(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFilesSelected]);

  const handleGeneratePreview = useCallback(async () => {
    const s = useStudioStore.getState();
    if (!s.file || !s.probe) return;
    setError(null);
    setGeneratingPreview(true);
    try {
      const slice = await mediaEngine.previewSlice({
        file: s.file,
        probe: s.probe,
        startSec: s.currentTime,
        compressOptions: s.activeTool === 'compress' ? s.compress : undefined,
        iphoneOptions: s.activeTool === 'iphone-fix' ? s.iphoneFix : undefined,
      });
      setPreviewSlice(slice);
    } catch (err) {
      setGeneratingPreview(false);
      setError(err instanceof Error ? err.message : 'Preview generation failed.');
    }
  }, [setError, setGeneratingPreview, setPreviewSlice]);

  const handleRunPrimaryAction = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    cancelRequestedRef.current = false;
    const s = useStudioStore.getState();
    setError(null);
    setResult(null);
    setProcessing(true, 'Initializing local engine...');

    const wakeLock = await requestWakeLock();
    try {
      const onProg = (p: number) => setProgress(p);

      if (s.activeTool === 'batch') {
        const items = useStudioStore.getState().batchItems;
        for (let i = 0; i < items.length; i++) {
          if (cancelRequestedRef.current) break;
          const item = items[i]!;
          updateBatchItem(item.id, { status: 'processing', progress: 0 });
          try {
            const p = await mediaEngine.probe(item.file);
            let res;
            if (s.batchOperation === 'compress') {
              res = await mediaEngine.compress(item.file, p, s.compress, (pr) =>
                updateBatchItem(item.id, { progress: pr })
              );
            } else if (s.batchOperation === 'convert') {
              res = await mediaEngine.convert(item.file, p, s.convert, (pr) =>
                updateBatchItem(item.id, { progress: pr })
              );
            } else if (s.batchOperation === 'mute') {
              res = await mediaEngine.mute(item.file, p, s.mute, (pr) =>
                updateBatchItem(item.id, { progress: pr })
              );
            } else if (s.batchOperation === 'extract-audio') {
              res = await mediaEngine.extractAudio(item.file, p, s.extractAudio, (pr) =>
                updateBatchItem(item.id, { progress: pr })
              );
            } else {
              res = await mediaEngine.stripMetadata(item.file, p, s.stripMetadata, (pr) =>
                updateBatchItem(item.id, { progress: pr })
              );
            }
            updateBatchItem(item.id, { status: 'done', progress: 1, result: res });
          } catch (itemErr) {
            if (cancelRequestedRef.current) {
              updateBatchItem(item.id, { status: 'queued', progress: 0, error: undefined });
              break;
            }
            updateBatchItem(item.id, {
              status: 'error',
              error: itemErr instanceof Error ? itemErr.message : 'Failed',
            });
          }
          setProgress((i + 1) / items.length);
        }
        setProcessing(false);
        if (!cancelRequestedRef.current) window.minilytics?.('goal', 'export_completed', { tool: 'batch' });
        return;
      }

      if (s.activeTool === 'merge') {
        const res = await mediaEngine.merge(s.mergeFiles, s.merge, onProg);
        if (!cancelRequestedRef.current && useStudioStore.getState().activeTool === 'merge') setResult(res);
        window.minilytics?.('goal', 'export_completed', { tool: 'merge' });
        return;
      }

      if (!s.file || !s.probe) {
        setProcessing(false);
        return;
      }

      let res;
      switch (s.activeTool) {
        case 'compress':
          res = await mediaEngine.compress(s.file, s.probe, s.compress, onProg);
          break;
        case 'trim':
          res = await mediaEngine.trim(s.file, s.probe, s.trim, onProg);
          break;
        case 'convert':
          res = await mediaEngine.convert(s.file, s.probe, s.convert, onProg);
          break;
        case 'iphone-fix':
          res = await mediaEngine.iphoneFix(s.file, s.probe, s.iphoneFix, onProg);
          break;
        case 'extract-audio':
          res = await mediaEngine.extractAudio(s.file, s.probe, s.extractAudio, onProg);
          break;
        case 'mute':
          res = await mediaEngine.mute(s.file, s.probe, s.mute, onProg);
          break;
        case 'resize-crop':
          res = await mediaEngine.resizeCrop(s.file, s.probe, s.resizeCrop, onProg);
          break;
        case 'gif':
          res = await mediaEngine.gif(s.file, s.probe, s.gif, onProg);
          break;
        case 'rotate-speed':
          res = await mediaEngine.rotateSpeed(s.file, s.probe, s.rotateSpeed, onProg);
          break;
        case 'strip-metadata':
          res = await mediaEngine.stripMetadata(s.file, s.probe, s.stripMetadata, onProg);
          break;
        case 'extract-frames':
          res = await mediaEngine.extractFrames(
            s.file,
            s.probe,
            { ...s.extractFrames, timestampSec: s.currentTime },
            onProg
          );
          break;
        case 'volume-boost':
          res = await mediaEngine.volumeBoost(s.file, s.probe, s.volumeBoost, onProg);
          break;
        case 'loop-video':
          res = await mediaEngine.loopVideo(s.file, s.probe, s.loopVideo, onProg);
          break;
        case 'reverse-video':
          res = await mediaEngine.reverseVideo(s.file, s.probe, s.reverseVideo, onProg);
          break;
        case 'watermark':
          res = await mediaEngine.watermark(s.file, s.probe, s.watermark, onProg);
          break;
        case 'color-filter':
          res = await mediaEngine.colorFilter(s.file, s.probe, s.colorFilter, onProg);
          break;
        case 'replace-audio':
          res = await mediaEngine.replaceAudio(s.file, s.probe, s.replaceAudio, onProg);
          break;
        case 'blur-video':
          res = await mediaEngine.blurVideo(s.file, s.probe, s.blurVideo, onProg);
          break;
        case 'fade-video':
          res = await mediaEngine.fadeVideo(s.file, s.probe, s.fadeVideo, onProg);
          break;
        case 'split-video':
          res = await mediaEngine.splitVideo(s.file, s.probe, s.splitVideo, onProg);
          break;
        case 'timelapse':
          res = await mediaEngine.timelapse(s.file, s.probe, s.timelapse, onProg);
          break;
        case 'letterbox':
          res = await mediaEngine.letterbox(s.file, s.probe, s.letterbox, onProg);
          break;
        case 'change-fps':
          res = await mediaEngine.changeFps(s.file, s.probe, s.changeFps, onProg);
          break;
        case 'image-to-video':
          res = await mediaEngine.imageToVideo(s.file, s.probe, s.imageToVideo, onProg);
          break;
        case 'vignette':
          res = await mediaEngine.vignette(s.file, s.probe, s.vignette, onProg);
          break;
        case 'frame-video':
          res = await mediaEngine.frameVideo(s.file, s.probe, s.frameVideo, onProg);
          break;
        case 'normalize-audio':
          res = await mediaEngine.normalizeAudio(s.file, s.probe, s.normalizeAudio, onProg);
          break;
        case 'video-inspector':
          setProcessing(false);
          return;
      }
      if (res && !cancelRequestedRef.current && useStudioStore.getState().activeTool === s.activeTool) {
        setResult(res);
        window.minilytics?.('goal', 'export_completed', { tool: s.activeTool });
      }
    } catch (err) {
      if (!cancelRequestedRef.current) setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      runningRef.current = false;
      setProcessing(false);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    }
  }, [setError, setResult, setProcessing, setProgress, updateBatchItem]);

  const handleCancel = useCallback(() => {
    if (!runningRef.current) return;
    cancelRequestedRef.current = true;
    mediaEngine.cancelAll();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      const s = useStudioStore.getState();
      const v = videoRef.current;

      if (e.key === '?') {
        e.preventDefault();
        s.setShowShortcutsModal(!s.showShortcutsModal);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        s.setShowShortcutsModal(false);
        s.setShowPrivacyDrawer(false);
        s.setPreviewSlice(null);
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRunPrimaryAction();
      } else if (e.code === 'Space' && v) {
        e.preventDefault();
        if (v.paused) v.play().catch(() => {});
        else v.pause();
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && v && s.probe) {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 1 / (s.probe.fps.fps || 30);
        const next = Math.max(0, Math.min(s.probe.duration, v.currentTime + (e.key === 'ArrowRight' ? step : -step)));
        v.currentTime = next;
        s.setCurrentTime(next);
      } else if (e.key.toLowerCase() === 'i' && s.probe) {
        s.updateTrim({ startSec: Number(s.currentTime.toFixed(2)) });
      } else if (e.key.toLowerCase() === 'o' && s.probe) {
        s.updateTrim({ endSec: Number(s.currentTime.toFixed(2)) });
      } else if (e.key.toLowerCase() === 'k' && v) {
        v.pause();
      } else if (e.key.toLowerCase() === 'l' && v) {
        v.playbackRate = Math.min(4, v.playbackRate + 0.5);
        v.play().catch(() => {});
      } else if (e.key.toLowerCase() === 'j' && v) {
        v.currentTime = Math.max(0, v.currentTime - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRunPrimaryAction]);

  const toolMeta = getToolMeta(activeTool);
  const isMultiTool = activeTool === 'merge' || activeTool === 'batch';
  const hasActiveMedia = isMultiTool
    ? activeTool === 'merge'
      ? mergeFiles.length > 0
      : batchItems.length > 0
    : Boolean(file && probe);



  return (
    <div className="min-h-dvh flex flex-col">
      {!hasActiveMedia ? (
        /* Flagship Live WebGL Volumetric Sky + 3D Curved Card Arc + Daylight Editorial Workspace */
        <div className="relative">
          {/* Full-bleed live drifting clouds + Antimetal halftone dot-matrix canvas behind hero & 3D card arc */}
          <div className="absolute top-0 inset-x-0 h-[760px] sm:h-[820px] hero-sky-stage overflow-hidden pointer-events-none">
            <HeroAtmosphereCanvas />
          </div>

          <div className="relative z-10">
            <TopNav
              overHero
              showToolRail={false}
              onOpenCommandPalette={() => setCommandOpen(true)}
            />

            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-6 text-center">
              {pageHeadline && pageHeadline !== 'Busy Bee' && activeTool === initialPreset?.tool ? (
                <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.035em] text-white leading-[1.05] max-w-3xl mx-auto drop-shadow-[0_2px_18px_rgba(4,18,61,0.28)]">
                  {pageHeadline}
                </h1>
              ) : (
                <h1 className="max-w-3xl mx-auto drop-shadow-[0_2px_18px_rgba(4,18,61,0.28)]">
                  <span className="block text-5xl sm:text-7xl font-semibold tracking-[-0.04em] text-white leading-[1.02]">
                    Free video tools
                  </span>
                  <span className="block text-2xl sm:text-4xl font-serif-editorial italic font-normal text-[#FEF08A] mt-1.5">
                    right in your browser
                  </span>
                </h1>
              )}

              <p className="text-sm sm:text-base text-white/90 mt-3.5 max-w-xl mx-auto leading-relaxed">
                {pageSubheadline && activeTool === initialPreset?.tool
                  ? pageSubheadline
                  : 'Shrink file sizes, trim clips, convert formats, resize for Reels, grab photos, or boost audio. Everything stays private on your device.'}
              </p>
            </div>

            {error && (
              <div className="max-w-3xl mx-auto px-4 sm:px-6 mb-5">
                <div
                  data-testid="studio-error-banner"
                  role="alert"
                  className="rounded-2xl p-4 flex items-start gap-2.5 text-xs sm:text-sm bg-white text-rose-600 shadow-lg"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              </div>
            )}

            <Dropzone
              multiple={isMultiTool}
              isBusy={isProbing}
              onFilesSelected={handleFilesSelected}
            />
          </div>
        </div>
      ) : (
        /* Full-Width Focused Studio Editor Workspace */
        <>
          <TopNav
            overHero={false}
            showToolRail
            onOpenCommandPalette={() => setCommandOpen(true)}
          />

          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <div className="mb-5">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em]">
                {toolMeta.name}
              </h1>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                {toolMeta.tagline}
              </p>
            </div>

            {error && (
              <div
                data-testid="studio-error-banner"
                role="alert"
                className="mb-5 rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm studio-panel"
                style={{ borderColor: 'var(--accent-rose)', color: 'var(--accent-rose)' }}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-6 items-start">
              <div className="space-y-4 min-w-0">
                {!isMultiTool ? (
                  <>
                    <VideoStage videoRef={videoRef} />
                    <TimelineScrubber videoRef={videoRef} />
                  </>
                ) : (
                  <Dropzone
                    multiple
                    compact
                    isBusy={false}
                    onFilesSelected={handleFilesSelected}
                  />
                )}
                <ExportResultCard />
              </div>

              <div className="xl:sticky xl:top-28">
                <ToolInspector
                  onCancel={handleCancel}
                  onRunPrimaryAction={handleRunPrimaryAction}
                  onGeneratePreview={handleGeneratePreview}
                  onAddMoreFiles={handleFilesSelected}
                />
              </div>
            </div>
          </main>
        </>
      )}

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      <PrivacyInspectorDrawer />
      <KeyboardShortcutsModal />
    </div>
  );
};

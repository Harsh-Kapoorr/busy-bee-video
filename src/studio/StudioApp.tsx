import React, { useCallback, useEffect, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { useStudioStore, type ToolPresetOverride } from '@/store/studioStore';
import { mediaEngine } from '@/engine/worker-client';
import { cleanupOrphanOpfsFiles, requestWakeLock } from '@/engine/io';
import { TopToolBar } from './TopToolBar';
import { PrivacyInspectorDrawer } from './PrivacyInspectorDrawer';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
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

  // Hydrate preset once on mount + run OPFS orphan sweep + probe hardware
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
        const combined = [...existing, ...files].slice(0, 20);
        setMergeFiles(combined);
        return;
      }

      if (tool === 'batch') {
        const existing = useStudioStore.getState().batchItems;
        const added = files.slice(0, 25 - existing.length).map((f, i) => ({
          id: `${Date.now()}-${i}-${f.name}`,
          file: f,
          status: 'queued' as const,
          progress: 0,
        }));
        setBatchItems([...existing, ...added]);
        return;
      }

      // Single-file studio load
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

        // Extract filmstrip thumbnails lazily in background (code-split)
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

  // Global clipboard paste support (Cmd+V)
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
            updateBatchItem(item.id, {
              status: 'error',
              error: itemErr instanceof Error ? itemErr.message : 'Failed',
            });
          }
          setProgress((i + 1) / items.length);
        }
        setProcessing(false);
        return;
      }

      if (s.activeTool === 'merge') {
        const res = await mediaEngine.merge(s.mergeFiles, s.merge, onProg);
        setResult(res);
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
      }
      if (res) setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    }
  }, [setError, setResult, setProcessing, setProgress, updateBatchItem]);

  // NLE Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
      <TopToolBar />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-5 py-4 sm:py-6">
        {/* Compact Above-the-Fold Tool Header */}
        <div className="mb-4 sm:mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              {pageHeadline || toolMeta.name}
            </h1>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {pageSubheadline || toolMeta.tagline}
            </p>
          </div>
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full studio-control"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            100% Local • Zero Uploads • Airplane-Mode Ready
          </span>
        </div>

        {/* Error Banner (non-crashing, user-friendly) */}
        {error && (
          <div
            data-testid="studio-error-banner"
            role="alert"
            className="mb-4 rounded-xl p-3.5 flex items-start gap-2.5 text-xs sm:text-sm"
            style={{
              backgroundColor: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              color: 'var(--accent-rose)',
            }}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Main Adaptive Workspace: Dropzone -> NLE Studio Grid */}
        {!hasActiveMedia ? (
          <div className="max-w-3xl mx-auto">
            <Dropzone
              multiple={isMultiTool}
              isBusy={isProbing}
              onFilesSelected={handleFilesSelected}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
            {/* Left Stage + Timeline + Result */}
            <div className="space-y-4 min-w-0">
              {!isMultiTool ? (
                <>
                  <VideoStage videoRef={videoRef} />
                  <TimelineScrubber videoRef={videoRef} />
                </>
              ) : (
                <Dropzone
                  multiple
                  isBusy={false}
                  onFilesSelected={handleFilesSelected}
                />
              )}
              <ExportResultCard />
            </div>

            {/* Right Studio Inspector */}
            <div className="lg:sticky lg:top-[116px]">
              <ToolInspector
                onRunPrimaryAction={handleRunPrimaryAction}
                onGeneratePreview={handleGeneratePreview}
                onAddMoreFiles={handleFilesSelected}
              />
            </div>
          </div>
        )}
      </main>

      <PrivacyInspectorDrawer />
      <KeyboardShortcutsModal />
    </div>
  );
};

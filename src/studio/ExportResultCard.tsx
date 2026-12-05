import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDriveDownload,
  Share2,
  ShieldCheck,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { useStudioStore } from '@/store/studioStore';
import {
  canUseNativeShare,
  saveBlobToUserDevice,
  shareBlobNatively,
} from '@/engine/io';
import { formatBytes } from './formatters';
import { TOOL_REGISTRY } from './toolRegistry';
import { mediaEngine } from '@/engine/worker-client';
import type { ToolId } from '@/engine/types';

export const ExportResultCard: React.FC = () => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const result = useStudioStore((s) => s.result);
  const file = useStudioStore((s) => s.file);
  const profile = useStudioStore((s) => s.deviceProfile);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [nextTool, setNextTool] = useState<ToolId>('trim');
  const [isContinuing, setContinuing] = useState(false);
  const isMedia = result?.mimeType.startsWith('video/');

  const supportsNativeShare = useMemo(() => {
    if (!result) return false;
    return canUseNativeShare(new File([result.blob], result.fileName, { type: result.mimeType }));
  }, [result]);

  if (!result) return null;

  const origSize = file?.size ?? 0;
  const savingsPct =
    origSize > 0 ? Math.round(((origSize - result.sizeBytes) / origSize) * 100) : 0;

  const handleDownload = async (preferSavePicker = false) => {
    try {
      const mode = await saveBlobToUserDevice(result.blob, result.fileName, {
        preferSavePicker,
      });
      setSavedNotice(mode === 'picker' ? 'Saved directly to disk.' : 'Download started.');
      setTimeout(() => setSavedNotice(null), 3000);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setSavedNotice('Could not save this file. Your result is still ready; try Download again.');
    }
  };

  const handleNativeShare = async () => {
    try {
      await shareBlobNatively(result.blob, result.fileName);
    } catch {
      await handleDownload(false);
    }
  };

  return (
    <div
      data-testid="export-result-card"
      className="rounded-2xl p-4 sm:p-5 studio-panel space-y-3.5"
      style={{ borderColor: 'rgba(16, 185, 129, 0.35)' }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
          <div>
            <h3 className="text-sm font-semibold">Done</h3>
            <p className="text-xs font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              {result.fileName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 font-mono-tabular text-xs">
          <span className="px-2.5 py-1 rounded-lg studio-control font-semibold">
            {formatBytes(result.sizeBytes)}
          </span>
          {origSize > 0 && savingsPct > 0 && (
            <span
              className="px-2.5 py-1 rounded-lg font-semibold"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.16)',
                color: 'var(--accent-emerald)',
              }}
            >
              {savingsPct}% smaller
            </span>
          )}
          <span className="px-2 py-1 rounded-lg studio-control" style={{ color: 'var(--text-secondary)' }}>
            {(result.elapsedMs / 1000).toFixed(2)}s
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
          style={{
            backgroundColor: result.usedStreamCopy
              ? 'rgba(16, 185, 129, 0.14)'
              : 'rgba(29, 108, 246, 0.12)',
            color: result.usedStreamCopy ? 'var(--accent-emerald)' : 'var(--accent-primary)',
          }}
        >
          <Zap className="w-3 h-3" />
          <span>{result.engineLabel}</span>
        </span>
        {result.preservedVideo && <span className="text-xs" style={{ color: 'var(--accent-emerald)' }}>Original video quality preserved</span>}
        {result.verifiedTargetBytes && <span data-testid="verified-size" className="text-xs" style={{ color: 'var(--accent-emerald)' }}>Size limit verified against the exported file</span>}
        {result.summaryNote && (
          <span style={{ color: 'var(--text-secondary)' }}>{result.summaryNote}</span>
        )}
      </div>

      {result.remainingSensitiveTags !== undefined && (
        <div
          data-testid="forensic-clean-report"
          className="rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2"
          style={{
            backgroundColor: result.remainingSensitiveTags.length ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
            color: result.remainingSensitiveTags.length ? 'var(--accent-amber)' : 'var(--accent-emerald)',
          }}
        >
          {result.remainingSensitiveTags.length ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <ShieldCheck className="w-4 h-4 shrink-0" />}
          <span><strong>{result.remainingSensitiveTags.length} detected sensitive tags remaining</strong> in supported checks. Unknown metadata is not covered.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          data-testid="download-output-btn"
          data-ml-goal="download_result"
          data-ml-goal-tool={activeTool}
          onClick={() => handleDownload(false)}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white min-h-[44px] cursor-pointer flex-1 sm:flex-initial"
          style={{ backgroundColor: 'var(--accent-emerald)' }}
        >
          <Download className="w-4 h-4" />
          <span>Download</span>
        </button>

        {profile?.storageTier === 1 && (
          <button
            type="button"
            data-ml-goal="save_to_disk"
            data-ml-goal-tool={activeTool}
            onClick={() => handleDownload(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium min-h-[44px] studio-control cursor-pointer"
          >
            <HardDriveDownload className="w-4 h-4" />
            <span>Save to Disk</span>
          </button>
        )}

        {supportsNativeShare && (
          <button
            type="button"
            data-ml-goal="share_result"
            data-ml-goal-tool={activeTool}
            onClick={handleNativeShare}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium min-h-[44px] studio-control cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Save / Share Video</span>
          </button>
        )}
      </div>

      {isMedia && <div className="border-t pt-3 space-y-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Keep editing this exported file locally.</p>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Next editing tool" value={nextTool} onChange={e => setNextTool(e.target.value as ToolId)} className="min-w-0 flex-1 studio-control rounded-lg px-3 py-2 text-xs">{TOOL_REGISTRY.filter(t => !['merge', 'batch', 'image-to-video'].includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <button type="button" disabled={isContinuing} className="studio-control rounded-lg px-3 py-2 text-xs disabled:opacity-40" onClick={async () => {
            setContinuing(true);
            try {
              const next = new File([result.blob], result.fileName, { type: result.mimeType });
              const nextProbe = await mediaEngine.probe(next);
              const state = useStudioStore.getState();
              state.setLoadedMedia(next, nextProbe, URL.createObjectURL(next));
              state.setActiveTool(nextTool);
            } catch (error) { setSavedNotice(error instanceof Error ? error.message : 'Could not open this result.'); }
            finally { setContinuing(false); }
          }}>{isContinuing ? 'Opening…' : 'Use exported file'}</button>
        </div>
      </div>}
      {savedNotice && (
        <p role="status" className="text-xs" style={{ color: 'var(--accent-emerald)' }}>
          {savedNotice}
        </p>
      )}
    </div>
  );
};
